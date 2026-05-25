import { useAppContext } from '../store/AppContext'
import { STAGE_LABELS } from '../utils/ebbinghaus'

function formatTime(s: number): string {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h > 0) return `${h} 时 ${m} 分`
  return `${m} 分钟`
}

export default function StatsPage() {
  const { state, dispatch } = useAppContext()

  const totalSessions = state.sessionHistory.length
  const totalWords = state.sessionHistory.reduce((s, sess) => s + sess.totalWords, 0)
  const totalCorrect = state.sessionHistory.reduce((s, sess) => s + sess.correctCount, 0)
  const avgAccuracy = totalWords > 0 ? Math.round((totalCorrect / totalWords) * 100) : 0

  const stageDist = [0, 0, 0, 0, 0, 0, 0]
  state.wrongBook.forEach(r => {
    if (r.currentStage >= 0 && r.currentStage <= 6) stageDist[r.currentStage]++
  })

  const recentSessions = state.sessionHistory.slice(0, 10)

  return (
    <div className="max-w-lg mx-auto px-5 py-6 animate-fade-up">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 mb-8">
        <div className="bg-white rounded-2xl p-5 border border-[var(--color-border-light)]">
          <div className="text-xs text-[var(--color-text-muted)] mb-2">累计学习</div>
          <div className="text-xl font-light text-[var(--color-accent)] tracking-tight">{formatTime(state.totalStudyTime)}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[var(--color-border-light)]">
          <div className="text-xs text-[var(--color-text-muted)] mb-2">总答题数</div>
          <div className="text-xl font-light text-[var(--color-text)] tracking-tight">{totalWords}<span className="text-sm text-[var(--color-text-muted)]"> 题</span></div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[var(--color-border-light)]">
          <div className="text-xs text-[var(--color-text-muted)] mb-2">学习次数</div>
          <div className="text-xl font-light text-[var(--color-text)] tracking-tight">{totalSessions}<span className="text-sm text-[var(--color-text-muted)]"> 次</span></div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[var(--color-border-light)]">
          <div className="text-xs text-[var(--color-text-muted)] mb-2">正确率</div>
          <div className="text-xl font-light text-[var(--color-success)] tracking-tight">{avgAccuracy}<span className="text-sm">%</span></div>
        </div>
      </div>

      {/* Ebbinghaus stages */}
      {state.wrongBook.length > 0 && (
        <section className="mb-8">
          <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-4">
            复习阶段 · {state.wrongBook.length} 词
          </div>
          <div className="bg-white rounded-2xl p-5 border border-[var(--color-border-light)]">
            <div className="space-y-2.5">
              {stageDist.map((count, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs text-[var(--color-text-muted)] w-12">{STAGE_LABELS[i]}</span>
                  <div className="flex-1 h-4 bg-[var(--color-bg-input)] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        i === 0 ? 'bg-[var(--color-border)]' : i >= 6 ? 'bg-[var(--color-success)]' : 'bg-[var(--color-accent)]'
                      }`}
                      style={{ width: `${state.wrongBook.length > 0 ? (count / state.wrongBook.length) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-xs text-[var(--color-text-muted)] w-6 text-right">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recent sessions */}
      <section className="mb-8">
        <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-4">最近学习</div>
        {recentSessions.length === 0 ? (
          <div className="text-center py-12 text-sm text-[var(--color-text-muted)]">暂无记录</div>
        ) : (
          <div className="space-y-1.5">
            {recentSessions.map((session, i) => {
              const date = new Date(session.startTime)
              return (
                <div
                  key={session.id}
                  className="bg-white rounded-2xl px-5 py-4 border border-[var(--color-border-light)] flex items-center justify-between"
                  style={{ animationDelay: `${i * 30}ms` }}
                >
                  <div>
                    <div className="text-sm font-medium text-[var(--color-text)]">
                      {session.bankName}
                      {session.isReviewSession && (
                        <span className="ml-2 px-1.5 py-0.5 text-xs bg-[var(--color-accent-bg)] text-[var(--color-accent)] rounded-full">复习</span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                      {date.toLocaleDateString('zh-CN')} · {Math.floor(session.duration / 60)}分{session.duration % 60}秒
                    </div>
                  </div>
                  <div className="text-sm font-medium">
                    <span className="text-[var(--color-success)]">{session.correctCount}</span>
                    <span className="text-[var(--color-text-muted)]">/{session.totalWords}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {totalSessions > 0 && (
        <button
          onClick={() => {
            if (confirm('确定要清除所有学习记录吗？此操作不可恢复。')) {
              dispatch({ type: 'RESET_PROGRESS' })
            }
          }}
          className="w-full py-3.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-danger)] transition-colors"
        >
          清除所有记录
        </button>
      )}
    </div>
  )
}
