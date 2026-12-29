import { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  FINANCE_CATEGORY_LABELS,
  FINANCE_TYPE_LABELS,
  type FinanceCategory,
  type FinanceEntry,
  type FinanceEntryType,
  type Order,
} from '../../types/catering';
import {
  exportFinanceToCsv,
  formatDateShortId,
  formatMonthShortId,
  formatRupiah,
  getTodayIsoLocal,
} from '../../utils/formatters';

interface FinancePageProps {
  entries: FinanceEntry[];
  orders: Order[];
  loading: boolean;
  onAddNew: () => void;
  onEdit: (entry: FinanceEntry) => void;
  onDelete: (entry: FinanceEntry) => void;
  onSelectOrder: (order: Order) => void;
}

export function FinancePage({
  entries,
  orders,
  loading,
  onAddNew,
  onEdit,
  onDelete,
  onSelectOrder,
}: FinancePageProps) {
  const currentMonth = getTodayIsoLocal().slice(0, 7);
  const [tab, setTab] = useState<'ledger' | 'orders_cash'>('ledger');
  const [monthFilter, setMonthFilter] = useState<string>(currentMonth);
  const [typeFilter, setTypeFilter] = useState<'all' | FinanceEntryType>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | FinanceCategory>('all');
  const [search, setSearch] = useState('');

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonth]);
    orders.forEach((o) => {
      if (o.deliveryDate.length >= 7) set.add(o.deliveryDate.slice(0, 7));
    });
    entries.forEach((e) => {
      if (e.entryDate.length >= 7) set.add(e.entryDate.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [orders, entries, currentMonth]);

  const monthOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status === 'batal') return false;
      if (monthFilter !== 'all' && !o.deliveryDate.startsWith(monthFilter)) return false;
      return true;
    });
  }, [orders, monthFilter]);

  const monthEntries = useMemo(() => {
    return entries.filter((e) => {
      if (monthFilter !== 'all' && !e.entryDate.startsWith(monthFilter)) return false;
      return true;
    });
  }, [entries, monthFilter]);

  const kpi = useMemo(() => {
    const orderCashIn = monthOrders.reduce((s, o) => s + o.dpAmount + o.settlementAmount, 0);
    const receivables = monthOrders.reduce((s, o) => s + o.remainingAmount, 0);
    const extraIncome = monthEntries
      .filter((e) => e.type === 'pemasukan')
      .reduce((s, e) => s + e.amount, 0);
    const expenses = monthEntries
      .filter((e) => e.type === 'pengeluaran')
      .reduce((s, e) => s + e.amount, 0);
    const totalIn = orderCashIn + extraIncome;
    return {
      orderCashIn,
      extraIncome,
      totalIn,
      expenses,
      netCash: totalIn - expenses,
      receivables,
    };
  }, [monthOrders, monthEntries]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthEntries.filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (q) {
        const hay = [e.description, e.orderNumber, e.notes, FINANCE_CATEGORY_LABELS[e.category]]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [monthEntries, typeFilter, categoryFilter, search]);

  const chartData = useMemo(() => {
    const months = availableMonths.slice(0, 6).reverse();
    return months.map((mk) => {
      const mOrders = orders.filter((o) => o.status !== 'batal' && o.deliveryDate.startsWith(mk));
      const mEntries = entries.filter((e) => e.entryDate.startsWith(mk));
      const masuk =
        mOrders.reduce((s, o) => s + o.dpAmount + o.settlementAmount, 0) +
        mEntries.filter((e) => e.type === 'pemasukan').reduce((s, e) => s + e.amount, 0);
      const keluar = mEntries
        .filter((e) => e.type === 'pengeluaran')
        .reduce((s, e) => s + e.amount, 0);
      return {
        label: formatMonthShortId(mk),
        Masuk: masuk,
        Keluar: keluar,
      };
    });
  }, [availableMonths, orders, entries]);

  const expenseBreakdown = useMemo(() => {
    const cats: FinanceCategory[] = [
      'bahan_baku',
      'kemasan',
      'tenaga_bantuan',
      'transportasi',
      'operasional',
    ];
    const total = kpi.expenses;
    return cats.map((cat) => {
      const sum = monthEntries
        .filter((e) => e.type === 'pengeluaran' && e.category === cat)
        .reduce((s, e) => s + e.amount, 0);
      const pct = total > 0 ? Math.round((sum / total) * 100) : 0;
      return { cat, label: FINANCE_CATEGORY_LABELS[cat], sum, pct };
    });
  }, [monthEntries, kpi.expenses]);

  const handleExport = () => {
    const rows = [
      ...monthOrders
        .filter((o) => o.dpAmount + o.settlementAmount > 0)
        .map((o) => ({
          date: o.deliveryDate,
          type: 'Pemasukan Pesanan',
          category: 'Pembayaran Catering',
          description: `${o.customerName} (${o.menu.slice(0, 60)})`,
          orderNumber: o.orderNumber,
          amount: o.dpAmount + o.settlementAmount,
          notes: o.remainingAmount > 0 ? `Sisa ${formatRupiah(o.remainingAmount)}` : 'Lunas',
        })),
      ...filteredEntries.map((e) => ({
        date: e.entryDate,
        type: FINANCE_TYPE_LABELS[e.type],
        category: FINANCE_CATEGORY_LABELS[e.category],
        description: e.description,
        orderNumber: e.orderNumber || '-',
        amount: e.type === 'pengeluaran' ? -e.amount : e.amount,
        notes: e.notes,
      })),
    ].sort((a, b) => b.date.localeCompare(a.date));
    exportFinanceToCsv(rows);
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Period Selector & Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label htmlFor="finance-month" className="text-xs font-medium text-slate-600">
            Periode:
          </label>
          <select
            id="finance-month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-1.5 text-sm font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-navy-700"
          >
            <option value="all">Semua Periode</option>
            {availableMonths.map((mk) => (
              <option key={mk} value={mk}>
                {formatMonthShortId(mk)}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={monthOrders.length === 0 && filteredEntries.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-40 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Ekspor CSV Keuangan</span>
        </button>
      </div>

      {/* 4-column KPI strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Kas Masuk Terealisasi</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-2">
            {formatRupiah(kpi.totalIn)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Pesanan {formatRupiah(kpi.orderCashIn)}
            {kpi.extraIncome > 0 ? ` · Lainnya ${formatRupiah(kpi.extraIncome)}` : ''}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Pengeluaran</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-orange-700 mt-2">
            {formatRupiah(kpi.expenses)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {monthEntries.filter((e) => e.type === 'pengeluaran').length} transaksi tercatat
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Selisih Kas Bersih</p>
          <p
            className={`text-2xl font-semibold font-mono tabular-nums mt-2 ${
              kpi.netCash >= 0 ? 'text-navy-900' : 'text-red-700'
            }`}
          >
            {formatRupiah(kpi.netCash)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {kpi.netCash >= 0 ? 'Arus kas positif' : 'Pengeluaran melebihi kas masuk'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Piutang Belum Dibayar</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-navy-900 mt-2">
            {formatRupiah(kpi.receivables)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {monthOrders.filter((o) => o.remainingAmount > 0).length} pesanan belum lunas
          </p>
        </div>
      </section>

      {/* Chart & Expense Breakdown */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-navy-900">
              Arus Kas Masuk vs Keluar
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan kas masuk (pesanan + tambahan) dan pengeluaran per bulan
            </p>
          </div>
          <div className="p-5 flex-1 min-h-[250px]">
            <ResponsiveContainer width="100%" height={235}>
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tickFormatter={(v: number) =>
                    v >= 1_000_000
                      ? `${(v / 1_000_000).toFixed(1)}jt`
                      : v >= 1_000
                      ? `${Math.round(v / 1_000)}rb`
                      : String(v)
                  }
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  formatter={(value) => formatRupiah(Number(value ?? 0))}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Masuk" fill="#15803d" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Keluar" fill="#ea580c" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-navy-900">
              Rincian Kategori Pengeluaran
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {monthFilter === 'all' ? 'Seluruh periode' : formatMonthShortId(monthFilter)}
            </p>
          </div>
          <div className="p-5 space-y-4 flex-1 flex flex-col justify-center">
            {expenseBreakdown.map((item) => (
              <div key={item.cat} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <span className="font-mono font-semibold tabular-nums text-navy-900">
                    {formatRupiah(item.sum)}{' '}
                    <span className="text-slate-400 font-normal">· {item.pct}%</span>
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-orange-600"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tab Switcher + Ledger Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setTab('ledger')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'ledger' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Catatan Pengeluaran &amp; Tambahan ({monthEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('orders_cash')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'orders_cash' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Pemasukan dari Pesanan ({monthOrders.length})
            </button>
          </div>

          {tab === 'ledger' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari transaksi..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-navy-700 w-44"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | FinanceEntryType)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="all">Semua Jenis</option>
                <option value="pengeluaran">Pengeluaran</option>
                <option value="pemasukan">Pemasukan</option>
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | FinanceCategory)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="all">Semua Kategori</option>
                {(Object.keys(FINANCE_CATEGORY_LABELS) as FinanceCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {FINANCE_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {tab === 'ledger' ? (
          filteredEntries.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <p className="text-sm font-semibold text-navy-900 mb-1.5">
                Belum ada transaksi tercatat pada filter ini
              </p>
              <p className="text-xs text-slate-500 mb-5">
                Catat belanja bahan baku, kemasan, ongkos kirim, atau upah tenaga bantuan untuk memantau laba bersih usaha Anda.
              </p>
              <button
                type="button"
                onClick={onAddNew}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Catat Transaksi</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">Tanggal</th>
                    <th className="py-3 px-4 whitespace-nowrap">Jenis</th>
                    <th className="py-3 px-4 whitespace-nowrap">Kategori</th>
                    <th className="py-3 px-4 whitespace-nowrap">Deskripsi</th>
                    <th className="py-3 px-4 whitespace-nowrap">No. Pesanan</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Nominal</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/90 transition-colors">
                      <td className="py-3 px-4 text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {formatDateShortId(entry.entryDate)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            entry.type === 'pemasukan' ? 'text-emerald-700' : 'text-orange-700'
                          }`}
                        >
                          {FINANCE_TYPE_LABELS[entry.type]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {FINANCE_CATEGORY_LABELS[entry.category]}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-sm font-medium text-slate-900 max-w-[260px] truncate">
                          {entry.description}
                        </div>
                        {entry.notes && (
                          <div className="text-[11px] text-slate-500 max-w-[260px] truncate">
                            {entry.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                        {entry.orderNumber || '-'}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                          entry.type === 'pemasukan' ? 'text-emerald-700' : 'text-navy-900'
                        }`}
                      >
                        {entry.type === 'pengeluaran' ? '- ' : '+ '}
                        {formatRupiah(entry.amount)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(entry)}
                            className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md cursor-pointer"
                            aria-label="Edit transaksi"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(entry)}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                            aria-label="Hapus transaksi"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : monthOrders.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500">
            Tidak ada pesanan aktif pada periode ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">No. Pesanan</th>
                  <th className="py-3 px-4 whitespace-nowrap">Tanggal Kirim</th>
                  <th className="py-3 px-4 whitespace-nowrap">Pelanggan</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total Nilai</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">DP</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Pelunasan</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Sisa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthOrders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => onSelectOrder(o)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-medium text-navy-900 whitespace-nowrap">
                      {o.orderNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {formatDateShortId(o.deliveryDate)}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-slate-900 whitespace-nowrap">
                      {o.customerName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-navy-900 whitespace-nowrap">
                      {formatRupiah(o.totalPrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-emerald-700 whitespace-nowrap">
                      {formatRupiah(o.dpAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-emerald-700 whitespace-nowrap">
                      {formatRupiah(o.settlementAmount)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                        o.remainingAmount > 0 ? 'text-orange-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatRupiah(o.remainingAmount)}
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
