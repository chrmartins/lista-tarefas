/**
 * Navega com carga completa da página: entrar ou sair troca a sessão, e nenhum cache em memória
 * (consultas, filtros) pode sobrar da anterior.
 */
export function navegar(destino: string) {
  window.location.assign(destino);
}

/** Como `navegar`, mas a página atual sai do histórico: "voltar" não a traz de novo. */
export function substituir(destino: string) {
  window.location.replace(destino);
}

/** Carrega a página atual de novo, do servidor. */
export function recarregar() {
  window.location.reload();
}
