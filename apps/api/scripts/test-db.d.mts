export function testDatabaseUrl(kind: 'test' | 'e2e'): string;
export function assertTestDatabase(url: string): string;
export function withDatabase(url: string, name: string): string;
export function quoteIdent(name: string): string;
export function ensureDatabase(url: string): Promise<void>;
export function migrateDeploy(url: string): void;
export function truncateTodos(url: string): Promise<void>;
export function truncateKanban(url: string): Promise<void>;
export function prepareTestDatabase(kind: 'test' | 'e2e'): Promise<string>;
