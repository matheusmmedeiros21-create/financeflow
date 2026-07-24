import { ChevronDown, ClockAlert, Pencil } from 'lucide-react'
import type { PendingAccount } from '../../agendaData'

interface PendingAccountsProps {
  accounts: PendingAccount[]
  onEdit: (account: PendingAccount) => void
}

export function PendingAccounts({ accounts, onEdit }: PendingAccountsProps) {
  if (accounts.length === 0) return null

  return (
    <details className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50 sm:px-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
          <ClockAlert size={17} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-slate-900">Contas sem data definida</span>
          <span className="mt-0.5 block text-xs text-slate-500">
            {accounts.length} itens da planilha aguardam um vencimento
          </span>
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
          {accounts.length}
        </span>
        <ChevronDown
          size={17}
          className="text-slate-400 transition group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div className="grid gap-2 border-t border-slate-100 bg-slate-50/60 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
        {accounts.map(account => (
          <button
            key={account.id}
            type="button"
            onClick={() => onEdit(account)}
            aria-label={`Editar e agendar ${account.title}`}
            className="group/card flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-slate-800">{account.title}</span>
              <span className="mt-1 block text-[11px] leading-4 text-slate-500">{account.note}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-50 px-2 py-1.5 text-[10px] font-bold text-blue-700 transition group-hover/card:bg-blue-100">
              <Pencil size={11} aria-hidden="true" /> Editar
            </span>
          </button>
        ))}
      </div>
    </details>
  )
}
