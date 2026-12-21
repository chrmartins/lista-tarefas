import { z } from 'zod';

/** 503: a Stripe não está configurada ou não respondeu. */
export const SUBSCRIPTION_UNAVAILABLE_MESSAGE = 'Assinatura indisponível no momento';
/** 409 do checkout: já existe assinatura que dá acesso. */
export const ALREADY_SUBSCRIBED_MESSAGE = 'Você já tem uma assinatura';
/** 409 do portal: a conta nunca assinou. */
export const NO_SUBSCRIPTION_MESSAGE = 'Não há assinatura para gerenciar';

/** A resposta do checkout e do portal: a página da Stripe para onde a pessoa vai. */
export const urlDeAssinaturaSchema = z.object({ url: z.url() });
export type UrlDeAssinatura = z.infer<typeof urlDeAssinaturaSchema>;
