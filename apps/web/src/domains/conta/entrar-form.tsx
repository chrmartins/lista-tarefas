'use client';

import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { entrarSchema, type EntrarInput } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { comVolta } from '@/lib/retorno';
import { Campo, CampoSenha } from './campo';
import { CartaoDaConta } from './cartao-da-conta';
import { entrar } from './conta-api';
import { useEnvio } from './use-envio';
import { useVolta } from './use-volta';

export function EntrarForm() {
  const form = useForm<EntrarInput>({ defaultValues: { email: '', senha: '' } });
  const { register, formState: { errors } } = form;
  const { erro, enviando, desabilitado, submeter } = useEnvio({ form, esquema: entrarSchema, enviar: entrar });
  const volta = useVolta();
  return (
    <CartaoDaConta titulo="Entrar">
      {/* `post`: se o navegador enviar sozinho, a senha não vai parar no endereço. */}
      <form className="conta-form" method="post" onSubmit={submeter} aria-busy={enviando} noValidate>
        <Campo rotulo="E-mail" type="email" autoComplete="email" {...register('email')} erro={errors.email?.message} />
        <CampoSenha rotulo="Senha" autoComplete="current-password" {...register('senha')} erro={errors.senha?.message} />
        {erro && <Alert role="alert" className="conta-erro">{erro}</Alert>}
        <Button type="submit" className="add-button conta-enviar" disabled={desabilitado}>Entrar</Button>
      </form>
      <Link className="conta-link" href={comVolta('/cadastro', volta)}>Criar conta</Link>
    </CartaoDaConta>
  );
}
