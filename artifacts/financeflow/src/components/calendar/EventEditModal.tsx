import { FormEvent, useState } from 'react'
import { Trash2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { AgendaEvent } from './calendar-types'

interface EditedEventInput {
  title: string
  date: string
}

interface EventEditModalProps {
  open: boolean
  events: AgendaEvent[]
  onOpenChange: (open: boolean) => void
  onSave: (event: EditedEventInput) => Promise<void>
  onDelete?: () => Promise<void>
}

export function EventEditModal({
  open,
  events,
  onOpenChange,
  onSave,
  onDelete,
}: EventEditModalProps) {
  const event = events[0]
  const [title, setTitle] = useState(event?.title ?? '')
  const [date, setDate] = useState(event?.date ?? '')
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const titleError = submitted && !title.trim()
  const dateError = submitted && !date

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (saving) return
    setSubmitted(true)
    if (!title.trim() || !date) return
    setSaving(true)
    setSaveError(null)
    try {
      await onSave({ title: title.trim(), date })
    } catch {
      setSaveError('Não foi possível salvar no calendário público. Tente novamente.')
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!onDelete || saving) return
    if (window.confirm(`Tem certeza que deseja excluir o compromisso "${title || event?.title}"?`)) {
      setSaving(true)
      setSaveError(null)
      try {
        await onDelete()
        onOpenChange(false)
      } catch {
        setSaveError('Não foi possível excluir do calendário público. Tente novamente.')
        setSaving(false)
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={nextOpen => {
      if (!saving) onOpenChange(nextOpen)
    }}>
      <DialogContent className="max-w-md gap-0 overflow-hidden rounded-2xl border-slate-200 bg-white p-0 shadow-2xl">
        <DialogHeader className="border-b border-slate-100 px-6 py-5 pr-14">
          <DialogTitle className="text-xl font-bold tracking-tight text-slate-950">
            Editar compromisso
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm leading-5 text-slate-500">
            Altere o título ou a data de vencimento deste compromisso.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-5 px-6 py-6">
            {events.length > 1 && (
              <p className="rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-3 text-xs leading-5 text-blue-800">
                Esta alteração será aplicada aos {events.length} registros agrupados neste título.
              </p>
            )}

            <label className="block text-sm font-semibold text-slate-800">
              Título do compromisso
              <input
                autoFocus
                value={title}
                onChange={inputEvent => setTitle(inputEvent.target.value)}
                aria-invalid={titleError}
                aria-describedby={titleError ? 'edit-event-title-error' : undefined}
                className={`mt-2 w-full rounded-xl border bg-white px-3.5 py-2.5 font-normal text-slate-900 outline-none transition focus:ring-2 ${titleError ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'}`}
              />
              {titleError && (
                <span id="edit-event-title-error" className="mt-1.5 block text-xs font-medium text-rose-600">
                  Informe o título do compromisso.
                </span>
              )}
            </label>

            <label className="block text-sm font-semibold text-slate-800">
              Data de vencimento
              <input
                type="date"
                value={date}
                onInput={inputEvent => setDate(inputEvent.currentTarget.value)}
                aria-invalid={dateError}
                aria-describedby={dateError ? 'edit-event-date-error' : undefined}
                className={`mt-2 w-full rounded-xl border bg-white px-3.5 py-2.5 font-normal text-slate-900 outline-none transition focus:ring-2 ${dateError ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100' : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'}`}
              />
              {dateError && (
                <span id="edit-event-date-error" className="mt-1.5 block text-xs font-medium text-rose-600">
                  Selecione uma data de vencimento.
                </span>
              )}
            </label>

            {saveError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-semibold text-rose-700">
                {saveError}
              </p>
            )}
          </div>

          <DialogFooter className="flex-row items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:space-x-0">
            {onDelete ? (
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700 shadow-sm transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 active:scale-[0.98]"
              >
                <Trash2 size={14} aria-hidden="true" /> Excluir
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
              >
                {saving ? 'Salvando para todos…' : 'Salvar alterações'}
              </button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
