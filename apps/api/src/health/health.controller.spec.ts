import { HealthController } from './health.controller.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('HealthController', () => {
  let prisma: PrismaService;

  beforeAll(() => {
    prisma = new PrismaService();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('retorna status ok', async () => {
    await expect(new HealthController(prisma).check()).resolves.toEqual({ status: 'ok' });
  });
});
