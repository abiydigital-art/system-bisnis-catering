import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import type {
  FinanceCategory,
  FinanceEntry,
  FinanceEntryFormInput,
  FinanceEntryType,
} from '../types/catering';
import { sanitizeInt } from '../utils/validation';

const COLLECTION = 'financeEntries';

export function subscribeFinanceEntries(
  ownerId: string,
  onData: (entries: FinanceEntry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTION), where('ownerId', '==', ownerId), limit(300));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: FinanceEntry[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          entryDate: String(d.entryDate ?? ''),
          type: (d.type as FinanceEntryType) || 'pengeluaran',
          category: (d.category as FinanceCategory) || 'operasional',
          description: String(d.description ?? ''),
          amount: Number(d.amount ?? 0),
          orderId: String(d.orderId ?? ''),
          orderNumber: String(d.orderNumber ?? ''),
          notes: String(d.notes ?? ''),
          createdAt: d.createdAt ?? null,
          updatedAt: d.updatedAt ?? null,
        };
      });
      items.sort((a, b) => {
        const cmp = b.entryDate.localeCompare(a.entryDate);
        if (cmp !== 0) return cmp;
        return b.description.localeCompare(a.description, 'id');
      });
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, COLLECTION);
    }
  );
}

export async function createFinanceEntry(
  ownerId: string,
  input: FinanceEntryFormInput
): Promise<string> {
  const ref = doc(collection(db, COLLECTION));
  const payload = {
    ownerId,
    entryDate: input.entryDate,
    type: input.type,
    category: input.category,
    description: input.description.trim().slice(0, 200),
    amount: sanitizeInt(input.amount, 1, 1000000000),
    orderId: input.orderId.trim(),
    orderNumber: input.orderId.trim() ? input.orderNumber.trim().slice(0, 24) : '',
    notes: input.notes.trim().slice(0, 400),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(ref, payload);
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COLLECTION}/${ref.id}`);
  }
}

export async function updateFinanceEntry(
  entryId: string,
  input: FinanceEntryFormInput
): Promise<void> {
  const path = `${COLLECTION}/${entryId}`;
  try {
    await updateDoc(doc(db, COLLECTION, entryId), {
      entryDate: input.entryDate,
      type: input.type,
      category: input.category,
      description: input.description.trim().slice(0, 200),
      amount: sanitizeInt(input.amount, 1, 1000000000),
      orderId: input.orderId.trim(),
      orderNumber: input.orderId.trim() ? input.orderNumber.trim().slice(0, 24) : '',
      notes: input.notes.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFinanceEntry(entryId: string): Promise<void> {
  const path = `${COLLECTION}/${entryId}`;
  try {
    await deleteDoc(doc(db, COLLECTION, entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
