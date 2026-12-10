import { doc, Firestore, onSnapshot, setDoc } from 'firebase/firestore';
import { sanitizeForFirestore } from '../firebase';
import { CustomContentDoc, EventSessionArchive, FlipchartBoardDoc, SessionStateDoc } from '../types';

export const DEFAULT_EVENT_CODE = 'default';
const EVENT_ARCHIVES_DOC_ID = 'event_archives_v1';
const LOCAL_EVENT_ARCHIVES_KEY = 'obee_event_archives_v1';
const MAX_ARCHIVES = 40;
const MAX_ARCHIVES_JSON_BYTES = 350_000;

export function sanitizeEventCode(raw: string): string {
  const cleaned = (raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_\-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || DEFAULT_EVENT_CODE;
}

export function generateEventCode(clientName: string, eventName: string): string {
  const base = sanitizeEventCode(clientName || eventName || 'acara')
    .replace(/_+/g, '_')
    .slice(0, 36);
  const stamp = Date.now().toString(36).slice(-5);
  return sanitizeEventCode(`${base}_${stamp}`);
}

function normalizeArchives(raw: unknown): EventSessionArchive[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is EventSessionArchive =>
        Boolean(item && typeof item === 'object' && 'eventCode' in item && 'eventName' in item)
    )
    .map((item) => ({
      eventCode: sanitizeEventCode(item.eventCode),
      eventName: String(item.eventName || 'Sesi Pelatihan').slice(0, 120),
      clientName: String(item.clientName || 'Umum / obeeAcademy').slice(0, 100),
      eventDate:
        String(item.eventDate || new Date(item.createdAt || Date.now()).toISOString().slice(0, 10)),
      eventLocation: item.eventLocation ? String(item.eventLocation).slice(0, 120) : undefined,
      materialId: item.materialId ? String(item.materialId).slice(0, 100) : undefined,
      seminarTitle: item.seminarTitle ? String(item.seminarTitle).slice(0, 120) : undefined,
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
    }))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, MAX_ARCHIVES);
}

export function loadEventArchivesLocal(): EventSessionArchive[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_EVENT_ARCHIVES_KEY);
    if (!raw) return [];
    return normalizeArchives(JSON.parse(raw));
  } catch {
    return [];
  }
}

function buildSizedArchivesJson(archives: EventSessionArchive[]): string {
  const trimmed = archives.slice(0, MAX_ARCHIVES);
  while (trimmed.length > 0) {
    const json = JSON.stringify(trimmed);
    if (json.length <= MAX_ARCHIVES_JSON_BYTES) return json;
    trimmed.pop();
  }
  return '[]';
}

export async function saveEventArchives(
  db: Firestore,
  archives: EventSessionArchive[]
): Promise<EventSessionArchive[]> {
  const normalized = normalizeArchives(archives);
  try {
    window.localStorage.setItem(LOCAL_EVENT_ARCHIVES_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage quota
  }

  const pagesJson = buildSizedArchivesJson(normalized);
  const payload: FlipchartBoardDoc = sanitizeForFirestore({
    isOpen: false,
    syncToProjector: false,
    activePageIndex: 0,
    pagesJson,
    sourceDeviceId: 'event_archives_mgr',
    updatedAt: Math.trunc(Date.now()),
  });

  try {
    await setDoc(doc(db, 'flipchart', EVENT_ARCHIVES_DOC_ID), payload);
  } catch (err) {
    console.warn('Gagal menyinkronkan arsip acara ke Firestore:', err);
  }

  return normalized;
}

export function subscribeEventArchives(
  db: Firestore,
  onUpdate: (archives: EventSessionArchive[]) => void
): () => void {
  const localInitial = loadEventArchivesLocal();
  if (localInitial.length > 0) {
    onUpdate(localInitial);
  }

  const ref = doc(db, 'flipchart', EVENT_ARCHIVES_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as { pagesJson?: unknown };
      if (typeof data?.pagesJson !== 'string') return;
      try {
        const parsed = normalizeArchives(JSON.parse(data.pagesJson));
        try {
          window.localStorage.setItem(LOCAL_EVENT_ARCHIVES_KEY, JSON.stringify(parsed));
        } catch {
          // ignore
        }
        onUpdate(parsed);
      } catch {
        // ignore invalid JSON
      }
    },
    (err) => {
      console.warn('Listener arsip acara fallback ke lokal:', err);
    }
  );
}

export function ensureActiveEventInArchives(
  archives: EventSessionArchive[],
  sessionState: SessionStateDoc,
  customContent: CustomContentDoc
): EventSessionArchive[] {
  const code = sanitizeEventCode(sessionState.eventCode || DEFAULT_EVENT_CODE);
  if (archives.some((a) => a.eventCode === code)) return archives;
  const now = Date.now();
  return [
    {
      eventCode: code,
      eventName: (sessionState.sessionName || customContent.seminarTitle || 'Sesi Utama obeeAcademy').slice(0, 120),
      clientName: (sessionState.eventClientName || customContent.organizerName || 'obeeAcademy').slice(0, 100),
      eventDate: new Date().toISOString().slice(0, 10),
      materialId: customContent.materialId,
      seminarTitle: customContent.seminarTitle,
      createdAt: now,
      updatedAt: now,
    },
    ...archives,
  ];
}
