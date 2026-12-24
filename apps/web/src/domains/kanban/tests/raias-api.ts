import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect } from 'vitest';
import { card, mockApi, quadro, raia } from './cartoes-api';

type Quadro = ReturnType<typeof quadro>;
type Extra = (method: string, url: string, body: Record<string, unknown>) => Promise<Response> | undefined;

/** O quadro de três raias com 3 cartões em "A fazer" (Primeiro, Segundo, Terceiro) e um em "Fazendo". */
export function quadroDeRaias(): Quadro {
  return {
    lanes: [
      { id: 1, name: 'A fazer', cards: [card(1, 'Primeiro'), card(2, 'Segundo'), card(3, 'Terceiro')] },
      { id: 2, name: 'Fazendo', cards: [card(4, 'Quarto')] },
      { id: 3, name: 'Feito', cards: [] },
    ],
  };
}

/** Um servidor de raias: renomear, mover e apagar mudam o `board` como a API; o `extra` responde antes. */
export function servidorDeRaias(board: Quadro, extra?: Extra) {
  return mockApi(board, (method, url, body) => {
    const custom = extra?.(method, url, body);
    if (custom) return custom;
    const match = /\/lanes\/(\d+)(\/move)?(?:\?moveCardsTo=(\d+))?$/.exec(url);
    if (!match) return undefined;
    const id = Number(match[1]);
    const lane = board.lanes.find((found) => found.id === id)!;
    if (method === 'PATCH') {
      lane.name = body.name as string;
      return Promise.resolve(Response.json({ id, name: lane.name }));
    }
    if (method === 'POST' && match[2]) {
      board.lanes = board.lanes.filter((found) => found.id !== id);
      board.lanes.splice(body.position as number, 0, lane);
      return Promise.resolve(Response.json(board));
    }
    if (method === 'DELETE') {
      if (match[3]) board.lanes.find((found) => found.id === Number(match[3]))!.cards.push(...lane.cards);
      board.lanes = board.lanes.filter((found) => found.id !== id);
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    return undefined;
  });
}

export const nomesDasRaias = () => screen.getAllByRole('region').map((regiao) => regiao.querySelector('h3')?.textContent);
export const menuDaRaia = (nome: string) => within(raia(nome)).getByRole('button', { name: 'Ações da raia' });
export const itemDoMenu = (nome: string) => screen.getByRole('menuitem', { name: nome });

/** Espera o quadro, abre o menu da raia e escolhe o item. */
export async function escolher(nomeDaRaia: string, item: string) {
  await screen.findByRole('region', { name: nomeDaRaia });
  fireEvent.click(menuDaRaia(nomeDaRaia));
  fireEvent.click(itemDoMenu(item));
}

/** Espera até a lista de nomes das raias ficar assim. */
export const esperarRaias = (nomes: string[]) => waitFor(() => expect(nomesDasRaias()).toEqual(nomes));
