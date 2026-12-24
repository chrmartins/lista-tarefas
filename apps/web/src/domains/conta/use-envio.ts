import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { navegar } from '@/lib/navegar';
import { destinoSeguro } from '@/lib/retorno';
import { ContaError } from './conta-api';

/** O que os dois esquemas dos contracts têm em comum e o envio usa. */
type Esquema<T> = {
  safeParse(values: unknown):
    | { success: true; data: T }
    | { success: false; error: { issues: ReadonlyArray<{ path: PropertyKey[]; message: string }> } };
};

/**
 * Envio dos formulários de conta: valida com o mesmo esquema do servidor, leva o foco ao primeiro
 * campo recusado, faz um pedido só por vez e, se der certo, abre a página pedida (`?volta=`).
 */
export function useEnvio<T extends FieldValues>({ form, esquema, enviar, campoDoConflito, aoConcluir, destino }: {
  form: UseFormReturn<T>;
  esquema: Esquema<T>;
  enviar: (input: T) => Promise<void>;
  /** O campo que recebe a recusa 409 (e-mail já usado); sem ele, toda recusa é do formulário. */
  campoDoConflito?: Path<T>;
  /** O que fazer quando o envio dá certo, no lugar de abrir a página pedida (`?volta=`). */
  aoConcluir?: () => void;
  /** Para onde ir quando dá certo, no lugar do `?volta=`. */
  destino?: string;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Só depois de hidratado o botão envia: antes disso o navegador mandaria o formulário sozinho.
  const [pronto, setPronto] = useState(false);
  // O estado só muda no próximo render: a trava vale já no segundo clique.
  const trava = useRef(false);

  useEffect(() => {
    setPronto(true);
    // "Voltar" pode restaurar a página da memória, ainda com o botão de um envio que deu certo.
    const liberar = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      trava.current = false;
      setEnviando(false);
    };
    window.addEventListener('pageshow', liberar);
    return () => window.removeEventListener('pageshow', liberar);
  }, []);

  async function submeter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (trava.current) return;
    setErro(null);
    form.clearErrors();
    const parsed = esquema.safeParse(form.getValues());
    if (!parsed.success) {
      // As chaves do esquema seguem a ordem dos campos: o primeiro problema é o do primeiro campo.
      const campos = parsed.error.issues.map((issue) => issue.path[0] as Path<T>);
      parsed.error.issues.forEach((issue, index) => form.setError(campos[index]!, { message: issue.message }));
      form.setFocus(campos[0]!);
      return;
    }
    trava.current = true;
    setEnviando(true);
    try {
      await enviar(parsed.data);
      if (aoConcluir) {
        // Fica na mesma página: a trava solta, e quem chamou decide o que mostrar.
        trava.current = false;
        setEnviando(false);
        aoConcluir();
        return;
      }
      // Sem soltar a trava: a página já está saindo.
      navegar(destino ?? destinoSeguro(new URLSearchParams(window.location.search).get('volta')));
    } catch (error) {
      trava.current = false;
      setEnviando(false);
      if (!(error instanceof ContaError)) throw error;
      if (error.status === 409 && campoDoConflito) {
        form.setError(campoDoConflito, { type: 'conflito', message: error.message });
        form.setFocus(campoDoConflito);
      } else {
        setErro(error.message);
      }
    }
  }

  return { erro, enviando, desabilitado: !pronto || enviando, submeter: (event: FormEvent<HTMLFormElement>) => void submeter(event) };
}
