export type TextPart = { type: 'text'; text: string } | { type: 'link'; text: string; href: string };

const URL_PATTERN = /(?<![A-Za-z0-9])https?:\/\/[^\s]+/g;
const TRAILING_PUNCTUATION = /[.,;:!?)]+$/;

/** Separa o texto em trechos; só `http://` e `https://` viram link, o resto é texto puro. */
export function linkify(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  const push = (value: string) => {
    if (!value) return;
    const previous = parts.at(-1);
    if (previous?.type === 'text') previous.text += value;
    else parts.push({ type: 'text', text: value });
  };
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = match[0].replace(TRAILING_PUNCTUATION, '');
    push(text.slice(last, match.index));
    last = match.index + match[0].length;
    if (/^https?:\/\/$/i.test(url)) {
      push(match[0]);
    } else {
      parts.push({ type: 'link', text: url, href: url });
      push(match[0].slice(url.length));
    }
  }
  push(text.slice(last));
  return parts;
}
