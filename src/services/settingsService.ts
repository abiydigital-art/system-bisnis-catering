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
  BusinessSettingsInput,
  MenuTemplate,
  MenuTemplateFormInput,
  ProductType,
  UserProfile,
} from '../types/catering';
import { sanitizeInt } from '../utils/validation';

const USERS_COL = 'users';
const TEMPLATES_COL = 'menuTemplates';

export const DEFAULT_WA_REMINDER_TEMPLATE =
  'Halo {nama}, berikut rincian pesanan catering Anda:\nNo. Pesanan: {no_pesanan}\nMenu: {menu}\nPengiriman: {tanggal} pukul {jam}\nTotal: {total}\nSudah Dibayar: {dibayar}\nSisa Pembayaran: {sisa}\n\nTerima kasih telah memesan!';

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, USERS_COL, uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        ownerId: String(d.ownerId ?? uid),
        displayName: String(d.displayName ?? ''),
        businessName: String(d.businessName ?? 'Manajemen Catering'),
        businessPhone: String(d.businessPhone ?? ''),
        businessAddress: String(d.businessAddress ?? ''),
        invoiceNote: String(d.invoiceNote ?? ''),
        waReminderTemplate: String(d.waReminderTemplate ?? ''),
        createdAt: d.createdAt ?? null,
        updatedAt: d.updatedAt ?? null,
      });
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.GET, `${USERS_COL}/${uid}`);
    }
  );
}

export async function saveBusinessSettings(
  uid: string,
  input: BusinessSettingsInput
): Promise<void> {
  const path = `${USERS_COL}/${uid}`;
  try {
    await updateDoc(doc(db, USERS_COL, uid), {
      displayName: input.displayName.trim().slice(0, 120),
      businessName: input.businessName.trim().slice(0, 120),
      businessPhone: input.businessPhone.trim().slice(0, 24),
      businessAddress: input.businessAddress.trim().slice(0, 400),
      invoiceNote: input.invoiceNote.trim().slice(0, 400),
      waReminderTemplate: input.waReminderTemplate.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeMenuTemplates(
  ownerId: string,
  onData: (items: MenuTemplate[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, TEMPLATES_COL),
    where('ownerId', '==', ownerId),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MenuTemplate[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          name: String(d.name ?? ''),
          productType: (d.productType as ProductType) || 'nasi_box',
          menuDescription: String(d.menuDescription ?? ''),
          defaultUnitPrice: Number(d.defaultUnitPrice ?? 0),
          createdAt: d.createdAt ?? null,
          updatedAt: d.updatedAt ?? null,
        };
      });
      items.sort((a, b) => a.name.localeCompare(b.name, 'id'));
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, TEMPLATES_COL);
    }
  );
}

export async function createMenuTemplate(
  ownerId: string,
  input: MenuTemplateFormInput
): Promise<string> {
  const ref = doc(collection(db, TEMPLATES_COL));
  try {
    const batch = writeBatch(db);
    batch.set(ref, {
      ownerId,
      name: input.name.trim().slice(0, 120),
      productType: input.productType,
      menuDescription: input.menuDescription.trim().slice(0, 500),
      defaultUnitPrice: sanitizeInt(input.defaultUnitPrice, 0, 100000000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${TEMPLATES_COL}/${ref.id}`);
  }
}

export async function updateMenuTemplate(
  templateId: string,
  input: MenuTemplateFormInput
): Promise<void> {
  const path = `${TEMPLATES_COL}/${templateId}`;
  try {
    await updateDoc(doc(db, TEMPLATES_COL, templateId), {
      name: input.name.trim().slice(0, 120),
      productType: input.productType,
      menuDescription: input.menuDescription.trim().slice(0, 500),
      defaultUnitPrice: sanitizeInt(input.defaultUnitPrice, 0, 100000000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMenuTemplate(templateId: string): Promise<void> {
  const path = `${TEMPLATES_COL}/${templateId}`;
  try {
    await deleteDoc(doc(db, TEMPLATES_COL, templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
