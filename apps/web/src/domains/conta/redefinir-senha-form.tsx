'use client';

import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { INVALID_RESET_LINK_MESSAGE, redefinirSenhaSchema } from '@lista-tarefas/contracts';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CampoSenha } from './campo';
import { CartaoDaConta } from './cartao-da-conta';
import { redefinirSenha } from './conta-api';
import { useEnvio } from './use-envio';
import { useParametroUnico } from './use-parametro-unico';

interface Valores {
  senha: string;
  confirmar: string;
}

export const SENHAS_DIFERENTES = 'As senhas não conferem';
/** Para onde vai quem trocou a senha; a tela de entrada mostra o aviso e tira o parâmetro. */
export const DESTINO_DEPOIS_DE_REDEFINIR = '/entrar?senha=redefinida';

/** A senha segue a regra do servidor (a mesma do cadastro); a confirmação só é conferida se a senha vale. */
const esquema = {
  safeParse(values: unknown) {
    const { senha, confirmar } = values as Valores;
    const valida = redefinirSenhaSchema.shape.senha.safeParse(senha);
    const issues: { path: PropertyKey[]; message: string }[] = [];
    if (!valida.success) issues.push({ path: ['senha'], message: valida.error.issues[0]!.message });
    else if (confirmar !== senha) issues.push({ path: ['confirmar'], message: SENHAS_DIFERENTES });
    return issues.length ? { success: false as const, error: { issues } } : { success: true as const, data: { senha, confirmar } };
  },
};

export function RedefinirSenhaForm() {
  const token = useParametroUnico('token');
  const form = useForm<Valores>({ defaultValues: { senha: '', confirmar: '' } });
  const { register, formState: { errors } } = form;
  const { erro, enviando, desabilitado, submeter } = useEnvio({
    form, esquema, enviar: ({ senha }) => redefinirSenha(token ?? '', senha), destino: DESTINO_DEPOIS_DE_REDEFINIR,
  });

  if (token === null) {
    return (
      <CartaoDaConta titulo="Redefinir senha">
        <Alert role="alert" className="conta-erro">{INVALID_RESET_LINK_MESSAGE}</Alert>
        <Link className="conta-link" href="/esqueci-senha">Pedir um novo link</Link>
      </CartaoDaConta>
    );
  }
  return (
    <CartaoDaConta titulo="Redefinir senha">
      {/* `post`: se o navegador enviar sozinho, a senha não vai parar no endereço. */}
      <form className="conta-form" method="post" onSubmit={submeter} aria-busy={enviando} noValidate>
        <CampoSenha rotulo="Nova senha" autoComplete="new-password" {...register('senha')} erro={errors.senha?.message} />
        <CampoSenha rotulo="Repita a nova senha" autoComplete="new-password" {...register('confirmar')} erro={errors.confirmar?.message} />
        {erro && (
          <Alert role="alert" className="conta-erro">
            {erro}
            {erro === INVALID_RESET_LINK_MESSAGE && <> <Link href="/esqueci-senha">Pedir um novo link</Link></>}
          </Alert>
        )}
        <Button type="submit" className="add-button conta-enviar" disabled={desabilitado || token === undefined}>Salvar nova senha</Button>
      </form>
    </CartaoDaConta>
  );
}
