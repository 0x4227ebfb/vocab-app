import { useMemo } from 'react'
import type { Word } from '../../types'
import RootDisplay from '../roots/RootDisplay'

interface Props {
  word: Word
  isCorrect: boolean
  visible: boolean
}

const PRAISES = [
  '干得漂亮！',
  '真棒！',
  '太厉害了！',
  '完美拼写！',
  '你已经掌握这个词了！',
]

const ENCOURAGEMENTS = [
  '试试这样记：',
  '加油！看看这些小提示：',
  '没关系，记住它的特点：',
]

function stablePick(wordId: string, list: string[]): string {
  let hash = 0
  for (let i = 0; i < wordId.length; i++) {
    hash = ((hash << 5) - hash + wordId.charCodeAt(i)) | 0
  }
  return list[Math.abs(hash) % list.length]
}

export default function MascotBubble({ word, isCorrect, visible }: Props) {
  const praise = useMemo(() => stablePick(word.id, PRAISES), [word.id])
  const encourage = useMemo(() => stablePick(word.id, ENCOURAGEMENTS), [word.id])

  if (!visible) return null

  const emoji = isCorrect ? '🦉' : '🦉'
  const title = isCorrect ? praise : encourage

  const hasExtensions = word.roots || word.mnemonic || word.collocations || word.synonyms

  return (
    <div className="animate-scale-in bg-white rounded-2xl border border-[var(--color-border-light)] p-4 shadow-[var(--color-shadow-md)]">
      {/* Mascot header */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-2xl">{emoji}</span>
        <span className={`text-sm font-medium ${isCorrect ? 'text-[var(--color-success)]' : 'text-[var(--color-accent)]'}`}>
          {title}
        </span>
      </div>

      {/* Word info */}
      <div className="flex items-center gap-2 mb-2">
        <span className="font-semibold text-[var(--color-text)]">{word.english}</span>
        <span className="text-xs text-[var(--color-text-muted)]">{word.pronunciation}</span>
        <span className="text-sm text-[var(--color-text-secondary)]">{word.chinese}</span>
      </div>

      {/* Extensions */}
      {hasExtensions ? (
        <div className="space-y-2 mt-3">
          {word.roots && word.roots.length > 0 && (
            <RootDisplay roots={word.roots} />
          )}

          {word.mnemonic && (
            <div className="flex items-start gap-2 text-sm">
              <span className="text-xs shrink-0 mt-0.5">💡</span>
              <span className="text-[var(--color-text-secondary)]">{word.mnemonic}</span>
            </div>
          )}

          {word.collocations && word.collocations.length > 0 && (
            <div className="flex items-start gap-2 text-sm">
              <span className="text-xs shrink-0 mt-0.5">📝</span>
              <span className="text-[var(--color-text-secondary)]">
                搭配：{word.collocations.join(' · ')}
              </span>
            </div>
          )}

          {word.synonyms && word.synonyms.length > 0 && (
            <div className="flex items-start gap-2 text-sm">
              <span className="text-xs shrink-0 mt-0.5">🔄</span>
              <span className="text-[var(--color-text-secondary)]">
                近义：{word.synonyms.join('、')}
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="text-xs text-[var(--color-text-muted)] mt-2">
          {isCorrect ? '继续加油，你离目标越来越近！' : '再试一次，熟能生巧！'}
        </div>
      )}
    </div>
  )
}
