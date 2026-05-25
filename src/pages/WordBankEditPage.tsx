import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppContext } from '../store/AppContext'
import { importWords, parseWordList } from '../utils/wordLookup'
import type { Word } from '../types'

export default function WordBankEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { state, dispatch } = useAppContext()
  const isNew = !id || id === 'new'

  const bank = isNew ? null : state.wordBanks.find(b => b.id === id)

  const [name, setName] = useState(bank?.name ?? '')
  const [description, setDescription] = useState(bank?.description ?? '')
  const [search, setSearch] = useState('')
  const [newEnglish, setNewEnglish] = useState('')
  const [newChinese, setNewChinese] = useState('')
  const [newPron, setNewPron] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editEnglish, setEditEnglish] = useState('')
  const [editChinese, setEditChinese] = useState('')
  const [editPron, setEditPron] = useState('')
  const [showBulk, setShowBulk] = useState(false)
  const [bulkInput, setBulkInput] = useState('')

  useEffect(() => {
    if (bank) {
      setName(bank.name)
      setDescription(bank.description)
    }
  }, [bank?.id])

  const handleSave = () => {
    if (!name.trim()) return
    if (isNew) {
      dispatch({ type: 'CREATE_BANK', payload: { name: name.trim(), description: description.trim() } })
      navigate('/word-banks')
    } else if (id) {
      dispatch({ type: 'UPDATE_BANK', payload: { bankId: id, name: name.trim(), description: description.trim() } })
      navigate('/word-banks')
    }
  }

  const handleAddWord = () => {
    if (!newEnglish.trim() || !newChinese.trim() || !id) return
    dispatch({
      type: 'ADD_WORD',
      payload: { bankId: id, word: {
        english: newEnglish.trim(),
        chinese: newChinese.trim(),
        pronunciation: newPron.trim() || `/${newEnglish.trim()}/`,
      }},
    })
    setNewEnglish(''); setNewChinese(''); setNewPron('')
  }

  const handleEditWord = (word: Word) => {
    if (!id) return
    dispatch({ type: 'EDIT_WORD', payload: { bankId: id, word: {
      id: word.id,
      english: editEnglish.trim() || word.english,
      chinese: editChinese.trim() || word.chinese,
      pronunciation: editPron.trim() || word.pronunciation,
    }}})
    setEditingId(null)
  }

  const handleDeleteWord = (wordId: string) => {
    if (!id || !confirm('确定删除这个单词吗？')) return
    dispatch({ type: 'DELETE_WORD', payload: { bankId: id, wordId } })
  }

  const words = bank?.words ?? []
  const filtered = words.filter(w =>
    w.english.toLowerCase().includes(search.toLowerCase()) ||
    w.chinese.includes(search)
  )

  if (isNew) {
    return (
      <div className="max-w-lg mx-auto px-5 py-6 animate-fade-up">
        <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-6">创建新词库</div>
        <div className="space-y-4">
          <input
            type="text" value={name} onChange={(e) => setName(e.target.value)}
            placeholder="词库名称" autoFocus
            className="w-full px-4 py-3.5 bg-[var(--color-bg-input)] rounded-2xl text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/30 focus:bg-white transition-all"
          />
          <input
            type="text" value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="描述（可选）"
            className="w-full px-4 py-3.5 bg-[var(--color-bg-input)] rounded-2xl text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/30 focus:bg-white transition-all"
          />
          <button
            onClick={handleSave} disabled={!name.trim()}
            className="w-full py-3.5 bg-[var(--color-text)] text-white rounded-2xl font-medium text-sm hover:bg-black transition-all disabled:opacity-25 disabled:cursor-not-allowed"
          >
            创建词库
          </button>
        </div>
      </div>
    )
  }

  if (!bank) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 text-center">
        <div className="text-[var(--color-text-muted)] mb-4">词库不存在</div>
        <button onClick={() => navigate('/word-banks')} className="text-[var(--color-accent)] text-sm">返回词库列表</button>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-5 py-6 animate-fade-up">
      {/* Bank info */}
      <div className="mb-6">
        <input
          type="text" value={name} onChange={(e) => setName(e.target.value)}
          className="w-full text-xl font-semibold bg-transparent text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/30 rounded-xl px-3 py-1.5 -ml-3 mb-1 tracking-tight"
        />
        <input
          type="text" value={description} onChange={(e) => setDescription(e.target.value)}
          className="w-full text-sm bg-transparent text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/30 rounded-xl px-3 py-1.5 -ml-3"
          placeholder="词库描述…"
        />
        <button
          onClick={handleSave}
          className="mt-3 text-xs font-medium text-[var(--color-accent)] hover:text-[var(--color-accent-light)] transition-colors"
        >
          保存修改
        </button>
      </div>

      {/* Add word */}
      <div className="bg-white rounded-2xl p-4 mb-6 border border-[var(--color-border-light)]">
        <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-3">添加单词</div>
        <div className="flex gap-2 mb-3">
          <input type="text" value={newEnglish} onChange={(e) => setNewEnglish(e.target.value)}
            placeholder="英文" className="flex-1 px-3 py-2.5 bg-[var(--color-bg-input)] rounded-xl text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]/30 focus:bg-white transition-all" />
          <input type="text" value={newChinese} onChange={(e) => setNewChinese(e.target.value)}
            placeholder="中文" className="flex-1 px-3 py-2.5 bg-[var(--color-bg-input)] rounded-xl text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]/30 focus:bg-white transition-all" />
          <input type="text" value={newPron} onChange={(e) => setNewPron(e.target.value)}
            placeholder="音标" className="w-24 px-3 py-2.5 bg-[var(--color-bg-input)] rounded-xl text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]/30 focus:bg-white transition-all" />
        </div>
        <button
          onClick={handleAddWord} disabled={!newEnglish.trim() || !newChinese.trim()}
          className="w-full py-2.5 bg-[var(--color-text)] text-white rounded-xl text-sm font-medium hover:bg-black transition-all disabled:opacity-25 disabled:cursor-not-allowed"
        >
          添加
        </button>
      </div>

      {/* Bulk import */}
      <div className="mb-4">
        {!showBulk ? (
          <button
            onClick={() => setShowBulk(true)}
            className="text-xs font-medium text-[var(--color-accent)] hover:text-[var(--color-accent-light)] transition-colors"
          >
            + 批量导入
          </button>
        ) : (
          <div className="bg-white rounded-2xl p-4 border border-[var(--color-border-light)] animate-fade-in">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest">批量导入</span>
              <button
                onClick={() => { setShowBulk(false); setBulkInput('') }}
                className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
              >
                收起
              </button>
            </div>
            <textarea
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              placeholder="粘贴单词列表（用空格、逗号或换行分隔）&#10;例如：abandon, absorb, abstract, accumulate"
              rows={4}
              className="w-full px-4 py-3 bg-[var(--color-bg-input)] rounded-xl text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]/30 focus:bg-white transition-all resize-none mb-3"
            />
            {bulkInput.trim() && (
              <div className="mb-3 text-xs text-[var(--color-text-muted)]">
                识别到 <span className="font-medium text-[var(--color-text)]">{parseWordList(bulkInput).length}</span> 个单词
              </div>
            )}
            <button
              onClick={() => {
                if (!bulkInput.trim() || !id) return
                const words = importWords(bulkInput)
                for (const word of words) {
                  dispatch({ type: 'ADD_WORD', payload: { bankId: id, word } })
                }
                setBulkInput('')
                setShowBulk(false)
              }}
              disabled={!bulkInput.trim()}
              className="w-full py-2.5 bg-[var(--color-text)] text-white rounded-xl text-sm font-medium hover:bg-black transition-all disabled:opacity-25 disabled:cursor-not-allowed"
            >
              一键导入
            </button>
          </div>
        )}
      </div>

      {/* Search */}
      <input
        type="text" value={search} onChange={(e) => setSearch(e.target.value)}
        placeholder={`搜索 (${filtered.length} 词)…`}
        className="w-full px-4 py-3 bg-[var(--color-bg-input)] rounded-2xl text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/30 focus:bg-white transition-all mb-4"
      />

      {/* Word list */}
      <div className="space-y-1">
        {filtered.map(word => (
          <div key={word.id} className="bg-white rounded-xl px-4 py-3 border border-[var(--color-border-light)]">
            {editingId === word.id ? (
              <div className="flex gap-2">
                <input type="text" defaultValue={word.english} onChange={(e) => setEditEnglish(e.target.value)}
                  className="flex-1 px-2 py-1.5 bg-[var(--color-bg-input)] rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]/30" />
                <input type="text" defaultValue={word.chinese} onChange={(e) => setEditChinese(e.target.value)}
                  className="flex-1 px-2 py-1.5 bg-[var(--color-bg-input)] rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]/30" />
                <input type="text" defaultValue={word.pronunciation} onChange={(e) => setEditPron(e.target.value)}
                  className="w-28 px-2 py-1.5 bg-[var(--color-bg-input)] rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]/30" />
                <button onClick={() => handleEditWord(word)} className="px-3 py-1.5 bg-[var(--color-text)] text-white rounded-lg text-xs font-medium">保存</button>
                <button onClick={() => setEditingId(null)} className="px-3 py-1.5 bg-[var(--color-bg-input)] text-[var(--color-text-muted)] rounded-lg text-xs">取消</button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-[var(--color-text)] text-sm">{word.english}</span>
                  <span className="text-[var(--color-text-muted)] text-sm">{word.chinese}</span>
                  <span className="text-xs text-[var(--color-text-muted)] font-mono">{word.pronunciation}</span>
                </div>
                <div className="flex gap-0.5 ml-2 shrink-0">
                  <button
                    onClick={() => { setEditingId(word.id); setEditEnglish(word.english); setEditChinese(word.chinese); setEditPron(word.pronunciation) }}
                    className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] rounded-lg hover:bg-[var(--color-bg-hover)] transition-all"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button
                    onClick={() => handleDeleteWord(word.id)}
                    className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-danger)] rounded-lg hover:bg-[var(--color-danger-bg)] transition-all"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-12 text-sm text-[var(--color-text-muted)]">没有匹配的单词</div>
        )}
      </div>
    </div>
  )
}
