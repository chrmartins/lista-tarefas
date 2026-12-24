import { Logger } from '@nestjs/common';
import type { Resend } from 'resend';
import { EmailGatewayReal, type NovoEmail } from './email.gateway.js';

const CHAVE = 're_chave_secreta_123';
const email: NovoEmail = {
  para: 'pessoa.secreta@exemplo.com',
  assunto: 'Assunto confidencial 987',
  texto: 'Corpo em texto confidencial 654',
  html: '<p>Corpo em html confidencial 321</p>',
};
const PROIBIDO_NO_LOG = [CHAVE, email.para, email.assunto, email.texto, email.html];

/** O SDK trocado por um espião: o que o gateway manda ao Resend, sem rede. */
function gatewayComSdk(send: ReturnType<typeof vi.fn>) {
  const criados: string[] = [];
  class Gateway extends EmailGatewayReal {
    protected override criarSdk(chave: string): Resend {
      criados.push(chave);
      return { emails: { send } } as unknown as Resend;
    }
  }
  return { gateway: new Gateway(), criados };
}

describe('EmailGatewayReal', () => {
  const original = { RESEND_API_KEY: process.env.RESEND_API_KEY, EMAIL_FROM: process.env.EMAIL_FROM };
  let avisos: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    process.env.RESEND_API_KEY = CHAVE;
    process.env.EMAIL_FROM = 'Fluxo <nao-responda@fluxo.app>';
    avisos = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    for (const [nome, valor] of Object.entries(original)) {
      if (valor === undefined) delete process.env[nome];
      else process.env[nome] = valor;
    }
  });

  const tudoQueFoiLogado = () => JSON.stringify(avisos.mock.calls);

  it('CA-1: cria o SDK com a chave, envia from, to, subject, text e html e devolve o id', async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: 'em_123' }, error: null });
    const { gateway, criados } = gatewayComSdk(send);

    const resultado = await gateway.enviar(email);

    expect(resultado).toEqual({ enviado: true, id: 'em_123' });
    expect(criados).toEqual([CHAVE]);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      from: 'Fluxo <nao-responda@fluxo.app>',
      to: email.para,
      subject: email.assunto,
      text: email.texto,
      html: email.html,
    });
    expect(avisos).not.toHaveBeenCalled();
  });

  it('CA-2: sem a chave não cria o SDK, não lança e registra o aviso', async () => {
    delete process.env.RESEND_API_KEY;
    const send = vi.fn();
    const { gateway, criados } = gatewayComSdk(send);

    await expect(gateway.enviar(email)).resolves.toEqual({ enviado: false, motivo: 'sem-configuracao' });

    expect(criados).toEqual([]);
    expect(send).not.toHaveBeenCalled();
    expect(avisos).toHaveBeenCalledTimes(1);
  });

  it('CA-2: sem EMAIL_FROM o envio sai com o remetente padrão do Fluxo', async () => {
    delete process.env.EMAIL_FROM;
    const send = vi.fn().mockResolvedValue({ data: { id: 'em_1' }, error: null });
    const { gateway } = gatewayComSdk(send);

    await expect(gateway.enviar(email)).resolves.toEqual({ enviado: true, id: 'em_1' });

    expect(send.mock.calls[0]![0]).toMatchObject({ from: 'Fluxo <onboarding@resend.dev>' });
  });

  it.each([
    [401, 'invalid_api_key'],
    [429, 'rate_limit_exceeded'],
    [500, 'application_error'],
  ])('CA-3: erro %i (%s) devolvido pelo SDK vira "não enviado", sem exceção, com o status e o nome no aviso', async (statusCode, name) => {
    const send = vi.fn().mockResolvedValue({ data: null, error: { statusCode, name, message: `falhou para ${email.para}` } });
    const { gateway } = gatewayComSdk(send);

    await expect(gateway.enviar(email)).resolves.toEqual({ enviado: false, motivo: 'falha' });

    expect(avisos).toHaveBeenCalledTimes(1);
    expect(tudoQueFoiLogado()).toContain(String(statusCode));
    expect(tudoQueFoiLogado()).toContain(name);
  });

  it('CA-4: exceção do SDK (rede) vira "não enviado", sem exceção, e registra o aviso', async () => {
    const send = vi.fn().mockRejectedValue(new Error(`ECONNRESET ao falar com ${CHAVE} sobre ${email.para}`));
    const { gateway } = gatewayComSdk(send);

    await expect(gateway.enviar(email)).resolves.toEqual({ enviado: false, motivo: 'falha' });

    expect(avisos).toHaveBeenCalledTimes(1);
  });

  it('CA-4: passar de 10 s sem resposta vira "não enviado", sem exceção', async () => {
    vi.useFakeTimers();
    const send = vi.fn().mockReturnValue(new Promise(() => undefined));
    const { gateway } = gatewayComSdk(send);

    const pendente = gateway.enviar(email);
    await vi.advanceTimersByTimeAsync(9_999);
    expect(avisos).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);

    await expect(pendente).resolves.toEqual({ enviado: false, motivo: 'falha' });
    expect(avisos).toHaveBeenCalledTimes(1);
  });

  it('CA-5: em nenhuma falha o aviso carrega a chave, o assunto, o corpo nem o destinatário', async () => {
    const proibidoNaMensagem = `${CHAVE} ${email.para} ${email.assunto} ${email.texto} ${email.html}`;

    delete process.env.RESEND_API_KEY;
    await gatewayComSdk(vi.fn()).gateway.enviar(email);
    process.env.RESEND_API_KEY = CHAVE;

    await gatewayComSdk(vi.fn().mockResolvedValue({ data: null, error: { statusCode: 422, name: 'validation_error', message: proibidoNaMensagem } })).gateway.enviar(email);
    await gatewayComSdk(vi.fn().mockRejectedValue(new Error(proibidoNaMensagem))).gateway.enviar(email);

    expect(avisos).toHaveBeenCalledTimes(3);
    for (const segredo of PROIBIDO_NO_LOG) expect(tudoQueFoiLogado()).not.toContain(segredo);
  });
});
