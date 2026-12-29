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
  getDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import type { Customer, CustomerFormInput } from '../types/catering';
import { BLUEPRINT_LIMITS } from '../utils/validation';

const COLLECTION = 'customers';

export function subscribeCustomers(
  ownerId: string,
  onData: (customers: Customer[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION),
    where('ownerId', '==', ownerId),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Customer[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          name: String(d.name ?? ''),
          whatsapp: String(d.whatsapp ?? ''),
          defaultAddress: String(d.defaultAddress ?? ''),
          notes: String(d.notes ?? ''),
          createdAt: d.createdAt ?? null,
          updatedAt: d.updatedAt ?? null,
        };
      });
      items.sort((a, b) => a.name.localeCompare(b.name, 'id'));
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, COLLECTION);
    }
  );
}

export async function createCustomer(ownerId: string, input: CustomerFormInput): Promise<string> {
  const customerRef = doc(collection(db, COLLECTION));
  const payload = {
    ownerId,
    name: input.name.trim().slice(0, BLUEPRINT_LIMITS.name.maxLength),
    whatsapp: input.whatsapp.trim().slice(0, BLUEPRINT_LIMITS.whatsapp.maxLength),
    defaultAddress: input.defaultAddress.trim().slice(0, BLUEPRINT_LIMITS.address.maxLength),
    notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.notes.maxLength),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(customerRef, payload);
    await batch.commit();
    return customerRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COLLECTION}/${customerRef.id}`);
  }
}

export async function updateCustomer(customerId: string, input: CustomerFormInput): Promise<void> {
  const path = `${COLLECTION}/${customerId}`;
  const ref = doc(db, COLLECTION, customerId);
  try {
    await updateDoc(ref, {
      name: input.name.trim().slice(0, BLUEPRINT_LIMITS.name.maxLength),
      whatsapp: input.whatsapp.trim().slice(0, BLUEPRINT_LIMITS.whatsapp.maxLength),
      defaultAddress: input.defaultAddress.trim().slice(0, BLUEPRINT_LIMITS.address.maxLength),
      notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.notes.maxLength),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomer(customerId: string): Promise<void> {
  const path = `${COLLECTION}/${customerId}`;
  try {
    await deleteDoc(doc(db, COLLECTION, customerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getCustomerById(customerId: string): Promise<Customer | null> {
  const path = `${COLLECTION}/${customerId}`;
  try {
    const snap = await getDoc(doc(db, COLLECTION, customerId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: snap.id,
      ownerId: String(d.ownerId ?? ''),
      name: String(d.name ?? ''),
      whatsapp: String(d.whatsapp ?? ''),
      defaultAddress: String(d.defaultAddress ?? ''),
      notes: String(d.notes ?? ''),
      createdAt: d.createdAt ?? null,
      updatedAt: d.updatedAt ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
