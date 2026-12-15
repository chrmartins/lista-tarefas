import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { MuralBoard } from '..';
import { nota, recado, servidorDoMural, textoDo } from './mural-api';
import { alca, caixa, descer, mais, mover, muralDe800px, soltar, telaDeMouse } from './gestos-api';

beforeEach(() => {
  telaDeMouse();
  muralDe800px();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const recusas: Array<[string, () => Promise<Response>, string]> = [
  ['400', () => Promise.resolve(Response.json({ message: 'x deve ser um número de 0 a 100' }, { status: 400 })), 'x deve ser um número de 0 a 100'],
  ['500', () => Promise.resolve(new Response('{}', { status: 500 })), 'Tente novamente.'],
  ['rede', () => Promise.reject(new TypeError('Failed to fetch')), 'Tente novamente.'],
];

/** Cada gesto: o que fazer, o alerta e o que ele mudou (para conferir que voltou). */
const gestos: Array<[string, () => void, string, Partial<ReturnType<typeof caixa>>]> = [
  ['arrastar', () => {
    descer(textoDo('Ligar'), 100, 100);
    mover(110, 100);
    mover(260, 180);
    soltar(260, 180);
  }, 'Não foi possível mover o recado “Ligar”.', { x: '12rem', y: '7rem' }],
  ['redimensionar pela alça', () => {
    descer(alca('Ligar'), 200, 200);
    mover(264, 248);
    soltar(264, 248);
  }, 'Não foi possível mudar o tamanho do recado “Ligar”.', { w: '18rem', h: '17rem' }],
  ['mover para frente', () => {
    fireEvent.click(mais('Ligar'));
    fireEvent.click(within(recado('Ligar')).getByRole('button', { name: 'Mover para frente' }));
  }, 'Não foi possível trazer para a frente o recado “Ligar”.', {}],
];

for (const [nome, fazer, base, mudou] of gestos) {
  it.each(recusas)(`CA-8: ${nome} recusado por %s volta posição, tamanho e camada de antes e mostra o alerta citando o recado`, async (_, recusa, mensagem) => {
    let responder!: () => void;
    const segura = new Promise<void>((resolve) => { responder = resolve; });
    servidorDoMural([nota(1, 'Ligar'), nota(2, 'Outro')], (escrita) => (escrita.method === 'PATCH' ? segura.then(recusa) : undefined));
    render(<MuralBoard />);
    await screen.findByRole('article', { name: 'Ligar' });
    const antes = caixa('Ligar');
    fazer();
    // Enquanto o servidor não responde, a mudança aparece (otimista) e o recado fica por cima.
    await waitFor(() => expect(caixa('Ligar')).toMatchObject({ ...mudou }));
    await waitFor(() => expect(Number(caixa('Ligar').z)).toBeGreaterThan(Number(caixa('Outro').z)));
    responder();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(base);
    expect(alerta).toHaveTextContent(mensagem);
    await waitFor(() => expect(caixa('Ligar')).toEqual(antes));
  });
}
