import { act, fireEvent, render as testingRender, screen, type RenderOptions } from '@testing-library/react';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type ReactElement, type ReactNode } from 'react';
import { CHAVE_DA_CONTA } from '@/domains/conta';
import { Providers } from './app/providers';

// Cada render recebe caches e filtro novos, como uma aplicação recém-aberta.
export function render(ui: ReactElement, options?: RenderOptions) {
  return testingRender(ui, { wrapper: Providers, ...options });
}

/** A conta em modo leitura (o período grátis acabou, sem assinatura), como o `eu` da API a devolve. */
export const CONTA_EM_LEITURA = {
  id: 1, nome: 'Ana Souza', email: 'ana@exemplo.com', gratisAte: '2026-12-01T15:00:00.000Z',
  situacao: 'leitura', assinaturaAte: null, isento: false,
};

/** Põe a conta no cache de `eu` antes de os filhos desenharem: quem só lê o cache (os controles) já nasce travado. */
function ContaNoCache({ conta, children }: { conta: object; children: ReactNode }) {
  const client = useQueryClient();
  useState(() => client.setQueryData(CHAVE_DA_CONTA, conta));
  return children;
}

/** Como `render`, com a conta em modo leitura já lida (ou a conta dada). */
export function renderEmLeitura(ui: ReactElement, conta: object = CONTA_EM_LEITURA) {
  const wrapper = ({ children }: { children: ReactNode }) => <Providers><ContaNoCache conta={conta}>{children}</ContaNoCache></Providers>;
  return testingRender(ui, { wrapper });
}

/**
 * Preparo para testes que contam ou sequenciam as chamadas de `fetch` da lista do dia:
 * a consulta da semana feita pela faixa de dias (from ≠ to) é respondida à parte, sem passar pelo mock.
 */
export function withoutWeekStrip(fetchMock: (url: string, init?: RequestInit) => Promise<Response>) {
  return (url: string, init?: RequestInit) => {
    const params = new URL(url, 'http://localhost').searchParams;
    const from = params.get('from');
    if (init?.method === undefined && from && from !== params.get('to')) return Promise.resolve(Response.json([]));
    return fetchMock(url, init);
  };
}

/** Muda o dia aberto pelo campo "Data planejada", que abre o dia escolhido. */
export function mudarDia(offset: number) {
  const campo = screen.getByLabelText('Data planejada') as HTMLInputElement;
  const [ano, mes, dia] = campo.value.split('-').map(Number);
  const data = new Date(ano, mes - 1, dia + offset);
  const valor = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  fireEvent.change(campo, { target: { value: valor } });
}

/** Abre o menu (se fechado) cujo botão tem esse nome: Filtros ou Mês e ano. */
function abrirMenu(nome: RegExp) {
  const botao = screen.getByRole('button', { name: nome });
  if (botao.getAttribute('aria-expanded') !== 'true') fireEvent.click(botao);
}

/** Status e importância ficam no menu Filtros: abre o menu e devolve o controle. */
export function botaoFiltro(nome: 'Todas' | 'Pendentes' | 'Concluídas') {
  abrirMenu(/^Filtros/);
  return screen.getByRole('button', { name: nome });
}

export function grupoFiltros() {
  abrirMenu(/^Filtros/);
  return screen.getByRole('group', { name: 'Filtrar tarefas' });
}

export function campoImportancia() {
  abrirMenu(/^Filtros/);
  return screen.getByLabelText('Filtrar importância');
}

/** Mês e ano ficam no menu do botão com o mês aberto ("Mês e ano: Dezembro 2026"). */
export function campoMes() {
  abrirMenu(/^Mês e ano/);
  return screen.getByLabelText('Mês');
}

export function campoAno() {
  abrirMenu(/^Mês e ano/);
  return screen.getByLabelText('Ano');
}

/** Abre o `Select` do shadcn pelo gatilho (um `combobox`) e escolhe a opção pelo texto. */
export async function escolher(gatilho: HTMLElement, opcao: string) {
  await act(async () => { fireEvent.click(gatilho); });
  const item = screen.getByRole('option', { name: opcao });
  await act(async () => {
    fireEvent.pointerDown(item, { pointerType: 'mouse' });
    fireEvent.click(item);
  });
}

/** Os textos das opções de um `Select`: abre, lê e fecha com Esc. */
export async function opcoesDe(gatilho: HTMLElement) {
  await act(async () => { fireEvent.click(gatilho); });
  const textos = screen.getAllByRole('option').map((opcao) => opcao.textContent);
  await act(async () => { fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' }); });
  return textos;
}
