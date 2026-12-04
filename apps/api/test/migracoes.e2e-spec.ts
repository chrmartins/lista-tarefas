import pg from 'pg';
import {
  assertTestDatabase, ensureDatabase, migrateDeploy, quoteIdent, testDatabaseUrl, withDatabase,
} from '../scripts/test-db.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const apiDir = fileURLToPath(new URL('..', import.meta.url));

describe('migrações (TESTE-8)', () => {
  const name = `lista_tarefas_migracoes_${Date.now()}_test`;
  const url = withDatabase(testDatabaseUrl('test'), name);
  let client: pg.Client;

  beforeAll(async () => {
    await ensureDatabase(url);
    migrateDeploy(url);
    client = new pg.Client({ connectionString: url });
    await client.connect();
  }, 60_000);

  afterAll(async () => {
    await client.end();
    assertTestDatabase(url);
    const admin = new pg.Client({ connectionString: withDatabase(url, 'postgres') });
    await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name)} WITH (FORCE)`);
    await admin.end();
  });

  it('CA-11: cria a tabela com índice em plannedDate, padrões corretos e title de até 200 caracteres', async () => {
    const indexes = await client.query(`SELECT indexdef FROM pg_indexes WHERE tablename = 'Todo'`);
    expect(indexes.rows.some((row: { indexdef: string }) => /\("plannedDate"\)/.test(row.indexdef))).toBe(true);

    const inserted = await client.query(
      `INSERT INTO "Todo" ("title", "plannedDate") VALUES ('x', '2026-01-01') RETURNING *`,
    );
    expect(inserted.rows[0]).toMatchObject({ done: false, priority: 'media' });
    expect(inserted.rows[0].createdAt).toBeInstanceOf(Date);

    await expect(client.query(
      `INSERT INTO "Todo" ("title", "plannedDate") VALUES ($1, '2026-01-01')`, ['a'.repeat(201)],
    )).rejects.toThrow();
    await client.query(`INSERT INTO "Todo" ("title", "plannedDate") VALUES ($1, '2026-01-01')`, ['a'.repeat(200)]);
  });

  it('CA-11: prisma migrate diff entre as migrações e o schema.prisma não mostra diferença', () => {
    const result = spawnSync('pnpm', [
      'exec', 'prisma', 'migrate', 'diff',
      '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
    ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8' });

    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
  }, 60_000);
});
