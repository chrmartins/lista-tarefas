#!/usr/bin/env node
// Um comando para desenvolver: prepara o .env, sobe o banco, aplica as migrações
// e roda a aplicação (API, web e contratos). Uso: pnpm dev
import { execSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';

const run = (cmd) => execSync(cmd, { stdio: 'inherit' });
// Testa em todas as interfaces: o Docker publica portas em 0.0.0.0 e ::, e um teste só
// em 127.0.0.1 diria que a porta está livre quando outro container já a usa.
const livreEm = (porta, host) => new Promise((resolve) => {
  const s = net.createServer().once('error', () => resolve(false)).once('listening', () => s.close(() => resolve(true)));
  s.listen(porta, host);
});
const portaLivre = async (porta) => (await livreEm(porta, '0.0.0.0')) && (await livreEm(porta, '::'));

// 1. .env: criado a partir do exemplo na primeira vez. Se a 5432 estiver ocupada
//    (outro Postgres na máquina), usa a primeira porta livre a partir da 5433.
if (!existsSync('.env')) {
  let porta = 5432;
  while (!(await portaLivre(porta))) porta++;
  const exemplo = readFileSync('.env.example', 'utf8')
    .replace(/^POSTGRES_PORT=.*$/m, `POSTGRES_PORT=${porta}`)
    .replace(/localhost:5432\//g, `localhost:${porta}/`);
  writeFileSync('.env', exemplo);
  console.log(`\n.env criado a partir do .env.example (banco na porta ${porta}).\n`);
}

// 2. Docker no ar?
try {
  execSync('docker info', { stdio: 'ignore' });
} catch {
  console.error('\nO Docker não está rodando. Abra o Docker Desktop e rode `pnpm dev` de novo.\n');
  process.exit(1);
}

// 3. Banco e migrações. 4. Aplicação.
run('docker compose up -d --wait');
run('pnpm --filter @lista-tarefas/api exec prisma migrate deploy');
const app = spawn('pnpm', ['run', 'dev:app'], { stdio: 'inherit' });
app.on('exit', (code) => process.exit(code ?? 0));
for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => app.kill(sinal));
