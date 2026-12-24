'use client';

import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { cadastroSchema, type CadastroInput } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { comVolta } from '@/lib/retorno';
import { Campo, CampoSenha } from './campo';
import { CartaoDaConta } from './cartao-da-conta';
import { cadastrar } from './conta-api';
import { useEnvio } from './use-envio';
import { useVolta } from './use-volta';

export function CadastroForm() {
  const form = useForm<CadastroInput>({ defaultValues: { nome: '', email: '', senha: '' } });
  const { register, formState: { errors } } = form;
  const { erro, enviando, desabilitado, submeter } = useEnvio({ form, esquema: cadastroSchema, enviar: cadastrar, campoDoConflito: 'email' });
  const volta = useVolta();
  return (
    <CartaoDaConta titulo="Criar conta">
      {/* `post`: se o navegador enviar sozinho, a senha não vai parar no endereço. */}
      <form className="conta-form" method="post" onSubmit={submeter} aria-busy={enviando} noValidate>
        <Campo rotulo="Nome" type="text" autoComplete="name" {...register('nome')} erro={errors.nome?.message} />
        <Campo
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          {...register('email')}
          erro={errors.email?.type === 'conflito'
            ? <>{errors.email.message}. <Link href={comVolta('/entrar', volta)}>Entrar</Link></>
            : errors.email?.message}
        />
        <CampoSenha rotulo="Senha" autoComplete="new-password" {...register('senha')} erro={errors.senha?.message} />
        {erro && <Alert role="alert" className="conta-erro">{erro}</Alert>}
        <Button type="submit" className="add-button conta-enviar" disabled={desabilitado}>Criar conta</Button>
      </form>
      <p className="conta-preco">Grátis por 30 dias. Depois, R$ 9,90 por mês.</p>
      <Link className="conta-link" href={comVolta('/entrar', volta)}>Já tenho conta</Link>
    </CartaoDaConta>
  );
}
