interface Props {
  icon?: string
  title: string
  description?: string
}

export default function EmptyState({ icon = '📖', title, description }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <span className="text-5xl mb-4">{icon}</span>
      <h3 className="text-lg font-medium text-[var(--color-text)] mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-[var(--color-text-muted)] max-w-xs">{description}</p>
      )}
    </div>
  )
}
