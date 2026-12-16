/**
 * Marca "Fluxo": três raias escalonadas (a última no acento lilás) e o nome desenhado em traços.
 * Barras e nome seguem `currentColor` (o texto do cabeçalho em cada tema); a raia lilás usa
 * `--color-brand-accent`, só enfeite (no claro fica abaixo de 3:1 e o nome carrega a leitura).
 * O nome acessível "Fluxo" vem do `aria-label`: dentro do `h1`, o título continua sendo "Fluxo".
 */
export function LogoFluxo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 -6 230.9 60" role="img" aria-label="Fluxo" focusable="false">
      <g transform="translate(-8 -11.2) scale(1.1)" fill="none" strokeLinecap="round" strokeWidth="10">
        <path stroke="currentColor" d="M12 17H32" />
        <path stroke="currentColor" d="M19 32H44" />
        <path stroke="var(--color-brand-accent)" d="M30 47H52" />
      </g>
      <g transform="translate(78.4 0)" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="square" strokeLinejoin="miter">
        <path d="M3.5 44.5V3.5H27M3.5 23.5H22" />
        <path d="M39.5 3.5V44.5" />
        <path d="M54 19.5V33a11.5 11.5 0 0 0 23 0V19.5M77 33V44.5" />
        <path d="M89 19.5L112 44.5M112 19.5L89 44.5" />
        <circle cx="136.5" cy="32" r="12.5" />
      </g>
    </svg>
  );
}
