/** Ilustração dos estados vazios; `filtered` troca o visto pelo xis. */
export function EmptyIllustration({ filtered = false }: { filtered?: boolean }) {
  return (
    <svg className="empty-art" viewBox="0 0 128 96" aria-hidden="true" focusable="false">
      <path className="empty-art-shadow" d="M22 77c0-7 19-13 42-13s42 6 42 13-19 13-42 13-42-6-42-13Z" />
      <path className="empty-art-paper" d="M39 13h39l14 14v45H39z" />
      <path className="empty-art-fold" d="M78 13v15h14" />
      <path className="empty-art-line" d="M49 42h24M49 52h31M49 62h20" />
      <circle className="empty-art-spark" cx="30" cy="27" r="5" />
      <path className="empty-art-mark" d={filtered ? 'm99 37 10 10m0-10L99 47' : 'm96 40 5 5 10-12'} />
    </svg>
  );
}

export function LoadingSkeleton() {
  return (
    <div className="todo-skeleton" aria-hidden="true">
      <span className="skeleton-row"><i /><b /></span>
      <span className="skeleton-row"><i /><b /></span>
      <span className="skeleton-row"><i /><b /></span>
    </div>
  );
}
