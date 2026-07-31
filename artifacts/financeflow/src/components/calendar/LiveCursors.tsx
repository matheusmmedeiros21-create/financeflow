import { useEffect, useMemo, useState } from 'react'
import { MousePointer2 } from 'lucide-react'
import type { CollaboratorPresence } from '../../hooks/use-collaboration-presence'

interface LiveCursorsProps {
  collaborators: CollaboratorPresence[]
}

type ViewportState = {
  width: number
  height: number
  scrollRatio: number
}

function getViewportState(): ViewportState {
  const maximumScroll = document.documentElement.scrollHeight - window.innerHeight
  return {
    width: window.innerWidth,
    height: window.innerHeight,
    scrollRatio: maximumScroll > 0 ? window.scrollY / maximumScroll : 0,
  }
}

export function LiveCursors({ collaborators }: LiveCursorsProps) {
  const [viewport, setViewport] = useState(getViewportState)

  useEffect(() => {
    let frame = 0
    const updateViewport = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => setViewport(getViewportState()))
    }
    window.addEventListener('resize', updateViewport, { passive: true })
    window.addEventListener('scroll', updateViewport, { passive: true })
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', updateViewport)
      window.removeEventListener('scroll', updateViewport)
    }
  }, [])

  const visibleCursors = useMemo(
    () => collaborators.filter(collaborator => (
      collaborator.cursorX !== null &&
      collaborator.cursorY !== null &&
      collaborator.path === window.location.pathname &&
      Math.abs(collaborator.scrollRatio - viewport.scrollRatio) <= 0.12
    )),
    [collaborators, viewport.scrollRatio],
  )

  if (visibleCursors.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[80] hidden overflow-hidden sm:block" aria-hidden="true">
      {visibleCursors.map(collaborator => (
        <div
          key={collaborator.sessionId}
          data-live-cursor={collaborator.sessionId}
          className="absolute drop-shadow-md transition-[left,top] duration-500 ease-linear"
          style={{
            left: `${Number(collaborator.cursorX) * viewport.width}px`,
            top: `${Number(collaborator.cursorY) * viewport.height}px`,
          }}
        >
          <MousePointer2
            size={24}
            strokeWidth={2.5}
            style={{ color: collaborator.color, fill: collaborator.color }}
          />
          <span
            className="ml-4 -mt-1 block max-w-40 truncate rounded-md px-2 py-1 text-[11px] font-bold text-white shadow-md"
            style={{ backgroundColor: collaborator.color }}
          >
            {collaborator.displayName}
          </span>
        </div>
      ))}
    </div>
  )
}
