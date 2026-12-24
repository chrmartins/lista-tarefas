import type { Metadata } from 'next';
import { RedefinirSenhaForm } from '@/domains/conta';

export const metadata: Metadata = {
  title: 'Redefinir senha · Fluxo',
  // O endereço traz o token do e-mail: nada que a página carregue deve receber o endereço de volta.
  referrer: 'no-referrer',
};

export default function RedefinirSenhaPage() {
  return <RedefinirSenhaForm />;
}
