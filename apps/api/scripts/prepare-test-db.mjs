// Uso: pnpm db:test:prepare <test|e2e>
import { prepareTestDatabase } from './test-db.mjs';

const kind = process.argv[2];
if (kind !== 'test' && kind !== 'e2e') {
  console.error('uso: db:test:prepare <test|e2e>');
  process.exit(1);
}
try {
  await prepareTestDatabase(kind);
  console.log(`banco de teste "${kind}" pronto`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
