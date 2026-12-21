import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { useModoLeitura } from '@/domains/conta';
import { Select } from '@/components/ui/select';
import { newTodoPlaceholder } from '../agenda/day-strip';
import type { useNewTodoForm } from './use-new-todo-form';

/** Formulário de nova tarefa (título, data planejada e importância); o estado vem de `useNewTodoForm`. */
export function NewTodoForm({ form, inputId, date, submitting }: {
  form: ReturnType<typeof useNewTodoForm>;
  inputId: string;
  date: string;
  submitting: boolean;
}) {
  const { register, errors, formError, submitTodo, openPlannedDate } = form;
  const leitura = useModoLeitura();
  const errorId = useId();
  const dateId = useId();
  const dateErrorId = useId();
  const priorityId = useId();
  return (
    <form className="todo-form" onSubmit={(event) => void submitTodo(event)} aria-busy={submitting} noValidate>
      <div className="todo-form-row">
        <label htmlFor={inputId} className="sr-only">Nova tarefa</label>
        <Input
          id={inputId}
          type="text"
          disabled={leitura}
          autoComplete="off"
          {...register('title')}
          aria-invalid={formError ? true : undefined}
          aria-describedby={formError ? errorId : undefined}
          placeholder={newTodoPlaceholder(date)}
        />
        <Button type="submit" disabled={submitting || leitura}>
          <span aria-hidden="true">+</span> Adicionar
        </Button>
      </div>
      <div className="todo-form-meta">
        <label htmlFor={dateId} className="sr-only">Data planejada</label>
        <Input id={dateId} type="date" className="w-auto" disabled={leitura} {...register('plannedDate', { onChange: (event) => openPlannedDate(event.target.value) })} aria-invalid={errors.plannedDate ? true : undefined}
          aria-describedby={errors.plannedDate ? dateErrorId : undefined} />
        <label htmlFor={priorityId} className="sr-only">Importância</label>
        <Select id={priorityId} className="w-auto" defaultValue="media" disabled={leitura} {...register('priority')}>
          <option value="alta">Alta</option>
          <option value="media">Média</option>
          <option value="baixa">Baixa</option>
        </Select>
      </div>
      {formError && <Alert as="p" id={errorId} role="alert" className="todo-error">{formError}</Alert>}
      {errors.plannedDate && <Alert as="p" id={dateErrorId} role="alert" className="todo-error">{errors.plannedDate.message}</Alert>}
    </form>
  );
}
