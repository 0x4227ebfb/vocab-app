import { useNavigate } from 'react-router-dom'
import { useAppContext } from '../store/AppContext'
import { getDueCount } from '../utils/ebbinghaus'
import { computeBankProgress, formatProgress } from '../utils/bankProgress'
import Heatmap from '../components/heatmap/Heatmap'

function formatTime(s: number): string {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h > 0) return `${h}时${m}分`
  if (m > 0) return `${m}分钟`
  return `${s}秒`
}

export default function HomePage() {
  const navigate = useNavigate()
  const { state, startQuiz, dispatch } = useAppContext()
  const dueCount = getDueCount(state.wrongBook)
  const builtin = state.wordBanks.filter(b => b.isBuiltin)
  const custom = state.wordBanks.filter(b => !b.isBuiltin)

  const totalSessions = state.sessionHistory.length

  return (
    <div className="max-w-lg mx-auto px-5 py-8 animate-fade-up">
      {/* Stats row */}
      <div className="flex items-center gap-6 mb-10 px-1">
        <div>
          <div className="text-2xl font-light text-[var(--color-accent)] tracking-tight">
            {formatTime(state.totalStudyTime)}
          </div>
          <div className="text-xs text-[var(--color-text-muted)] mt-1">累计学习</div>
        </div>
        <div className="w-px h-8 bg-[var(--color-border-light)]" />
        <div>
          <div className="text-2xl font-light text-[var(--color-text)] tracking-tight">
            {totalSessions}<span className="text-base text-[var(--color-text-muted)]">次</span>
          </div>
          <div className="text-xs text-[var(--color-text-muted)] mt-1">完成学习</div>
        </div>
        <div className="w-px h-8 bg-[var(--color-border-light)]" />
        <div>
          <div className="text-2xl font-light text-[var(--color-text)] tracking-tight">
            {state.wrongBook.length}<span className="text-base text-[var(--color-text-muted)]">词</span>
          </div>
          <div className="text-xs text-[var(--color-text-muted)] mt-1">错词积累</div>
        </div>
      </div>

      {/* Heatmap */}
      <div className="mb-8">
        <Heatmap />
      </div>

      {/* Review alert */}
      {dueCount > 0 && (
        <button
          onClick={() => { startQuiz('review', true); navigate('/quiz/review') }}
          className="w-full mb-8 p-5 bg-[var(--color-accent-bg)] rounded-2xl text-left hover:bg-[var(--color-accent-bg)]/80 transition-all duration-300 group"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-[var(--color-accent)] text-sm">艾宾浩斯复习提醒</div>
              <div className="text-[var(--color-accent-light)] mt-1 text-sm">
                {dueCount} 个单词待复习
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-[var(--color-accent)]/10 flex items-center justify-center text-[var(--color-accent)] group-hover:bg-[var(--color-accent)]/20 transition-all">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </div>
          </div>
        </button>
      )}

      {/* Built-in banks */}
      <section className="mb-8">
        <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-4 px-1">
          内置词库
        </div>
        <div className="space-y-2.5">
          {builtin.map(bank => {
            const progress = computeBankProgress(state.sessionHistory, bank.id, bank.words.length)
            return (
            <div
              key={bank.id}
              className="p-5 bg-white rounded-2xl border border-[var(--color-border-light)] hover:shadow-[var(--color-shadow-md)] hover:border-transparent transition-all duration-300 group"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => { startQuiz(bank.id); navigate(`/quiz/${bank.id}`) }}>
                  <div className="font-medium text-[var(--color-text)]">{bank.name}</div>
                  <div className="text-sm text-[var(--color-text-muted)] mt-0.5">
                    {bank.description} · {bank.words.length} 词
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1 bg-[var(--color-border-light)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[var(--color-accent)] rounded-full transition-all duration-500"
                        style={{ width: formatProgress(progress) }}
                      />
                    </div>
                    <span className="text-[10px] text-[var(--color-text-muted)] tabular-nums shrink-0">
                      {progress.correctUnique}/{progress.total}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => navigate(`/dictation/${bank.id}`)}
                    title="听写模式"
                    className="w-8 h-8 rounded-full bg-[var(--color-accent-bg)] flex items-center justify-center text-[var(--color-accent)] hover:bg-[var(--color-accent)]/20 transition-all duration-200"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
                      <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
                    </svg>
                  </button>
                  <button
                    onClick={() => { startQuiz(bank.id); navigate(`/quiz/${bank.id}`) }}
                    title="拼写测验"
                    className="w-8 h-8 rounded-full bg-[var(--color-bg-input)] flex items-center justify-center text-[var(--color-text-muted)] group-hover:bg-[var(--color-text)] group-hover:text-white transition-all duration-300"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="5 3 19 12 5 21 5 3"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )})}
        </div>
      </section>

      {/* Custom banks */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4 px-1">
          <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest">
            自定义词库
          </div>
          <button
            onClick={() => navigate('/word-banks')}
            className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            管理 →
          </button>
        </div>
        {custom.length === 0 ? (
          <button
            onClick={() => navigate('/word-banks/new')}
            className="w-full py-8 border-2 border-dashed border-[var(--color-border)] rounded-2xl text-center hover:border-[var(--color-accent)]/30 transition-all duration-300 group"
          >
            <div className="text-3xl text-[var(--color-border)] group-hover:text-[var(--color-accent)]/40 transition-colors mb-2 font-light">+</div>
            <div className="text-sm text-[var(--color-text-muted)]">创建自定义词库</div>
          </button>
        ) : (
          <div className="space-y-2.5">
            {custom.map(bank => {
              const progress = computeBankProgress(state.sessionHistory, bank.id, bank.words.length)
              return (
              <div
                key={bank.id}
                className={`p-5 bg-white rounded-2xl border border-[var(--color-border-light)] hover:shadow-[var(--color-shadow-md)] hover:border-transparent transition-all duration-300 group ${bank.words.length === 0 ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => { if (bank.words.length > 0) { startQuiz(bank.id); navigate(`/quiz/${bank.id}`) } }}
                  >
                    <div className="font-medium text-[var(--color-text)]">{bank.name}</div>
                    <div className="text-sm text-[var(--color-text-muted)] mt-0.5">
                      {bank.description || '自定义'} · {bank.words.length} 词
                    </div>
                    {bank.words.length > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex-1 h-1 bg-[var(--color-border-light)] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[var(--color-accent)] rounded-full transition-all duration-500"
                            style={{ width: formatProgress(progress) }}
                          />
                        </div>
                        <span className="text-[10px] text-[var(--color-text-muted)] tabular-nums shrink-0">
                          {progress.correctUnique}/{progress.total}
                        </span>
                      </div>
                    )}
                  </div>
                  {bank.words.length > 0 && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => navigate(`/dictation/${bank.id}`)}
                        title="听写模式"
                        className="w-8 h-8 rounded-full bg-[var(--color-accent-bg)] flex items-center justify-center text-[var(--color-accent)] hover:bg-[var(--color-accent)]/20 transition-all duration-200"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
                          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
                        </svg>
                      </button>
                      <button
                        onClick={() => { startQuiz(bank.id); navigate(`/quiz/${bank.id}`) }}
                        title="拼写测验"
                        className="w-8 h-8 rounded-full bg-[var(--color-bg-input)] flex items-center justify-center text-[var(--color-text-muted)] group-hover:bg-[var(--color-text)] group-hover:text-white transition-all duration-300"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polygon points="5 3 19 12 5 21 5 3"/>
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )})}
          </div>
        )}
      </section>

      {/* Bottom nav */}
      <div className="flex gap-2.5">
        <button
          onClick={() => navigate('/speaking')}
          className="flex-1 py-3.5 bg-white rounded-2xl text-sm text-[var(--color-text-secondary)] hover:shadow-[var(--color-shadow-md)] transition-all duration-300 flex items-center justify-center gap-2 border border-[var(--color-border-light)] hover:border-transparent"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          口语
        </button>
        <button
          onClick={() => navigate('/wrong-book')}
          className="flex-1 py-3.5 bg-white rounded-2xl text-sm text-[var(--color-text-secondary)] hover:shadow-[var(--color-shadow-md)] transition-all duration-300 flex items-center justify-center gap-2 border border-[var(--color-border-light)] hover:border-transparent"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
          错词本
          {state.wrongBook.length > 0 && (
            <span className="text-xs text-[var(--color-text-muted)]">({state.wrongBook.length})</span>
          )}
        </button>
        <button
          onClick={() => navigate('/stats')}
          className="flex-1 py-3.5 bg-white rounded-2xl text-sm text-[var(--color-text-secondary)] hover:shadow-[var(--color-shadow-md)] transition-all duration-300 flex items-center justify-center gap-2 border border-[var(--color-border-light)] hover:border-transparent"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
          </svg>
          统计
        </button>
      </div>

      {/* Settings */}
      <div className="mt-6 bg-white rounded-2xl border border-[var(--color-border-light)] p-4">
        <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-3">偏好设置</div>
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-[var(--color-text)]">自动朗读</span>
            <button
              onClick={() => dispatch({ type: 'UPDATE_SETTINGS', payload: { autoPronounce: !state.settings.autoPronounce } })}
              className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${state.settings.autoPronounce ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-border)]'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${state.settings.autoPronounce ? 'translate-x-5' : ''}`} />
            </button>
          </label>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--color-text)]">错误处理</span>
            <div className="flex bg-[var(--color-bg-input)] rounded-lg p-0.5">
              <button
                onClick={() => dispatch({ type: 'UPDATE_SETTINGS', payload: { wrongMode: 'auto' } })}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 ${state.settings.wrongMode === 'auto' ? 'bg-white text-[var(--color-text)] shadow-sm' : 'text-[var(--color-text-muted)]'}`}
              >
                自动跳过
              </button>
              <button
                onClick={() => dispatch({ type: 'UPDATE_SETTINGS', payload: { wrongMode: 'manual' } })}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 ${state.settings.wrongMode === 'manual' ? 'bg-white text-[var(--color-text)] shadow-sm' : 'text-[var(--color-text-muted)]'}`}
              >
                手动纠正
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
