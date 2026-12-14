/**
 * Script em linha que roda enquanto o HTML é lido (antes da primeira pintura). No cliente o tipo vira `text/plain`:
 * o React não avisa de `<script>` renderizado e o `suppressHydrationWarning` aceita a diferença
 * (receita do guia "Preventing flash before hydration" do Next).
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
