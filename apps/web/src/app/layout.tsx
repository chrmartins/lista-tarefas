import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { InlineScript } from '@/components/inline-script';
import { THEME_SCRIPT } from '@/lib/theme';
import { AppShell } from './app-shell';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  title: 'Lista de tarefas',
};

// Tela inteira no celular (o conteúdo se afasta do entalhe com env(safe-area-inset-*))
// e barra do navegador na cor do fundo de cada tema. Sem travar o zoom: os campos já usam 16 px no toque.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e2dde7' },
    { media: '(prefers-color-scheme: dark)', color: '#17151c' },
  ],
  colorScheme: 'dark light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // O servidor manda o escuro (padrão); o script troca o `data-theme` antes da pintura, por isso o aviso de hidratação é suprimido.
    <html lang="pt-BR" className={inter.variable} data-theme="dark" suppressHydrationWarning>
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      {/* Extensões do navegador (ex.: ColorZilla, `cz-shortcut-listen`) põem atributos no <body> antes do React: só os atributos dele ficam sem aviso. */}
      <body suppressHydrationWarning><Providers><AppShell>{children}</AppShell></Providers></body>
    </html>
  );
}
