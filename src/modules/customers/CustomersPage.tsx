import { useMemo, useState } from 'react';
import { Eye, MessageCircle, Pencil, Plus, Search } from 'lucide-react';
import type { Customer, CustomerSummary, Order } from '../../types/catering';
import {
  buildWhatsAppUrl,
  formatDateShortId,
  formatRupiah,
} from '../../utils/formatters';

interface CustomersPageProps {
  customers: Customer[];
  orders: Order[];
  loading: boolean;
  onAddNew: () => void;
  onEdit: (customer: CustomerSummary) => void;
  onSelectCustomer: (customer: CustomerSummary) => void;
}

export function CustomersPage({
  customers,
  orders,
  loading,
  onAddNew,
  onEdit,
  onSelectCustomer,
}: CustomersPageProps) {
  const [search, setSearch] = useState('');

  const summaries = useMemo<CustomerSummary[]>(() => {
    const map = new Map<string, Order[]>();
    for (const o of orders) {
      const list = map.get(o.customerId) || [];
      list.push(o);
      map.set(o.customerId, list);
    }

    return customers.map((c) => {
      const linked = map.get(c.id) || [];
      const nonCancelled = linked.filter((o) => o.status !== 'batal');
      const activeOrders = nonCancelled.filter((o) => o.status !== 'selesai').length;
      const totalSpend = nonCancelled.reduce((sum, o) => sum + o.totalPrice, 0);
      const totalRemaining = nonCancelled.reduce((sum, o) => sum + o.remainingAmount, 0);
      const lastOrderDate =
        linked.length > 0
          ? linked.map((o) => o.deliveryDate).sort().at(-1) || null
          : null;

      return {
        ...c,
        totalOrders: linked.length,
        activeOrders,
        totalSpend,
        totalRemaining,
        lastOrderDate,
      };
    });
  }, [customers, orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return summaries;
    return summaries.filter((c) => {
      const hay = [c.name, c.whatsapp, c.defaultAddress, c.notes].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [summaries, search]);

  return (
    <div className="space-y-5">
      {/* Search bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pelanggan, WhatsApp, atau alamat..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-navy-700"
          />
        </div>

        <div className="text-xs text-slate-600 whitespace-nowrap">
          Total <strong className="text-navy-900 tabular-nums">{filtered.length}</strong> pelanggan tersimpan
        </div>
      </section>

      {/* Customers table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-11 bg-slate-100 rounded-md animate-pulse" />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <h3 className="text-base font-semibold text-navy-900 mb-2">
              Belum ada data pelanggan
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
              Tambahkan pelanggan baru di sini atau buat pesanan baru — pelanggan akan otomatis tercatat dan terhubung ke riwayat belanjanya.
            </p>
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pelanggan Pertama</span>
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-medium text-navy-900 mb-1">
              Pelanggan tidak ditemukan
            </p>
            <p className="text-xs text-slate-500">
              Coba kata kunci lain atau kosongkan kolom pencarian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Nama Pelanggan</th>
                  <th className="py-3 px-4 whitespace-nowrap">WhatsApp</th>
                  <th className="py-3 px-4 whitespace-nowrap">Alamat Utama</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Pesanan</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total Belanja</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Sisa Tagihan</th>
                  <th className="py-3 px-4 whitespace-nowrap">Terakhir Pesan</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((customer) => (
                  <tr
                    key={customer.id}
                    onClick={() => onSelectCustomer(customer)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-navy-900 whitespace-nowrap max-w-[200px] truncate">
                        {customer.name}
                      </div>
                      {customer.notes && (
                        <div className="text-[11px] text-slate-500 max-w-[200px] truncate">
                          {customer.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-xs tabular-nums text-slate-700">
                      {customer.whatsapp}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-[240px] truncate">
                      {customer.defaultAddress || '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                      {customer.totalOrders}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums text-navy-900 whitespace-nowrap">
                      {formatRupiah(customer.totalSpend)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <span
                        className={
                          customer.totalRemaining > 0
                            ? 'font-semibold text-orange-700'
                            : 'text-emerald-700'
                        }
                      >
                        {formatRupiah(customer.totalRemaining)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {customer.lastOrderDate ? formatDateShortId(customer.lastOrderDate) : '-'}
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <a
                          href={buildWhatsAppUrl(customer.whatsapp)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md"
                          title="Hubungi via WhatsApp"
                          aria-label={`Hubungi ${customer.name} melalui WhatsApp`}
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onSelectCustomer(customer)}
                          className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          title="Detail pelanggan"
                          aria-label="Lihat detail pelanggan"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(customer)}
                          className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          title="Edit pelanggan"
                          aria-label="Edit pelanggan"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
