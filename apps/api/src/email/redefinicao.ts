export interface TextoDoEmail {
  assunto: string;
  texto: string;
  html: string;
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapar = (valor: string): string => valor.replace(/[&<>"']/g, (c) => ESCAPES[c]!);

/** O e-mail de redefinição de senha, em português. O link vale 1 hora (a regra mora no AuthService). */
export function emailDeRedefinicao(nome: string, link: string): TextoDoEmail {
  const primeiro = nome.trim().split(/\s+/)[0] || 'olá';
  const texto = [
    `Oi, ${primeiro}.`,
    '',
    'Recebemos um pedido para criar uma nova senha no Fluxo. Abra o link abaixo para escolher a nova senha:',
    '',
    link,
    '',
    'O link vale por 1 hora e só pode ser usado uma vez. Se não foi você, ignore este e-mail: sua senha continua a mesma.',
  ].join('\n');
  const html = [
    `<p>Oi, ${escapar(primeiro)}.</p>`,
    '<p>Recebemos um pedido para criar uma nova senha no Fluxo. Clique no botão abaixo para escolher a nova senha:</p>',
    `<p><a href="${escapar(link)}" style="display:inline-block;padding:12px 20px;background:#111;color:#fff;border-radius:8px;text-decoration:none">Criar nova senha</a></p>`,
    `<p>Se o botão não abrir, copie este endereço no navegador:<br>${escapar(link)}</p>`,
    '<p>O link vale por 1 hora e só pode ser usado uma vez. Se não foi você, ignore este e-mail: sua senha continua a mesma.</p>',
  ].join('\n');
  return { assunto: 'Crie uma nova senha no Fluxo', texto, html };
}
