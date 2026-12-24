import { useId, useRef, useState, type FormEvent } from 'react';
import { Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { useModoLeitura } from '@/domains/conta';
import { SelectField } from '@/components/select-field';
import { PRIORITY_OPTIONS } from '../lib/priority-options';
import { newTodoPlaceholder } from '../agenda/day-strip';
import type { useNewTodoForm } from './use-new-todo-form';
import type { AgendaView } from '../estado/filter-store';
import { CELULAR, useMedia } from '@/lib/use-media';

/**
 * Formulário de nova tarefa (título, data planejada e importância); o estado vem de `useNewTodoForm`.
 * A ordem do HTML acompanha a da tela: no Dia, campo com "Adicionar" e, abaixo, data e importância; na Semana, tudo
 * numa linha; no celular, só o campo com "+" até ganhar o foco, e então data, importância e o botão por extenso.
 */
export function NewTodoForm({ form, inputId, date, view, submitting }: {
  form: ReturnType<typeof useNewTodoForm>;
  inputId: string;
  date: string;
  view: AgendaView;
  submitting: boolean;
}) {
  const { control, register, errors, formError, submitTodo, openPlannedDate } = form;
  const leitura = useModoLeitura();
  const errorId = useId();
  const dateId = useId();
  const dateErrorId = useId();
  const priorityId = useId();
  const celular = useMedia(CELULAR);
  const [aberto, setAberto] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const titulo = register('title');
  const naLinha = !celular && view === 'Semana';

  async function enviar(event: FormEvent<HTMLFormElement>) {
    await submitTodo(event);
    // Criada a tarefa pelo botão, o celular volta ao campo compacto; com o foco no campo, continua aberto.
    if (!inputRef.current?.value) setAberto(document.activeElement === inputRef.current);
  }

  const adicionar = (
    <Button className="add-button" type="submit" disabled={submitting || leitura}>
      <span aria-hidden="true">+</span> <span className="add-button-text">Adicionar</span>
    </Button>
  );
  const meta = (
    <div className="todo-form-meta">
      <div>
        <label htmlFor={dateId} className="todo-form-label">Data planejada</label>
        <Input id={dateId} type="date" className="w-auto" disabled={leitura} {...register('plannedDate', { onChange: (event) => openPlannedDate(event.target.value) })} aria-invalid={errors.plannedDate ? true : undefined}
          aria-describedby={errors.plannedDate ? dateErrorId : undefined} />
      </div>
      <div>
        <span className="todo-form-label" aria-hidden="true">Importância</span>
        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <SelectField id={priorityId} name={field.name} className="w-auto" aria-label="Importância" disabled={leitura}
              data-priority={field.value ?? 'media'} value={field.value ?? 'media'} options={PRIORITY_OPTIONS} onValueChange={field.onChange} />
          )}
        />
      </div>
    </div>
  );
  return (
    <form className="todo-form" data-aberto={(celular && aberto) || undefined} onSubmit={(event) => void enviar(event)} aria-busy={submitting} noValidate>
      <div className="todo-form-row">
        <label htmlFor={inputId} className="sr-only">Nova tarefa</label>
        <Input
          id={inputId}
          type="text"
          disabled={leitura}
          autoComplete="off"
          {...titulo}
          ref={(element) => { titulo.ref(element); inputRef.current = element; }}
          onFocus={() => setAberto(true)}
          aria-invalid={formError ? true : undefined}
          aria-describedby={formError ? errorId : undefined}
          placeholder={newTodoPlaceholder(date)}
        />
        {naLinha && meta}
        {!(celular && aberto) && adicionar}
      </div>
      {!naLinha && meta}
      {celular && aberto && adicionar}
      {formError && <Alert id={errorId} role="alert" className="todo-error">{formError}</Alert>}
      {errors.plannedDate && <Alert id={dateErrorId} role="alert" className="todo-error">{errors.plannedDate.message}</Alert>}
    </form>
  );
}
