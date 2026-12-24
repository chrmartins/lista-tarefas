import { emailDeRedefinicao } from './redefinicao.js';

describe('emailDeRedefinicao', () => {
  const link = 'https://fluxo.exemplo.com/redefinir-senha?token=abc_-123';

  it('CA-2: leva o link, o aviso de 1 hora e o primeiro nome', () => {
    const { assunto, texto, html } = emailDeRedefinicao('Ana Souza', link);
    expect(assunto).toBe('Crie uma nova senha no Fluxo');
    expect(texto).toContain(link);
    expect(texto).toContain('Oi, Ana.');
    expect(texto).toContain('1 hora');
    expect(html).toContain(`href="${link}"`);
    expect(html).toContain('1 hora');
  });

  it('CA-2: escapa o nome e o link no HTML', () => {
    const { html } = emailDeRedefinicao('<script>x</script>', 'https://a.b/?x="1"&y=2');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(html).toContain('x=&quot;1&quot;&amp;y=2');
  });
});
