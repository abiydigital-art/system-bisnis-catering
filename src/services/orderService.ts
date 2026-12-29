import {
  collection,
  deleteDoc,
  doc,
  getDoc,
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
import type { Order, OrderFormInput, OrderStatus, ProductType } from '../types/catering';
import { dateKeyFromIso, formatOrderNumber } from '../utils/formatters';
import { BLUEPRINT_LIMITS, sanitizeInt } from '../utils/validation';

const ORDERS_COL = 'orders';
const CUSTOMERS_COL = 'customers';
const COUNTERS_COL = 'orderCounters';

export function subscribeOrders(
  ownerId: string,
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, ORDERS_COL),
    where('ownerId', '==', ownerId),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Order[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          orderNumber: String(d.orderNumber ?? ''),
          customerId: String(d.customerId ?? ''),
          customerName: String(d.customerName ?? ''),
          whatsapp: String(d.whatsapp ?? ''),
          productType: (d.productType as ProductType) || 'nasi_box',
          menu: String(d.menu ?? ''),
          quantity: Number(d.quantity ?? 1),
          unitPrice: Number(d.unitPrice ?? 0),
          totalPrice: Number(d.totalPrice ?? 0),
          deliveryDate: String(d.deliveryDate ?? ''),
          deliveryTime: String(d.deliveryTime ?? '08:00'),
          address: String(d.address ?? ''),
          dpAmount: Number(d.dpAmount ?? 0),
          settlementAmount: Number(d.settlementAmount ?? 0),
          remainingAmount: Number(d.remainingAmount ?? 0),
          status: (d.status as OrderStatus) || 'baru',
          notes: String(d.notes ?? ''),
          createdAt: d.createdAt ?? null,
          updatedAt: d.updatedAt ?? null,
        };
      });

      items.sort((a, b) => {
        const dateCmp = b.deliveryDate.localeCompare(a.deliveryDate);
        if (dateCmp !== 0) return dateCmp;
        const timeCmp = a.deliveryTime.localeCompare(b.deliveryTime);
        if (timeCmp !== 0) return timeCmp;
        return b.orderNumber.localeCompare(a.orderNumber);
      });

      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, ORDERS_COL);
    }
  );
}

/**
 * Membuat pesanan baru dengan nomor otomatis harian (CTR-YYYYMMDD-XXX)
 * secara atomik menggunakan writeBatch. Jika pelanggan baru dipilih inline,
 * dokumen pelanggan dibuat dalam batch yang sama.
 */
export async function createOrder(ownerId: string, input: OrderFormInput): Promise<{ orderId: string; orderNumber: string; customerId: string }> {
  const dateKey = dateKeyFromIso(input.deliveryDate);
  const counterId = `${ownerId}_${dateKey}`;
  const counterRef = doc(db, COUNTERS_COL, counterId);
  const orderRef = doc(collection(db, ORDERS_COL));

  let nextSeq = 1;
  let counterExists = false;

  try {
    const counterSnap = await getDoc(counterRef);
    if (counterSnap.exists()) {
      counterExists = true;
      const lastNumber = Number(counterSnap.data().lastNumber ?? 0);
      nextSeq = lastNumber + 1;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${COUNTERS_COL}/${counterId}`);
  }

  const orderNumber = formatOrderNumber(dateKey, nextSeq);
  const quantity = sanitizeInt(input.quantity, BLUEPRINT_LIMITS.quantity.min, BLUEPRINT_LIMITS.quantity.max);
  const unitPrice = sanitizeInt(input.unitPrice, BLUEPRINT_LIMITS.unitPrice.min, BLUEPRINT_LIMITS.unitPrice.max);
  const totalPrice = quantity * unitPrice;
  const dpAmount = sanitizeInt(input.dpAmount, 0, totalPrice);
  const settlementAmount = sanitizeInt(input.settlementAmount, 0, Math.max(0, totalPrice - dpAmount));
  const remainingAmount = totalPrice - dpAmount - settlementAmount;

  let finalCustomerId = input.customerId;
  const batch = writeBatch(db);

  if (input.customerMode === 'new' || !finalCustomerId) {
    const newCustomerRef = doc(collection(db, CUSTOMERS_COL));
    finalCustomerId = newCustomerRef.id;
    batch.set(newCustomerRef, {
      ownerId,
      name: input.customerName.trim().slice(0, BLUEPRINT_LIMITS.name.maxLength),
      whatsapp: input.whatsapp.trim().slice(0, BLUEPRINT_LIMITS.whatsapp.maxLength),
      defaultAddress: input.address.trim().slice(0, BLUEPRINT_LIMITS.address.maxLength),
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (counterExists) {
    batch.update(counterRef, {
      lastNumber: nextSeq,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(counterRef, {
      ownerId,
      dateKey,
      lastNumber: 1,
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(orderRef, {
    ownerId,
    orderNumber,
    customerId: finalCustomerId,
    customerName: input.customerName.trim().slice(0, BLUEPRINT_LIMITS.name.maxLength),
    whatsapp: input.whatsapp.trim().slice(0, BLUEPRINT_LIMITS.whatsapp.maxLength),
    productType: input.productType,
    menu: input.menu.trim().slice(0, BLUEPRINT_LIMITS.menu.maxLength),
    quantity,
    unitPrice,
    totalPrice,
    deliveryDate: input.deliveryDate,
    deliveryTime: input.deliveryTime,
    address: input.address.trim().slice(0, BLUEPRINT_LIMITS.address.maxLength),
    dpAmount,
    settlementAmount,
    remainingAmount,
    status: input.status,
    notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.notes.maxLength),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { orderId: orderRef.id, orderNumber, customerId: finalCustomerId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ORDERS_COL}/${orderRef.id}`);
  }
}

export async function updateOrder(orderId: string, input: OrderFormInput): Promise<void> {
  const path = `${ORDERS_COL}/${orderId}`;
  const quantity = sanitizeInt(input.quantity, BLUEPRINT_LIMITS.quantity.min, BLUEPRINT_LIMITS.quantity.max);
  const unitPrice = sanitizeInt(input.unitPrice, BLUEPRINT_LIMITS.unitPrice.min, BLUEPRINT_LIMITS.unitPrice.max);
  const totalPrice = quantity * unitPrice;
  const dpAmount = sanitizeInt(input.dpAmount, 0, totalPrice);
  const settlementAmount = sanitizeInt(input.settlementAmount, 0, Math.max(0, totalPrice - dpAmount));
  const remainingAmount = totalPrice - dpAmount - settlementAmount;

  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), {
      customerName: input.customerName.trim().slice(0, BLUEPRINT_LIMITS.name.maxLength),
      whatsapp: input.whatsapp.trim().slice(0, BLUEPRINT_LIMITS.whatsapp.maxLength),
      productType: input.productType,
      menu: input.menu.trim().slice(0, BLUEPRINT_LIMITS.menu.maxLength),
      quantity,
      unitPrice,
      totalPrice,
      deliveryDate: input.deliveryDate,
      deliveryTime: input.deliveryTime,
      address: input.address.trim().slice(0, BLUEPRINT_LIMITS.address.maxLength),
      dpAmount,
      settlementAmount,
      remainingAmount,
      status: input.status,
      notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.notes.maxLength),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `${ORDERS_COL}/${orderId}`;
  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordOrderPayment(
  order: Order,
  dpAmountInput: number,
  settlementAmountInput: number,
  nextStatus?: OrderStatus
): Promise<void> {
  const path = `${ORDERS_COL}/${order.id}`;
  const dpAmount = sanitizeInt(dpAmountInput, 0, order.totalPrice);
  const settlementAmount = sanitizeInt(settlementAmountInput, 0, Math.max(0, order.totalPrice - dpAmount));
  const remainingAmount = order.totalPrice - dpAmount - settlementAmount;

  const payload: Record<string, unknown> = {
    dpAmount,
    settlementAmount,
    remainingAmount,
    updatedAt: serverTimestamp(),
  };
  if (nextStatus && nextStatus !== order.status) {
    payload.status = nextStatus;
  }

  try {
    await updateDoc(doc(db, ORDERS_COL, order.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrder(orderId: string): Promise<void> {
  const path = `${ORDERS_COL}/${orderId}`;
  try {
    await deleteDoc(doc(db, ORDERS_COL, orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
