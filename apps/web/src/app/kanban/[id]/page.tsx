import { QuadroDoProjeto } from '@/domains/kanban';

/** `/kanban/<id>`: o quadro do projeto (os params chegam como Promise: `await`, não acesso direto). */
export default async function ProjectBoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <section className="app-page">
      <QuadroDoProjeto id={id} />
    </section>
  );
}
