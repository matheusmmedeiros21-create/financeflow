import { CalendarCheck2, CalendarRange, Clock3, FileQuestion } from 'lucide-react'

interface CalendarSummaryProps {
  monthCount: number
  todayCount: number
  upcomingCount: number
  pendingCount: number
}

const ITEMS = [
  { key: 'monthCount', label: 'No mês', helper: 'registros no mês', icon: CalendarRange, tone: 'blue' },
  { key: 'todayCount', label: 'Hoje', helper: 'registros', icon: CalendarCheck2, tone: 'violet' },
  { key: 'upcomingCount', label: 'Próximos 7 dias', helper: 'registros', icon: Clock3, tone: 'amber' },
  { key: 'pendingCount', label: 'Pendentes', helper: 'sem data definida', icon: FileQuestion, tone: 'emerald' },
] as const

const TONES = {
  blue: 'bg-blue-50 text-blue-700 ring-blue-100',
  violet: 'bg-violet-50 text-violet-700 ring-violet-100',
  amber: 'bg-amber-50 text-amber-700 ring-amber-100',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
} as const

export function CalendarSummary(props: CalendarSummaryProps) {
  return (
    <section aria-label="Resumo do mês" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {ITEMS.map(item => {
        const Icon = item.icon
        return (
          <article
            key={item.key}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.label}</p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{props[item.key]}</p>
                <p className="mt-0.5 text-xs text-slate-500">{item.helper}</p>
              </div>
              <span className={`grid h-9 w-9 place-items-center rounded-xl ring-1 ${TONES[item.tone]}`}>
                <Icon size={17} aria-hidden="true" />
              </span>
            </div>
          </article>
        )
      })}
    </section>
  )
}
