/** O estado vazio avisa a lista da barra lateral (que mora fora da página) para abrir o campo de novo projeto. */
export const NEW_PROJECT_EVENT = 'kanban:novo-projeto';

export function pedirNovoProjeto(): void {
  window.dispatchEvent(new Event(NEW_PROJECT_EVENT));
}
