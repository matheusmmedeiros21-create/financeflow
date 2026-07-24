export type EventAttachment = {
  id: string
  eventId: string
  name: string
  size: number
  type: string
  dataUrl: string
  uploadedAt: string
}

const DB_NAME = 'FinanceFlowAttachmentsDB'
const DB_VERSION = 1
const STORE_NAME = 'attachments'
const LOCAL_STORAGE_KEY = 'financeflow-attachments-v1'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return reject(new Error('IndexedDB not supported'))
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('eventId', 'eventId', { unique: false })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function getLocalStorageAttachments(): Record<string, EventAttachment[]> {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY)
    return data ? JSON.parse(data) : {}
  } catch {
    return {}
  }
}

function saveLocalStorageAttachments(map: Record<string, EventAttachment[]>) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(map))
  } catch (err) {
    console.warn('Failed to save attachments to localStorage:', err)
  }
}

export async function getAttachmentsForEvent(eventId: string): Promise<EventAttachment[]> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const index = store.index('eventId')
      const request = index.getAll(eventId)
      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  } catch {
    const map = getLocalStorageAttachments()
    return map[eventId] || []
  }
}

export async function getAllAttachmentsMap(): Promise<Record<string, EventAttachment[]>> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const request = store.getAll()
      request.onsuccess = () => {
        const all: EventAttachment[] = request.result || []
        const map: Record<string, EventAttachment[]> = {}
        for (const item of all) {
          map[item.eventId] = [...(map[item.eventId] || []), item]
        }
        resolve(map)
      }
      request.onerror = () => reject(request.error)
    })
  } catch {
    return getLocalStorageAttachments()
  }
}

export async function addAttachment(eventId: string, file: File): Promise<EventAttachment> {
  const dataUrl = await fileToDataUrl(file)
  const attachment: EventAttachment = {
    id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    eventId,
    name: file.name,
    size: file.size,
    type: file.type || getMimeTypeFromName(file.name),
    dataUrl,
    uploadedAt: new Date().toISOString(),
  }

  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      const request = store.put(attachment)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  } catch {
    const map = getLocalStorageAttachments()
    map[eventId] = [...(map[eventId] || []), attachment]
    saveLocalStorageAttachments(map)
  }

  return attachment
}

export async function deleteAttachment(attachmentId: string, eventId: string): Promise<void> {
  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      const request = store.delete(attachmentId)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  } catch {
    const map = getLocalStorageAttachments()
    if (map[eventId]) {
      map[eventId] = map[eventId].filter(att => att.id !== attachmentId)
      saveLocalStorageAttachments(map)
    }
  }
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

function getMimeTypeFromName(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return 'application/pdf'
  if (ext === 'png') return 'image/png'
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'webp') return 'image/webp'
  if (ext === 'txt') return 'text/plain'
  return 'application/octet-stream'
}
