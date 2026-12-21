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

  it('TESTE-20: aplicar a migração das contas mantém as linhas existentes, cria só User e Session e o migrate diff é vazio', async () => {
    const name7 = `lista_tarefas_migracoes_contas_${Date.now()}_test`;
    const url7 = withDatabase(testDatabaseUrl('test'), name7);
    await ensureDatabase(url7);
    try {
      const dir = join(apiDir, 'prisma', 'migrations');
      const migrations = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      const last = migrations.find((m) => m.endsWith('_contas'));
      expect(last, 'migração *_contas').toBeDefined();
      const before = migrations.slice(0, migrations.indexOf(last!));
      const old = new pg.Client({ connectionString: url7 });
      await old.connect();
      try {
        for (const m of before) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
        await old.query(`INSERT INTO "Todo" ("title", "plannedDate", "description") VALUES ('antiga', '2026-01-01', 'detalhe')`);
        const board = (await old.query(`INSERT INTO "Board" ("name") VALUES ('Projeto') RETURNING "id"`)).rows[0] as { id: number };
        const lane = (await old.query(`INSERT INTO "Lane" ("boardId", "name", "position") VALUES ($1, 'A fazer', 0) RETURNING "id"`, [board.id])).rows[0] as { id: number };
        await old.query(`INSERT INTO "Card" ("laneId", "title", "position") VALUES ($1, 'Cartão', 0)`, [lane.id]);
        await old.query(`INSERT INTO "Note" ("text", "x", "y", "width", "height", "z", "position", "updatedAt") VALUES ('recado', 0, 0, 14, 14, 1, 0, now())`);
        const tables = async () => (await old.query(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`)).rows
          .map((row: { table_name: string }) => row.table_name);
        const snapshot = async () => {
          const result: Record<string, unknown> = {};
          for (const table of ['Todo', 'Board', 'Lane', 'Card', 'Note']) {
            result[table] = (await old.query(`SELECT * FROM "${table}" ORDER BY "id"`)).rows;
          }
          return result;
        };
        const tablesBefore = await tables();
        const rowsBefore = await snapshot();
        await old.query(readFileSync(join(dir, last!, 'migration.sql'), 'utf8'));
        expect(await snapshot()).toEqual(rowsBefore);
        expect((await tables()).filter((t: string) => !tablesBefore.includes(t)).sort()).toEqual(['Session', 'User']);
        for (const m of migrations.slice(migrations.indexOf(last!) + 1)) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
      } finally {
        await old.end();
      }
      const result = spawnSync('pnpm', [
        'exec', 'prisma', 'migrate', 'diff',
        '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
      ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url7 }, encoding: 'utf8' });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    } finally {
      assertTestDatabase(url7);
      const admin = new pg.Client({ connectionString: withDatabase(url7, 'postgres') });
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name7)} WITH (FORCE)`);
      await admin.end();
    }
  }, 60_000);

  it.each([0, 2])('CA-7: aplicar a migração do dono das tarefas com %i contas não perde nem muda linha e o migrate diff é vazio', async (contas) => {
    const name8 = `lista_tarefas_migracoes_dono_${contas}_${Date.now()}_test`;
    const url8 = withDatabase(testDatabaseUrl('test'), name8);
    await ensureDatabase(url8);
    try {
      const dir = join(apiDir, 'prisma', 'migrations');
      const migrations = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      const last = migrations.find((m) => m.endsWith('_todo_user'));
      expect(last, 'migração *_todo_user').toBeDefined();
      const before = migrations.slice(0, migrations.indexOf(last!));
      const old = new pg.Client({ connectionString: url8 });
      await old.connect();
      try {
        for (const m of before) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
        await old.query(`INSERT INTO "Todo" ("title", "plannedDate", "description") VALUES ('antiga', '2026-01-01', 'detalhe')`);
        await old.query(`INSERT INTO "Todo" ("title", "plannedDate", "deletedAt") VALUES ('excluída', '2026-01-02', now())`);
        // A mais antiga é a de `createdAt` menor, não a de id menor.
        for (const [email, createdAt] of [['nova@exemplo.com', '2026-02-02'], ['antiga@exemplo.com', '2026-02-01']].slice(0, contas)) {
          await old.query(`INSERT INTO "User" ("nome", "email", "senhaHash", "createdAt", "gratisAte") VALUES ('A', $1, 'h', $2, now())`, [email, createdAt]);
        }
        const rows = async () => (await old.query(`SELECT * FROM "Todo" ORDER BY "id"`)).rows as Record<string, unknown>[];
        const before8 = await rows();
        await old.query(readFileSync(join(dir, last!, 'migration.sql'), 'utf8'));
        const oldest = contas === 0 ? null
          : ((await old.query(`SELECT "id" FROM "User" WHERE "email" = 'antiga@exemplo.com'`)).rows[0] as { id: number }).id;
        expect(await rows()).toEqual(before8.map((row) => ({ ...row, userId: oldest })));
        for (const m of migrations.slice(migrations.indexOf(last!) + 1)) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
      } finally {
        await old.end();
      }
      const result = spawnSync('pnpm', [
        'exec', 'prisma', 'migrate', 'diff',
        '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
      ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url8 }, encoding: 'utf8' });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    } finally {
      assertTestDatabase(url8);
      const admin = new pg.Client({ connectionString: withDatabase(url8, 'postgres') });
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name8)} WITH (FORCE)`);
      await admin.end();
    }
  }, 60_000);

  it.each([0, 2])('CA-8: aplicar a migração do dono de recados e projetos com %i contas não perde nem muda linha e o migrate diff é vazio', async (contas) => {
    const name9 = `lista_tarefas_migracoes_mk_${contas}_${Date.now()}_test`;
    const url9 = withDatabase(testDatabaseUrl('test'), name9);
    await ensureDatabase(url9);
    try {
      const dir = join(apiDir, 'prisma', 'migrations');
      const migrations = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      const last = migrations.find((m) => m.endsWith('_mural_kanban_user'));
      expect(last, 'migração *_mural_kanban_user').toBeDefined();
      const before = migrations.slice(0, migrations.indexOf(last!));
      const old = new pg.Client({ connectionString: url9 });
      await old.connect();
      try {
        for (const m of before) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
        const board = (await old.query(`INSERT INTO "Board" ("name") VALUES ('Meu quadro') RETURNING "id"`)).rows[0] as { id: number };
        const lane = (await old.query(`INSERT INTO "Lane" ("boardId", "name", "position") VALUES ($1, 'A fazer', 0) RETURNING "id"`, [board.id])).rows[0] as { id: number };
        await old.query(`INSERT INTO "Card" ("laneId", "title", "position") VALUES ($1, 'Cartão', 0)`, [lane.id]);
        await old.query(`INSERT INTO "Note" ("text", "x", "y", "width", "height", "z", "position", "updatedAt") VALUES ('recado', 0, 0, 14, 14, 1, 0, '2026-01-01')`);
        await old.query(`INSERT INTO "Note" ("text", "x", "y", "width", "height", "z", "position", "updatedAt", "deletedAt") VALUES ('excluído', 0, 0, 14, 14, 2, 1, '2026-01-02', now())`);
        // A mais antiga é a de `createdAt` menor, não a de id menor.
        for (const [email, createdAt] of [['nova@exemplo.com', '2026-02-02'], ['antiga@exemplo.com', '2026-02-01']].slice(0, contas)) {
          await old.query(`INSERT INTO "User" ("nome", "email", "senhaHash", "createdAt", "gratisAte") VALUES ('A', $1, 'h', $2, now())`, [email, createdAt]);
        }
        const snapshot = async () => {
          const result: Record<string, Record<string, unknown>[]> = {};
          for (const table of ['Board', 'Lane', 'Card', 'Note']) {
            result[table] = (await old.query(`SELECT * FROM "${table}" ORDER BY "id"`)).rows as Record<string, unknown>[];
          }
          return result;
        };
        const before9 = await snapshot();
        await old.query(readFileSync(join(dir, last!, 'migration.sql'), 'utf8'));
        const oldest = contas === 0 ? null
          : ((await old.query(`SELECT "id" FROM "User" WHERE "email" = 'antiga@exemplo.com'`)).rows[0] as { id: number }).id;
        const comDono = (rows: Record<string, unknown>[]) => rows.map((row) => ({ ...row, userId: oldest }));
        expect(await snapshot()).toEqual({ ...before9, Board: comDono(before9.Board!), Note: comDono(before9.Note!) });
        for (const m of migrations.slice(migrations.indexOf(last!) + 1)) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
      } finally {
        await old.end();
      }
      const result = spawnSync('pnpm', [
        'exec', 'prisma', 'migrate', 'diff',
        '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
      ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url9 }, encoding: 'utf8' });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    } finally {
      assertTestDatabase(url9);
      const admin = new pg.Client({ connectionString: withDatabase(url9, 'postgres') });
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name9)} WITH (FORCE)`);
      await admin.end();
    }
  }, 60_000);

  it('CA-9: aplicar a migração da assinatura mantém as contas e os dados, com os campos novos vazios, e o migrate diff é vazio', async () => {
    const name10 = `lista_tarefas_migracoes_assinatura_${Date.now()}_test`;
    const url10 = withDatabase(testDatabaseUrl('test'), name10);
    await ensureDatabase(url10);
    try {
      const dir = join(apiDir, 'prisma', 'migrations');
      const migrations = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      const last = migrations.find((m) => m.endsWith('_assinatura'));
      expect(last, 'migração *_assinatura').toBeDefined();
      const before = migrations.slice(0, migrations.indexOf(last!));
      const old = new pg.Client({ connectionString: url10 });
      await old.connect();
      try {
        for (const m of before) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
        const ids: number[] = [];
        for (const [email, gratisAte] of [['ana@exemplo.com', '2026-01-31T12:00:00Z'], ['bia@exemplo.com', '2027-05-05T00:00:00Z']]) {
          const user = await old.query(`INSERT INTO "User" ("nome", "email", "senhaHash", "gratisAte") VALUES ('A', $1, 'h', $2) RETURNING "id"`, [email, gratisAte]);
          ids.push((user.rows[0] as { id: number }).id);
        }
        await old.query(`INSERT INTO "Session" ("tokenHash", "userId", "expiresAt", "lastUsedAt") VALUES ($1, $2, now(), now())`, ['a'.repeat(64), ids[0]]);
        await old.query(`INSERT INTO "Todo" ("title", "plannedDate", "userId") VALUES ('antiga', '2026-01-01', $1)`, [ids[0]]);
        const tables = async () => (await old.query(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`)).rows
          .map((row: { table_name: string }) => row.table_name);
        const rows = async (table: string) => (await old.query(`SELECT * FROM "${table}" ORDER BY "id"`)).rows as Record<string, unknown>[];
        const tablesBefore = await tables();
        const users = await rows('User');
        const sessions = await rows('Session');
        const todos = await rows('Todo');

        await old.query(readFileSync(join(dir, last!, 'migration.sql'), 'utf8'));

        expect(await rows('User')).toEqual(users.map((user) => ({
          ...user,
          stripeCustomerId: null, assinaturaId: null, assinaturaStatus: null, assinaturaAte: null,
          assinaturaCancelada: false, isento: false,
        })));
        expect(await rows('Session')).toEqual(sessions);
        expect(await rows('Todo')).toEqual(todos);
        expect((await tables()).filter((t: string) => !tablesBefore.includes(t))).toEqual(['StripeEvent']);
        // O cliente Stripe é de uma conta só.
        await old.query(`UPDATE "User" SET "stripeCustomerId" = 'cus_1' WHERE "id" = $1`, [ids[0]]);
        await expect(old.query(`UPDATE "User" SET "stripeCustomerId" = 'cus_1' WHERE "id" = $1`, [ids[1]])).rejects.toThrow();
        for (const m of migrations.slice(migrations.indexOf(last!) + 1)) await old.query(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));
      } finally {
        await old.end();
      }
      const result = spawnSync('pnpm', [
        'exec', 'prisma', 'migrate', 'diff',
        '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code',
      ], { cwd: apiDir, env: { ...process.env, DATABASE_URL: url10 }, encoding: 'utf8' });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
    } finally {
      assertTestDatabase(url10);
      const admin = new pg.Client({ connectionString: withDatabase(url10, 'postgres') });
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(name10)} WITH (FORCE)`);
      await admin.end();
    }
  }, 60_000);
});
