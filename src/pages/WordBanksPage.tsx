import { useNavigate } from 'react-router-dom'
import { useAppContext } from '../store/AppContext'

function DeleteBankButton({ bankId, bankName }: { bankId: string; bankName: string }) {
  const { dispatch } = useAppContext()
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        if (confirm(`确定要删除词库「${bankName}」吗？`)) {
          dispatch({ type: 'DELETE_BANK', payload: { bankId } })
        }
      }}
      className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-danger)] rounded-xl hover:bg-[var(--color-danger-bg)] transition-all"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
      </svg>
    </button>
  )
}

export default function WordBanksPage() {
  const navigate = useNavigate()
  const { state } = useAppContext()
  const builtin = state.wordBanks.filter(b => b.isBuiltin)
  const custom = state.wordBanks.filter(b => !b.isBuiltin)

  return (
    <div className="max-w-lg mx-auto px-5 py-6 animate-fade-up">
      <section className="mb-8">
        <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-4">内置词库</div>
        <div className="space-y-2">
          {builtin.map(bank => (
            <div key={bank.id} className="bg-white rounded-2xl px-5 py-4 border border-[var(--color-border-light)]">
              <div className="font-medium text-[var(--color-text)]">{bank.name}</div>
              <div className="text-sm text-[var(--color-text-muted)] mt-0.5">{bank.description} · {bank.words.length} 词</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest">自定义词库</div>
          <button
            onClick={() => navigate('/word-banks/new')}
            className="text-xs font-medium text-[var(--color-accent)] hover:text-[var(--color-accent-light)] transition-colors"
          >
            + 新建
          </button>
        </div>

        {custom.length === 0 ? (
          <div className="text-center py-16 text-sm text-[var(--color-text-muted)]">
            还没有自定义词库
          </div>
        ) : (
          <div className="space-y-2">
            {custom.map(bank => (
              <div
                key={bank.id}
                className="bg-white rounded-2xl px-5 py-4 border border-[var(--color-border-light)] flex items-center justify-between hover:shadow-[var(--color-shadow-md)] hover:border-transparent transition-all duration-300 cursor-pointer"
                onClick={() => navigate(`/word-banks/${bank.id}`)}
              >
                <div>
                  <div className="font-medium text-[var(--color-text)]">{bank.name}</div>
                  <div className="text-sm text-[var(--color-text-muted)] mt-0.5">
                    {bank.description || '自定义'} · {bank.words.length} 词
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <DeleteBankButton bankId={bank.id} bankName={bank.name} />
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-[var(--color-text-muted)]">
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
