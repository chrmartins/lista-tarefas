/**
 * Tema da interface: a escolha da pessoa (Claro, Escuro ou Sistema) fica no `localStorage` e vira o atributo
 * `data-theme` ("light" ou "dark") no `<html>`, que troca os tokens de cor do `globals.css`.
 * O mesmo cálculo roda no script do `<head>` (antes da primeira pintura, sem piscar) e no seletor do cabeçalho.
 */

export type ThemeChoice = 'claro' | 'escuro' | 'sistema';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'tema';
export const THEME_CHOICES: ReadonlyArray<{ value: ThemeChoice; label: string }> = [
  { value: 'claro', label: 'Claro' },
  { value: 'escuro', label: 'Escuro' },
  { value: 'sistema', label: 'Sistema' },
];
export const LIGHT_QUERY = '(prefers-color-scheme: light)';

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === 'claro' || value === 'escuro' || value === 'sistema';
}

/** "Sistema" segue o `prefers-color-scheme`; sem preferência de claro, fica o escuro (o padrão do app). */
export function resolveTheme(choice: ThemeChoice, systemPrefersLight: boolean): ResolvedTheme {
  if (choice === 'claro') return 'light';
  if (choice === 'escuro') return 'dark';
  return systemPrefersLight ? 'light' : 'dark';
}

/** A escolha salva; sem `localStorage` (bloqueado, servidor) ou com valor estranho, vale "Sistema". */
export function readThemeChoice(): ThemeChoice {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeChoice(saved) ? saved : 'sistema';
  } catch {
    return 'sistema';
  }
}

export function systemPrefersLight(): boolean {
  return typeof matchMedia === 'function' && matchMedia(LIGHT_QUERY).matches;
}

export function applyTheme(choice: ThemeChoice): void {
  document.documentElement.setAttribute('data-theme', resolveTheme(choice, systemPrefersLight()));
}

/**
 * Script do `<head>`: roda enquanto o HTML é lido, antes da pintura. Repete `readThemeChoice` + `resolveTheme`
 * em JavaScript puro (não pode importar nada); `theme.test.ts` confere que os dois dão o mesmo resultado.
 */
export const THEME_SCRIPT = `(function(){try{var c=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(c!=="claro"&&c!=="escuro")c="sistema";var l=c==="claro"||(c==="sistema"&&window.matchMedia&&matchMedia(${JSON.stringify(LIGHT_QUERY)}).matches);document.documentElement.setAttribute("data-theme",l?"light":"dark")}catch(e){}})()`;
