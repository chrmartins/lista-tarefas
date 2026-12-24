/** Para onde vai quem entra sem destino, ou com um destino que não é do app. */
export const DESTINO_PADRAO = '/tarefas';

/** As telas de quem ainda não entrou: nunca são destino de volta. */
export const TELAS_DE_CONTA = ['/entrar', '/cadastro', '/esqueci-senha', '/redefinir-senha'];

// Barra invertida vira `/` no navegador, e tabulação e quebra de linha somem da URL: `/\host` e `/<tab>/host` sairiam do app.
const PERIGOSO = /[\\\p{Cc}]/u;

/** O `?volta=` só vale se for um caminho interno; o resto vira a página inicial. */
export function destinoSeguro(volta: string | null | undefined): string {
  if (!volta || !volta.startsWith('/') || volta.startsWith('//') || PERIGOSO.test(volta)) return DESTINO_PADRAO;
  // O caminho resolvido (sem `..` nem barra no fim) é o que decide se é uma tela de conta.
  const caminho = new URL(volta, 'http://app.invalid').pathname.replace(/\/+$/, '');
  return TELAS_DE_CONTA.includes(caminho) ? DESTINO_PADRAO : volta;
}

/** O link entre entrar e cadastro, sem perder a página pedida. */
export function comVolta(tela: string, volta: string | null): string {
  return volta && destinoSeguro(volta) === volta ? `${tela}?volta=${encodeURIComponent(volta)}` : tela;
}
