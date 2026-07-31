import { createPortal } from 'react-dom'
import { useCollaborationPresence } from '../../hooks/use-collaboration-presence'
import { CollaborationPresence } from './CollaborationPresence'
import { LiveCursors } from './LiveCursors'

export function CollaborationExperience() {
  const {
    collaborators,
    participants,
    profile,
    status,
    updateDisplayName,
  } = useCollaborationPresence()

  return (
    <>
      <CollaborationPresence
        participants={participants}
        profile={profile}
        status={status}
        onRename={updateDisplayName}
      />
      {createPortal(<LiveCursors collaborators={collaborators} />, document.body)}
    </>
  )
}
