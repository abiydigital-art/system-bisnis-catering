import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import type { ChecklistStepKey, OrderChecklist } from '../types/catering';

const COLLECTION = 'orderChecklists';

export function buildEmptyChecklist(ownerId: string, orderId: string): Omit<OrderChecklist, 'createdAt' | 'updatedAt'> {
  return {
    ownerId,
    orderId,
    belanjaBahan: false,
    persiapanBumbu: false,
    produksiMasak: false,
    packingPorsi: false,
    cekSambalAlat: false,
    cekAlamatNota: false,
    serahKirim: false,
    konfirmasiTiba: false,
    notes: '',
  };
}

export function subscribeOrderChecklists(
  ownerId: string,
  onData: (checklists: Record<string, OrderChecklist>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTION), where('ownerId', '==', ownerId), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, OrderChecklist> = {};
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data();
        map[docSnap.id] = {
          orderId: String(d.orderId ?? docSnap.id),
          ownerId: String(d.ownerId ?? ''),
          belanjaBahan: Boolean(d.belanjaBahan),
          persiapanBumbu: Boolean(d.persiapanBumbu),
          produksiMasak: Boolean(d.produksiMasak),
          packingPorsi: Boolean(d.packingPorsi),
          cekSambalAlat: Boolean(d.cekSambalAlat),
          cekAlamatNota: Boolean(d.cekAlamatNota),
          serahKirim: Boolean(d.serahKirim),
          konfirmasiTiba: Boolean(d.konfirmasiTiba),
          notes: String(d.notes ?? ''),
          createdAt: d.createdAt ?? null,
          updatedAt: d.updatedAt ?? null,
        };
      }
      onData(map);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, COLLECTION);
    }
  );
}

export async function toggleChecklistStep(
  ownerId: string,
  orderId: string,
  existing: OrderChecklist | undefined,
  stepKey: ChecklistStepKey,
  nextValue: boolean
): Promise<void> {
  const path = `${COLLECTION}/${orderId}`;
  const ref = doc(db, COLLECTION, orderId);

  try {
    if (!existing) {
      await setDoc(ref, {
        ...buildEmptyChecklist(ownerId, orderId),
        [stepKey]: nextValue,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        [stepKey]: nextValue,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveChecklistNotes(
  ownerId: string,
  orderId: string,
  existing: OrderChecklist | undefined,
  notes: string
): Promise<void> {
  const path = `${COLLECTION}/${orderId}`;
  const ref = doc(db, COLLECTION, orderId);
  const trimmed = notes.trim().slice(0, 400);

  try {
    if (!existing) {
      await setDoc(ref, {
        ...buildEmptyChecklist(ownerId, orderId),
        notes: trimmed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        notes: trimmed,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markAllChecklistSteps(
  ownerId: string,
  orderId: string,
  existing: OrderChecklist | undefined,
  completed: boolean
): Promise<void> {
  const path = `${COLLECTION}/${orderId}`;
  const ref = doc(db, COLLECTION, orderId);
  const flags = {
    belanjaBahan: completed,
    persiapanBumbu: completed,
    produksiMasak: completed,
    packingPorsi: completed,
    cekSambalAlat: completed,
    cekAlamatNota: completed,
    serahKirim: completed,
    konfirmasiTiba: completed,
  };

  try {
    if (!existing) {
      await setDoc(ref, {
        ...buildEmptyChecklist(ownerId, orderId),
        ...flags,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...flags,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
