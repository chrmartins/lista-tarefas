import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import {
  cadastroSchema, entrarSchema, normalizeEmail,
  EMAIL_TAKEN_MESSAGE, MAX_EMAIL_LENGTH, WRONG_CREDENTIALS_MESSAGE,
  type Conta,
} from '@lista-tarefas/contracts';
import { situacaoDe } from '../assinatura/situacao.js';
import type { Prisma, User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SESSION_DURATION_MS } from './cookie.js';
import { ehPrimeiraConta, herdarDadosSemDono } from './heranca.js';
import { Limitador } from './limitador.js';

/** argon2id (o padrão da biblioteca) com os parâmetros mínimos da OWASP. */
const ARGON2_OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };
const LOGIN_WINDOW_MS = 15 * 60_000;
const SIGNUP_WINDOW_MS = 60 * 60_000;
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
function emailKey(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null || !('email' in body) || typeof body.email !== 'string') return undefined;
  const email = normalizeEmail(body.email);
  return email && email.length <= MAX_EMAIL_LENGTH ? `entrar:email:${email}` : undefined;
}

@Injectable()
export class AuthService {
  /** Hash verificado quando a conta não existe: o tempo da resposta não revela se ela existe. */
  private readonly decoyHash = hash(randomBytes(32), ARGON2_OPTIONS);

  constructor(
    private readonly prisma: PrismaService,
    private readonly limitador: Limitador,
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
