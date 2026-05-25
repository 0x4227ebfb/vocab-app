import type { RootPart } from '../../types'

interface Props {
  roots: RootPart[]
}

export default function RootDisplay({ roots }: Props) {
  if (!roots || roots.length === 0) return null

  return (
    <div className="mt-3 pt-3 border-t border-[var(--color-border-light)]">
      <div className="text-xs text-[var(--color-text-muted)] mb-1.5">词根拆解</div>
      <div className="flex items-center flex-wrap gap-1 text-sm">
        {roots.map((r, i) => (
          <span key={i} className="inline-flex items-center gap-0.5">
            {i > 0 && <span className="text-[var(--color-accent)]/50 mx-0.5">+</span>}
            <span className="font-semibold text-[var(--color-accent)]">{r.part}</span>
            <span className="text-[var(--color-text-muted)] text-xs ml-0.5">({r.meaning})</span>
          </span>
        ))}
      </div>
    </div>
  )
}
