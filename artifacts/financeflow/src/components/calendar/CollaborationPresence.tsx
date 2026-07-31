import { useEffect, useMemo, useState } from 'react'
import { Check, Users } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import type {
  CollaboratorPresence,
  PresenceProfile,
  PresenceStatus,
} from '../../hooks/use-collaboration-presence'

interface CollaborationPresenceProps {
  participants: CollaboratorPresence[]
  profile: PresenceProfile
  status: PresenceStatus
  onRename: (displayName: string) => void
}

function initials(displayName: string) {
  return displayName
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('')
}

export function CollaborationPresence({
  participants,
  profile,
  status,
  onRename,
}: CollaborationPresenceProps) {
  const [draftName, setDraftName] = useState(profile.displayName)

  useEffect(() => {
    setDraftName(profile.displayName)
  }, [profile.displayName])

  const visiblePeople = useMemo(() => {
    const uniquePeople = new Map<string, PresenceProfile>()
    uniquePeople.set(profile.clientId, profile)
    if (status !== 'offline') {
      for (const participant of participants) {
        if (!uniquePeople.has(participant.clientId)) {
          uniquePeople.set(participant.clientId, participant)
        }
      }
    }
    return Array.from(uniquePeople.values())
  }, [participants, profile, status])

  const onlineCount = status === 'offline' ? 1 : visiblePeople.length
  const isRealtime = status === 'realtime'
  const presenceLabel = `${onlineCount} ${isRealtime ? 'ao vivo' : 'online'}`

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          aria-label={`${onlineCount} ${onlineCount === 1 ? 'pessoa' : 'pessoas'} ${isRealtime ? 'ao vivo' : 'online'}`}
        >
          <span className="flex -space-x-2" aria-hidden="true">
            {visiblePeople.slice(0, 4).map(person => (
              <span
                key={person.clientId}
                className="grid size-7 place-items-center rounded-full border-2 border-white text-[10px] font-black text-white shadow-sm"
                style={{ backgroundColor: person.color }}
                title={person.displayName}
              >
                {initials(person.displayName)}
              </span>
            ))}
          </span>
          <span className="hidden whitespace-nowrap lg:inline">
            {presenceLabel}
          </span>
          <span
            className={`size-2 rounded-full ${status === 'realtime' ? 'animate-pulse bg-emerald-500' : status === 'online' ? 'bg-emerald-500' : status === 'connecting' ? 'bg-blue-400' : 'bg-amber-500'}`}
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(340px,calc(100vw-2rem))] rounded-2xl border-slate-200 bg-white p-4 text-slate-900 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-950">
              <Users size={16} aria-hidden="true" />
              Pessoas no calendário
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {isRealtime
                ? 'Cursores transmitidos em tempo real para todos neste link.'
                : 'Alterações e cursores aparecem para todos neste link.'}
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">
            {presenceLabel}
          </span>
        </div>

        <form
          className="mt-4"
          onSubmit={event => {
            event.preventDefault()
            onRename(draftName)
          }}
        >
          <label htmlFor="collaborator-name" className="text-xs font-bold text-slate-600">
            Seu nome neste calendário
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="collaborator-name"
              value={draftName}
              maxLength={40}
              onChange={event => setDraftName(event.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="submit"
              disabled={!draftName.trim()}
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-950 text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Salvar seu nome"
            >
              <Check size={17} aria-hidden="true" />
            </button>
          </div>
        </form>

        <div className="mt-4 max-h-48 space-y-1 overflow-y-auto border-t border-slate-100 pt-3">
          {visiblePeople.map(person => {
            const isCurrentUser = person.clientId === profile.clientId
            return (
              <div key={person.clientId} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-50">
                <span
                  className="grid size-8 place-items-center rounded-full text-[11px] font-black text-white"
                  style={{ backgroundColor: person.color }}
                >
                  {initials(person.displayName)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700">
                  {person.displayName}
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  {isCurrentUser ? 'Você' : 'Online'}
                </span>
              </div>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
