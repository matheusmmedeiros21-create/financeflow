import { FormEvent, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface NewEventInput {
  title: string
  date: string
}

interface EventFormModalProps {
  open: boolean
  defaultDate: string
  onOpenChange: (open: boolean) => void
  onSave: (event: NewEventInput) => void
}

export function EventFormModal({
  open,
  defaultDate,
  onOpenChange,
  onSave,
}: EventFormModalProps) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [submitted, setSubmitted] = useState(false)
  const titleError = submitted && !title.trim()
  const dateError = submitted && !date

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (!title.trim() || !date) return
    onSave({ title: title.trim(), date })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden rounded-2xl border-slate-200 bg-white p-0 shadow-2xl">
        <DialogHeader className="border-b border-slate-100 px-6 py-5 pr-14">
          <DialogTitle className="text-xl font-bold tracking-tight text-slate-950">
            Novo compromisso
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm leading-5 text-slate-500">
            Adicione um título e a data de vencimento ao calendário financeiro.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-5 px-6 py-6">
            <label className="block text-sm font-semibold text-slate-800">
              Título do compromisso
              <input
                autoFocus
                value={title}
                onChange={event => setTitle(event.target.value)}
                aria-invalid={titleError}
                aria-describedby={titleError ? 'event-title-error' : undefined}
                placeholder="Ex.: Renovação de contrato"
                className={`mt-2 w-full rounded-xl border bg-white px-3.5 py-2.5 font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${titleError ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'}`}
              />
              {titleError && (
                <span id="event-title-error" className="mt-1.5 block text-xs font-medium text-rose-600">
                  Informe o título do compromisso.
                </span>
              )}
            </label>

            <label className="block text-sm font-semibold text-slate-800">
              Data de vencimento
              <input
                type="date"
                value={date}
                onChange={event => setDate(event.target.value)}
                aria-invalid={dateError}
                aria-describedby={dateError ? 'event-date-error' : undefined}
                className={`mt-2 w-full rounded-xl border bg-white px-3.5 py-2.5 font-normal text-slate-900 outline-none transition focus:ring-2 ${dateError ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'}`}
              />
              {dateError && (
                <span id="event-date-error" className="mt-1.5 block text-xs font-medium text-rose-600">
                  Selecione uma data de vencimento.
                </span>
              )}
            </label>
          </div>

          <DialogFooter className="gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:space-x-0">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-[0.98]"
            >
              Salvar compromisso
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
