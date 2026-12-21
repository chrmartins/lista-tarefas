import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const apiDir = fileURLToPath(new URL('..', import.meta.url));

const DEFAULTS = {
  test: { variable: 'TEST_DATABASE_URL', database: 'lista_tarefas_test', suffix: '_test' },
  e2e: { variable: 'E2E_DATABASE_URL', database: 'lista_tarefas_e2e', suffix: '_e2e' },
};

/** URL do banco de teste (`test` ou `e2e`): variável própria ou o padrão local. */
export function testDatabaseUrl(kind) {
  const config = DEFAULTS[kind];
  if (!config) throw new Error(`tipo de banco desconhecido: ${kind} (use test ou e2e)`);
  return (
    process.env[config.variable] ||
    `postgresql://postgres:postgres@localhost:${process.env.POSTGRES_PORT || 5432}/${config.database}`
  );
}

/** Recusa qualquer banco cujo nome não termine em `_test` ou `_e2e`. */
export function assertTestDatabase(url) {
  const name = decodeURIComponent(new URL(url).pathname.slice(1));
  if (!name.endsWith('_test') && !name.endsWith('_e2e')) {
    throw new Error(`banco "${name}" recusado: o nome precisa terminar em _test ou _e2e`);
  }
  return name;
}

/** Troca só o nome do banco de uma URL. */
export function withDatabase(url, name) {
  const parsed = new URL(url);
  parsed.pathname = `/${name}`;
  return parsed.toString();
}

export function quoteIdent(name) {
  return `"${name.replaceAll('"', '""')}"`;
}

/** Cria o banco se faltar, conectando em `postgres`. */
export async function ensureDatabase(url) {
  const name = assertTestDatabase(url);
  const admin = new pg.Client({ connectionString: withDatabase(url, 'postgres') });
  try {
    await admin.connect();
  } catch (cause) {
    throw new Error('banco de teste inacessível: rode `pnpm db:up`', { cause });
  }
  try {
    const found = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (found.rowCount === 0) await admin.query(`CREATE DATABASE ${quoteIdent(name)}`);
  } finally {
    await admin.end();
  }
}

/** Aplica as migrações (`prisma migrate deploy`) no banco indicado. */
export function migrateDeploy(url) {
  const result = spawnSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    cwd: apiDir,
    env: { ...process.env, DATABASE_URL: url },
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(`prisma migrate deploy falhou:\n${result.stdout}\n${result.stderr}`);
  }
}

export async function truncateTodos(url) {
  assertTestDatabase(url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('TRUNCATE "Todo" RESTART IDENTITY');
  } finally {
    await client.end();
  }
}

/** Esvazia as tabelas do Kanban e volta os ids para 1. */
export async function truncateKanban(url) {
  assertTestDatabase(url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('TRUNCATE "Card", "Lane", "Board" RESTART IDENTITY');
  } finally {
    await client.end();
  }
}

/** Esvazia os recados do mural e volta o id para 1. */
export async function truncateNotes(url) {
  assertTestDatabase(url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('TRUNCATE "Note" RESTART IDENTITY');
  } finally {
    await client.end();
  }
}

/** Esvazia contas e sessões e volta os ids para 1. */
export async function truncateContas(url) {
  assertTestDatabase(url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    // CASCADE: as tarefas apontam para a conta.
    await client.query('TRUNCATE "StripeEvent", "Session", "User" RESTART IDENTITY CASCADE');
  } finally {
    await client.end();
  }
}

/**
 * Vence o período grátis da conta com esse e-mail (e-mail único, sem assinatura): ela passa a `leitura`.
 * Escreve só nos bancos de teste (`_test` ou `_e2e`); não há rota na API que faça isso.
 */
export async function vencerGratis(url, email) {
  assertTestDatabase(url);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const resultado = await client.query(`UPDATE "User" SET "gratisAte" = now() - interval '1 day' WHERE email = $1`, [email]);
    if (resultado.rowCount !== 1) throw new Error(`conta ${email} não encontrada`);
  } finally {
    await client.end();
  }
}

/** Prepara o banco: cria, migra e, no `e2e`, esvazia as tabelas. */
export async function prepareTestDatabase(kind) {
  const url = testDatabaseUrl(kind);
  await ensureDatabase(url);
  migrateDeploy(url);
  if (kind === 'e2e') {
    await truncateTodos(url);
    await truncateKanban(url);
    await truncateNotes(url);
    await truncateContas(url);
  }
  return url;
}
