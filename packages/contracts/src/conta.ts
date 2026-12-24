import { z } from 'zod';

export const MAX_NAME_LENGTH = 60;
export const MAX_EMAIL_LENGTH = 254;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

/** Nome do cookie da sessão. */
export const SESSION_COOKIE_NAME = 'fluxo_sessao';

export const MISSING_NAME_MESSAGE = 'Informe seu nome';
export const LONG_NAME_MESSAGE = 'O nome pode ter no máximo 60 caracteres';
export const INVALID_EMAIL_MESSAGE = 'E-mail inválido';
export const SHORT_PASSWORD_MESSAGE = 'A senha precisa ter pelo menos 8 caracteres';
export const LONG_PASSWORD_MESSAGE = 'A senha pode ter no máximo 128 caracteres';
export const MISSING_PASSWORD_MESSAGE = 'Informe sua senha';
export const EMAIL_TAKEN_MESSAGE = 'Já existe uma conta com esse e-mail';
export const INVALID_RESET_LINK_MESSAGE = 'Este link não vale mais. Peça um novo.';
export const WRONG_CREDENTIALS_MESSAGE = 'E-mail ou senha incorretos';
export const TOO_MANY_ATTEMPTS_MESSAGE = 'Muitas tentativas. Tente de novo em alguns minutos.';
export const NO_SESSION_MESSAGE = 'Entre na sua conta para continuar';
/** 402: a conta está em modo leitura. */
export const PAYMENT_REQUIRED_MESSAGE = 'Assine para voltar a editar';

/** A situação da conta, calculada no servidor. Só `leitura` não escreve. */
export const situacaoSchema = z.enum(['gratis', 'ativa', 'pendente', 'cancelando', 'leitura']);
export type Situacao = z.infer<typeof situacaoSchema>;

/** O e-mail como é gravado e comparado: sem espaços nas pontas e em minúsculas. */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const emailSchema = z.string({ error: INVALID_EMAIL_MESSAGE })
  .transform(normalizeEmail)
  .pipe(z.email({ error: INVALID_EMAIL_MESSAGE }).max(MAX_EMAIL_LENGTH, INVALID_EMAIL_MESSAGE));

/** As chaves estão na ordem das mensagens: nome, e-mail, senha. */
export const cadastroSchema = z.object({
  nome: z.string({ error: MISSING_NAME_MESSAGE })
    .trim()
    .min(1, MISSING_NAME_MESSAGE)
    .max(MAX_NAME_LENGTH, LONG_NAME_MESSAGE)
    // O PostgreSQL recusa o caractere NUL em texto.
    .refine((value) => !value.includes('\u0000'), MISSING_NAME_MESSAGE),
  email: emailSchema,
  senha: z.string({ error: SHORT_PASSWORD_MESSAGE })
    .min(MIN_PASSWORD_LENGTH, SHORT_PASSWORD_MESSAGE)
    .max(MAX_PASSWORD_LENGTH, LONG_PASSWORD_MESSAGE),
}, { error: MISSING_NAME_MESSAGE });

export const entrarSchema = z.object({
  email: emailSchema,
  // Sem mínimo de 8: quem decide se a senha vale é a conta.
  senha: z.string({ error: MISSING_PASSWORD_MESSAGE })
    .min(1, MISSING_PASSWORD_MESSAGE)
    .max(MAX_PASSWORD_LENGTH, LONG_PASSWORD_MESSAGE),
}, { error: INVALID_EMAIL_MESSAGE });

export const MAX_RESET_TOKEN_LENGTH = 200;

export const esqueciSenhaSchema = z.object({
  email: emailSchema,
}, { error: INVALID_EMAIL_MESSAGE });

/** O token primeiro: sem ele a mensagem é a do link, não a da senha. */
export const redefinirSenhaSchema = z.object({
  token: z.string({ error: INVALID_RESET_LINK_MESSAGE })
    .min(1, INVALID_RESET_LINK_MESSAGE)
    .max(MAX_RESET_TOKEN_LENGTH, INVALID_RESET_LINK_MESSAGE),
  senha: z.string({ error: SHORT_PASSWORD_MESSAGE })
    .min(MIN_PASSWORD_LENGTH, SHORT_PASSWORD_MESSAGE)
    .max(MAX_PASSWORD_LENGTH, LONG_PASSWORD_MESSAGE),
}, { error: INVALID_RESET_LINK_MESSAGE });

export type CadastroInput = z.infer<typeof cadastroSchema>;
export type EntrarInput = z.infer<typeof entrarSchema>;
export type EsqueciSenhaInput = z.infer<typeof esqueciSenhaSchema>;
export type RedefinirSenhaInput = z.infer<typeof redefinirSenhaSchema>;

/** Resposta de cadastro, entrar e eu. */
export const contaSchema = z.object({
  id: z.number().int(),
  nome: z.string(),
  email: z.string(),
  /** Data e hora ISO do fim do período grátis. */
  gratisAte: z.iso.datetime(),
  situacao: situacaoSchema,
  /** Data e hora ISO do fim do período pago; `null` em quem nunca assinou. */
  assinaturaAte: z.iso.datetime().nullable(),
  /** Acesso completo sem assinatura. */
  isento: z.boolean(),
});
export type Conta = z.infer<typeof contaSchema>;
