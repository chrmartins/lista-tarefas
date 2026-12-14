import { render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Dialog } from './dialog';

afterEach(() => {
  document.body.style.overflow = '';
});

const montar = (variant?: 'fullscreen') => render(
  <Dialog labelledBy="t" onRequestClose={() => {}} variant={variant}>
    <h2 id="t">Título</h2>
  </Dialog>,
);

it('CA-13: sem a variante o diálogo mantém a classe de sempre e a página continua rolável', () => {
  document.body.style.overflow = 'auto';
  montar();
  const dialogo = screen.getByRole('dialog');
  expect(dialogo).toHaveClass('ui-dialog');
  expect(dialogo).not.toHaveClass('ui-dialog-fullscreen');
  expect(document.body.style.overflow).toBe('auto');
});

it('CA-5: a variante cheia trava a rolagem da página e, ao desmontar, devolve o valor anterior', () => {
  document.body.style.overflow = 'auto';
  const { unmount } = montar('fullscreen');
  expect(screen.getByRole('dialog')).toHaveClass('ui-dialog-fullscreen');
  expect(document.body.style.overflow).toBe('hidden');
  unmount();
  expect(document.body.style.overflow).toBe('auto');
});
