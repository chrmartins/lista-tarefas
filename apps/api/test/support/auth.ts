import { createHash, randomBytes } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { SESSION_COOKIE_NAME } from '@lista-tarefas/contracts';
import { PrismaService } from '../../src/prisma/prisma.service.js';

const EMAIL = 'preparo@exemplo.com';

/** A conta que os testes usam (a mesma entre chamadas); criada direto no banco de teste. */
export async function contaDeTeste(prisma: PrismaService): Promise<number> {
  // No grátis, como uma conta nova: os testes de sempre continuam escrevendo.
  const gratisAte = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const user = await prisma.user.upsert({
    where: { email: EMAIL },
    update: { gratisAte },
    create: { nome: 'Preparo', email: EMAIL, senhaHash: 'sem-login', gratisAte },
  });
  return user.id;
}

/**
 * Inicia o app já autenticado: os pedidos sem cookie levam o de uma sessão da conta de teste.
 * Substitui o `app.init()` (o middleware precisa entrar antes das rotas).
 */
export async function iniciarComSessao(app: INestApplication): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  app.use((request: Request, _response: Response, next: NextFunction) => {
    request.headers.cookie ??= `${SESSION_COOKIE_NAME}=${token}`;
    next();
  });
  await app.init();
  const prisma = app.get(PrismaService);
  const agora = Date.now();
  await prisma.session.create({
    data: {
      tokenHash: createHash('sha256').update(token).digest('hex'),
      userId: await contaDeTeste(prisma),
      lastUsedAt: new Date(agora),
      expiresAt: new Date(agora + 24 * 60 * 60 * 1000),
    },
  });
}
