interface Props {
  seconds: number
  label?: string
  className?: string
}

export default function TimerDisplay({ seconds, label, className = '' }: Props) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  const display = h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`

  return (
    <div className={`flex items-center gap-1.5 text-sm ${className}`}>
      {label && <span className="text-[var(--color-text-muted)]">{label}</span>}
      <span className="font-mono text-[var(--color-text)] tabular-nums">{display}</span>
    </div>
  )
}
