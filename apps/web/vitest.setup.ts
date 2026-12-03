import '@testing-library/jest-dom/vitest';
import { notifyManager } from '@tanstack/react-query';

// Evita que o timer interno de notificação do Query dependa dos relógios falsos
// usados para verificar precisamente as esperas de retry da aplicação.
notifyManager.setScheduler(queueMicrotask);
