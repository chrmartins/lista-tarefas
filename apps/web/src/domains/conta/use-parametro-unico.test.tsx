import { StrictMode } from 'react';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useParametroUnico } from './use-parametro-unico';

afterEach(() => window.history.replaceState(null, '', '/'));

function Mostra({ nome }: { nome: string }) {
  const valor = useParametroUnico(nome);
  return <output>{String(valor)}</output>;
}

describe('useParametroUnico', () => {
  it('CA-6: lê o parâmetro, tira do endereço e preserva os outros', () => {
    window.history.replaceState(null, '', '/redefinir-senha?token=abc&volta=%2Fmural#topo');
    const { container } = render(<Mostra nome="token" />);
    expect(container.querySelector('output')).toHaveTextContent('abc');
    expect(window.location.pathname + window.location.search + window.location.hash).toBe('/redefinir-senha?volta=%2Fmural#topo');
  });

  it('CA-6: no modo estrito (efeito rodado duas vezes) o valor lido continua valendo', () => {
    window.history.replaceState(null, '', '/redefinir-senha?token=abc');
    const { container } = render(<StrictMode><Mostra nome="token" /></StrictMode>);
    expect(container.querySelector('output')).toHaveTextContent('abc');
    expect(window.location.search).toBe('');
  });

  it('CA-5: sem o parâmetro o valor é null', () => {
    window.history.replaceState(null, '', '/redefinir-senha');
    const { container } = render(<Mostra nome="token" />);
    expect(container.querySelector('output')).toHaveTextContent('null');
  });
});
