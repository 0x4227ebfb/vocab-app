import type { WrongRecord } from '../../types'
import RootDisplay from '../roots/RootDisplay'
import { speak } from '../../utils/speech'

interface Props {
  record: WrongRecord | null
  onClose: () => void
}

export default function WordDetailModal({ record, onClose }: Props) {
  if (!record) return null

  const wordObj = {
    english: record.english,
    chinese: record.chinese,
    pronunciation: record.pronunciation,
    roots: (record as WrongRecord & { roots?: { part: string; meaning: string }[] }).roots,
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--color-text)]/20 backdrop-blur-sm flex items-center justify-center p-5 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl p-7 w-full max-w-sm animate-scale-in shadow-[var(--color-shadow-lg)]"
        onClick={e => e.stopPropagation()}
      >
        <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-5">
          单词详情
        </div>

        <div className="space-y-4">
          <div>
            <div className="text-2xl font-semibold text-[var(--color-text)] tracking-tight">
              {record.english}
            </div>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-base text-[var(--color-text-muted)] font-light">
                {record.pronunciation}
              </span>
              <button
                onClick={(e) => { e.stopPropagation(); speak(record.english) }}
                className="p-1.5 text-[var(--color-accent)] hover:text-[var(--color-accent-light)] rounded-lg hover:bg-[var(--color-accent-bg)] transition-all"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
                </svg>
              </button>
            </div>
          </div>

          <div>
            <div className="text-[var(--color-text-muted)] text-sm mb-1">释义</div>
            <div className="text-lg text-[var(--color-text)]">{record.chinese}</div>
          </div>

          <div>
            <div className="text-[var(--color-text-muted)] text-sm mb-1">错误统计</div>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-[var(--color-danger)] font-medium">{record.errorCount} 次错误</span>
              <span className="text-[var(--color-text-muted)]">
                当前阶段：{['未安排', '第1天', '第2天', '第4天', '第7天', '第15天', '第30天'][record.currentStage] || `阶段${record.currentStage}`}
              </span>
            </div>
          </div>

          {/* Try to find root data from the word bank */}
          {wordObj.roots && wordObj.roots.length > 0 && (
            <RootDisplay roots={wordObj.roots} />
          )}
        </div>

        <button
          onClick={onClose}
          className="w-full mt-6 py-3 bg-[var(--color-bg-input)] text-[var(--color-text)] rounded-2xl font-medium text-sm hover:bg-[var(--color-bg-hover)] transition-colors"
        >
          关闭
        </button>
      </div>
    </div>
  )
}
