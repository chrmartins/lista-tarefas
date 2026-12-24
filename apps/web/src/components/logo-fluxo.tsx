import './logo-fluxo.css';

/**
 * Marca "Fluxo": três raias escalonadas (a última no acento) e o nome em texto.
 * O nome acessível vem do `aria-label`: dentro do `h1`, o título continua sendo "Fluxo".
 */
export function LogoFluxo({ className }: { className?: string }) {
  return (
    <span className={className ? `logo-fluxo ${className}` : 'logo-fluxo'} role="img" aria-label="Fluxo">
      <svg viewBox="8 12 50 40" aria-hidden="true" focusable="false">
        <path d="M13 18H31" />
        <path d="M20 32H45" />
        <path className="logo-fluxo-acento" d="M31 46H52" />
      </svg>
      <span aria-hidden="true">Fluxo</span>
    </span>
  );
}
