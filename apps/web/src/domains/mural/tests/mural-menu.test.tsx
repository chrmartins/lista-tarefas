import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { MuralBoard } from '..';
import { nota, recado, servidorDoMural } from './mural-api';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('CA-7: o ⋯ "Ações do recado" vem logo depois do texto, abre o painel com "Mudar cor" e "Excluir" na ordem do Tab, e Esc fecha com o foco de volta no ⋯', async () => {
  servidorDoMural([nota(1, 'Ligar', 'rosa'), nota(2, 'Outro')]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  const artigo = recado('Ligar');
  // Ordem do Tab dentro do recado: o texto e depois o ⋯.
  expect(within(artigo).getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Ligar', 'Ações do recado']);

  const mais = within(artigo).getByRole('button', { name: 'Ações do recado' });
  mais.focus();
  fireEvent.click(mais);
  expect(mais).toHaveAttribute('aria-expanded', 'true');
  const painel = document.getElementById(mais.getAttribute('aria-controls')!)!;
  expect(artigo).toContainElement(painel);
  expect(within(painel).getByText('Mudar cor')).toBeInTheDocument();
  // O painel vem logo depois do ⋯ no HTML: o Tab entra nele na ordem visual, cores e depois Excluir.
  expect(mais.nextElementSibling).toBe(painel);
  const focaveis = within(painel).getAllByRole('button');
  expect(focaveis.map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Mover para frente', 'Pequeno', 'Médio', 'Grande', 'Cor Amarelo', 'Cor Rosa', 'Cor Menta', 'Cor Céu', 'Cor Pêssego', 'Excluir']);
  expect(focaveis.every((b) => !b.hasAttribute('tabindex') && !b.hasAttribute('disabled'))).toBe(true);
  expect(within(painel).getByRole('group', { name: 'Mudar cor' })).toBeInTheDocument();
  // Com o menu aberto, o recado sobe por cima dos outros.
  expect(Number(artigo.style.zIndex)).toBeGreaterThan(Number(recado('Outro').style.zIndex));

  focaveis[2]!.focus();
  fireEvent.keyDown(focaveis[2]!, { key: 'Escape' });
  expect(mais).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByText('Mudar cor')).not.toBeInTheDocument();
  expect(mais).toHaveFocus();
  expect(artigo.style.zIndex).toBe('1');
});

it('CA-7: o recado ainda sem id do servidor (em envio) não tem ⋯', async () => {
  servidorDoMural([], () => new Promise<Response>(() => {}));
  render(<MuralBoard />);
  await screen.findByText('Nenhum recado ainda');
  fireEvent.click(screen.getByRole('button', { name: 'Novo recado' }));
  const campo = await screen.findByRole('textbox', { name: 'Texto do recado' });
  fireEvent.change(campo, { target: { value: 'Em envio' } });
  fireEvent.keyDown(campo, { key: 'Escape' });
  const artigo = await screen.findByRole('article', { name: 'Em envio' });
  expect(within(artigo).queryByRole('button', { name: 'Ações do recado' })).not.toBeInTheDocument();
});
