import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@/test-utils';
import { CadastroForm } from './cadastro-form';
import { EntrarForm } from './entrar-form';

const navegar = vi.hoisted(() => vi.fn());
vi.mock('@/lib/navegar', () => ({ navegar }));

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const resposta = (status: number) => () => Promise.resolve(Response.json({}, { status }));

beforeEach(() => {
  fetchMock.mockImplementation(resposta(200));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const campo = (rotulo: 'Nome' | 'E-mail' | 'Senha') => screen.getByLabelText(rotulo);
const digitar = (rotulo: 'Nome' | 'E-mail' | 'Senha', value: string) => fireEvent.change(campo(rotulo), { target: { value } });
const botao = (name: 'Criar conta' | 'Entrar') => screen.getByRole('button', { name });
/** O envio termina depois da resposta: espera as promessas pendentes. */
const enviar = async (name: 'Criar conta' | 'Entrar') => {
  await act(async () => {
    fireEvent.click(botao(name));
  });
};

function preencherCadastro(nome = 'Ana', email = 'ana@exemplo.com', senha = 'senha-segura') {
  digitar('Nome', nome);
  digitar('E-mail', email);
  digitar('Senha', senha);
}

function preencherEntrada(email = 'ana@exemplo.com', senha = 'senha-segura') {
  digitar('E-mail', email);
  digitar('Senha', senha);
}

const formularios = [
  { tela: 'cadastro', Form: CadastroForm, acao: 'Criar conta', preencher: preencherCadastro, falha: 'Não foi possível criar a conta. Tente novamente.' },
  { tela: 'entrar', Form: EntrarForm, acao: 'Entrar', preencher: preencherEntrada, falha: 'Não foi possível entrar. Tente novamente.' },
] as const;

/** O `setFocus` do react-hook-form foca num `setTimeout`: espera por ele. */
const esperaFoco = (rotulo: 'Nome' | 'E-mail' | 'Senha') => waitFor(() => expect(campo(rotulo)).toHaveFocus());

/** O campo está marcado como inválido e a mensagem é a descrição dele. */
function esperaErro(rotulo: 'Nome' | 'E-mail' | 'Senha', mensagem: string) {
  expect(campo(rotulo)).toHaveAttribute('aria-invalid', 'true');
  expect(campo(rotulo)).toHaveAccessibleDescription(mensagem);
}

describe('cadastro', () => {
  it('CA-2: um cadastro válido envia o JSON normalizado e abre /tarefas', async () => {
    fetchMock.mockImplementation(resposta(201));
    render(<CadastroForm />);
    preencherCadastro('  Ana  ', 'Ana@Exemplo.com');
    await enviar('Criar conta');

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/auth/cadastro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: 'Ana', email: 'ana@exemplo.com', senha: 'senha-segura' }),
    });
    expect(navegar).toHaveBeenCalledExactlyOnceWith('/tarefas');
  });

  it.each([
    ['nome vazio', 'Nome', ['   ', 'ana@exemplo.com', 'senha-segura'], 'Informe seu nome'],
    ['nome longo', 'Nome', ['a'.repeat(61), 'ana@exemplo.com', 'senha-segura'], 'O nome pode ter no máximo 60 caracteres'],
    ['e-mail inválido', 'E-mail', ['Ana', 'ana@', 'senha-segura'], 'E-mail inválido'],
    ['senha curta', 'Senha', ['Ana', 'ana@exemplo.com', '1234567'], 'A senha precisa ter pelo menos 8 caracteres'],
    ['senha longa', 'Senha', ['Ana', 'ana@exemplo.com', 'a'.repeat(129)], 'A senha pode ter no máximo 128 caracteres'],
  ] as const)('CA-3: %s mostra a mensagem ligada ao campo, leva o foco a ele e não faz pedido', async (_, rotulo, valores, mensagem) => {
    render(<CadastroForm />);
    preencherCadastro(...valores);
    await enviar('Criar conta');

    esperaErro(rotulo, mensagem);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    await esperaFoco(rotulo);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('CA-3: com tudo vazio, cada campo mostra o seu erro e o foco vai ao primeiro inválido', async () => {
    render(<CadastroForm />);
    await enviar('Criar conta');

    esperaErro('Nome', 'Informe seu nome');
    esperaErro('E-mail', 'E-mail inválido');
    esperaErro('Senha', 'A senha precisa ter pelo menos 8 caracteres');
    await esperaFoco('Nome');
    // Corrigido o primeiro, o foco vai ao próximo recusado, e o erro antigo some.
    digitar('Nome', 'Ana');
    await enviar('Criar conta');
    expect(campo('Nome')).not.toHaveAttribute('aria-invalid');
    await esperaFoco('E-mail');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('CA-4: e-mail já usado mostra a mensagem no campo E-mail, com o link para /entrar', async () => {
    fetchMock.mockImplementation(resposta(409));
    render(<CadastroForm />);
    preencherCadastro();
    await enviar('Criar conta');

    esperaErro('E-mail', 'Já existe uma conta com esse e-mail. Entrar');
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    expect(screen.getByRole('alert')).toContainElement(screen.getByRole('link', { name: 'Entrar' }));
    await esperaFoco('E-mail');
    expect(botao('Criar conta')).toBeEnabled();
    expect(navegar).not.toHaveBeenCalled();
  });
});

describe('entrar', () => {
  it('CA-7: a combinação certa envia o JSON e abre /tarefas', async () => {
    render(<EntrarForm />);
    preencherEntrada(' Ana@Exemplo.com ', 'segredo1');
    await enviar('Entrar');

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/auth/entrar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ana@exemplo.com', senha: 'segredo1' }),
    });
    expect(navegar).toHaveBeenCalledExactlyOnceWith('/tarefas');
  });

  it('CA-3: campos vazios em /entrar pedem o e-mail e a senha, sem pedido', async () => {
    render(<EntrarForm />);
    await enviar('Entrar');

    esperaErro('E-mail', 'E-mail inválido');
    esperaErro('Senha', 'Informe sua senha');
    await esperaFoco('E-mail');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('CA-8: o 401 mostra "E-mail ou senha incorretos" no formulário, sem apontar campo, e mantém o e-mail', async () => {
    fetchMock.mockImplementation(resposta(401));
    render(<EntrarForm />);
    preencherEntrada();
    await enviar('Entrar');

    expect(screen.getByRole('alert')).toHaveTextContent('E-mail ou senha incorretos');
    expect(campo('E-mail')).not.toHaveAttribute('aria-invalid');
    expect(campo('Senha')).not.toHaveAttribute('aria-invalid');
    expect(campo('E-mail')).toHaveValue('ana@exemplo.com');
    expect(botao('Entrar')).toBeEnabled();
    expect(navegar).not.toHaveBeenCalled();
  });
});

describe.each(formularios)('formulário de $tela', ({ Form, acao, preencher, falha }) => {
  it('CA-5: "Mostrar senha" mostra o texto, vira "Ocultar senha" e não envia', () => {
    render(<Form />);
    digitar('Senha', 'senha-segura');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));

    expect(campo('Senha')).toHaveAttribute('type', 'text');
    expect(campo('Senha')).toHaveValue('senha-segura');
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(campo('Senha')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('CA-6: com o envio em andamento o botão fica desabilitado, e clique duplo ou Enter fazem um pedido só', async () => {
    fetchMock.mockImplementation(() => new Promise<Response>(() => {}));
    render(<Form />);
    preencher();
    const enviarBotao = botao(acao);
    const form = enviarBotao.closest('form')!;
    // Os dois cliques antes de qualquer re-render, como um clique duplo rápido.
    await act(async () => {
      enviarBotao.click();
      enviarBotao.click();
    });

    expect(enviarBotao).toBeDisabled();
    // Enter num campo envia o formulário.
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('CA-6: a página restaurada pelo "voltar" depois do envio libera o botão', async () => {
    render(<Form />);
    preencher();
    await enviar(acao);
    expect(botao(acao)).toBeDisabled();

    act(() => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    expect(botao(acao)).toBeEnabled();
    await enviar(acao);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('CA-9: o 429 mostra "Muitas tentativas" e libera o botão', async () => {
    fetchMock.mockImplementation(resposta(429));
    render(<Form />);
    preencher();
    await enviar(acao);

    expect(screen.getByRole('alert')).toHaveTextContent('Muitas tentativas. Tente de novo em alguns minutos.');
    expect(botao(acao)).toBeEnabled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it.each([
    ['rede caída', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['erro 500', resposta(500)],
    ['erro 503', resposta(503)],
  ])('CA-10: %s mostra a falha, mantém os campos e o botão volta a funcionar', async (_, falhar) => {
    fetchMock.mockImplementation(falhar);
    render(<Form />);
    preencher();
    await enviar(acao);

    expect(screen.getByRole('alert')).toHaveTextContent(falha);
    expect(campo('E-mail')).toHaveValue('ana@exemplo.com');
    expect(campo('Senha')).toHaveValue('senha-segura');
    expect(navegar).not.toHaveBeenCalled();

    // Tentar de novo funciona, e o aviso antigo sai.
    fetchMock.mockImplementation(resposta(200));
    await enviar(acao);
    await waitFor(() => expect(navegar).toHaveBeenCalledWith('/tarefas'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('volta à página pedida', () => {
  const abrirEm = (endereco: string) => window.history.pushState(null, '', endereco);
  afterEach(() => abrirEm('/'));

  it.each(formularios)('CA-2: no formulário de $tela, depois de enviar abre a página pedida', async ({ Form, acao, preencher }) => {
    abrirEm('/entrar?volta=%2Fkanban%2F2');
    render(<Form />);
    preencher();
    await enviar(acao);
    expect(navegar).toHaveBeenCalledWith('/kanban/2');
  });

  it.each(formularios)('CA-3: no formulário de $tela, um destino de fora vai para /tarefas', async ({ Form, acao, preencher }) => {
    abrirEm('/entrar?volta=%2F%2Fexemplo.com');
    render(<Form />);
    preencher();
    await enviar(acao);
    expect(navegar).toHaveBeenCalledWith('/tarefas');
  });

  it('CA-2: os links entre as duas telas levam o destino junto', () => {
    abrirEm('/entrar?volta=%2Fmural');
    render(<><EntrarForm /><CadastroForm /></>);
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro?volta=%2Fmural');
    expect(screen.getByRole('link', { name: 'Já tenho conta' })).toHaveAttribute('href', '/entrar?volta=%2Fmural');
  });
});
