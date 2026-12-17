import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
import { notifyManager } from '@tanstack/react-query';

// Evita que o timer interno de notificação do Query dependa dos relógios falsos
// usados para verificar precisamente as esperas de retry da aplicação.
notifyManager.setScheduler(queueMicrotask);

// O jsdom não implementa `showModal`/`close` do <dialog>: o mínimo para os testes de componente
// (abre e fecha pelo atributo `open`; foco preso e fundo inerte só o navegador real prova).
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

// O roteador do App Router só existe dentro do Next: sem isto `useRouter()` lança nos testes de componente.
// Teste que confere a navegação mocka `next/navigation` por conta própria (`vi.mock` no arquivo vale mais).
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/kanban',
}));
