import { useEffect, useRef, useState } from 'react'
import {
  Download,
  ExternalLink,
  FileCode,
  FileImage,
  FileText,
  Paperclip,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  addAttachment,
  deleteAttachment,
  EventAttachment,
  formatFileSize,
  getAttachmentsForEvent,
} from './attachment-storage'
import type { AgendaEvent } from './calendar-types'

interface EventAttachmentsModalProps {
  open: boolean
  event: AgendaEvent | null
  onOpenChange: (open: boolean) => void
  onAttachmentsChanged?: () => void
}

export function EventAttachmentsModal({
  open,
  event,
  onOpenChange,
  onAttachmentsChanged,
}: EventAttachmentsModalProps) {
  const [attachments, setAttachments] = useState<EventAttachment[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open || !event?.id) return
    setLoading(true)
    getAttachmentsForEvent(event.id)
      .then(setAttachments)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [open, event?.id])

  if (!event) return null

  async function handleFiles(files: FileList | File[]) {
    if (!event || files.length === 0) return
    setUploading(true)
    try {
      for (const file of Array.from(files)) {
        await addAttachment(event.id, file)
      }
      const updated = await getAttachmentsForEvent(event.id)
      setAttachments(updated)
      onAttachmentsChanged?.()
    } catch (err) {
      console.error('Error uploading attachment:', err)
      alert('Ocorreu um erro ao anexar o arquivo.')
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(attachment: EventAttachment) {
    if (!event) return
    if (window.confirm(`Tem certeza que deseja excluir o anexo "${attachment.name}"?`)) {
      try {
        await deleteAttachment(attachment.id, event.id)
        const updated = await getAttachmentsForEvent(event.id)
        setAttachments(updated)
        onAttachmentsChanged?.()
      } catch (err) {
        console.error('Error deleting attachment:', err)
      }
    }
  }

  function handleOpenAttachment(attachment: EventAttachment) {
    const newWindow = window.open()
    if (newWindow) {
      if (attachment.type.startsWith('image/')) {
        newWindow.document.write(
          `<html><head><title>${attachment.name}</title></head><body style="margin:0;display:flex;justify-content:center;align-items:center;background:#111;min-height:100vh;"><img src="${attachment.dataUrl}" style="max-width:100%;max-height:100vh;object-fit:contain;" /></body></html>`,
        )
      } else {
        newWindow.location.href = attachment.dataUrl
      }
    }
  }

  function getFileIcon(type: string) {
    if (type.startsWith('image/')) {
      return <FileImage className="h-5 w-5 text-blue-600" />
    }
    if (type.includes('pdf')) {
      return <FileText className="h-5 w-5 text-rose-600" />
    }
    return <FileCode className="h-5 w-5 text-slate-600" />
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg gap-0 overflow-hidden rounded-2xl border-slate-200 bg-white p-0 shadow-2xl">
        <DialogHeader className="border-b border-slate-100 px-6 py-5 pr-14">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <Paperclip size={14} /> Anexos do compromisso
          </div>
          <DialogTitle className="mt-1 text-xl font-bold tracking-tight text-slate-950">
            {event.title}
          </DialogTitle>
          <DialogDescription className="mt-0.5 text-xs text-slate-500">
            Guarde comprovantes, faturas, PDFs e imagens vinculados a este compromisso.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-6 py-5">
          {/* Upload Drop Zone */}
          <div
            onDragOver={e => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={e => {
              e.preventDefault()
              setIsDragging(false)
              if (e.dataTransfer.files) handleFiles(e.dataTransfer.files)
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
              isDragging
                ? 'border-blue-500 bg-blue-50/80 ring-4 ring-blue-100'
                : 'border-slate-200 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={e => {
                if (e.target.files) handleFiles(e.target.files)
              }}
            />
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 text-blue-600">
              <UploadCloud size={24} />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800">
              {uploading ? 'Carregando arquivos...' : 'Clique ou arraste arquivos para anexar'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Suporta PDFs, comprovantes em imagem (PNG, JPG), documentos e faturas.
            </p>
          </div>

          {/* List of Attachments */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Arquivos anexados ({attachments.length})
              </h3>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800"
              >
                <Plus size={14} /> Adicionar anexo
              </button>
            </div>

            {loading ? (
              <p className="py-6 text-center text-xs text-slate-400">Carregando anexos...</p>
            ) : attachments.length === 0 ? (
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-6 text-center">
                <Paperclip className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-xs font-medium text-slate-500">
                  Nenhum arquivo anexado a este compromisso.
                </p>
              </div>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {attachments.map(item => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm transition hover:border-blue-200 hover:shadow-md"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1 pr-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-50 ring-1 ring-slate-100">
                        {getFileIcon(item.type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-900" title={item.name}>
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatFileSize(item.size)} ·{' '}
                          {new Date(item.uploadedAt).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenAttachment(item)}
                        title="Visualizar anexo"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-95"
                      >
                        <ExternalLink size={13} /> Ver
                      </button>
                      <a
                        href={item.dataUrl}
                        download={item.name}
                        title="Baixar arquivo"
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
                      >
                        <Download size={13} />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        title="Excluir anexo"
                        className="inline-flex items-center rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
