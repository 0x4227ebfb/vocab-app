import { useLocation, useNavigate } from 'react-router-dom'
import { useAppContext } from '../../store/AppContext'
import { getDueCount } from '../../utils/ebbinghaus'

export default function Header() {
  const location = useLocation()
  const navigate = useNavigate()
  const { state } = useAppContext()
  const dueCount = getDueCount(state.wrongBook)

  const getTitle = () => {
    const path = location.pathname
    if (path === '/') return '单词学习'
    if (path.startsWith('/quiz/')) return ''
    if (path.startsWith('/dictation/')) return ''
    if (path.startsWith('/speaking/')) return ''
    if (path.startsWith('/speaking')) return '雅思口语'
    if (path.startsWith('/wrong-book')) return '错词本'
    if (path.startsWith('/word-banks/new')) return '新建词库'
    if (path.startsWith('/word-banks/')) return '编辑词库'
    if (path.startsWith('/word-banks')) return '词库管理'
    if (path.startsWith('/stats')) return '学习统计'
    return '单词学习'
  }

  const showBack = location.pathname !== '/'
  const title = getTitle()

  if (!title && showBack) {
    return (
      <header className="sticky top-0 z-50 bg-[var(--color-bg)]/80 backdrop-blur-xl border-b border-transparent">
        <div className="max-w-lg mx-auto px-5 h-12 flex items-center">
          <button
            onClick={() => navigate(-1)}
            className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
        </div>
      </header>
    )
  }

  return (
    <header className="sticky top-0 z-50 bg-[var(--color-bg)]/80 backdrop-blur-xl">
      <div className="max-w-lg mx-auto px-5 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {showBack && (
            <button
              onClick={() => navigate(-1)}
              className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            </button>
          )}
          <h1 className="text-[15px] font-medium text-[var(--color-text)] tracking-tight">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          {dueCount > 0 && (
            <button
              onClick={() => navigate('/wrong-book')}
              className="px-3 py-1.5 text-xs bg-[var(--color-accent-bg)] text-[var(--color-accent)] rounded-full hover:bg-[var(--color-accent)]/15 transition-colors font-medium"
            >
              {dueCount} 待复习
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
