import pg from 'pg';
import {
  assertTestDatabase, ensureDatabase, migrateDeploy, quoteIdent, testDatabaseUrl, withDatabase,
} from '../scripts/test-db.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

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

  it('CA-6: linhas existentes antes da migração do deletedAt continuam visíveis e a coluna aceita nulo', async () => {
    const name2 = `lista_tarefas_migracoes_antes_${Date.now()}_test`;
    const url2 = withDatabase(testDatabaseUrl('test'), name2);
    await ensureDatabase(url2);
    try {
      const migrations = readdirSync(join(apiDir, 'prisma', 'migrations'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      const deletedAtMigration = migrations.find((dir) => dir.endsWith('todo_deleted_at'))!;
      const initSql = readFileSync(join(apiDir, 'prisma', 'migrations', migrations[0]!, 'migration.sql'), 'utf8');
      const alterSql = readFileSync(join(apiDir, 'prisma', 'migrations', deletedAtMigration, 'migration.sql'), 'utf8');
      const old = new pg.Client({ connectionString: url2 });
      await old.connect();
      try {
        const middle = migrations.slice(1, migrations.indexOf(deletedAtMigration));
        await old.query(initSql);
        for (const dir of middle) await old.query(readFileSync(join(apiDir, 'prisma', 'migrations', dir, 'migration.sql'), 'utf8'));
        await old.query(`INSERT INTO "Todo" ("title", "plannedDate") VALUES ('antiga', '2026-01-01')`);
        await old.query(alterSql);
        const rows = await old.query(`SELECT "title", "deletedAt" FROM "Todo" WHERE "deletedAt" IS NULL`);
        expect(rows.rows).toEqual([{ title: 'antiga', deletedAt: null }]);
        await old.query(`INSERT INTO "Todo" ("title", "plannedDate", "deletedAt") VALUES ('nula', '2026-01-01', NULL)`);
      } finally {
        await old.end();
      }
    } finally {
      assertTestDatabase(url2);
      const admin = new pg.Client({ connectionString: withDatabase(url2, 'postgres') });
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name2)} WITH (FORCE)`);
      await admin.end();
    }
  }, 60_000);

  it('CA-11: prisma migrate diff entre as migrações e o schema.prisma não mostra diferença', () => {
    const result = spawnSync('pnpm', [
      'exec', 'prisma', 'migrate', 'diff',
      '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
    ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8' });

    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
  }, 60_000);

  it('CA-6: aplicar a migração da extensão unaccent mantém as linhas, cria a extensão e o migrate diff é vazio', async () => {
    const name3 = `lista_tarefas_migracoes_unaccent_${Date.now()}_test`;
    const url3 = withDatabase(testDatabaseUrl('test'), name3);
    await ensureDatabase(url3);
    try {
      const dir = join(apiDir, 'prisma', 'migrations');
      const migrations = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      const last = migrations.find((m) => m.endsWith('todo_search_unaccent'))!;
      const before = migrations.slice(0, migrations.indexOf(last));
      const old = new pg.Client({ connectionString: url3 });
      await old.connect();
      try {
        for (const m of before) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
        await old.query(`INSERT INTO "Todo" ("title", "plannedDate") VALUES ('antiga', '2026-01-01')`);
        const snapshot = (await old.query(`SELECT * FROM "Todo"`)).rows;
        expect((await old.query(`SELECT 1 FROM pg_extension WHERE extname = 'unaccent'`)).rowCount).toBe(0);
        await old.query(readFileSync(join(dir, last, 'migration.sql'), 'utf8'));
        expect((await old.query(`SELECT * FROM "Todo"`)).rows).toEqual(snapshot);
        expect((await old.query(`SELECT 1 FROM pg_extension WHERE extname = 'unaccent'`)).rowCount).toBe(1);
        // Migrações posteriores à do unaccent, para o schema atual bater no diff.
        for (const m of migrations.slice(migrations.indexOf(last) + 1)) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
      } finally {
        await old.end();
      }
      const result = spawnSync('pnpm', [
        'exec', 'prisma', 'migrate', 'diff',
        '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
      ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url3 }, encoding: 'utf8' });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    } finally {
      assertTestDatabase(url3);
      const admin = new pg.Client({ connectionString: withDatabase(url3, 'postgres') });
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name3)} WITH (FORCE)`);
      await admin.end();
    }
  }, 60_000);

  it('CA-12: aplicar a migração do Kanban mantém Todo e as linhas, cria só tabelas novas e o migrate diff é vazio', async () => {
    const name4 = `lista_tarefas_migracoes_kanban_${Date.now()}_test`;
    const url4 = withDatabase(testDatabaseUrl('test'), name4);
    await ensureDatabase(url4);
    try {
      const dir = join(apiDir, 'prisma', 'migrations');
      const migrations = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      const last = migrations.find((m) => m.endsWith('_kanban'));
      expect(last, 'migração *_kanban').toBeDefined();
      const before = migrations.slice(0, migrations.indexOf(last!));
      const old = new pg.Client({ connectionString: url4 });
      await old.connect();
      try {
        for (const m of before) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
        await old.query(`INSERT INTO "Todo" ("title", "plannedDate") VALUES ('antiga', '2026-01-01')`);
        const tablesBefore = (await old.query(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`)).rows
          .map((row: { table_name: string }) => row.table_name);
        const todoColumns = async () => (await old.query(
          `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = 'Todo' ORDER BY ordinal_position`,
        )).rows;
        const columnsBefore = await todoColumns();
        const snapshot = (await old.query(`SELECT * FROM "Todo"`)).rows;
        await old.query(readFileSync(join(dir, last!, 'migration.sql'), 'utf8'));
        expect((await old.query(`SELECT * FROM "Todo"`)).rows).toEqual(snapshot);
        expect(await todoColumns()).toEqual(columnsBefore);
        const tablesAfter = (await old.query(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`)).rows
          .map((row: { table_name: string }) => row.table_name);
        expect(tablesAfter.filter((t: string) => !tablesBefore.includes(t)).sort()).toEqual(['Board', 'Card', 'Lane']);
        // Migrações posteriores à do Kanban, para o schema atual bater no diff.
        for (const m of migrations.slice(migrations.indexOf(last!) + 1)) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
      } finally {
        await old.end();
      }
      const result = spawnSync('pnpm', [
        'exec', 'prisma', 'migrate', 'diff',
        '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
      ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url4 }, encoding: 'utf8' });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    } finally {
      assertTestDatabase(url4);
      const admin = new pg.Client({ connectionString: withDatabase(url4, 'postgres') });
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name4)} WITH (FORCE)`);
      await admin.end();
    }
  }, 60_000);

  it('CA-9: aplicar a migração do mural mantém Todo, Board, Lane e Card, cria só Note e o migrate diff é vazio', async () => {
    const name5 = `lista_tarefas_migracoes_mural_${Date.now()}_test`;
    const url5 = withDatabase(testDatabaseUrl('test'), name5);
    await ensureDatabase(url5);
    try {
      const dir = join(apiDir, 'prisma', 'migrations');
      const migrations = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      const last = migrations.find((m) => m.endsWith('_mural'));
      expect(last, 'migração *_mural').toBeDefined();
      const before = migrations.slice(0, migrations.indexOf(last!));
      const old = new pg.Client({ connectionString: url5 });
      await old.connect();
      try {
        for (const m of before) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
        await old.query(`INSERT INTO "Todo" ("title", "plannedDate", "description") VALUES ('antiga', '2026-01-01', 'detalhe')`);
        const board = (await old.query(`INSERT INTO "Board" DEFAULT VALUES RETURNING "id"`)).rows[0] as { id: number };
        const lane = (await old.query(`INSERT INTO "Lane" ("boardId", "name", "position") VALUES ($1, 'A fazer', 0) RETURNING "id"`, [board.id])).rows[0] as { id: number };
        await old.query(`INSERT INTO "Card" ("laneId", "title", "position") VALUES ($1, 'Cartão', 0)`, [lane.id]);
        const tables = async () => (await old.query(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`)).rows
          .map((row: { table_name: string }) => row.table_name);
        const snapshot = async () => {
          const result: Record<string, unknown> = {};
          for (const table of ['Todo', 'Board', 'Lane', 'Card']) {
            result[`${table}:rows`] = (await old.query(`SELECT * FROM "${table}" ORDER BY "id"`)).rows;
            result[`${table}:columns`] = (await old.query(
              `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position`, [table],
            )).rows;
          }
          return result;
        };
        const tablesBefore = await tables();
        const before5 = await snapshot();
        await old.query(readFileSync(join(dir, last!, 'migration.sql'), 'utf8'));
        expect(await snapshot()).toEqual(before5);
        expect((await tables()).filter((t: string) => !tablesBefore.includes(t))).toEqual(['Note']);
        for (const m of migrations.slice(migrations.indexOf(last!) + 1)) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
      } finally {
        await old.end();
      }
      const result = spawnSync('pnpm', [
        'exec', 'prisma', 'migrate', 'diff',
        '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
      ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url5 }, encoding: 'utf8' });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    } finally {
      assertTestDatabase(url5);
      const admin = new pg.Client({ connectionString: withDatabase(url5, 'postgres') });
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name5)} WITH (FORCE)`);
      await admin.end();
    }
  }, 60_000);

  it('CA-10: aplicar a migração board_project transforma o quadro em "Meu quadro" sem perder raias e cartões e o migrate diff é vazio', async () => {
    const name6 = `lista_tarefas_migracoes_projeto_${Date.now()}_test`;
    const url6 = withDatabase(testDatabaseUrl('test'), name6);
    await ensureDatabase(url6);
    try {
      const dir = join(apiDir, 'prisma', 'migrations');
      const migrations = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      const last = migrations.find((m) => m.endsWith('_board_project'));
      expect(last, 'migração *_board_project').toBeDefined();
      const before = migrations.slice(0, migrations.indexOf(last!));
      const old = new pg.Client({ connectionString: url6 });
      await old.connect();
      try {
        for (const m of before) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
        const board = (await old.query(`INSERT INTO "Board" DEFAULT VALUES RETURNING "id"`)).rows[0] as { id: number };
        const lane = (await old.query(`INSERT INTO "Lane" ("boardId", "name", "position") VALUES ($1, 'A fazer', 0) RETURNING "id"`, [board.id])).rows[0] as { id: number };
        await old.query(`INSERT INTO "Card" ("laneId", "title", "position") VALUES ($1, 'Cartão', 0)`, [lane.id]);
        await old.query(readFileSync(join(dir, last!, 'migration.sql'), 'utf8'));
        const boards = (await old.query(`SELECT "id", "name", "createdAt" FROM "Board"`)).rows as { id: number; name: string; createdAt: Date | null }[];
        expect(boards).toHaveLength(1);
        expect(boards[0]!.name).toBe('Meu quadro');
        expect(boards[0]!.createdAt).not.toBeNull();
        expect((await old.query(`SELECT "name", "boardId" FROM "Lane"`)).rows).toEqual([{ name: 'A fazer', boardId: board.id }]);
        expect((await old.query(`SELECT "title", "laneId" FROM "Card"`)).rows).toEqual([{ title: 'Cartão', laneId: lane.id }]);
        const nameDefault = (await old.query(
          `SELECT column_default FROM information_schema.columns WHERE table_name = 'Board' AND column_name = 'name'`,
        )).rows[0] as { column_default: string | null };
        expect(nameDefault.column_default).toBeNull();
        for (const m of migrations.slice(migrations.indexOf(last!) + 1)) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
      } finally {
        await old.end();
      }
      const result = spawnSync('pnpm', [
        'exec', 'prisma', 'migrate', 'diff',
        '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
      ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url6 }, encoding: 'utf8' });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    } finally {
      assertTestDatabase(url6);
      const admin = new pg.Client({ connectionString: withDatabase(url6, 'postgres') });
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name6)} WITH (FORCE)`);
      await admin.end();
    }
  }, 60_000);
});
