import { collection, doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import type { OrderStatus, ProductType } from '../types/catering';
import { addDaysIsoLocal, dateKeyFromIso, formatOrderNumber, getTodayIsoLocal } from '../utils/formatters';

interface SeedOrderSpec {
  customerIdx: number;
  productType: ProductType;
  menu: string;
  quantity: number;
  unitPrice: number;
  dayOffset: number;
  deliveryTime: string;
  dpRatio: number;
  paidFull: boolean;
  status: OrderStatus;
  notes: string;
}

const SAMPLE_CUSTOMERS = [
  {
    name: 'Ibu Ratna Dewi',
    whatsapp: '081234567891',
    defaultAddress: 'Jl. Melati No. 14, Kebayoran Baru, Jakarta Selatan',
    notes: 'Langganan pengajian bulanan, sambal minta terpisah.',
  },
  {
    name: 'PT Sinar Karya Mandiri',
    whatsapp: '081398765432',
    defaultAddress: 'Gedung Graha Pratama Lt. 5, Jl. MT Haryono',
    notes: 'Minta nota cetak dan kirim 30 menit lebih awal.',
  },
  {
    name: 'Bapak Hendra Wijaya',
    whatsapp: '085611223344',
    defaultAddress: 'Perum Taman Asri Blok C2 No. 8',
    notes: 'Acara keluarga besar, biasanya pesan paket prasmanan.',
  },
  {
    name: 'SDN Harapan Bangsa',
    whatsapp: '081288997766',
    defaultAddress: 'Jl. Pendidikan No. 22, Tebet',
    notes: 'Menu rapat guru rutin setiap hari Kamis.',
  },
];

const SAMPLE_ORDERS: SeedOrderSpec[] = [
  {
    customerIdx: 0,
    productType: 'nasi_box',
    menu: 'Nasi Ayam Bakar Madu, Tahu Tempe Bacem, Lalapan & Sambal',
    quantity: 50,
    unitPrice: 28000,
    dayOffset: 0,
    deliveryTime: '11:00',
    dpRatio: 0.5,
    paidFull: false,
    status: 'diproses',
    notes: 'Sambal dipisah di cup kecil.',
  },
  {
    customerIdx: 1,
    productType: 'snack_box',
    menu: 'Risoles Mayo, Lemper Ayam, Kue Lumpur & Air Mineral',
    quantity: 80,
    unitPrice: 15000,
    dayOffset: 0,
    deliveryTime: '08:30',
    dpRatio: 0.5,
    paidFull: true,
    status: 'dikirim',
    notes: 'Serahkan ke resepsionis lantai dasar.',
  },
  {
    customerIdx: 3,
    productType: 'nasi_box',
    menu: 'Nasi Rendang Sapi, Sayur Kapau, Telur Balado & Kerupuk',
    quantity: 35,
    unitPrice: 35000,
    dayOffset: 1,
    deliveryTime: '11:30',
    dpRatio: 0.4,
    paidFull: false,
    status: 'terkonfirmasi',
    notes: 'Tanpa cabe berlebih untuk 5 box guru.',
  },
  {
    customerIdx: 2,
    productType: 'prasmanan',
    menu: 'Paket Prasmanan Nusantara (Ayam Lengkuas, Soto Betawi, Capcay, Buah)',
    quantity: 60,
    unitPrice: 55000,
    dayOffset: 3,
    deliveryTime: '10:00',
    dpRatio: 0.3,
    paidFull: false,
    status: 'baru',
    notes: 'Sediakan pemanas dan sendok saji lengkap.',
  },
  {
    customerIdx: 1,
    productType: 'catering_harian',
    menu: 'Paket Makan Siang Kantor (5 hari kerja, lauk variatif)',
    quantity: 20,
    unitPrice: 25000,
    dayOffset: -2,
    deliveryTime: '11:45',
    dpRatio: 0.5,
    paidFull: true,
    status: 'selesai',
    notes: 'Rutin mingguan, bayar lunas transfer.',
  },
];

/**
 * Mengisi contoh data realistis HANYA saat pengguna menekan tombol
 * "Isi Contoh Data" secara eksplisit.
 */
export async function loadSampleData(ownerId: string): Promise<void> {
  const today = getTodayIsoLocal();
  const customerRefs = SAMPLE_CUSTOMERS.map(() => doc(collection(db, 'customers')));

  try {
    const custBatch = writeBatch(db);
    SAMPLE_CUSTOMERS.forEach((c, idx) => {
      custBatch.set(customerRefs[idx], {
        ownerId,
        name: c.name,
        whatsapp: c.whatsapp,
        defaultAddress: c.defaultAddress,
        notes: c.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await custBatch.commit();

    for (const spec of SAMPLE_ORDERS) {
      const deliveryDate = addDaysIsoLocal(today, spec.dayOffset);
      const dateKey = dateKeyFromIso(deliveryDate);
      const counterId = `${ownerId}_${dateKey}`;
      const counterRef = doc(db, 'orderCounters', counterId);
      const snap = await getDoc(counterRef);
      const exists = snap.exists();
      const seq = exists ? Number(snap.data().lastNumber ?? 0) + 1 : 1;

      const orderBatch = writeBatch(db);
      if (exists) {
        orderBatch.update(counterRef, {
          lastNumber: seq,
          updatedAt: serverTimestamp(),
        });
      } else {
        orderBatch.set(counterRef, {
          ownerId,
          dateKey,
          lastNumber: 1,
          updatedAt: serverTimestamp(),
        });
      }

      const totalPrice = spec.quantity * spec.unitPrice;
      const dpAmount = Math.round((totalPrice * spec.dpRatio) / 1000) * 1000;
      const settlementAmount = spec.paidFull ? totalPrice - dpAmount : 0;
      const remainingAmount = totalPrice - dpAmount - settlementAmount;
      const customer = SAMPLE_CUSTOMERS[spec.customerIdx];

      const orderRef = doc(collection(db, 'orders'));
      orderBatch.set(orderRef, {
        ownerId,
        orderNumber: formatOrderNumber(dateKey, seq),
        customerId: customerRefs[spec.customerIdx].id,
        customerName: customer.name,
        whatsapp: customer.whatsapp,
        productType: spec.productType,
        menu: spec.menu,
        quantity: spec.quantity,
        unitPrice: spec.unitPrice,
        totalPrice,
        deliveryDate,
        deliveryTime: spec.deliveryTime,
        address: customer.defaultAddress,
        dpAmount,
        settlementAmount,
        remainingAmount,
        status: spec.status,
        notes: spec.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await orderBatch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'orders');
  }
}
