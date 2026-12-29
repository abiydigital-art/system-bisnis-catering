# Spesifikasi Keamanan Firestore — Dashboard Manajemen Catering

## 1. Invarian Data (Data Invariants)
1. **Isolasi Kepemilikan Penuh (Single-Owner Multi-Tenant)**: Setiap dokumen `users`, `customers`, `orders`, dan `orderCounters` memiliki `ownerId` yang wajib sama dengan `request.auth.uid`. Tidak ada akses baca/tulis lintas pengguna.
2. **Integritas Relasi Pelanggan–Pesanan**: Setiap `orders` wajib merujuk ke `customerId` yang benar-benar ada (atau dibuat atomik pada batch yang sama) dan dimiliki oleh `ownerId` yang sama (`existsAfter` + `getAfter`).
3. **Konsistensi Perhitungan Rupiah**: Semua nilai finansial pada `orders` berupa angka non-negatif bulat/terbatas dengan `totalPrice == quantity * unitPrice`, `dpAmount + settlementAmount <= totalPrice`, dan `remainingAmount == totalPrice - dpAmount - settlementAmount`.
4. **Nomor Pesanan Otomatis & Kekal**: `orderNumber` mengikuti pola `^CTR-[0-9]{8}-[0-9]{3,4}$` dan tidak dapat diubah setelah dibuat.
5. **Status Terminal Terkunci**: Pesanan dengan `status == 'batal'` bersifat final dan tidak dapat dimodifikasi lagi.
6. **Stempel Waktu Server**: `createdAt` dan `updatedAt` wajib sama dengan `request.time`; `createdAt` dan `ownerId` bersifat permanen (immutable).
7. **PII Terisolasi**: Nomor WhatsApp dan alamat pelanggan hanya dapat dibaca/list oleh pemilik (`resource.data.ownerId == request.auth.uid`).

## 2. "Dirty Dozen" Payloads (Uji Penolakan Keamanan)
1. **Identity Spoofing (Create Customer)**: `{ ownerId: "other-uid", name: "Budi", whatsapp: "081234567890", ... }` → `PERMISSION_DENIED`.
2. **Orphan Order (Create Order with Fake Customer)**: `{ customerId: "nonexistent-cust", ... }` → `PERMISSION_DENIED`.
3. **Cross-Tenant Order Reference**: `{ customerId: "victim-customer-id", ownerId: "attacker-uid", ... }` → `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `{ ...validOrder, isAdmin: true }` → `PERMISSION_DENIED`.
5. **ID Poisoning**: Document ID `customerId` sepanjang 200 karakter atau mengandung spasi/simbol ilegal → `PERMISSION_DENIED`.
6. **Unverified Email Write**: Token dengan `email_verified: false` mencoba menulis `orders` → `PERMISSION_DENIED`.
7. **Blanket List Scraping**: Query `collection(db, 'orders')` tanpa `where('ownerId', '==', uid)` → `PERMISSION_DENIED`.
8. **Financial Tampering**: `{ quantity: 10, unitPrice: 25000, totalPrice: 1000, ... }` → `PERMISSION_DENIED`.
9. **Overpayment Negative Remaining**: `{ totalPrice: 100000, dpAmount: 120000, settlementAmount: 0, remainingAmount: -20000 }` → `PERMISSION_DENIED`.
10. **Status Terminal Bypass**: `update` pada order yang sudah `status: 'batal'` menjadi `status: 'selesai'` → `PERMISSION_DENIED`.
11. **Immutable Field Mutation**: `update` mengubah `orderNumber`, `ownerId`, atau `createdAt` → `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: `create` atau `update` mengirim `updatedAt` manual bukan `request.time` → `PERMISSION_DENIED`.
