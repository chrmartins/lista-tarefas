'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { esqueciSenhaSchema, type EsqueciSenhaInput } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Campo } from './campo';
import { CartaoDaConta } from './cartao-da-conta';
import { pedirRedefinicao } from './conta-api';
import { useEnvio } from './use-envio';

/** A mesma resposta exista a conta ou não: a tela nunca diz se o e-mail está cadastrado. */
export const CONFIRMACAO_DO_LINK = 'Se existir uma conta com esse e-mail, enviamos um link para criar a nova senha. Ele vale por 1 hora; veja também a caixa de spam.';

export function EsqueciSenhaForm() {
  const form = useForm<EsqueciSenhaInput>({ defaultValues: { email: '' } });
  const { register, formState: { errors } } = form;
  const [enviado, setEnviado] = useState(false);
  const { erro, enviando, desabilitado, submeter } = useEnvio({
    form, esquema: esqueciSenhaSchema, enviar: pedirRedefinicao, aoConcluir: () => setEnviado(true),
  });
  return (
    <CartaoDaConta titulo="Esqueci minha senha">
      {enviado ? (
        <Alert role="status" className="conta-aviso">{CONFIRMACAO_DO_LINK}</Alert>
      ) : (
        // `post`: se o navegador enviar sozinho, o e-mail não vai parar no endereço.
        <form className="conta-form" method="post" onSubmit={submeter} aria-busy={enviando} noValidate>
          <Campo rotulo="E-mail" type="email" autoComplete="email" {...register('email')} erro={errors.email?.message} />
          {erro && <Alert role="alert" className="conta-erro">{erro}</Alert>}
          <Button type="submit" className="add-button conta-enviar" disabled={desabilitado}>Enviar link</Button>
        </form>
      )}
      <Link className="conta-link" href="/entrar">Voltar para entrar</Link>
    </CartaoDaConta>
  );
}
