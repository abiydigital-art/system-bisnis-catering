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
  HelperAssignment,
  HelperAssignmentFormInput,
  HelperShift,
  SopCategory,
  SopDocument,
  SopFormInput,
} from '../types/catering';
import { sanitizeInt } from '../utils/validation';

const SOP_COL = 'sopDocuments';
const HELPER_COL = 'helperAssignments';

export function subscribeSopDocuments(
  ownerId: string,
  onData: (docs: SopDocument[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, SOP_COL), where('ownerId', '==', ownerId), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: SopDocument[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          title: String(d.title ?? ''),
          category: (d.category as SopCategory) || 'packing',
          targetRole: String(d.targetRole ?? ''),
          steps: String(d.steps ?? ''),
          standardNotes: String(d.standardNotes ?? ''),
          createdAt: d.createdAt ?? null,
          updatedAt: d.updatedAt ?? null,
        };
      });
      items.sort((a, b) => a.title.localeCompare(b.title, 'id'));
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, SOP_COL);
    }
  );
}

export async function createSopDocument(ownerId: string, input: SopFormInput): Promise<string> {
  const ref = doc(collection(db, SOP_COL));
  try {
    const batch = writeBatch(db);
    batch.set(ref, {
      ownerId,
      title: input.title.trim().slice(0, 120),
      category: input.category,
      targetRole: input.targetRole.trim().slice(0, 80),
      steps: input.steps.trim().slice(0, 3000),
      standardNotes: input.standardNotes.trim().slice(0, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${SOP_COL}/${ref.id}`);
  }
}

export async function updateSopDocument(sopId: string, input: SopFormInput): Promise<void> {
  const path = `${SOP_COL}/${sopId}`;
  try {
    await updateDoc(doc(db, SOP_COL, sopId), {
      title: input.title.trim().slice(0, 120),
      category: input.category,
      targetRole: input.targetRole.trim().slice(0, 80),
      steps: input.steps.trim().slice(0, 3000),
      standardNotes: input.standardNotes.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSopDocument(sopId: string): Promise<void> {
  const path = `${SOP_COL}/${sopId}`;
  try {
    await deleteDoc(doc(db, SOP_COL, sopId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const DEFAULT_SOPS: SopFormInput[] = [
  {
    title: 'SOP Pengemasan Nasi Box',
    category: 'packing',
    targetRole: 'Tim Packing',
    steps:
      '1. Cuci tangan dengan sabun dan kenakan sarung tangan bersih.\n2. Siapkan box dan pastikan alas kertas/daun pisang kering dan bersih.\n3. Masukkan nasi hangat dengan takaran centong standar agar porsi seragam.\n4. Tata lauk utama, sayur, dan pelengkap secara rapi agar tidak saling mencampur.\n5. Masukkan sambal dan kerupuk di wadah/plastik terpisah.\n6. Masukkan sendok, garpu, dan tisu lalu tutup rapat.\n7. Hitung ulang total box dalam kelipatan 10 dan tempel label jumlah.',
    standardNotes: 'Jangan menutup rapat box saat nasi masih terlalu mengepul panas agar tidak cepat basi.',
  },
  {
    title: 'SOP Kebersihan & Higiene Dapur',
    category: 'kebersihan',
    targetRole: 'Semua Helper',
    steps:
      '1. Ikat rambut/gunakan penutup kepala dan celemek sebelum menyentuh bahan.\n2. Lepas cincin, jam tangan, atau perhiasan di pergelangan tangan.\n3. Pisahkan talenan bahan mentah (ayam/daging) dan bahan matang/sayuran.\n4. Lap meja kerja sebelum dan sesudah proses pengemasan.\n5. Cuci alat masak segera setelah selesai digunakan dan simpan di rak kering.\n6. Buang sisa sampah dapur ke kantong tertutup di akhir shift.',
    standardNotes: 'Jika sedang flu atau memiliki luka terbuka di tangan, segera lapor ke pemilik usaha.',
  },
  {
    title: 'SOP Pengemasan Snack Box',
    category: 'packing',
    targetRole: 'Tim Packing',
    steps:
      '1. Pastikan kue basah sudah bersuhu ruang sebelum dimasukkan ke box.\n2. Pisahkan kue asin (gorengan/lemper) dan kue manis agar aroma tidak bercampur.\n3. Masukkan tisu dan air mineral sesuai jumlah pesanan.\n4. Periksa kualitas kue satu per satu (tidak penyok, tidak basi, tidak kurang jumlah).\n5. Tumpuk box maksimal 5 tumpukan per baris agar tidak merusak isi.',
    standardNotes: 'Siapkan 2–3 pcs cadangan untuk mengganti jika ada kue yang rusak saat pengemasan.',
  },
  {
    title: 'SOP Penyerahan & Pengiriman Pesanan',
    category: 'pengiriman',
    targetRole: 'Kurir / Penanggung Jawab Kirim',
    steps:
      '1. Cocokkan nomor pesanan, nama penerima, alamat, dan jam kirim dengan nota cetak.\n2. Foto kondisi tumpukan pesanan sebelum dimasukkan ke kendaraan.\n3. Pastikan box diletakkan rata dan tidak tertindih barang berat.\n4. Berangkat lebih awal minimal 30–45 menit sebelum jam acara.\n5. Setelah sampai, hitung bersama penerima dan minta tanda terima/foto serah terima.\n6. Kabari pemilik usaha melalui WhatsApp segera setelah pesanan diterima.',
    standardNotes: 'Hubungi penerima 15 menit sebelum tiba untuk memastikan lokasi dan titik bongkar.',
  },
];

export async function loadSampleSops(ownerId: string): Promise<void> {
  const batch = writeBatch(db);
  for (const sop of DEFAULT_SOPS) {
    const ref = doc(collection(db, SOP_COL));
    batch.set(ref, {
      ownerId,
      title: sop.title,
      category: sop.category,
      targetRole: sop.targetRole,
      steps: sop.steps,
      standardNotes: sop.standardNotes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SOP_COL);
  }
}

// --- Helper Assignments ---
export function subscribeHelperAssignments(
  ownerId: string,
  onData: (items: HelperAssignment[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, HELPER_COL), where('ownerId', '==', ownerId), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: HelperAssignment[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          helperName: String(d.helperName ?? ''),
          whatsapp: String(d.whatsapp ?? ''),
          workDate: String(d.workDate ?? ''),
          shift: (d.shift as HelperShift) || 'pagi',
          role: String(d.role ?? ''),
          orderId: String(d.orderId ?? ''),
          orderNumber: String(d.orderNumber ?? ''),
          wageAmount: Number(d.wageAmount ?? 0),
          paid: Boolean(d.paid),
          notes: String(d.notes ?? ''),
          createdAt: d.createdAt ?? null,
          updatedAt: d.updatedAt ?? null,
        };
      });
      items.sort((a, b) => {
        const cmp = b.workDate.localeCompare(a.workDate);
        if (cmp !== 0) return cmp;
        return a.helperName.localeCompare(b.helperName, 'id');
      });
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, HELPER_COL);
    }
  );
}

export async function createHelperAssignment(
  ownerId: string,
  input: HelperAssignmentFormInput
): Promise<string> {
  const ref = doc(collection(db, HELPER_COL));
  try {
    const batch = writeBatch(db);
    batch.set(ref, {
      ownerId,
      helperName: input.helperName.trim().slice(0, 120),
      whatsapp: input.whatsapp.trim().slice(0, 24),
      workDate: input.workDate,
      shift: input.shift,
      role: input.role.trim().slice(0, 100),
      orderId: input.orderId.trim(),
      orderNumber: input.orderId.trim() ? input.orderNumber.trim().slice(0, 24) : '',
      wageAmount: sanitizeInt(input.wageAmount, 0, 100000000),
      paid: Boolean(input.paid),
      notes: input.notes.trim().slice(0, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${HELPER_COL}/${ref.id}`);
  }
}

export async function updateHelperAssignment(
  assignmentId: string,
  input: HelperAssignmentFormInput
): Promise<void> {
  const path = `${HELPER_COL}/${assignmentId}`;
  try {
    await updateDoc(doc(db, HELPER_COL, assignmentId), {
      helperName: input.helperName.trim().slice(0, 120),
      whatsapp: input.whatsapp.trim().slice(0, 24),
      workDate: input.workDate,
      shift: input.shift,
      role: input.role.trim().slice(0, 100),
      orderId: input.orderId.trim(),
      orderNumber: input.orderId.trim() ? input.orderNumber.trim().slice(0, 24) : '',
      wageAmount: sanitizeInt(input.wageAmount, 0, 100000000),
      paid: Boolean(input.paid),
      notes: input.notes.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleHelperPaid(assignmentId: string, paid: boolean): Promise<void> {
  const path = `${HELPER_COL}/${assignmentId}`;
  try {
    await updateDoc(doc(db, HELPER_COL, assignmentId), {
      paid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHelperAssignment(assignmentId: string): Promise<void> {
  const path = `${HELPER_COL}/${assignmentId}`;
  try {
    await deleteDoc(doc(db, HELPER_COL, assignmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
