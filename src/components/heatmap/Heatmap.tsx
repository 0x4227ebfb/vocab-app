import { useState, useMemo } from 'react'
import { useAppContext } from '../../store/AppContext'
import { computeDailyStats, computeStreak } from '../../utils/heatmap'

type Metric = 'words' | 'duration' | 'accuracy'

const METRIC_LABELS: Record<Metric, string> = {
  words: '单词数',
  duration: '学习时长',
  accuracy: '正确率',
}

function formatDuration(s: number): string {
  const m = Math.floor(s / 60)
  if (m > 0) return `${m}分`
  return `${s}秒`
}

function getBarColor(value: number, max: number, metric: Metric): string {
  if (value === 0) return 'var(--color-border-light)'
  const ratio = max > 0 ? value / max : 0
  if (metric === 'accuracy') {
    if (value >= 90) return 'var(--color-success)'
    if (value >= 70) return 'var(--color-accent)'
    if (value >= 50) return 'rgba(184, 149, 106, 0.55)'
    return 'var(--color-danger)'
  }
  if (ratio > 0.8) return 'var(--color-accent)'
  if (ratio > 0.5) return 'rgba(184, 149, 106, 0.65)'
  if (ratio > 0.2) return 'rgba(184, 149, 106, 0.4)'
  return 'var(--color-accent-bg)'
}

export default function Heatmap() {
  const { state } = useAppContext()
  const [metric, setMetric] = useState<Metric>('words')

  const { stats, max, streak } = useMemo(() => {
    const daily = computeDailyStats(state.sessionHistory, 30)
    const streakCount = computeStreak(state.sessionHistory)
    const maxVal = daily.reduce((m, d) => Math.max(m, metric === 'words' ? d.words : metric === 'duration' ? d.duration : d.accuracy), 0)
    return { stats: daily, max: maxVal, streak: streakCount }
  }, [state.sessionHistory, metric])

  if (stats.length === 0) return null

  return (
    <div className="bg-white rounded-2xl p-5 border border-[var(--color-border-light)]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest">
            学习统计
          </span>
          <div className="flex bg-[var(--color-bg-input)] rounded-lg p-0.5">
            {(Object.keys(METRIC_LABELS) as Metric[]).map(k => (
              <button
                key={k}
                onClick={() => setMetric(k)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 ${metric === k ? 'bg-white text-[var(--color-text)] shadow-sm' : 'text-[var(--color-text-muted)]'}`}
              >
                {METRIC_LABELS[k]}
              </button>
            ))}
          </div>
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-accent)]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <path d="M17.65 6.35A7.96 7.96 0 0 0 12 4c-3.95 0-7.27 3.04-7.84 6.93-.15 1 .6 1.07 1.1 1.07h.04c.43 0 .82-.34.89-.76.42-2.52 2.68-4.43 5.23-4.43 2.82 0 5.16 2.15 5.53 4.88.04.31.3.53.61.53h.03c.4 0 .72-.38.66-.78a7.04 7.04 0 0 0-.6-2.09zM12 8c-1.93 0-3.5 1.57-3.5 3.5v5.25c0 .41.34.75.75.75s.75-.34.75-.75V15h4v2.5c0 .41.34.75.75.75s.75-.34.75-.75v-6C15.5 9.57 13.93 8 12 8zm-1.5 5.5v-2c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v2h-3z"/>
            </svg>
            <span className="font-medium">{streak} 天连续</span>
          </div>
        )}
      </div>

      {/* Bar chart */}
      <div className="flex items-end gap-[3px] h-[100px] mb-1">
        {stats.map((day) => {
          const value = metric === 'words' ? day.words : metric === 'duration' ? day.duration : day.accuracy
          const height = max > 0 ? Math.max(2, (value / max) * 100) : 0
          const tooltip = metric === 'words'
            ? `${day.date}: ${day.words} 词`
            : metric === 'duration'
              ? `${day.date}: ${formatDuration(day.duration)}`
              : day.words > 0
                ? `${day.date}: ${day.accuracy}%`
                : `${day.date}: -`
          return (
            <div
              key={day.date}
              className="flex-1 min-w-0 group relative"
              title={tooltip}
            >
              <div
                className="w-full rounded-t-sm transition-all duration-200 hover:opacity-80"
                style={{
                  height: `${height}%`,
                  backgroundColor: getBarColor(value, max, metric),
                }}
              />
              {/* Tooltip on hover */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-[var(--color-text)] text-white text-[10px] rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                {tooltip}
              </div>
            </div>
          )
        })}
      </div>

      {/* X-axis: weekday labels every 7 days */}
      <div className="flex">
        {stats.map((day, i) => {
          const d = new Date(day.date + 'T00:00:00')
          const showLabel = d.getDay() === 1 || i === 0 || i === stats.length - 1
          return (
            <div key={i} className="flex-1 min-w-0 text-center">
              {showLabel && (
                <div className="text-[9px] text-[var(--color-text-muted)] mt-1">
                  {d.getMonth() + 1}/{d.getDate()}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
