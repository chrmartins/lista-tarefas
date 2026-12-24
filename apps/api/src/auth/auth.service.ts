import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import {
  cadastroSchema, entrarSchema, esqueciSenhaSchema, normalizeEmail, redefinirSenhaSchema,
  EMAIL_TAKEN_MESSAGE, INVALID_RESET_LINK_MESSAGE, MAX_EMAIL_LENGTH, WRONG_CREDENTIALS_MESSAGE,
  type Conta,
} from '@lista-tarefas/contracts';
import { situacaoDe } from '../assinatura/situacao.js';
import type { Prisma, User } from '../generated/prisma/client.js';
import { EmailGateway } from '../email/email.gateway.js';
import { emailDeRedefinicao } from '../email/redefinicao.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SESSION_DURATION_MS } from './cookie.js';
import { ehPrimeiraConta, herdarDadosSemDono } from './heranca.js';
import { Limitador } from './limitador.js';

/** argon2id (o padrão da biblioteca) com os parâmetros mínimos da OWASP. */
const ARGON2_OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };
const LOGIN_WINDOW_MS = 15 * 60_000;
const SIGNUP_WINDOW_MS = 60 * 60_000;
const RESET_WINDOW_MS = 60 * 60_000;
/** Quanto tempo o link de redefinição vale. */
export const RESET_DURATION_MS = 60 * 60_000;
const FREE_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;
/** Intervalo mínimo entre duas gravações do último uso da sessão. */
const RENEW_AFTER_MS = 60 * 60_000;

export interface Entrada {
  conta: Conta;
  token: string;
}

export interface SessaoAtiva {
  id: number;
  conta: Conta;
  /** A validade acabou de ser estendida: o cookie precisa ser reenviado. */
  renovada: boolean;
}

function toConta(user: User): Conta {
  return {
    id: user.id,
    nome: user.nome,
    email: user.email,
    gratisAte: user.gratisAte.toISOString(),
    situacao: situacaoDe(user, new Date()),
    assinaturaAte: user.assinaturaAte?.toISOString() ?? null,
    isento: user.isento,
  };
}

const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

/** A chave do limite por e-mail, mesmo com o corpo inválido; sem e-mail utilizável, nenhuma. */
function emailKey(body: unknown, prefix = 'entrar'): string | undefined {
  if (typeof body !== 'object' || body === null || !('email' in body) || typeof body.email !== 'string') return undefined;
  const email = normalizeEmail(body.email);
  return email && email.length <= MAX_EMAIL_LENGTH ? `${prefix}:email:${email}` : undefined;
}

@Injectable()
export class AuthService {
  /** Hash verificado quando a conta não existe: o tempo da resposta não revela se ela existe. */
  private readonly decoyHash = hash(randomBytes(32), ARGON2_OPTIONS);

  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly limitador: Limitador,
    private readonly email: EmailGateway,
  ) {}

  async cadastrar(body: unknown, ip: string): Promise<Entrada> {
    const parsed = cadastroSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]!.message);
    const key = `cadastro:ip:${ip}`;
    this.limitador.tentar([key], SIGNUP_WINDOW_MS);
    try {
      const { nome, email, senha } = parsed.data;
      const senhaHash = await hash(senha, ARGON2_OPTIONS);
      await this.purgeExpired();
      // Conta, herança e sessão: ou tudo, ou nada.
      return await this.prisma.$transaction(async (tx) => {
        const primeira = await ehPrimeiraConta(tx);
        const createdAt = new Date();
        const user = await tx.user.create({
          data: { nome, email, senhaHash, createdAt, gratisAte: new Date(createdAt.getTime() + FREE_PERIOD_MS) },
        });
        if (primeira) await herdarDadosSemDono(tx, user.id);
        return { conta: toConta(user), token: await this.createSession(user.id, tx) };
      });
    } catch (error) {
      // O e-mail repetido conta como tentativa; falha nossa (ex.: banco fora), não.
      if (isUniqueViolation(error)) throw new ConflictException(EMAIL_TAKEN_MESSAGE);
      this.limitador.desfazer(key);
      throw error;
    }
  }

  async entrar(body: unknown, ip: string): Promise<Entrada> {
    const ipKey = `entrar:ip:${ip}`;
    const accountKey = emailKey(body);
    const keys = accountKey ? [ipKey, accountKey] : [ipKey];
    this.limitador.tentar(keys, LOGIN_WINDOW_MS);
    try {
      const parsed = entrarSchema.safeParse(body);
      const user = parsed.success ? await this.prisma.user.findUnique({ where: { email: parsed.data.email } }) : null;
      const matches = await verify(user?.senhaHash ?? (await this.decoyHash), parsed.success ? parsed.data.senha : '');
      if (!user || !matches) throw new UnauthorizedException(WRONG_CREDENTIALS_MESSAGE);
      await this.purgeExpired();
      const entrada = { conta: toConta(user), token: await this.createSession(user.id) };
      // Login certo não conta no IP e zera o e-mail.
      this.limitador.desfazer(ipKey);
      if (accountKey) this.limitador.zerar(accountKey);
      return entrada;
    } catch (error) {
      // Só a tentativa errada conta.
      if (!(error instanceof UnauthorizedException)) for (const key of keys) this.limitador.desfazer(key);
      throw error;
    }
  }

  /**
   * Responde igual com ou sem conta. O e-mail sai em segundo plano: esperar o Resend só para quem tem
   * conta revelaria, pelo tempo da resposta, quais e-mails existem.
   */
  async pedirRedefinicao(body: unknown, ip: string): Promise<void> {
    const ipKey = `esqueci:ip:${ip}`;
    const accountKey = emailKey(body, 'esqueci');
    const keys = accountKey ? [ipKey, accountKey] : [ipKey];
    this.limitador.tentar(keys, RESET_WINDOW_MS);
    try {
      const parsed = esqueciSenhaSchema.safeParse(body);
      if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]!.message);
      const user = await this.prisma.user.findUnique({ where: { email: parsed.data.email } });
      if (!user) return;
      const token = randomBytes(32).toString('base64url');
      // Um link por conta: o novo invalida o anterior, e os vencidos saem junto.
      await this.prisma.$transaction([
        this.prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
        this.prisma.passwordResetToken.create({
          data: { tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + RESET_DURATION_MS) },
        }),
      ]);
      this.enviarLink(user, token);
    } catch (error) {
      // Corpo inválido conta; falha nossa (ex.: banco fora) não.
      if (!(error instanceof BadRequestException)) for (const key of keys) this.limitador.desfazer(key);
      throw error;
    }
  }

  async redefinirSenha(body: unknown): Promise<void> {
    const parsed = redefinirSenhaSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues[0]!.message);
    const { token, senha } = parsed.data;
    const tokenHash = hashToken(token);
    const pedido = await this.prisma.passwordResetToken.findFirst({ where: { tokenHash, expiresAt: { gt: new Date() } } });
    if (!pedido) throw new BadRequestException(INVALID_RESET_LINK_MESSAGE);
    const senhaHash = await hash(senha, ARGON2_OPTIONS);
    await this.prisma.$transaction(async (tx) => {
      // Dois pedidos com o mesmo token ao mesmo tempo: só um consome, o outro desfaz tudo.
      const consumido = await tx.passwordResetToken.deleteMany({ where: { tokenHash, expiresAt: { gt: new Date() } } });
      if (consumido.count !== 1) throw new BadRequestException(INVALID_RESET_LINK_MESSAGE);
      await tx.user.update({ where: { id: pedido.userId }, data: { senhaHash } });
      await tx.passwordResetToken.deleteMany({ where: { userId: pedido.userId } });
      await tx.session.deleteMany({ where: { userId: pedido.userId } });
    });
  }

  private enviarLink(user: User, token: string): void {
    const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
    if (!appUrl || !/^https?:\/\//i.test(appUrl)) {
      this.logger.warn('APP_URL ausente ou inválida: o e-mail de redefinição de senha não foi enviado');
      return;
    }
    const { assunto, texto, html } = emailDeRedefinicao(user.nome, `${appUrl}/redefinir-senha?token=${token}`);
    // Sem `await` de propósito. O gateway nunca lança; o `catch` é só cinto de segurança.
    void this.email.enviar({ para: user.email, assunto, texto, html }).then(
      (resultado) => {
        if (!resultado.enviado) this.logger.warn(`E-mail de redefinição de senha não enviado (${resultado.motivo})`);
      },
      () => this.logger.warn('E-mail de redefinição de senha não enviado (falha inesperada)'),
    );
  }

  /** A sessão do token; `null` se não existe ou venceu (a vencida sai do banco). */
  async sessaoDe(token: string): Promise<SessaoAtiva | null> {
    const session = await this.prisma.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
    if (!session) return null;
    const now = Date.now();
    if (session.expiresAt.getTime() <= now) {
      await this.prisma.session.deleteMany({ where: { id: session.id } });
      return null;
    }
    const renovada = now - session.lastUsedAt.getTime() > RENEW_AFTER_MS;
    if (renovada) {
      // updateMany: um "sair" simultâneo pode ter apagado a sessão.
      await this.prisma.session.updateMany({
        where: { id: session.id },
        data: { lastUsedAt: new Date(now), expiresAt: new Date(now + SESSION_DURATION_MS) },
      });
    }
    return { id: session.id, conta: toConta(session.user), renovada };
  }

  async sair(sessionId: number): Promise<void> {
    await this.prisma.session.deleteMany({ where: { id: sessionId } });
  }

  private async createSession(userId: number, db: Prisma.TransactionClient = this.prisma): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    await db.session.create({
      data: { tokenHash: hashToken(token), userId, lastUsedAt: new Date(now), expiresAt: new Date(now + SESSION_DURATION_MS) },
    });
    return token;
  }

  private async purgeExpired(): Promise<void> {
    await this.prisma.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
  }
}
