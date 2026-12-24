import type { Metadata } from 'next';
import { EsqueciSenhaForm } from '@/domains/conta';

export const metadata: Metadata = {
  title: 'Esqueci minha senha · Fluxo',
};

export default function EsqueciSenhaPage() {
  return <EsqueciSenhaForm />;
}
