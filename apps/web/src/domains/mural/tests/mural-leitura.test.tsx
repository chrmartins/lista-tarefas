import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PAYMENT_REQUIRED_MESSAGE } from '@lista-tarefas/contracts';
import { render, renderEmLeitura } from '@/test-utils';
import { MuralBoard } from '..';
import { caixa, descer, esvaziar, mover, muralDe800px, soltar, telaDeMouse } from './gestos-api';
import { nota, novoRecado, recado, servidorDoMural, textoDo } from './mural-api';

const TEXTO_LONGO = 'Combinar a reforma da cozinha com o Paulo: azulejo, bancada, pontos de luz e a data da obra, tudo antes do fim do mês.';
const aoRecusar = () => Promise.resolve(Response.json({ statusCode: 402, message: PAYMENT_REQUIRED_MESSAGE }, { status: 402 }));

beforeEach(() => {
  telaDeMouse();
  muralDe800px();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('CA-3: em leitura "Novo recado" fica desabilitado e o recado não tem ⋯ nem alça', async () => {
  servidorDoMural([nota(1, 'Ligar'), nota(2, 'Outro')]);
  renderEmLeitura(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });

  expect(novoRecado()).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Ações do recado' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Redimensionar recado' })).not.toBeInTheDocument();
});

it('CA-3: em leitura arrastar o recado com o mouse não o move nem faz pedido', async () => {
  const api = servidorDoMural([nota(1, 'Ligar'), nota(2, 'Outro')]);
  renderEmLeitura(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });

  descer(textoDo('Ligar'), 100, 100);
  mover(110, 100);
  mover(132, 116);
  soltar(132, 116);
  await esvaziar();
  expect(recado('Ligar')).not.toHaveAttribute('data-dragging');
  expect(caixa('Ligar')).toMatchObject({ x: '2rem', y: '2rem' });
  expect(api.writes).toEqual([]);
});

it('CA-3: em leitura clicar no recado mostra o texto inteiro só para leitura, sem campo nem barra de edição', async () => {
  const api = servidorDoMural([nota(1, TEXTO_LONGO)]);
  renderEmLeitura(<MuralBoard />);
  fireEvent.click(await screen.findByRole('button', { name: TEXTO_LONGO }));

  const leitura = screen.getByRole('dialog', { name: 'Recado' });
  expect(within(leitura).getByText(TEXTO_LONGO)).toBeInTheDocument();
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(screen.queryByRole('toolbar', { name: 'Edição do recado' })).not.toBeInTheDocument();
  fireEvent.click(within(leitura).getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByRole('dialog', { name: 'Recado' })).not.toBeInTheDocument();
  expect(api.writes).toEqual([]);
});

it('CA-3: fora do modo leitura o recado abre a edição e tem ⋯ e alça', async () => {
  servidorDoMural([nota(1, 'Ligar')]);
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });

  expect(novoRecado()).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Ações do recado' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Redimensionar recado' })).toBeInTheDocument();
  fireEvent.click(textoDo('Ligar'));
  expect(screen.getByRole('textbox', { name: 'Texto do recado' })).toBeInTheDocument();
});

it('CA-5: o 402 ao criar um recado desfaz a mudança e o alerta traz "Assine para voltar a editar"', async () => {
  const api = servidorDoMural([], (escrita) => (escrita.method === 'GET' ? undefined : aoRecusar()));
  render(<MuralBoard />);
  await screen.findByRole('region', { name: 'Mural' });
  fireEvent.click(novoRecado());
  fireEvent.keyDown(await screen.findByRole('textbox', { name: 'Texto do recado' }), { key: 'Escape' });

  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(PAYMENT_REQUIRED_MESSAGE));
  expect(screen.getByRole('alert')).not.toHaveTextContent('Tente novamente');
  expect(api.writes.length).toBe(1);
  expect(screen.queryAllByRole('article')).toHaveLength(0);
});

it('CA-5: o 402 ao salvar o texto de um recado desfaz a mudança e mostra a mensagem do servidor', async () => {
  const api = servidorDoMural([nota(1, 'Ligar')], (escrita) => (escrita.method === 'GET' ? undefined : aoRecusar()));
  render(<MuralBoard />);
  await screen.findByRole('article', { name: 'Ligar' });
  fireEvent.click(textoDo('Ligar'));
  const texto = await screen.findByRole('textbox', { name: 'Texto do recado' });
  fireEvent.change(texto, { target: { value: 'Ligar já' } });
  fireEvent.keyDown(texto, { key: 'Escape' });

  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(PAYMENT_REQUIRED_MESSAGE));
  expect(screen.getByRole('alert')).not.toHaveTextContent('Tente novamente');
  expect(api.writes.length).toBe(1);
  expect(screen.getByRole('article', { name: 'Ligar' })).toBeInTheDocument();
});
