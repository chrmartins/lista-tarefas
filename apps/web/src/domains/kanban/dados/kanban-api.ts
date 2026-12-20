import type { CreateCardInput, KanbanBoard, KanbanCard, KanbanCardSummary, KanbanLane, KanbanProject, UpdateCardInput } from '@lista-tarefas/contracts';
import { apiFetch } from '@/lib/api-fetch';

export const KANBAN_URL = '/api/kanban';
export const LOAD_ERROR = 'Não foi possível carregar o quadro.';
export const PROJECTS_LOAD_ERROR = 'Não foi possível carregar os projetos.';
export const CREATE_LANE_ERROR = 'Não foi possível criar a raia. Tente novamente.';

/** A recusa do servidor (4xx) com o texto dele; o resto (rede, 5xx) usa a mensagem genérica. */
export class RejectedError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

function isCard(value: unknown): value is KanbanCard {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'number'
    && 'title' in value && typeof value.title === 'string'
    && (!('description' in value) || typeof value.description === 'string');
}

function isLane(value: unknown): value is KanbanLane {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'number'
    && 'name' in value && typeof value.name === 'string'
    && 'cards' in value && Array.isArray(value.cards) && value.cards.every(isCard);
}

/** O servidor não conhece o projeto (404): a tela mostra "Projeto não encontrado" em vez do erro de carga. */
export class ProjectNotFoundError extends Error {}

export async function fetchBoard(boardId: number, signal: AbortSignal): Promise<KanbanBoard> {
  const response = await apiFetch(`${KANBAN_URL}/boards/${boardId}`, { signal, cache: 'no-store' });
  if (response.status === 404) throw new ProjectNotFoundError(LOAD_ERROR);
  if (!response.ok) throw new Error(LOAD_ERROR);
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null || !('lanes' in body) || !Array.isArray(body.lanes) || !body.lanes.every(isLane)) {
    throw new Error(LOAD_ERROR);
  }
  return { lanes: body.lanes };
}

function isProject(value: unknown): value is KanbanProject {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'number'
    && 'name' in value && typeof value.name === 'string'
    && 'cardCount' in value && typeof value.cardCount === 'number';
}

/** Os projetos na ordem de criação, com a contagem de cartões de cada um. */
export async function fetchProjects(signal: AbortSignal): Promise<KanbanProject[]> {
  const response = await apiFetch(`${KANBAN_URL}/boards`, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(PROJECTS_LOAD_ERROR);
  const body: unknown = await response.json();
  if (!Array.isArray(body) || !body.every(isProject)) throw new Error(PROJECTS_LOAD_ERROR);
  return body;
}

async function readMessage(response: Response, fallback: string): Promise<string> {
  if (response.status < 400 || response.status >= 500) return fallback;
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim();
    }
  } catch {
    // corpo ausente ou que não é JSON
  }
  return fallback;
}

/** 4xx vira `RejectedError` com o texto do servidor; o resto (5xx), um erro com a mensagem genérica. */
async function failure(response: Response, fallback: string): Promise<Error> {
  const message = await readMessage(response, fallback);
  return response.status < 500 ? new RejectedError(message, response.status) : new Error(message);
}

/** Cria a raia no fim do quadro e devolve a que o servidor guardou. */
export async function postLane(boardId: number, name: string): Promise<{ id: number; name: string }> {
  const response = await apiFetch(`${KANBAN_URL}/boards/${boardId}/lanes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) {
    throw await failure(response, CREATE_LANE_ERROR);
  }
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null || !('id' in body) || typeof body.id !== 'number' || !('name' in body) || typeof body.name !== 'string') {
    throw new Error(CREATE_LANE_ERROR);
  }
  return { id: body.id, name: body.name };
}

const CARD_ERROR = 'Não foi possível salvar o cartão.';

function isSummary(value: unknown): value is KanbanCardSummary {
  return isCard({ createdAt: '', ...(value as object) }) && typeof (value as { laneId?: unknown }).laneId === 'number';
}

async function sendCard(url: string, method: 'POST' | 'PATCH', input: CreateCardInput | UpdateCardInput): Promise<KanbanCardSummary> {
  const response = await apiFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  if (!response.ok) throw await failure(response, CARD_ERROR);
  const body: unknown = await response.json();
  if (!isSummary(body)) throw new Error(CARD_ERROR);
  return body;
}

/** Cria o cartão no fim da raia e devolve o que o servidor guardou. */
export function postCard(laneId: number, input: CreateCardInput): Promise<KanbanCardSummary> {
  return sendCard(`${KANBAN_URL}/lanes/${laneId}/cards`, 'POST', input);
}

/** Muda título e/ou descrição (descrição vazia apaga). */
export function patchCard(id: number, input: UpdateCardInput): Promise<KanbanCardSummary> {
  return sendCard(`${KANBAN_URL}/cards/${id}`, 'PATCH', input);
}

export async function removeCard(id: number): Promise<void> {
  const response = await apiFetch(`${KANBAN_URL}/cards/${id}`, { method: 'DELETE' });
  if (!response.ok) throw await failure(response, CARD_ERROR);
}

/** Move o cartão para a posição (índice depois de tirá-lo do lugar de antes) da raia. */
export async function postMove(id: number, laneId: number, position: number): Promise<void> {
  const response = await apiFetch(`${KANBAN_URL}/cards/${id}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ laneId, position }),
  });
  if (!response.ok) throw await failure(response, CARD_ERROR);
}

const LANE_ERROR = 'Não foi possível salvar a raia.';

/** Renomeia a raia (o servidor apara e valida o nome). */
export async function patchLane(id: number, name: string): Promise<void> {
  const response = await apiFetch(`${KANBAN_URL}/lanes/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) throw await failure(response, LANE_ERROR);
}

/** Põe a raia na posição (índice final) do quadro. */
export async function postMoveLane(id: number, position: number): Promise<void> {
  const response = await apiFetch(`${KANBAN_URL}/lanes/${id}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ position }),
  });
  if (!response.ok) throw await failure(response, LANE_ERROR);
}

/** Apaga a raia; com cartões, `moveCardsTo` diz para onde eles vão (o servidor recusa sem isso). */
export async function removeLane(id: number, moveCardsTo?: number): Promise<void> {
  const query = moveCardsTo === undefined ? '' : `?moveCardsTo=${moveCardsTo}`;
  const response = await apiFetch(`${KANBAN_URL}/lanes/${id}${query}`, { method: 'DELETE' });
  if (!response.ok) throw await failure(response, LANE_ERROR);
}

export const CREATE_PROJECT_ERROR = 'Não foi possível criar o projeto. Tente novamente.';
export const RENAME_PROJECT_ERROR = 'Não foi possível renomear o projeto. Tente novamente.';
export const DELETE_PROJECT_ERROR = 'Não foi possível excluir o projeto. Tente novamente.';

async function sendProject(url: string, method: 'POST' | 'PATCH', name: string, fallback: string): Promise<KanbanProject> {
  const response = await apiFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
  if (!response.ok) throw await failure(response, fallback);
  const body: unknown = await response.json();
  if (!isProject(body)) throw new Error(fallback);
  return body;
}

/** Cria o projeto (o servidor guarda as raias A fazer, Fazendo e Feito) e devolve o que ele guardou. */
export function postProject(name: string): Promise<KanbanProject> {
  return sendProject(`${KANBAN_URL}/boards`, 'POST', name, CREATE_PROJECT_ERROR);
}

/** Renomeia o projeto (o servidor apara e recusa nome vazio ou repetido). */
export function patchProject(id: number, name: string): Promise<KanbanProject> {
  return sendProject(`${KANBAN_URL}/boards/${id}`, 'PATCH', name, RENAME_PROJECT_ERROR);
}

/** Exclui o projeto com as raias e os cartões. */
export async function removeProject(id: number): Promise<void> {
  const response = await apiFetch(`${KANBAN_URL}/boards/${id}`, { method: 'DELETE' });
  if (!response.ok) throw await failure(response, DELETE_PROJECT_ERROR);
}
