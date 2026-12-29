import type { CustomerFormInput, OrderFormInput } from '../types/catering';

// Synchronized verbatim with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  id: { maxLength: 128, pattern: /^[a-zA-Z0-9_-]+$/ },
  name: { minLength: 1, maxLength: 120 },
  whatsapp: { minLength: 6, maxLength: 24, pattern: /^[0-9+\-\s()]+$/ },
  address: { maxLength: 400 },
  notes: { maxLength: 500 },
  menu: { minLength: 1, maxLength: 500 },
  orderNumber: { minLength: 16, maxLength: 24, pattern: /^CTR-[0-9]{8}-[0-9]{3,4}$/ },
  deliveryDate: { pattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/ },
  deliveryTime: { pattern: /^[0-2][0-9]:[0-5][0-9]$/ },
  quantity: { min: 1, max: 100000 },
  unitPrice: { min: 0, max: 100000000 },
  totalPrice: { min: 0, max: 1000000000 },
} as const;

export function sanitizeInt(value: number, min = 0, max: number = BLUEPRINT_LIMITS.totalPrice.max): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function validateCustomerInput(input: CustomerFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = input.name.trim();
  const whatsapp = input.whatsapp.trim();
  const defaultAddress = input.defaultAddress.trim();
  const notes = input.notes.trim();

  if (name.length < BLUEPRINT_LIMITS.name.minLength) {
    errors.name = 'Nama pelanggan wajib diisi.';
  } else if (name.length > BLUEPRINT_LIMITS.name.maxLength) {
    errors.name = `Nama maksimal ${BLUEPRINT_LIMITS.name.maxLength} karakter.`;
  }

  if (whatsapp.length < BLUEPRINT_LIMITS.whatsapp.minLength) {
    errors.whatsapp = 'Nomor WhatsApp minimal 6 karakter.';
  } else if (whatsapp.length > BLUEPRINT_LIMITS.whatsapp.maxLength) {
    errors.whatsapp = `Nomor WhatsApp maksimal ${BLUEPRINT_LIMITS.whatsapp.maxLength} karakter.`;
  } else if (!BLUEPRINT_LIMITS.whatsapp.pattern.test(whatsapp)) {
    errors.whatsapp = 'Gunakan angka, tanda +, -, spasi, atau tanda kurung saja.';
  }

  if (defaultAddress.length > BLUEPRINT_LIMITS.address.maxLength) {
    errors.defaultAddress = `Alamat maksimal ${BLUEPRINT_LIMITS.address.maxLength} karakter.`;
  }

  if (notes.length > BLUEPRINT_LIMITS.notes.maxLength) {
    errors.notes = `Catatan maksimal ${BLUEPRINT_LIMITS.notes.maxLength} karakter.`;
  }

  return errors;
}

export function validateOrderInput(input: OrderFormInput, isEdit = false): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!isEdit && input.customerMode === 'existing' && !input.customerId.trim()) {
    errors.customerId = 'Pilih pelanggan terlebih dahulu atau pilih Tambah Pelanggan Baru.';
  }

  const name = input.customerName.trim();
  if (name.length < BLUEPRINT_LIMITS.name.minLength) {
    errors.customerName = 'Nama pelanggan wajib diisi.';
  } else if (name.length > BLUEPRINT_LIMITS.name.maxLength) {
    errors.customerName = `Nama maksimal ${BLUEPRINT_LIMITS.name.maxLength} karakter.`;
  }

  const whatsapp = input.whatsapp.trim();
  if (whatsapp.length < BLUEPRINT_LIMITS.whatsapp.minLength) {
    errors.whatsapp = 'Nomor WhatsApp minimal 6 karakter.';
  } else if (whatsapp.length > BLUEPRINT_LIMITS.whatsapp.maxLength) {
    errors.whatsapp = `Nomor WhatsApp maksimal ${BLUEPRINT_LIMITS.whatsapp.maxLength} karakter.`;
  } else if (!BLUEPRINT_LIMITS.whatsapp.pattern.test(whatsapp)) {
    errors.whatsapp = 'Nomor WhatsApp hanya boleh berisi angka, +, -, spasi, atau tanda kurung.';
  }

  const menu = input.menu.trim();
  if (menu.length < BLUEPRINT_LIMITS.menu.minLength) {
    errors.menu = 'Detail menu wajib diisi.';
  } else if (menu.length > BLUEPRINT_LIMITS.menu.maxLength) {
    errors.menu = `Detail menu maksimal ${BLUEPRINT_LIMITS.menu.maxLength} karakter.`;
  }

  const quantity = Math.round(input.quantity);
  if (!Number.isFinite(quantity) || quantity < BLUEPRINT_LIMITS.quantity.min) {
    errors.quantity = 'Jumlah pesanan minimal 1.';
  } else if (quantity > BLUEPRINT_LIMITS.quantity.max) {
    errors.quantity = `Jumlah pesanan maksimal ${BLUEPRINT_LIMITS.quantity.max.toLocaleString('id-ID')}.`;
  }

  const unitPrice = Math.round(input.unitPrice);
  if (!Number.isFinite(unitPrice) || unitPrice < BLUEPRINT_LIMITS.unitPrice.min) {
    errors.unitPrice = 'Harga satuan tidak boleh negatif.';
  } else if (unitPrice > BLUEPRINT_LIMITS.unitPrice.max) {
    errors.unitPrice = 'Harga satuan melebihi batas sistem.';
  }

  const totalPrice = quantity * unitPrice;
  if (totalPrice > BLUEPRINT_LIMITS.totalPrice.max) {
    errors.totalPrice = 'Total harga melebihi batas Rp 1.000.000.000.';
  }

  if (!BLUEPRINT_LIMITS.deliveryDate.pattern.test(input.deliveryDate)) {
    errors.deliveryDate = 'Pilih tanggal pengiriman yang valid.';
  }

  if (!BLUEPRINT_LIMITS.deliveryTime.pattern.test(input.deliveryTime)) {
    errors.deliveryTime = 'Pilih jam pengiriman yang valid (HH:MM).';
  }

  const address = input.address.trim();
  if (address.length < 1) {
    errors.address = 'Alamat pengiriman wajib diisi.';
  } else if (address.length > BLUEPRINT_LIMITS.address.maxLength) {
    errors.address = `Alamat maksimal ${BLUEPRINT_LIMITS.address.maxLength} karakter.`;
  }

  const dpAmount = Math.round(input.dpAmount);
  const settlementAmount = Math.round(input.settlementAmount);

  if (!Number.isFinite(dpAmount) || dpAmount < 0) {
    errors.dpAmount = 'DP tidak boleh negatif.';
  }

  if (!Number.isFinite(settlementAmount) || settlementAmount < 0) {
    errors.settlementAmount = 'Pelunasan tidak boleh negatif.';
  }

  if (dpAmount + settlementAmount > totalPrice) {
    errors.settlementAmount = 'Total DP dan pelunasan tidak boleh melebihi total harga pesanan.';
  }

  if (input.notes.trim().length > BLUEPRINT_LIMITS.notes.maxLength) {
    errors.notes = `Catatan maksimal ${BLUEPRINT_LIMITS.notes.maxLength} karakter.`;
  }

  return errors;
}

export function validateFinanceInput(input: {
  entryDate: string;
  description: string;
  amount: number;
  notes: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!BLUEPRINT_LIMITS.deliveryDate.pattern.test(input.entryDate)) {
    errors.entryDate = 'Pilih tanggal transaksi yang valid.';
  }
  const desc = input.description.trim();
  if (desc.length < 1) {
    errors.description = 'Deskripsi transaksi wajib diisi.';
  } else if (desc.length > 200) {
    errors.description = 'Deskripsi maksimal 200 karakter.';
  }
  const amt = Math.round(input.amount);
  if (!Number.isFinite(amt) || amt < 1) {
    errors.amount = 'Nominal harus lebih dari Rp 0.';
  } else if (amt > 1000000000) {
    errors.amount = 'Nominal maksimal Rp 1.000.000.000.';
  }
  if (input.notes.trim().length > 400) {
    errors.notes = 'Catatan maksimal 400 karakter.';
  }
  return errors;
}

export function validateSopInput(input: {
  title: string;
  targetRole: string;
  steps: string;
  standardNotes: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 1) errors.title = 'Judul SOP wajib diisi.';
  else if (input.title.trim().length > 120) errors.title = 'Judul maksimal 120 karakter.';

  if (input.targetRole.trim().length < 1) errors.targetRole = 'Peran petugas wajib diisi.';
  else if (input.targetRole.trim().length > 80) errors.targetRole = 'Peran maksimal 80 karakter.';

  if (input.steps.trim().length < 1) errors.steps = 'Langkah kerja wajib diisi.';
  else if (input.steps.trim().length > 3000) errors.steps = 'Langkah kerja maksimal 3.000 karakter.';

  if (input.standardNotes.trim().length > 600) {
    errors.standardNotes = 'Catatan standar maksimal 600 karakter.';
  }
  return errors;
}

export function validateHelperInput(input: {
  helperName: string;
  whatsapp: string;
  workDate: string;
  role: string;
  wageAmount: number;
  notes: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.helperName.trim().length < 1) errors.helperName = 'Nama tenaga bantuan wajib diisi.';
  else if (input.helperName.trim().length > 120) errors.helperName = 'Nama maksimal 120 karakter.';

  const wa = input.whatsapp.trim();
  if (wa.length < BLUEPRINT_LIMITS.whatsapp.minLength) {
    errors.whatsapp = 'Nomor WhatsApp minimal 6 karakter.';
  } else if (wa.length > BLUEPRINT_LIMITS.whatsapp.maxLength || !BLUEPRINT_LIMITS.whatsapp.pattern.test(wa)) {
    errors.whatsapp = 'Format nomor WhatsApp tidak valid.';
  }

  if (!BLUEPRINT_LIMITS.deliveryDate.pattern.test(input.workDate)) {
    errors.workDate = 'Pilih tanggal kerja yang valid.';
  }
  if (input.role.trim().length < 1) errors.role = 'Tugas / peran wajib diisi.';
  else if (input.role.trim().length > 100) errors.role = 'Tugas maksimal 100 karakter.';

  const wage = Math.round(input.wageAmount);
  if (!Number.isFinite(wage) || wage < 0) errors.wageAmount = 'Upah tidak boleh negatif.';
  else if (wage > 100000000) errors.wageAmount = 'Upah melebihi batas sistem.';

  if (input.notes.trim().length > 400) errors.notes = 'Catatan maksimal 400 karakter.';
  return errors;
}

export function validateEvaluationInput(input: {
  weekStart: string;
  weekEnd: string;
  rating: number;
  highlights: string;
  issues: string;
  customerFeedback: string;
  nextWeekPlan: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!BLUEPRINT_LIMITS.deliveryDate.pattern.test(input.weekStart) || !BLUEPRINT_LIMITS.deliveryDate.pattern.test(input.weekEnd)) {
    errors.weekStart = 'Rentang minggu tidak valid.';
  }
  if (input.rating < 1 || input.rating > 5) {
    errors.rating = 'Pilih penilaian antara 1 hingga 5.';
  }
  if (input.highlights.length > 1000) errors.highlights = 'Maksimal 1.000 karakter.';
  if (input.issues.length > 1000) errors.issues = 'Maksimal 1.000 karakter.';
  if (input.customerFeedback.length > 1000) errors.customerFeedback = 'Maksimal 1.000 karakter.';
  if (input.nextWeekPlan.length > 1000) errors.nextWeekPlan = 'Maksimal 1.000 karakter.';
  return errors;
}

export function validateBusinessSettings(input: {
  displayName: string;
  businessName: string;
  businessPhone: string;
  businessAddress: string;
  invoiceNote: string;
  waReminderTemplate: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.displayName.trim().length < 1) errors.displayName = 'Nama pemilik wajib diisi.';
  else if (input.displayName.trim().length > 120) errors.displayName = 'Maksimal 120 karakter.';

  if (input.businessName.trim().length < 1) errors.businessName = 'Nama usaha wajib diisi.';
  else if (input.businessName.trim().length > 120) errors.businessName = 'Maksimal 120 karakter.';

  if (input.businessPhone.trim().length > 24) errors.businessPhone = 'Maksimal 24 karakter.';
  if (input.businessAddress.trim().length > 400) errors.businessAddress = 'Maksimal 400 karakter.';
  if (input.invoiceNote.trim().length > 400) errors.invoiceNote = 'Maksimal 400 karakter.';
  if (input.waReminderTemplate.trim().length > 1000) errors.waReminderTemplate = 'Maksimal 1.000 karakter.';
  return errors;
}

export function validateMenuTemplate(input: {
  name: string;
  menuDescription: string;
  defaultUnitPrice: number;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 1) errors.name = 'Nama paket wajib diisi.';
  else if (input.name.trim().length > 120) errors.name = 'Maksimal 120 karakter.';

  if (input.menuDescription.trim().length < 1) errors.menuDescription = 'Isi menu wajib diisi.';
  else if (input.menuDescription.trim().length > 500) errors.menuDescription = 'Maksimal 500 karakter.';

  const price = Math.round(input.defaultUnitPrice);
  if (!Number.isFinite(price) || price < 0) errors.defaultUnitPrice = 'Harga tidak boleh negatif.';
  else if (price > 100000000) errors.defaultUnitPrice = 'Harga melebihi batas sistem.';
  return errors;
}
