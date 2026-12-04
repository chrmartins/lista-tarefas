import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient } from '../generated/prisma/client.js';

export const MISSING_DATABASE_URL_MESSAGE = 'DATABASE_URL não definida';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error(MISSING_DATABASE_URL_MESSAGE);
    const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 5000 });
    // Sem este ouvinte, a queda do banco com conexão ociosa derrubaria o processo.
    pool.on('error', (error) => {
      Logger.error(`conexão ociosa com o banco falhou: ${error.message}`, undefined, PrismaService.name);
    });
    super({ adapter: new PrismaPg(pool) });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
    } catch (error) {
      // A API sobe mesmo sem banco: as rotas respondem 503 até ele voltar.
      this.logger.error(`não conectou ao banco: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
