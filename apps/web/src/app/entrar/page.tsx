import type { Metadata } from 'next';
import { EntrarForm } from '@/domains/conta';

export const metadata: Metadata = {
  title: 'Entrar · Fluxo',
};

export default function EntrarPage() {
  return <EntrarForm />;
}
