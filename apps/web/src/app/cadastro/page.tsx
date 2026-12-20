import type { Metadata } from 'next';
import { CadastroForm } from '@/domains/conta';

export const metadata: Metadata = {
  title: 'Criar conta · Fluxo',
};

export default function CadastroPage() {
  return <CadastroForm />;
}
