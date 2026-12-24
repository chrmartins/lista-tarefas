import { useEffect, type Dispatch, type FormEvent, type MutableRefObject, type SetStateAction } from 'react';
import { useForm } from 'react-hook-form';
import { finalCreateTodoSchema, INVALID_TITLE_MESSAGE, type CreateTodoInput, type Todo } from '@lista-tarefas/contracts';
import type { useTodos } from '../dados/use-todos';

/** Formulário de nova tarefa: valores, validação, envio e a data que acompanha o dia aberto. */
export function useNewTodoForm({ date, setDate, error, submitting, addTodo, dateRef, todosRef, setCreatedIds }: {
  date: string;
  setDate: (date: string) => void;
  error: string | null;
  submitting: boolean;
  addTodo: ReturnType<typeof useTodos>['addTodo'];
  dateRef: MutableRefObject<string>;
  todosRef: MutableRefObject<Todo[]>;
  setCreatedIds: Dispatch<SetStateAction<Set<number>>>;
}) {
  const { control, register, getValues, setValue, setError, clearErrors, reset, formState: { errors } } = useForm<CreateTodoInput>({
    defaultValues: { title: '', plannedDate: date, priority: 'media' },
  });
  const formError = errors.title?.message ?? error;

  useEffect(() => {
    setValue('plannedDate', date);
    clearErrors('plannedDate');
  }, [date, setValue, clearErrors]);

  async function submitTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const values = getValues();
    const parsed = finalCreateTodoSchema.safeParse(values);
    if (!parsed.success) {
      if (!finalCreateTodoSchema.shape.title.safeParse(values.title).success) {
        setError('title', { type: 'validate', message: INVALID_TITLE_MESSAGE });
      }
      if (!finalCreateTodoSchema.shape.plannedDate.safeParse(values.plannedDate).success) {
        setError('plannedDate', { type: 'validate', message: 'Informe uma data válida.' });
      }
      return;
    }
    clearErrors();
    const created = await addTodo(parsed.data, (confirmed) => {
      if (parsed.data.plannedDate === dateRef.current && !todosRef.current.some((todo) => todo.id === confirmed.id) &&
          !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        setCreatedIds((current) => new Set(current).add(confirmed.id));
      }
    });
    if (created) {
      reset({ title: '', plannedDate: dateRef.current, priority: 'media' });
    }
  }

  // A data escolhida no campo abre esse dia (ano com 4 dígitos, para não
  // pular de ano enquanto a pessoa ainda digita).
  function openPlannedDate(value: string) {
    if (/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) && value !== date) setDate(value);
  }

  return { control, register, errors, formError, submitTodo, openPlannedDate };
}
