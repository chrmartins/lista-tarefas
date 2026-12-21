import type { Metadata } from 'next';
import { VoltaDaAssinatura } from '@/domains/conta';

export const metadata: Metadata = {
  title: 'Assinatura · Fluxo',
};

export default function AssinaturaPage() {
  return <VoltaDaAssinatura />;
}
