import { useCallback, useEffect, useMemo, useState } from 'react';
import { NAV_ITEMS } from './app/navigation';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { ToastContainer, type ToastMessage } from './components/ui/Toast';
import { FirebaseProvider, useAuth } from './firebase/authContext';
import { LoginScreen } from './modules/auth/LoginScreen';
import { ChecklistPage } from './modules/checklist/ChecklistPage';
import { CustomerDetailDrawer } from './modules/customers/CustomerDetailDrawer';
import { CustomerFormModal } from './modules/customers/CustomerFormModal';
import { CustomersPage } from './modules/customers/CustomersPage';
import { DashboardPage } from './modules/dashboard/DashboardPage';
import { EvaluationFormModal } from './modules/evaluation/EvaluationFormModal';
import { EvaluationPage } from './modules/evaluation/EvaluationPage';
import { FinanceFormModal } from './modules/finance/FinanceFormModal';
import { FinancePage } from './modules/finance/FinancePage';
import { OrderDetailDrawer } from './modules/orders/OrderDetailDrawer';
import { OrderFormModal } from './modules/orders/OrderFormModal';
import { OrdersPage } from './modules/orders/OrdersPage';
import { ReportsPage } from './modules/reports/ReportsPage';
import { SettingsPage } from './modules/settings/SettingsPage';
import { HelperFormModal, SopFormModal } from './modules/sop/SopModals';
import { SopPage } from './modules/sop/SopPage';
import {
  markAllChecklistSteps,
  saveChecklistNotes,
  subscribeOrderChecklists,
  toggleChecklistStep,
} from './services/checklistService';
import {
  createCustomer,
  deleteCustomer,
  subscribeCustomers,
  updateCustomer,
} from './services/customerService';
import {
  createWeeklyEvaluation,
  deleteWeeklyEvaluation,
  subscribeWeeklyEvaluations,
  updateWeeklyEvaluation,
} from './services/evaluationService';
import {
  createFinanceEntry,
  deleteFinanceEntry,
  subscribeFinanceEntries,
  updateFinanceEntry,
} from './services/financeService';
import {
  createOrder,
  deleteOrder,
  recordOrderPayment,
  subscribeOrders,
  updateOrder,
  updateOrderStatus,
} from './services/orderService';
import { loadSampleData } from './services/seedService';
import {
  createMenuTemplate,
  deleteMenuTemplate,
  saveBusinessSettings,
  subscribeMenuTemplates,
  subscribeUserProfile,
  updateMenuTemplate,
} from './services/settingsService';
import {
  createHelperAssignment,
  createSopDocument,
  deleteHelperAssignment,
  deleteSopDocument,
  loadSampleSops,
  subscribeHelperAssignments,
  subscribeSopDocuments,
  toggleHelperPaid,
  updateHelperAssignment,
  updateSopDocument,
} from './services/sopService';
import {
  ORDER_STATUS_LABELS,
  type BusinessSettingsInput,
  type ChecklistStepKey,
  type Customer,
  type CustomerFormInput,
  type CustomerSummary,
  type FinanceEntry,
  type FinanceEntryFormInput,
  type HelperAssignment,
  type HelperAssignmentFormInput,
  type MenuTemplate,
  type MenuTemplateFormInput,
  type NavModuleId,
  type Order,
  type OrderChecklist,
  type OrderFormInput,
  type OrderStatus,
  type SopDocument,
  type SopFormInput,
  type UserProfile,
  type WeeklyEvaluation,
  type WeeklyEvaluationFormInput,
} from './types/catering';
import {
  downloadJsonBackup,
  exportOrdersToCsv,
  getTodayIsoLocal,
} from './utils/formatters';

function CateringApp() {
  const { user, authReady, authLoading, authError, signInWithGoogle, signOutUser } = useAuth();

  const [activeModule, setActiveModule] = useState<NavModuleId>('dashboard');

  // Stage 1 state
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [loadingSample, setLoadingSample] = useState(false);

  // Stage 2 state
  const [financeEntries, setFinanceEntries] = useState<FinanceEntry[]>([]);
  const [financeLoading, setFinanceLoading] = useState(true);
  const [checklists, setChecklists] = useState<Record<string, OrderChecklist>>({});
  const [checklistsLoading, setChecklistsLoading] = useState(true);
  const [sops, setSops] = useState<SopDocument[]>([]);
  const [sopsLoading, setSopsLoading] = useState(true);
  const [helpers, setHelpers] = useState<HelperAssignment[]>([]);
  const [helpersLoading, setHelpersLoading] = useState(true);
  const [loadingSampleSops, setLoadingSampleSops] = useState(false);
  const [evaluations, setEvaluations] = useState<WeeklyEvaluation[]>([]);
  const [evaluationsLoading, setEvaluationsLoading] = useState(true);

  // Stage 3 state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [menuTemplates, setMenuTemplates] = useState<MenuTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);

  // Order modals & drawers
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [preselectedCustomerId, setPreselectedCustomerId] = useState<string | undefined>(undefined);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [deletingOrder, setDeletingOrder] = useState(false);

  // Customer modals & drawers
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<CustomerSummary | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState(false);

  // Stage 2 & 3 modals & delete confirms
  const [financeModalOpen, setFinanceModalOpen] = useState(false);
  const [editingFinance, setEditingFinance] = useState<FinanceEntry | null>(null);
  const [financeToDelete, setFinanceToDelete] = useState<FinanceEntry | null>(null);
  const [deletingFinance, setDeletingFinance] = useState(false);

  const [sopModalOpen, setSopModalOpen] = useState(false);
  const [editingSop, setEditingSop] = useState<SopDocument | null>(null);
  const [sopToDelete, setSopToDelete] = useState<SopDocument | null>(null);
  const [deletingSop, setDeletingSop] = useState(false);

  const [helperModalOpen, setHelperModalOpen] = useState(false);
  const [editingHelper, setEditingHelper] = useState<HelperAssignment | null>(null);
  const [helperToDelete, setHelperToDelete] = useState<HelperAssignment | null>(null);
  const [deletingHelper, setDeletingHelper] = useState(false);

  const [evalModalOpen, setEvalModalOpen] = useState(false);
  const [editingEval, setEditingEval] = useState<WeeklyEvaluation | null>(null);
  const [evalToDelete, setEvalToDelete] = useState<WeeklyEvaluation | null>(null);
  const [deletingEval, setDeletingEval] = useState(false);

  const [templateToDelete, setTemplateToDelete] = useState<MenuTemplate | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) {
      setOrders([]);
      setCustomers([]);
      setFinanceEntries([]);
      setChecklists({});
      setSops([]);
      setHelpers([]);
      setEvaluations([]);
      setProfile(null);
      setMenuTemplates([]);
      setOrdersLoading(true);
      setCustomersLoading(true);
      setFinanceLoading(true);
      setChecklistsLoading(true);
      setSopsLoading(true);
      setHelpersLoading(true);
      setEvaluationsLoading(true);
      setProfileLoading(true);
      setTemplatesLoading(true);
      return;
    }

    setOrdersLoading(true);
    setCustomersLoading(true);
    setFinanceLoading(true);
    setChecklistsLoading(true);
    setSopsLoading(true);
    setHelpersLoading(true);
    setEvaluationsLoading(true);
    setProfileLoading(true);
    setTemplatesLoading(true);

    const unsubs = [
      subscribeOrders(
        uid,
        (items) => {
          setOrders(items);
          setOrdersLoading(false);
        },
        () => {
          setOrdersLoading(false);
          pushToast('error', 'Gagal memuat daftar pesanan dari database.');
        }
      ),
      subscribeCustomers(
        uid,
        (items) => {
          setCustomers(items);
          setCustomersLoading(false);
        },
        () => {
          setCustomersLoading(false);
          pushToast('error', 'Gagal memuat data pelanggan dari database.');
        }
      ),
      subscribeFinanceEntries(
        uid,
        (items) => {
          setFinanceEntries(items);
          setFinanceLoading(false);
        },
        () => {
          setFinanceLoading(false);
          pushToast('error', 'Gagal memuat catatan keuangan.');
        }
      ),
      subscribeOrderChecklists(
        uid,
        (map) => {
          setChecklists(map);
          setChecklistsLoading(false);
        },
        () => {
          setChecklistsLoading(false);
          pushToast('error', 'Gagal memuat checklist operasional.');
        }
      ),
      subscribeSopDocuments(
        uid,
        (items) => {
          setSops(items);
          setSopsLoading(false);
        },
        () => {
          setSopsLoading(false);
          pushToast('error', 'Gagal memuat dokumen SOP.');
        }
      ),
      subscribeHelperAssignments(
        uid,
        (items) => {
          setHelpers(items);
          setHelpersLoading(false);
        },
        () => {
          setHelpersLoading(false);
          pushToast('error', 'Gagal memuat jadwal tenaga bantuan.');
        }
      ),
      subscribeWeeklyEvaluations(
        uid,
        (items) => {
          setEvaluations(items);
          setEvaluationsLoading(false);
        },
        () => {
          setEvaluationsLoading(false);
          pushToast('error', 'Gagal memuat riwayat evaluasi mingguan.');
        }
      ),
      subscribeUserProfile(
        uid,
        (data) => {
          setProfile(data);
          setProfileLoading(false);
        },
        () => {
          setProfileLoading(false);
        }
      ),
      subscribeMenuTemplates(
        uid,
        (items) => {
          setMenuTemplates(items);
          setTemplatesLoading(false);
        },
        () => {
          setTemplatesLoading(false);
          pushToast('error', 'Gagal memuat daftar paket menu.');
        }
      ),
    ];

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, uid, pushToast]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const selectedCustomerSummary = useMemo<CustomerSummary | null>(() => {
    if (!selectedCustomerId) return null;
    const customer = customers.find((c) => c.id === selectedCustomerId);
    if (!customer) return null;
    const linked = orders.filter((o) => o.customerId === customer.id);
    const nonCancelled = linked.filter((o) => o.status !== 'batal');
    return {
      ...customer,
      totalOrders: linked.length,
      activeOrders: nonCancelled.filter((o) => o.status !== 'selesai').length,
      totalSpend: nonCancelled.reduce((s, o) => s + o.totalPrice, 0),
      totalRemaining: nonCancelled.reduce((s, o) => s + o.remainingAmount, 0),
      lastOrderDate:
        linked.length > 0 ? linked.map((o) => o.deliveryDate).sort().at(-1) || null : null,
    };
  }, [selectedCustomerId, customers, orders]);

  const selectedCustomerOrders = useMemo(() => {
    if (!selectedCustomerId) return [];
    return orders.filter((o) => o.customerId === selectedCustomerId);
  }, [selectedCustomerId, orders]);

  // --- Handlers: Stage 1 ---
  const openNewOrderModal = (customerId?: string) => {
    setEditingOrder(null);
    setPreselectedCustomerId(customerId);
    setOrderModalOpen(true);
  };

  const openEditOrderModal = (order: Order) => {
    setEditingOrder(order);
    setPreselectedCustomerId(undefined);
    setOrderModalOpen(true);
  };

  const handleSubmitOrder = async (input: OrderFormInput, editingId: string | null) => {
    if (!uid) return;
    try {
      if (editingId) {
        await updateOrder(editingId, input);
        pushToast('success', 'Perubahan pesanan berhasil disimpan.');
      } else {
        const res = await createOrder(uid, input);
        pushToast('success', `Pesanan ${res.orderNumber} berhasil ditambahkan.`);
      }
    } catch (error) {
      pushToast('error', 'Gagal menyimpan pesanan. Periksa kembali isian formulir.');
      throw error;
    }
  };

  const handleQuickStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatus(order.id, nextStatus);
      pushToast(
        'success',
        `Status ${order.orderNumber} diubah menjadi ${ORDER_STATUS_LABELS[nextStatus]}.`
      );
    } catch {
      pushToast('error', 'Gagal mengubah status pesanan.');
    }
  };

  const handleRecordPayment = async (
    order: Order,
    dpAmount: number,
    settlementAmount: number
  ) => {
    try {
      await recordOrderPayment(order, dpAmount, settlementAmount);
      pushToast('success', `Pembayaran pesanan ${order.orderNumber} diperbarui.`);
    } catch {
      pushToast('error', 'Gagal menyimpan perubahan pembayaran.');
    }
  };

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete) return;
    setDeletingOrder(true);
    try {
      await deleteOrder(orderToDelete.id);
      if (selectedOrderId === orderToDelete.id) setSelectedOrderId(null);
      pushToast('success', `Pesanan ${orderToDelete.orderNumber} berhasil dihapus.`);
      setOrderToDelete(null);
    } catch {
      pushToast('error', 'Gagal menghapus pesanan.');
    } finally {
      setDeletingOrder(false);
    }
  };

  const openNewCustomerModal = () => {
    setEditingCustomer(null);
    setCustomerModalOpen(true);
  };

  const openEditCustomerModal = (customer: Customer) => {
    setEditingCustomer(customer);
    setCustomerModalOpen(true);
  };

  const handleSubmitCustomer = async (input: CustomerFormInput, editingId: string | null) => {
    if (!uid) return;
    try {
      if (editingId) {
        await updateCustomer(editingId, input);
        pushToast('success', 'Data pelanggan berhasil diperbarui.');
      } else {
        await createCustomer(uid, input);
        pushToast('success', 'Pelanggan baru berhasil disimpan.');
      }
    } catch (error) {
      pushToast('error', 'Gagal menyimpan data pelanggan.');
      throw error;
    }
  };

  const handleConfirmDeleteCustomer = async () => {
    if (!customerToDelete) return;
    setDeletingCustomer(true);
    try {
      await deleteCustomer(customerToDelete.id);
      if (selectedCustomerId === customerToDelete.id) setSelectedCustomerId(null);
      pushToast('success', `Pelanggan ${customerToDelete.name} berhasil dihapus.`);
      setCustomerToDelete(null);
    } catch {
      pushToast('error', 'Gagal menghapus pelanggan.');
    } finally {
      setDeletingCustomer(false);
    }
  };

  const handleLoadSample = async () => {
    if (!uid) return;
    setLoadingSample(true);
    try {
      await loadSampleData(uid);
      pushToast('success', 'Contoh data pelanggan dan pesanan berhasil ditambahkan.');
    } catch {
      pushToast('error', 'Gagal memuat contoh data.');
    } finally {
      setLoadingSample(false);
    }
  };

  // --- Handlers: Stage 2 ---
  const handleSubmitFinance = async (input: FinanceEntryFormInput, editingId: string | null) => {
    if (!uid) return;
    try {
      if (editingId) {
        await updateFinanceEntry(editingId, input);
        pushToast('success', 'Catatan keuangan berhasil diperbarui.');
      } else {
        await createFinanceEntry(uid, input);
        pushToast('success', 'Transaksi keuangan berhasil dicatat.');
      }
    } catch (error) {
      pushToast('error', 'Gagal menyimpan transaksi keuangan.');
      throw error;
    }
  };

  const handleConfirmDeleteFinance = async () => {
    if (!financeToDelete) return;
    setDeletingFinance(true);
    try {
      await deleteFinanceEntry(financeToDelete.id);
      pushToast('success', 'Catatan keuangan dihapus.');
      setFinanceToDelete(null);
    } catch {
      pushToast('error', 'Gagal menghapus catatan keuangan.');
    } finally {
      setDeletingFinance(false);
    }
  };

  const handleToggleChecklistStep = async (
    orderId: string,
    existing: OrderChecklist | undefined,
    stepKey: ChecklistStepKey,
    nextValue: boolean
  ) => {
    if (!uid) return;
    try {
      await toggleChecklistStep(uid, orderId, existing, stepKey, nextValue);
    } catch {
      pushToast('error', 'Gagal memperbarui status checklist.');
    }
  };

  const handleMarkAllChecklist = async (
    orderId: string,
    existing: OrderChecklist | undefined,
    completed: boolean
  ) => {
    if (!uid) return;
    try {
      await markAllChecklistSteps(uid, orderId, existing, completed);
      pushToast(
        'success',
        completed ? 'Semua langkah checklist ditandai selesai.' : 'Checklist direset.'
      );
    } catch {
      pushToast('error', 'Gagal memperbarui checklist.');
    }
  };

  const handleSaveChecklistNotes = async (
    orderId: string,
    existing: OrderChecklist | undefined,
    notes: string
  ) => {
    if (!uid) return;
    try {
      await saveChecklistNotes(uid, orderId, existing, notes);
      pushToast('success', 'Catatan persiapan dapur disimpan.');
    } catch {
      pushToast('error', 'Gagal menyimpan catatan checklist.');
    }
  };

  const handleSubmitSop = async (input: SopFormInput, editingId: string | null) => {
    if (!uid) return;
    try {
      if (editingId) {
        await updateSopDocument(editingId, input);
        pushToast('success', 'Dokumen SOP berhasil diperbarui.');
      } else {
        await createSopDocument(uid, input);
        pushToast('success', 'Dokumen SOP baru berhasil disimpan.');
      }
    } catch (error) {
      pushToast('error', 'Gagal menyimpan dokumen SOP.');
      throw error;
    }
  };

  const handleConfirmDeleteSop = async () => {
    if (!sopToDelete) return;
    setDeletingSop(true);
    try {
      await deleteSopDocument(sopToDelete.id);
      pushToast('success', `SOP "${sopToDelete.title}" dihapus.`);
      setSopToDelete(null);
    } catch {
      pushToast('error', 'Gagal menghapus dokumen SOP.');
    } finally {
      setDeletingSop(false);
    }
  };

  const handleLoadSampleSops = async () => {
    if (!uid) return;
    setLoadingSampleSops(true);
    try {
      await loadSampleSops(uid);
      pushToast('success', '4 contoh SOP catering berhasil ditambahkan.');
    } catch {
      pushToast('error', 'Gagal memuat contoh SOP.');
    } finally {
      setLoadingSampleSops(false);
    }
  };

  const handleSubmitHelper = async (
    input: HelperAssignmentFormInput,
    editingId: string | null
  ) => {
    if (!uid) return;
    try {
      if (editingId) {
        await updateHelperAssignment(editingId, input);
        pushToast('success', 'Jadwal tenaga bantuan diperbarui.');
      } else {
        await createHelperAssignment(uid, input);
        pushToast('success', 'Jadwal tenaga bantuan berhasil ditambahkan.');
      }
    } catch (error) {
      pushToast('error', 'Gagal menyimpan jadwal tenaga bantuan.');
      throw error;
    }
  };

  const handleToggleHelperPaid = async (helper: HelperAssignment) => {
    try {
      await toggleHelperPaid(helper.id, !helper.paid);
      pushToast(
        'success',
        !helper.paid
          ? `Upah ${helper.helperName} ditandai lunas.`
          : `Status bayar ${helper.helperName} dikembalikan ke belum dibayar.`
      );
    } catch {
      pushToast('error', 'Gagal mengubah status pembayaran helper.');
    }
  };

  const handleRecordWageToFinance = async (helper: HelperAssignment) => {
    if (!uid || helper.wageAmount <= 0) return;
    try {
      await createFinanceEntry(uid, {
        entryDate: helper.workDate,
        type: 'pengeluaran',
        category: 'tenaga_bantuan',
        description: `Upah helper: ${helper.helperName} (${helper.role})`,
        amount: helper.wageAmount,
        orderId: helper.orderId,
        orderNumber: helper.orderNumber,
        notes: helper.notes || 'Dicatat dari jadwal tenaga bantuan.',
      });
      if (!helper.paid) {
        await toggleHelperPaid(helper.id, true);
      }
      pushToast('success', `Upah ${helper.helperName} berhasil dicatat ke modul Keuangan.`);
    } catch {
      pushToast('error', 'Gagal mencatat upah ke Keuangan.');
    }
  };

  const handleConfirmDeleteHelper = async () => {
    if (!helperToDelete) return;
    setDeletingHelper(true);
    try {
      await deleteHelperAssignment(helperToDelete.id);
      pushToast('success', `Jadwal ${helperToDelete.helperName} dihapus.`);
      setHelperToDelete(null);
    } catch {
      pushToast('error', 'Gagal menghapus jadwal helper.');
    } finally {
      setDeletingHelper(false);
    }
  };

  const handleSubmitEvaluation = async (
    input: WeeklyEvaluationFormInput,
    editingId: string | null
  ) => {
    if (!uid) return;
    try {
      if (editingId) {
        await updateWeeklyEvaluation(editingId, input);
        pushToast('success', 'Evaluasi mingguan berhasil diperbarui.');
      } else {
        await createWeeklyEvaluation(uid, input);
        pushToast('success', 'Evaluasi mingguan berhasil disimpan.');
      }
    } catch (error) {
      pushToast('error', 'Gagal menyimpan evaluasi mingguan.');
      throw error;
    }
  };

  const handleConfirmDeleteEvaluation = async () => {
    if (!evalToDelete) return;
    setDeletingEval(true);
    try {
      await deleteWeeklyEvaluation(evalToDelete.id);
      pushToast('success', 'Catatan evaluasi dihapus.');
      setEvalToDelete(null);
    } catch {
      pushToast('error', 'Gagal menghapus evaluasi.');
    } finally {
      setDeletingEval(false);
    }
  };

  // --- Handlers: Stage 3 ---
  const handleSaveProfile = async (input: BusinessSettingsInput) => {
    if (!uid) return;
    try {
      await saveBusinessSettings(uid, input);
      pushToast('success', 'Pengaturan usaha berhasil disimpan.');
    } catch {
      pushToast('error', 'Gagal menyimpan pengaturan usaha.');
    }
  };

  const handleSaveTemplate = async (
    input: MenuTemplateFormInput,
    editingId: string | null
  ) => {
    if (!uid) return;
    try {
      if (editingId) {
        await updateMenuTemplate(editingId, input);
        pushToast('success', 'Paket menu diperbarui.');
      } else {
        await createMenuTemplate(uid, input);
        pushToast('success', 'Paket menu cepat berhasil ditambahkan.');
      }
    } catch (error) {
      pushToast('error', 'Gagal menyimpan paket menu.');
      throw error;
    }
  };

  const handleConfirmDeleteTemplate = async () => {
    if (!templateToDelete) return;
    setDeletingTemplate(true);
    try {
      await deleteMenuTemplate(templateToDelete.id);
      pushToast('success', `Paket "${templateToDelete.name}" dihapus.`);
      setTemplateToDelete(null);
    } catch {
      pushToast('error', 'Gagal menghapus paket menu.');
    } finally {
      setDeletingTemplate(false);
    }
  };

  const handleExportFullBackup = () => {
    downloadJsonBackup(`cadangan-catering-${getTodayIsoLocal()}.json`, {
      exportedAt: new Date().toISOString(),
      profile,
      customers,
      orders,
      financeEntries,
      orderChecklists: Object.values(checklists),
      sopDocuments: sops,
      helperAssignments: helpers,
      weeklyEvaluations: evaluations,
      menuTemplates,
    });
    pushToast('success', 'Cadangan lengkap JSON berhasil diunduh.');
  };

  // --- Auth gating ---
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-500">Memuat aplikasi...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        onSignIn={signInWithGoogle}
        loading={authLoading}
        error={authError}
      />
    );
  }

  const activeNav = NAV_ITEMS.find((i) => i.id === activeModule);
  const topBarAction =
    activeModule === 'customers'
      ? { label: 'Tambah Pelanggan', handler: openNewCustomerModal }
      : activeModule === 'finance'
      ? {
          label: 'Catat Transaksi',
          handler: () => {
            setEditingFinance(null);
            setFinanceModalOpen(true);
          },
        }
      : activeModule === 'evaluation'
      ? {
          label: 'Tulis Evaluasi',
          handler: () => {
            setEditingEval(null);
            setEvalModalOpen(true);
          },
        }
      : activeModule === 'dashboard' || activeModule === 'orders'
      ? { label: 'Tambah Pesanan', handler: () => openNewOrderModal() }
      : undefined;

  const isCoreLoading = ordersLoading || customersLoading;

  return (
    <>
      <AppShell
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        title={activeNav?.label || 'Dashboard'}
        sectionLabel="Manajemen Catering"
        primaryActionLabel={topBarAction?.label}
        onPrimaryAction={topBarAction?.handler}
        userDisplayName={profile?.displayName || user.displayName || 'Pemilik Usaha'}
        userEmail={user.email || ''}
        businessName={profile?.businessName}
        onSignOut={() => void signOutUser()}
      >
        {activeModule === 'dashboard' && (
          <DashboardPage
            orders={orders}
            customers={customers}
            loading={isCoreLoading}
            waReminderTemplate={profile?.waReminderTemplate}
            onNavigate={setActiveModule}
            onSelectOrder={(order) => setSelectedOrderId(order.id)}
            onAddNewOrder={() => openNewOrderModal()}
            onLoadSampleData={handleLoadSample}
            loadingSample={loadingSample}
          />
        )}

        {activeModule === 'orders' && (
          <OrdersPage
            orders={orders}
            loading={isCoreLoading}
            onAddNew={() => openNewOrderModal()}
            onEdit={openEditOrderModal}
            onSelectOrder={(order) => setSelectedOrderId(order.id)}
            onQuickStatusChange={handleQuickStatusChange}
            onLoadSampleData={handleLoadSample}
            loadingSample={loadingSample}
          />
        )}

        {activeModule === 'customers' && (
          <CustomersPage
            customers={customers}
            orders={orders}
            loading={isCoreLoading}
            onAddNew={openNewCustomerModal}
            onEdit={openEditCustomerModal}
            onSelectCustomer={(cust) => setSelectedCustomerId(cust.id)}
          />
        )}

        {activeModule === 'finance' && (
          <FinancePage
            entries={financeEntries}
            orders={orders}
            loading={isCoreLoading || financeLoading}
            onAddNew={() => {
              setEditingFinance(null);
              setFinanceModalOpen(true);
            }}
            onEdit={(entry) => {
              setEditingFinance(entry);
              setFinanceModalOpen(true);
            }}
            onDelete={(entry) => setFinanceToDelete(entry)}
            onSelectOrder={(order) => setSelectedOrderId(order.id)}
          />
        )}

        {activeModule === 'checklist' && (
          <ChecklistPage
            orders={orders}
            checklists={checklists}
            loading={isCoreLoading || checklistsLoading}
            onToggleStep={handleToggleChecklistStep}
            onMarkAll={handleMarkAllChecklist}
            onSaveNotes={handleSaveChecklistNotes}
            onSelectOrder={(order) => setSelectedOrderId(order.id)}
          />
        )}

        {activeModule === 'sop' && (
          <SopPage
            sops={sops}
            helpers={helpers}
            loading={sopsLoading || helpersLoading}
            onAddSop={() => {
              setEditingSop(null);
              setSopModalOpen(true);
            }}
            onEditSop={(sop) => {
              setEditingSop(sop);
              setSopModalOpen(true);
            }}
            onDeleteSop={(sop) => setSopToDelete(sop)}
            onLoadSampleSops={handleLoadSampleSops}
            loadingSampleSops={loadingSampleSops}
            onAddHelper={() => {
              setEditingHelper(null);
              setHelperModalOpen(true);
            }}
            onEditHelper={(h) => {
              setEditingHelper(h);
              setHelperModalOpen(true);
            }}
            onDeleteHelper={(h) => setHelperToDelete(h)}
            onToggleHelperPaid={handleToggleHelperPaid}
            onRecordWageToFinance={handleRecordWageToFinance}
          />
        )}

        {activeModule === 'evaluation' && (
          <EvaluationPage
            evaluations={evaluations}
            orders={orders}
            financeEntries={financeEntries}
            loading={isCoreLoading || financeLoading || evaluationsLoading}
            onAddNew={() => {
              setEditingEval(null);
              setEvalModalOpen(true);
            }}
            onEdit={(ev) => {
              setEditingEval(ev);
              setEvalModalOpen(true);
            }}
            onDelete={(ev) => setEvalToDelete(ev)}
          />
        )}

        {activeModule === 'reports' && (
          <ReportsPage
            orders={orders}
            customers={customers}
            financeEntries={financeEntries}
            loading={isCoreLoading || financeLoading}
            businessName={profile?.businessName}
            waReminderTemplate={profile?.waReminderTemplate}
            onSelectOrder={(order) => setSelectedOrderId(order.id)}
          />
        )}

        {activeModule === 'settings' && (
          <SettingsPage
            profile={profile}
            menuTemplates={menuTemplates}
            loading={profileLoading || templatesLoading}
            onSaveProfile={handleSaveProfile}
            onSaveTemplate={handleSaveTemplate}
            onDeleteTemplate={(tpl) => setTemplateToDelete(tpl)}
            onExportFullBackup={handleExportFullBackup}
            onExportOrdersCsv={() => exportOrdersToCsv(orders)}
          />
        )}
      </AppShell>

      {/* Modals & Drawers */}
      <OrderFormModal
        open={orderModalOpen}
        editingOrder={editingOrder}
        customers={customers}
        menuTemplates={menuTemplates}
        initialCustomerId={preselectedCustomerId}
        onClose={() => setOrderModalOpen(false)}
        onSubmit={handleSubmitOrder}
      />

      <OrderDetailDrawer
        order={selectedOrder}
        waReminderTemplate={profile?.waReminderTemplate}
        onClose={() => setSelectedOrderId(null)}
        onEdit={(order) => {
          setSelectedOrderId(null);
          openEditOrderModal(order);
        }}
        onDelete={(order) => setOrderToDelete(order)}
        onStatusChange={handleQuickStatusChange}
        onRecordPayment={handleRecordPayment}
      />

      <CustomerFormModal
        open={customerModalOpen}
        editingCustomer={editingCustomer}
        onClose={() => setCustomerModalOpen(false)}
        onSubmit={handleSubmitCustomer}
      />

      <CustomerDetailDrawer
        customer={selectedCustomerSummary}
        customerOrders={selectedCustomerOrders}
        onClose={() => setSelectedCustomerId(null)}
        onEdit={(cust) => {
          setSelectedCustomerId(null);
          openEditCustomerModal(cust);
        }}
        onDelete={(cust) => setCustomerToDelete(cust)}
        onNewOrderForCustomer={(customerId) => {
          setSelectedCustomerId(null);
          openNewOrderModal(customerId);
        }}
        onSelectOrder={(order) => {
          setSelectedCustomerId(null);
          setSelectedOrderId(order.id);
        }}
      />

      <FinanceFormModal
        open={financeModalOpen}
        editingEntry={editingFinance}
        orders={orders}
        onClose={() => setFinanceModalOpen(false)}
        onSubmit={handleSubmitFinance}
      />

      <SopFormModal
        open={sopModalOpen}
        editingSop={editingSop}
        onClose={() => setSopModalOpen(false)}
        onSubmit={handleSubmitSop}
      />

      <HelperFormModal
        open={helperModalOpen}
        editingHelper={editingHelper}
        orders={orders}
        onClose={() => setHelperModalOpen(false)}
        onSubmit={handleSubmitHelper}
      />

      <EvaluationFormModal
        open={evalModalOpen}
        editingEvaluation={editingEval}
        onClose={() => setEvalModalOpen(false)}
        onSubmit={handleSubmitEvaluation}
      />

      {/* Confirm Dialogs */}
      <ConfirmDialog
        open={Boolean(orderToDelete)}
        title="Hapus Pesanan?"
        description={
          orderToDelete
            ? `Pesanan ${orderToDelete.orderNumber} atas nama ${orderToDelete.customerName} akan dihapus permanen dari database.`
            : ''
        }
        confirmLabel="Ya, Hapus Pesanan"
        destructive
        loading={deletingOrder}
        onConfirm={() => void handleConfirmDeleteOrder()}
        onCancel={() => setOrderToDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(customerToDelete)}
        title="Hapus Pelanggan?"
        description={
          customerToDelete
            ? `Data pelanggan ${customerToDelete.name} akan dihapus permanen dari database.`
            : ''
        }
        confirmLabel="Ya, Hapus Pelanggan"
        destructive
        loading={deletingCustomer}
        onConfirm={() => void handleConfirmDeleteCustomer()}
        onCancel={() => setCustomerToDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(financeToDelete)}
        title="Hapus Catatan Keuangan?"
        description={
          financeToDelete
            ? `Transaksi "${financeToDelete.description}" akan dihapus permanen dari catatan keuangan.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        destructive
        loading={deletingFinance}
        onConfirm={() => void handleConfirmDeleteFinance()}
        onCancel={() => setFinanceToDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(sopToDelete)}
        title="Hapus Dokumen SOP?"
        description={
          sopToDelete ? `Dokumen "${sopToDelete.title}" akan dihapus permanen.` : ''
        }
        confirmLabel="Ya, Hapus SOP"
        destructive
        loading={deletingSop}
        onConfirm={() => void handleConfirmDeleteSop()}
        onCancel={() => setSopToDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(helperToDelete)}
        title="Hapus Jadwal Helper?"
        description={
          helperToDelete
            ? `Jadwal tenaga bantuan ${helperToDelete.helperName} akan dihapus permanen.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        destructive
        loading={deletingHelper}
        onConfirm={() => void handleConfirmDeleteHelper()}
        onCancel={() => setHelperToDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(evalToDelete)}
        title="Hapus Evaluasi Mingguan?"
        description="Catatan evaluasi mingguan yang dipilih akan dihapus permanen dari database."
        confirmLabel="Ya, Hapus"
        destructive
        loading={deletingEval}
        onConfirm={() => void handleConfirmDeleteEvaluation()}
        onCancel={() => setEvalToDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(templateToDelete)}
        title="Hapus Paket Menu?"
        description={
          templateToDelete
            ? `Paket menu "${templateToDelete.name}" akan dihapus permanen.`
            : ''
        }
        confirmLabel="Ya, Hapus Paket"
        destructive
        loading={deletingTemplate}
        onConfirm={() => void handleConfirmDeleteTemplate()}
        onCancel={() => setTemplateToDelete(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <CateringApp />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
