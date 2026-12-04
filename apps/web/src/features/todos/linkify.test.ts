import { expect, it } from 'vitest';
import { linkify } from './linkify';

it('CA-7: só http e https viram link e a pontuação final fica fora', () => {
  expect(linkify('veja https://a.com/x, e http://b.org.')).toEqual([
    { type: 'text', text: 'veja ' },
    { type: 'link', text: 'https://a.com/x', href: 'https://a.com/x' },
    { type: 'text', text: ', e ' },
    { type: 'link', text: 'http://b.org', href: 'http://b.org' },
    { type: 'text', text: '.' },
  ]);
  expect(linkify('(https://a.com)')).toEqual([
    { type: 'text', text: '(' },
    { type: 'link', text: 'https://a.com', href: 'https://a.com' },
    { type: 'text', text: ')' },
  ]);
});

it('CA-7: outros esquemas e endereços sem esquema ficam como texto', () => {
  for (const text of ['javascript:alert(1)', 'mailto:a@b.com', 'ftp://x.com/a', 'data:text/html,oi', 'www.exemplo.com', 'https://']) {
    expect(linkify(text)).toEqual([{ type: 'text', text }]);
  }
});
