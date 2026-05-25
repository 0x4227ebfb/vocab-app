import { useNavigate } from 'react-router-dom'
import { speakingTopics } from '../data/ielts-speaking'

const partLabels: Record<string, string> = {
  part1: 'Part 1 · 个人话题',
  part2: 'Part 2 · 长时间陈述',
  part3: 'Part 3 · 深入讨论',
}

const partBg: Record<string, string> = {
  part1: 'bg-[var(--color-success-bg)] text-[var(--color-success)]',
  part2: 'bg-[var(--color-accent-bg)] text-[var(--color-accent)]',
  part3: 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
}

export default function SpeakingPage() {
  const navigate = useNavigate()

  const groups = ['part1', 'part2', 'part3'].map(cat => ({
    cat,
    label: partLabels[cat],
    topics: speakingTopics.filter(t => t.category === cat),
  }))

  return (
    <div className="max-w-lg mx-auto px-5 py-8 animate-fade-up">
      <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-6 px-1">
        雅思口语练习
      </div>

      <div className="space-y-8">
        {groups.map(group => (
          <section key={group.cat}>
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium mb-3 ${partBg[group.cat]}`}>
              {group.label}
            </div>
            <div className="space-y-2">
              {group.topics.map(topic => (
                <button
                  key={topic.id}
                  onClick={() => navigate(`/speaking/${topic.id}`)}
                  className="w-full p-4 bg-white rounded-2xl border border-[var(--color-border-light)] hover:shadow-[var(--color-shadow-md)] hover:border-transparent transition-all duration-300 text-left group"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-medium text-[var(--color-text)] text-sm">{topic.title}</div>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-[var(--color-text-muted)] group-hover:text-[var(--color-text)] transition-colors">
                      <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)] mt-1 line-clamp-1">
                    {topic.prompt.split('\n')[0]}
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
