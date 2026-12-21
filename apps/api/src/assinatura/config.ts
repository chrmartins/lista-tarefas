export interface ConfigStripe {
  chaveSecreta: string;
  segredoDoWebhook: string;
  precoId: string;
  /** Sem barra no fim. */
  appUrl: string;
}

/** As quatro variáveis da Stripe; `null` se alguma faltar (a API sobe, mas a assinatura fica indisponível). */
export function lerConfigStripe(env: NodeJS.ProcessEnv = process.env): ConfigStripe | null {
  const chaveSecreta = env.STRIPE_SECRET_KEY?.trim();
  const segredoDoWebhook = env.STRIPE_WEBHOOK_SECRET?.trim();
  const precoId = env.STRIPE_PRICE_ID?.trim();
  const appUrl = env.APP_URL?.trim().replace(/\/+$/, '');
  if (!chaveSecreta || !segredoDoWebhook || !precoId || !appUrl) return null;
  return { chaveSecreta, segredoDoWebhook, precoId, appUrl };
}
