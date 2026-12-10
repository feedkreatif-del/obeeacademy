import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  Firestore,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { sanitizeForFirestore } from '../firebase';
import { CohostMember, CohostRole } from '../types';

export const PRIMARY_OWNER_EMAIL = 'feedkreatif@gmail.com';

export interface UserAccessProfile {
  tier: 'owner' | 'cohost_mentor' | 'moderator' | 'none';
  email: string | null;
  displayName: string | null;
  cohostRecord: CohostMember | null;
}

export function isPrimaryOwnerUser(user: User | null | undefined): boolean {
  return Boolean(
    user?.email &&
      user.email.trim().toLowerCase() === PRIMARY_OWNER_EMAIL &&
      user.emailVerified
  );
}

export async function hashEmailHex(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const bytes = new TextEncoder().encode(normalized);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function subscribeMyCohostAccess(
  db: Firestore,
  user: User | null,
  onChange: (profile: UserAccessProfile) => void
): () => void {
  if (!user || !user.email || !user.emailVerified) {
    onChange({
      tier: 'none',
      email: user?.email || null,
      displayName: user?.displayName || null,
      cohostRecord: null,
    });
    return () => {};
  }

  const normalizedEmail = user.email.trim().toLowerCase();
  if (normalizedEmail === PRIMARY_OWNER_EMAIL) {
    onChange({
      tier: 'owner',
      email: normalizedEmail,
      displayName: user.displayName || 'Mentor Utama',
      cohostRecord: null,
    });
    return () => {};
  }

  let unsubSnap: (() => void) | null = null;
  let cancelled = false;

  hashEmailHex(normalizedEmail)
    .then((emailHash) => {
      if (cancelled) return;
      const ref = doc(db, 'cohosts', emailHash);
      unsubSnap = onSnapshot(
        ref,
        (snap) => {
          if (cancelled) return;
          if (!snap.exists()) {
            onChange({
              tier: 'none',
              email: normalizedEmail,
              displayName: user.displayName || null,
              cohostRecord: null,
            });
            return;
          }
          const data = snap.data() as Omit<CohostMember, 'id'>;
          const record: CohostMember = { id: snap.id, ...data };
          if (!record.active) {
            onChange({
              tier: 'none',
              email: normalizedEmail,
              displayName: user.displayName || null,
              cohostRecord: record,
            });
            return;
          }
          onChange({
            tier: record.role === 'cohost_mentor' ? 'cohost_mentor' : 'moderator',
            email: normalizedEmail,
            displayName: record.displayName || user.displayName || normalizedEmail,
            cohostRecord: record,
          });
        },
        () => {
          if (!cancelled) {
            onChange({
              tier: 'none',
              email: normalizedEmail,
              displayName: user.displayName || null,
              cohostRecord: null,
            });
          }
        }
      );
    })
    .catch(() => {
      if (!cancelled) {
        onChange({
          tier: 'none',
          email: normalizedEmail,
          displayName: user.displayName || null,
          cohostRecord: null,
        });
      }
    });

  return () => {
    cancelled = true;
    if (unsubSnap) unsubSnap();
  };
}

export function subscribeAllCohosts(
  db: Firestore,
  isOwner: boolean,
  onUpdate: (members: CohostMember[]) => void
): () => void {
  if (!isOwner) {
    onUpdate([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'cohosts'),
    (snap) => {
      const list: CohostMember[] = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CohostMember, 'id'>),
        }))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      onUpdate(list);
    },
    (err) => {
      console.warn('Listener daftar co-host error:', err);
    }
  );
}

export async function addOrUpdateCohostMember(
  db: Firestore,
  params: {
    email: string;
    displayName: string;
    role: CohostRole;
    addedBy: string;
    existingCreatedAt?: number;
  }
): Promise<CohostMember> {
  const emailNorm = params.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm) || emailNorm.length > 120) {
    throw new Error('Format alamat email Google tidak valid.');
  }
  if (emailNorm === PRIMARY_OWNER_EMAIL) {
    throw new Error(`${PRIMARY_OWNER_EMAIL} sudah menjadi Pemilik Utama (Owner).`);
  }
  const cleanName = params.displayName.trim().slice(0, 80);
  if (!cleanName) {
    throw new Error('Nama panggilan Co-Host / Moderator wajib diisi.');
  }

  const emailHash = await hashEmailHex(emailNorm);
  const now = Math.trunc(Date.now());
  const payload = sanitizeForFirestore({
    email: emailNorm,
    displayName: cleanName,
    role: params.role,
    active: true,
    addedBy: params.addedBy.slice(0, 120),
    createdAt: typeof params.existingCreatedAt === 'number' ? params.existingCreatedAt : now,
    updatedAt: now,
  });

  await setDoc(doc(db, 'cohosts', emailHash), payload);
  return { id: emailHash, ...payload };
}

export async function toggleCohostActive(
  db: Firestore,
  member: CohostMember,
  active: boolean
): Promise<void> {
  await updateDoc(doc(db, 'cohosts', member.id), {
    active,
    updatedAt: Math.trunc(Date.now()),
  });
}

export async function removeCohostMember(db: Firestore, emailHash: string): Promise<void> {
  await deleteDoc(doc(db, 'cohosts', emailHash));
}
