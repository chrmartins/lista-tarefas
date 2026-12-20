'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type CampoProps = ComponentProps<'input'> & {
  rotulo: string;
  erro?: ReactNode;
  /** Controle que fica dentro do campo, à direita (o "Mostrar senha"). */
  acao?: ReactNode;
};

/** Campo com o rótulo em cima e o erro embaixo, ligado ao campo. */
export function Campo({ rotulo, erro, acao, ...props }: CampoProps) {
  const id = useId();
  const erroId = useId();
  return (
    <div className="conta-campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="conta-controle" data-acao={acao ? true : undefined}>
        <Input id={id} aria-invalid={erro ? true : undefined} aria-describedby={erro ? erroId : undefined} {...props} />
        {acao}
      </div>
      {erro && <Alert as="p" id={erroId} role="alert" className="conta-erro">{erro}</Alert>}
    </div>
  );
}

export function CampoSenha(props: Omit<CampoProps, 'type' | 'acao'>) {
  const [visivel, setVisivel] = useState(false);
  return (
    <Campo
      {...props}
      type={visivel ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      acao={(
        <Button variant="ghost" className="conta-olho" aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setVisivel((atual) => !atual)}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {/* Eye e EyeOff do lucide. */}
            {visivel ? (
              <>
                <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.750 10.750 0 0 1 4.446-5.143" />
                <path d="m2 2 20 20" />
              </>
            ) : (
              <>
                <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </Button>
      )}
    />
  );
}
