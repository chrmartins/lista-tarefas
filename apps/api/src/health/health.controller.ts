import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Publica } from '../auth/publica.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Publica()
  async check(): Promise<{ status: 'ok' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException({ status: 'error', database: 'unavailable' });
    }
    return { status: 'ok' };
  }
}
