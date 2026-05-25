interface Props {
  current: number
  total: number
  className?: string
}

export default function ProgressBar({ current, total, className = '' }: Props) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0

  return (
    <div className={`w-full ${className}`}>
      <div className="flex justify-between text-xs text-[var(--color-text-muted)] mb-1">
        <span>第 {current}/{total} 词</span>
        <span>{pct}%</span>
      </div>
      <div className="h-1.5 bg-[var(--color-bg-input)] rounded-full overflow-hidden">
        <div
          className="h-full bg-[var(--color-primary)] rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
