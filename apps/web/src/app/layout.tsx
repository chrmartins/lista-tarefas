import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { AppShell } from './app-shell';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  title: 'Lista de tarefas',
};

// Tela inteira no celular (o conteúdo se afasta do entalhe com env(safe-area-inset-*))
// e barra do navegador na cor do fundo. Sem travar o zoom: os campos já usam 16 px no toque.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#161616',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body><Providers><AppShell>{children}</AppShell></Providers></body>
    </html>
  );
}
