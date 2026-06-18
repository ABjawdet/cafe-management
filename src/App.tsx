import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Coffee, Layout, Users, BarChart3, MessageSquare, 
  Lock, Power, Wifi, WifiOff, RefreshCw, Key, CheckCircle2,
  AlertCircle,   ChefHat, NotebookTabs, Printer, Package, Trash2, Settings2
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

import { Table, MenuItem, Employee, BankPaymentDetails, DebtItem, ChatMessage, DailyClosing, UserRole, EmployeeDebt, EmployeeShift, CashMovement, CashBoxSession, InventoryItem, InventoryMovement, TableExpense } from './types';
import { TableCard } from './components/TableCard';
import { TableEditor } from './components/TableEditor';
import { FinanceDashboard, printDebtsLedgerPDF } from './components/FinanceDashboard';
import { EmployeeManager } from './components/EmployeeManager';
import { MenuCatalogManager } from './components/MenuCatalogManager';
import { ChatFeed } from './components/ChatFeed';
import { LiveCashBoxWidget } from './components/LiveCashBoxWidget';
import { EmployeeDebtsManager } from './components/EmployeeDebtsManager';
import { EmployeeShiftManager } from './components/EmployeeShiftManager';
import { EmployeePortal } from './components/EmployeePortal';
import { InventoryManager } from './components/InventoryManager';
import { FirebaseSettings } from './components/FirebaseSettings';
import { ConfirmDialog } from './components/ConfirmDialog';

import { 
  isOnline, getEmployees, saveEmployee, deleteEmployee, 
  getMenuItems, saveMenuItem, deleteMenuItem, 
  getTables, saveTable, deleteTable, 
  getBankPayments, saveBankPayment, 
  getDebts, saveDebt, deleteDebt, 
  getMessages, addMessage, subscribeToMessages, subscribeToTables, 
  getDailyClosings, saveDailyClosing, deleteDailyClosing, testConnection, syncLocalDataToFirebase,
  getEmployeeDebts, saveEmployeeDebt, deleteEmployeeDebt,
  getEmployeeShifts, saveEmployeeShift, deleteEmployeeShift,
  getCashMovements, saveCashMovement, getCashBoxSessions, saveCashBoxSession,
  getInventoryItems, saveInventoryItem, deleteInventoryItem, getInventoryMovements, saveInventoryMovement,
  getTableExpenses, saveTableExpense, deleteTableExpense,
  wipeAllDataFromServerAndLocal, getLocalWorkspaceDataSync
} from './lib/clientDb';

// Init standard Firebase elements for secure connection testing
const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);

export default function App() {
  // Navigation states
  const [activeTab, setActiveTab] = useState<'tables' | 'menu' | 'employees' | 'closings' | 'chat' | 'portal' | 'inventory' | 'settings'>('tables');
  
  // Data lists model states
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [bankPayments, setBankPayments] = useState<BankPaymentDetails[]>([]);
  const [debts, setDebts] = useState<DebtItem[]>([]);
  const [closings, setClosings] = useState<DailyClosing[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [employeeDebts, setEmployeeDebts] = useState<EmployeeDebt[]>([]);
  const [employeeShifts, setEmployeeShifts] = useState<EmployeeShift[]>([]);
  const [cashMovements, setCashMovements] = useState<CashMovement[]>([]);
  const [sessions, setSessions] = useState<CashBoxSession[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovement[]>([]);
  const [tableExpenses, setTableExpenses] = useState<TableExpense[]>([]);

  // Active User session auth levels
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [pinInput, setPinInput] = useState("");
  const [selectedEmpForLogin, setSelectedEmpForLogin] = useState<Employee | null>(null);
  const [loginError, setLoginError] = useState("");

  // Connection State
  const [onlineStatus, setOnlineStatus] = useState(isOnline());

  // Background Sync Controls
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccessMessage, setSyncSuccessMessage] = useState("");

  // Interactive popup selectors
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [showAddTableModal, setShowAddTableModal] = useState(false);
  const [newTableName, setNewTableName] = useState("طاولة 1");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [loading, setLoading] = useState(true);

  // Search filter for debts page
  const [debtSearch, setDebtSearch] = useState("");

  // Dynamic notification toast for live bar alerts
  const [liveBarAlertStr, setLiveBarAlertStr] = useState<string | null>(null);

  // Deletion Confirmation Dialog Interceptor State
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {}
  });

  // Monitor network connection and trigger test
  useEffect(() => {
    const handleOnline = () => {
      setOnlineStatus(true);
      setSyncSuccessMessage("تم كشف اتصال الشبكة! جاري ربط الخوادم ومزامنة البيانات مع السحابة تلقائياً...");
      syncLocalDataToFirebase()
        .then(res => {
          if (res.success) {
            setSyncSuccessMessage(`مزامنة تلقائية ناجحة! تم رفع وتحديث ${res.syncedCount} من السجلات بنجاح.`);
            loadWorkspaceData();
            setTimeout(() => setSyncSuccessMessage(""), 6000);
          } else {
            setSyncSuccessMessage("");
          }
        })
        .catch(() => setSyncSuccessMessage(""));
    };
    const handleOffline = () => setOnlineStatus(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    testConnection();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Manual Triggered Firebase Sync
  const handleManualSync = async () => {
    if (!onlineStatus) {
      alert("الجهاز أوفلاين حالياً. يرجى التأكد من توفر شبكة الإنترنت لبدء المزامنة.");
      return;
    }
    setIsSyncing(true);
    setSyncSuccessMessage("جاري المزامنة والرفع إلى قاعدة بيانات فايربيز (Firebase) السحابية...");
    try {
      const res = await syncLocalDataToFirebase();
      if (res.success) {
        setSyncSuccessMessage(`تمت المزامنة السحابية اليدوية بنجاح! تم حفظ وترتيب ${res.syncedCount} سجلاً على السيرفر.`);
        await loadWorkspaceData();
        setTimeout(() => setSyncSuccessMessage(""), 6000);
      } else {
        alert("انقطعت المزامنة أثناء الرفع، يرجى إعادة المحاولة.");
        setSyncSuccessMessage("");
      }
    } catch (e) {
      console.error(e);
      alert("تعذر الاتصال بقاعدة البيانات السحابية.");
      setSyncSuccessMessage("");
    } finally {
      setIsSyncing(false);
    }
  };

  // Fetch initial data once on startup or when online state flags
  const loadWorkspaceData = async () => {
    // 1. INSTANTLY LOAD LOCAL DATA SO USER CAN ENTER THE APP IMMEDIATELY!
    try {
      const localData = getLocalWorkspaceDataSync();
      setEmployees(localData.employees);
      setMenuItems(localData.menuItems);
      setTables(localData.tables);
      setBankPayments(localData.bankPayments);
      setDebts(localData.debts);
      setClosings(localData.closings);
      setChatMessages(localData.chatMessages);
      setEmployeeDebts(localData.employeeDebts);
      setEmployeeShifts(localData.employeeShifts);
      setCashMovements(localData.cashMovements);
      setSessions(localData.sessions);
      setInventoryItems(localData.inventoryItems || []);
      setInventoryMovements(localData.inventoryMovements || []);
      setTableExpenses(localData.tableExpenses || []);

      if (localData.employees.length > 0 && !selectedEmpForLogin) {
        setSelectedEmpForLogin(localData.employees[0]);
      }
    } catch (e) {
      console.error("Local fast read failed:", e);
    }

    // Since offline local data is loaded instantly, set loading to false immediately
    // so the loading screen goes away instantly and the login screen is active.
    setLoading(false);

    // 2. FETCH FROM CLOUD IN THE BACKGROUND WITHOUT BLOCKING THE USER
    try {
      const emps = await getEmployees();
      const menu = await getMenuItems();
      const tbls = await getTables();
      const bankPay = await getBankPayments();
      const dbt = await getDebts();
      const clos = await getDailyClosings();
      const msgs = await getMessages();
      const empDebts = await getEmployeeDebts();
      const empShifts = await getEmployeeShifts();
      const cashMovs = await getCashMovements();
      const allSess = await getCashBoxSessions();
      const invItems = await getInventoryItems();
      const invMovs = await getInventoryMovements();
      const tblExp = await getTableExpenses();

      setEmployees(emps);
      setMenuItems(menu);
      setTables(tbls);
      setBankPayments(bankPay);
      setDebts(dbt);
      setClosings(clos);
      setChatMessages(msgs);
      setEmployeeDebts(empDebts);
      setEmployeeShifts(empShifts);
      setCashMovements(cashMovs);
      setSessions(allSess);
      setInventoryItems(invItems);
      setInventoryMovements(invMovs);
      setTableExpenses(tblExp);

      if (emps.length > 0 && !selectedEmpForLogin) {
        setSelectedEmpForLogin(emps[0]);
      }
    } catch (err) {
      console.error("Failed to load background cloud data:", err);
    }
  };

  useEffect(() => {
    loadWorkspaceData();
  }, [onlineStatus]);

  // Real-time subscribers when connected
  useEffect(() => {
    let unsubscribeChat = () => {};
    let unsubscribeTables = () => {};

    if (onlineStatus) {
      // Real-time sync for chat stream
      unsubscribeChat = subscribeToMessages((msgs) => {
        setChatMessages(msgs);
        
        // Push floating banners if kitchen triggers 'جاهز للتسليم' and we are waiters / cashiers
        if (msgs.length > 0) {
          const lastMsg = msgs[msgs.length - 1];
          const isKitchenAlert = lastMsg.senderRole === UserRole.KITCHEN && lastMsg.text.includes("الطلب جاهز:");
          if (isKitchenAlert) {
            setLiveBarAlertStr(lastMsg.text);
            // Trigger browser sound notifier if compatible
            try {
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = audioCtx.createOscillator();
              const gain = audioCtx.createGain();
              osc.connect(gain);
              gain.connect(audioCtx.destination);
              osc.frequency.setValueAtTime(660, audioCtx.currentTime); 
              osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15); // Friendly ding
              osc.type = 'triangle';
              gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
              osc.start();
              osc.stop(audioCtx.currentTime + 0.3);
            } catch (e) {}
            setTimeout(() => setLiveBarAlertStr(null), 7000);
          }
        }
      });

      // Realtime tables sync
      unsubscribeTables = subscribeToTables((tbls) => {
        setTables(tbls);
      });
    }

    return () => {
      unsubscribeChat();
      unsubscribeTables();
    };
  }, [onlineStatus]);

  // Handle employee fast PIN code login
  const handlePinLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmpForLogin) return;

    if (selectedEmpForLogin.status === "blocked") {
      setLoginError("هذا الحساب معطل ومحظور حالياً عن الخدمة بمقرر مرجعي.");
      return;
    }

    if (selectedEmpForLogin.pin === pinInput.trim()) {
      setCurrentEmployee(selectedEmpForLogin);
      setPinInput("");
      setLoginError("");

      // Adjust tabs based on authorization
      if (selectedEmpForLogin.role === UserRole.KITCHEN) {
        setActiveTab("tables"); // Reads only dispatcher
      } else {
        setActiveTab("tables");
      }
    } else {
      setLoginError("رمز الدخول (PIN) غير صحيح للتفويض الجاري.");
    }
  };

  const handleSignOut = () => {
    setCurrentEmployee(null);
  };

  // Create Table action
  const handleCreateNewTable = async () => {
    if (!newTableName.trim()) {
      return;
    }

    // Auto-open CashBoxSession automatically if not present for today
    const todayDateStr = new Date().toISOString().split('T')[0];
    const activeSession = sessions.find(s => s.openedAt.startsWith(todayDateStr) && s.isOpen);
    if (!activeSession) {
      const automaticSession: CashBoxSession = {
        id: `session-${todayDateStr}-${Date.now()}`,
        isOpen: true,
        openedAt: new Date().toISOString(),
        openedBy: currentEmployee ? currentEmployee.name : "النظام التلقائي",
        openingBalance: 0
      };
      setSessions(prev => [...prev, automaticSession]);
      await saveCashBoxSession(automaticSession);
    }

    const newTable: Table = {
      id: `table-${Date.now()}`,
      name: newTableName,
      customerName: newCustomerName,
      items: [],
      paymentMethod: null,
      status: "open",
      totalAmount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updated = [...tables, newTable];
    setTables(updated);
    await saveTable(newTable);
    
    // Auto increment table index for ease of use
    const matchNumber = newTableName.match(/\d+/);
    const nextNum = matchNumber ? parseInt(matchNumber[0]) + 1 : 2;
    setNewTableName(`طاولة ${nextNum}`);
    setNewCustomerName("");
    setShowAddTableModal(false);
  };

  // Modify / Save Table
  const handleSaveTableUpdate = async (updated: Table) => {
    const freshTables = tables.map(t => t.id === updated.id ? updated : t);
    
    setTables(freshTables);
    await saveTable(updated);
    setSelectedTable(null);
  };

  // Clear / Delete table safely
  const handleDeleteTable = async () => {
    if (!selectedTable) return;
    if (currentEmployee?.role !== UserRole.SUPER_ADMIN) {
      alert("حظر: فقط المطور / الأدمن العام لديه صلاحية الحذف والمسح.");
      return;
    }
    setDeleteDialog({
      isOpen: true,
      title: "حذف الجلسة / الطاولة نهائياً",
      message: `هل أنت متأكد من حذف طاولة "${selectedTable.tableName}" وكل الأصناف النشطة عليها؟ هذا الإجراء سيقوم بإلغاء الجلسة نهائياً دون ترحيل المبيعات.`,
      onConfirm: async () => {
        const fresh = tables.filter(t => t.id !== selectedTable.id);
        setTables(fresh);
        await deleteTable(selectedTable.id);
        setSelectedTable(null);
        setDeleteDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Settle Bank Payment
  const handleAddBankPayment = async (bankDetails: BankPaymentDetails) => {
    setBankPayments([...bankPayments, bankDetails]);
    await saveBankPayment(bankDetails);
  };

  // Settle Customer Debt
  const handleAddDebt = async (debtDetails: DebtItem) => {
    setDebts([...debts, debtDetails]);
    await saveDebt(debtDetails);
  };

  // Settle a historical debt outstanding from desk ledger
  const handleClearDebtItem = async (debtId: string) => {
    const list = debts.map(d => {
      if (d.id === debtId) {
        return {
          ...d,
          status: "paid" as const,
          paidDate: new Date().toISOString()
        };
      }
      return d;
    });
    setDebts(list);

    const target = list.find(d => d.id === debtId);
    if (target) {
      await saveDebt(target);
    }
  };

  const handleDeleteDebt = async (id: string) => {
    const target = debts.find(d => d.id === id);
    const customerName = target ? target.customerName : "";
    setDeleteDialog({
      isOpen: true,
      title: "شطب وحذف مديونية العميل",
      message: `هل أنت متأكد من حذف قيد الدين المسجل باسم العميل "${customerName}" نهائياً من الدفاتر؟`,
      onConfirm: async () => {
        setDebts(debts.filter(item => item.id !== id));
        await deleteDebt(id);
        setDeleteDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Register New Menu Items (Admin only)
  const handleAddMenuItem = async (item: MenuItem) => {
    const list = [...menuItems, item];
    setMenuItems(list);
    await saveMenuItem(item);
  };

  const handleDeleteMenuItem = async (id: string) => {
    const target = menuItems.find(m => m.id === id);
    const itemName = target ? target.name : "";
    setDeleteDialog({
      isOpen: true,
      title: "حذف صنف من قائمة المبيعات",
      message: `هل أنت متأكد من حذف صنف "${itemName}" نهائياً من المنيو وقائمة الطلبات؟`,
      onConfirm: async () => {
        const list = menuItems.filter(m => m.id !== id);
        setMenuItems(list);
        await deleteMenuItem(id);
        setDeleteDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Add Employees (Admin only)
  const handleAddEmployee = async (emp: Employee) => {
    const list = employees.map(e => e.id === emp.id ? emp : e);
    const exists = employees.some(e => e.id === emp.id);
    if (!exists) list.push(emp);
    
    setEmployees(list);
    await saveEmployee(emp);
  };

  const handleDeleteEmployee = async (id: string) => {
    if (id === currentEmployee?.id) return; // Prevent deleting oneself
    const target = employees.find(e => e.id === id);
    const empName = target ? target.name : "";
    setDeleteDialog({
      isOpen: true,
      title: "فصل وطرد الموظف من النظام",
      message: `هل أنت متأكد من حذف حساب الموظف "${empName}" بالكامل؟ لن يتمكن من إدخال PIN كود الخاص به وتسجيل الفواتير بعد الآن.`,
      onConfirm: async () => {
        const list = employees.filter(e => e.id !== id);
        setEmployees(list);
        await deleteEmployee(id);
        setDeleteDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Post Chat Messaging
  const handlePostChatMessage = async (text: string) => {
    if (!currentEmployee) return;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      senderId: currentEmployee.id,
      senderName: currentEmployee.name,
      senderRole: currentEmployee.role,
      text: text,
      timestamp: new Date().toISOString()
    };

    setChatMessages([...chatMessages, newMsg]);
    await addMessage(newMsg);
  };

  // Register Daily Ledger Session Closing
  const handleAddDailyClosing = async (closing: DailyClosing) => {
    setClosings([closing, ...closings]);
    await saveDailyClosing(closing);

    // Auto archive/archive paid invoices in live memory tables
    // That means active table grid starts fresh and clear for next shift!
    const freshTablesList = tables.filter(t => t.status === "open");
    setTables(freshTablesList);
  };

  const handleDeleteDailyClosing = async (id: string) => {
    const target = closings.find(c => c.id === id);
    const closeDate = target ? target.date : "";
    setDeleteDialog({
      isOpen: true,
      title: "مسح تصفية يومية مؤرشفة",
      message: `هل أنت متأكد من شطب وحذف مستند الجرد والإغلاق لتدفقات يوم "${closeDate}" نهائياً من السيرفر؟`,
      onConfirm: async () => {
        setClosings(closings.filter(c => c.id !== id));
        await deleteDailyClosing(id);
        setDeleteDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleAddEmployeeDebt = async (debt: EmployeeDebt) => {
    setEmployeeDebts(prev => {
      const index = prev.findIndex(d => d.id === debt.id);
      if (index !== -1) {
        const u = [...prev];
        u[index] = debt;
        return u;
      }
      return [...prev, debt];
    });
    await saveEmployeeDebt(debt);
  };

  const handleDeleteEmployeeDebt = async (id: string) => {
    const target = employeeDebts.find(d => d.id === id);
    const empName = target ? target.employeeName : "";
    const amount = target ? target.amount : 0;
    setDeleteDialog({
      isOpen: true,
      title: "حذف قيد سُلَف أو مسحوب موظف",
      message: `هل أنت متأكد من شطب قيد سلفة الموظف "${empName}" بقيمة ${amount} شيكل؟`,
      onConfirm: async () => {
        setEmployeeDebts(prev => prev.filter(d => d.id !== id));
        await deleteEmployeeDebt(id);
        setDeleteDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleAddEmployeeShift = async (shift: EmployeeShift) => {
    setEmployeeShifts(prev => {
      const index = prev.findIndex(s => s.id === shift.id);
      if (index !== -1) {
        const u = [...prev];
        u[index] = shift;
        return u;
      }
      return [...prev, shift];
    });
    await saveEmployeeShift(shift);
  };

  const handleDeleteEmployeeShift = async (id: string) => {
    setDeleteDialog({
      isOpen: true,
      title: "مسح سجل شيفت وحضور يومي",
      message: `هل أنت متأكد من حذف سجل الشفت للحضور والانصراف نهائياً من قاعدة البيانات؟`,
      onConfirm: async () => {
        setEmployeeShifts(prev => prev.filter(s => s.id !== id));
        await deleteEmployeeShift(id);
        setDeleteDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleAddCashMovement = async (mov: CashMovement) => {
    setCashMovements(prev => [...prev, mov]);
    await saveCashMovement(mov);
  };

  const handleOpenCashBoxSession = async (sess: CashBoxSession) => {
    setSessions(prev => [...prev, sess]);
    await saveCashBoxSession(sess);
  };

  const handleAddInventoryItem = async (item: InventoryItem) => {
    const list = inventoryItems.map(i => i.id === item.id ? item : i);
    if (!inventoryItems.some(i => i.id === item.id)) list.push(item);
    setInventoryItems(list);
    await saveInventoryItem(item);
  };

  const handleDeleteInventoryItem = async (id: string) => {
    setDeleteDialog({
      isOpen: true,
      title: "حذف صنف من المخزون",
      message: "هل أنت متأكد من حذف هذا الصنف من المخزون؟",
      onConfirm: async () => {
        setInventoryItems(prev => prev.filter(i => i.id !== id));
        await deleteInventoryItem(id);
        setDeleteDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleAddInventoryMovement = async (mov: InventoryMovement) => {
    setInventoryMovements(prev => [...prev, mov]);
    await saveInventoryMovement(mov);
  };

  const handleAddTableExpense = async (exp: TableExpense) => {
    setTableExpenses(prev => [...prev, exp]);
    await saveTableExpense(exp);
  };

  const handleDeleteTableExpense = async (id: string) => {
    setDeleteDialog({
      isOpen: true,
      title: "حذف مصروف طاولة",
      message: "هل أنت متأكد من حذف هذا المصروف؟",
      onConfirm: async () => {
        setTableExpenses(prev => prev.filter(e => e.id !== id));
        await deleteTableExpense(id);
        setDeleteDialog(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Laptop charging hourly rate state variable
  const laptopItem = menuItems.find(m => m.isLaptopTimer);
  const laptopHourlyRate = laptopItem ? laptopItem.price : 3;

  const handleUpdateLaptopRate = async (newRate: number) => {
    if (laptopItem) {
      const updated = {
        ...laptopItem,
        price: newRate
      };
      const list = menuItems.map(m => m.isLaptopTimer ? updated : m);
      setMenuItems(list);
      await saveMenuItem(updated);
    } else {
      const newItem: MenuItem = {
        id: "laptop-timer-default",
        name: "شريحة شحن لابتوب (Laptop Charging Hour)",
        price: newRate,
        category: "amenities",
        isLaptopTimer: true
      };
      setMenuItems([...menuItems, newItem]);
      await saveMenuItem(newItem);
    }
  };

  // Cook ready triggers to raise ready flag
  const handleFlagKitchenReady = async (tableItem: Table) => {
    const updated: Table = {
      ...tableItem,
      isKitchenReady: true,
      updatedAt: new Date().toISOString()
    };
    const freshList = tables.map(t => t.id === tableItem.id ? updated : t);
    setTables(freshList);
    await saveTable(updated);

    // Write automatic alert in Chat Messenger as well!
    await handlePostChatMessage(`قهوة/مشروب جاهز تماماً في الكافتيريا وصالح للتوصيل إلى: ${tableItem.name} (${tableItem.customerName})! ☕`);
  };

  // Loading Screen
  if (loading && employees.length === 0) {
    return (
      <div className="min-h-screen bg-[#070b15] flex flex-col items-center justify-center p-6 text-indigo-100">
        <div className="absolute text-[#111827]/40 uppercase font-bold text-[18vw] select-none pointer-events-none font-sans select-none RTL leading-none select-none">
          كافيه الزعيم
        </div>
        <div className="relative z-10 text-center space-y-4">
          <Coffee size={64} className="animate-bounce text-[#4f46e5] mx-auto" />
          <h2 className="text-xl font-bold font-sans text-white">برجاء الانتظار: يتم استدعاء الخزائن والدفاتر الفورية...</h2>
          <div className="w-16 h-1 bg-indigo-600 rounded-full mx-auto overflow-hidden">
            <div className="w-full h-full bg-[#070b15] animate-ping" />
          </div>
        </div>
      </div>
    );
  }

  // LOGIN SCREEN (PIN validation passcode switches)
  if (!currentEmployee) {
    return (
      <div className="min-h-screen bg-[#070b15] flex flex-col justify-between p-6 text-right select-none select-none">
        
        {/* Background Decorative */}
        <div className="absolute top-10 right-10 text-[#111827] pointer-events-none uppercase tracking-widest text-8xl font-black font-sans leading-none">
          AL-ZAEEM POS
        </div>

        {/* Top bar header */}
        <div className="flex md:flex-row items-center justify-between z-10 w-full mb-6">
          <div className="flex items-center gap-1.5 font-mono text-xs text-indigo-400 bg-indigo-950/80 px-2.5 py-1.5 rounded-full border border-indigo-900/30">
            <span>{onlineStatus ? "متصل بالخادم السحابي / Live Cloud" : "محلي أوفلاين / Local Offline DB"}</span>
            <span className={`w-2 h-2 rounded-full ${onlineStatus ? "bg-indigo-500" : "bg-amber-500"}`} />
          </div>
          
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-black font-sans text-white">نظام المحاسبة وإدارة مقهى "الزعيم" ☕</h1>
          </div>
        </div>

        {/* Core Auth Panel */}
        <div className="max-w-md w-full mx-auto bg-[#0f172a]/95 p-8 rounded-3xl shadow-2xl border border-indigo-900/40 z-10 self-center">
          <div className="text-center mb-6">
            <Coffee size={40} className="text-[#4f46e5] mx-auto mb-2 font-black" />
            <h3 className="text-lg font-black text-white">تفويض الصلاحيات / PIN LOGIN</h3>
            <p className="text-[11px] text-gray-400 mt-1">يرجى تحديد الموظف وإدخال رمز PIN للدخول للوردية اليومية.</p>
          </div>

          <form onSubmit={handlePinLogin} className="space-y-4">
            {/* Horizontal/Grid users selector */}
            <div>
              <label className="text-xs font-bold text-indigo-300 block mb-2 text-right font-sans">اختر الحساب الجاري:</label>
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto no-scrollbar">
                {employees.map(emp => (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => {
                      setSelectedEmpForLogin(emp);
                      setLoginError("");
                    }}
                    className={`p-3 rounded-2xl border text-right transition-all flex flex-col ${
                      selectedEmpForLogin?.id === emp.id
                        ? 'bg-indigo-950 border-indigo-500 text-indigo-50 font-bold shadow-[0_0_12px_rgba(79,70,229,0.25)]'
                        : 'bg-[#1b253b] border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <span className="text-xs font-bold leading-tight">{emp.name}</span>
                    <span className="text-[10px] text-indigo-300 mt-1 block font-mono">
                      {emp.role === UserRole.SUPER_ADMIN ? "أدمن عام" : emp.role === UserRole.ADMIN ? "إدارة" : emp.role === UserRole.CASHIER ? "محاسب" : emp.role === UserRole.WAITER ? "قرصون" : "مطبخ"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* PIN keypad or inputs */}
            <div>
              <label className="text-xs font-bold text-indigo-300 block mb-1 text-right font-sans">رمز مرور الخزينة (أربعة أرقام):</label>
              <input
                type="password"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                placeholder="••••"
                className="px-4 py-3 bg-[#1e293b] border border-slate-700 rounded-2xl text-center font-mono text-xl tracking-widest leading-none w-full text-white focus:outline-none focus:border-indigo-500"
                autoFocus
              />
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-900/30 text-[11px] text-rose-320 flex items-center justify-center gap-1.5 leading-none">
                <AlertCircle size={13} className="flex-shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-sans font-black text-sm rounded-xl transition-all glow-blue-btn shadow-[0_0_15px_rgba(79,70,229,0.4)] transform active:scale-95"
            >
              فتح الخزينة وتسجيل الحضور / Verify PIN
            </button>
          </form>
        </div>

        {/* Footer text */}
        <div className="text-center text-[11px] mt-6 z-10 w-full text-slate-500">
          تم تصميم وبناء هذا البرنامج كنموذج رصين ومتقن لنقاط البيع السريعة للعمل دون إنترنت. مقهى الزعيم ٢٠٢٦ م.
        </div>

      </div>
    );
  }

  // MAIN RUNNING POS CONSOLE VIEW
  const isKitchenUser = currentEmployee.role === UserRole.KITCHEN;
  const isWaiter = currentEmployee.role === UserRole.WAITER;
  const isCashierUser = currentEmployee.role === UserRole.CASHIER;
  const isAdminOrSuper = currentEmployee.role === UserRole.ADMIN || currentEmployee.role === UserRole.SUPER_ADMIN;

  return (
    <div className="min-h-screen bg-[#070b15] bg-radial from-[#101931] to-[#070b15] flex flex-col text-right text-gray-200 select-none pb-8">
      
      {/* Floating Kitchen notification banner */}
      <AnimatePresence>
        {liveBarAlertStr && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 16 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-4 right-4 md:left-[30%] md:right-[30%] z-50 bg-[#0c142c] text-indigo-100 p-4 rounded-3xl shadow-[0_10px_35px_rgba(79,70,229,0.25)] border-2 border-indigo-500/40 flex items-center gap-4 text-right"
          >
            <div className="p-2.5 bg-indigo-800 rounded-full animate-bounce shadow-[0_0_12px_rgba(79,70,229,0.5)]">
              <ChefHat size={20} className="text-white" />
            </div>
            <div className="flex-1">
              <span className="text-[10px] bg-indigo-950/80 text-indigo-300 font-bold font-sans px-2.5 py-0.5 rounded-full border border-indigo-800/60">إشعار جاهزية فوري</span>
              <p className="text-xs sm:text-sm font-semibold mt-1 font-serif leading-5">{liveBarAlertStr}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modern upper POS menu control panel */}
      <div className="bg-[#090e1a]/95 backdrop-blur-md border-b border-indigo-950/80 text-indigo-100 px-5 py-2.5 flex flex-col md:flex-row items-center justify-between shadow-[0_4px_20px_rgba(0,0,0,0.65)] gap-3">
        
        {/* Profile info switcher */}
        <div className="flex items-center gap-3 order-2 md:order-1 w-full md:w-auto justify-between md:justify-start">
          <button
            onClick={handleSignOut}
            className="p-1.5 bg-slate-900 border border-slate-800 hover:bg-rose-950/80 text-slate-450 hover:text-white rounded-xl transition duration-200 shadow-inner hover:scale-105"
            title="تسجيل الخروج وقفل الشاشة"
          >
            <Power size={16} />
          </button>

          <div className="text-right">
            <h3 className="font-sans font-bold text-xs text-white">
              {currentEmployee.name}
            </h3>
            <span className="text-[10px] text-indigo-400/75 block mt-0.5">
              وردية جارية: {currentEmployee.role === UserRole.SUPER_ADMIN ? "الأدمن العام" : currentEmployee.role === UserRole.ADMIN ? "إدارة الصالة" : currentEmployee.role === UserRole.CASHIER ? "محاسب POS" : currentEmployee.role === UserRole.WAITER ? "قرصون تخديم" : "مطبخ وبار"}
            </span>
          </div>
        </div>


        {/* Dashboard Title & network */}
        <div className="flex items-center gap-2.5 order-1 md:order-2">
          <div className="text-right">
            <h2 className="text-base font-black font-sans leading-none text-white tracking-wide text-neon">كافيه الزعيم / Al-Zaeem Cafe & POS</h2>
            <span className="text-[9px] text-[#556bf8]/75 mt-0.5 block tracking-tight">إصدار ٢.٤.١ - الوردية النشطة بالخزينة</span>
          </div>

          <div className="p-2 bg-indigo-600 shadow-[0_0_12px_rgba(79,70,229,0.4)] text-white rounded-xl animate-pulse">
            <Coffee size={20} />
          </div>
        </div>

      </div>

      {/* Tabs panels based on Employee rank */}
      <div className="max-w-7xl w-full mx-auto px-4 mt-3 flex-grow flex flex-col">
        
        {syncSuccessMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-2.5 mb-3 rounded-xl text-xs font-semibold text-right flex items-center justify-between border ${
              isSyncing 
                ? 'bg-indigo-950/40 border-indigo-500/30 text-indigo-300' 
                : 'bg-indigo-900/10 border-indigo-500/30 text-[#e0e7ff] shadow-[0_0_12px_rgba(79,70,229,0.15)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <RefreshCw size={13} className={isSyncing ? 'animate-spin text-indigo-400' : 'text-indigo-300'} />
              <span>{syncSuccessMessage}</span>
            </div>
            {!isSyncing && <CheckCircle2 size={13} className="text-[#818cf8] flex-shrink-0" />}
          </motion.div>
        )}

        {/* Panel Selection Buttons */}
        <div className="flex flex-wrap items-center gap-2 pb-2.5 border-b border-indigo-950/50 relative z-40" id="main-navigation-tabs">
          
          <button
            onClick={() => setActiveTab("tables")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-sans font-bold transition-all duration-200 whitespace-nowrap border flex items-center gap-1.5 hover:scale-[1.02] ${
              activeTab === 'tables'
                ? 'bg-indigo-650 text-white border-indigo-400 shadow-[0_0_12px_rgba(79,70,229,0.35)]'
                : 'bg-[#121c35]/65 text-indigo-400 border-indigo-950 hover:border-indigo-500/40 hover:bg-[#121c35]'
            }`}
          >
            <Layout size={15} />
            <span>الطاولة والجلسات / Tables</span>
          </button>

          {/* Settle Out standing Debts */}
          {activeTab !== 'chat' && !isKitchenUser && (
            <button
              onClick={() => setActiveTab("closings")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-sans font-bold transition-all duration-200 whitespace-nowrap border flex items-center gap-1.5 hover:scale-[1.02] ${
                activeTab === 'closings'
                  ? 'bg-emerald-600 text-white border-emerald-450 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                  : 'bg-[#102d20]/30 text-emerald-400 border-emerald-950 hover:border-emerald-500/40 hover:bg-[#102d20]/50'
              }`}
            >
              <BarChart3 size={15} />
              <span>الجرد والتشطيب المالي / Accounts</span>
            </button>
          )}

          {/* Menu catalogs Only for Admins */}
          {isAdminOrSuper && (
            <button
              onClick={() => setActiveTab("menu")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-sans font-bold transition-all duration-200 whitespace-nowrap border flex items-center gap-1.5 hover:scale-[1.02] ${
                activeTab === 'menu'
                  ? 'bg-amber-600 text-white border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                  : 'bg-[#2e1d0c]/30 text-amber-400 border-amber-950 hover:border-amber-500/40 hover:bg-[#2e1d0c]/55'
              }`}
            >
              <Coffee size={15} />
              <span>إدارة قائمة الأصناف / Menu settings</span>
            </button>
          )}

          {/* Employee security ledger Only for Admins */}
          {isAdminOrSuper && (
            <button
              onClick={() => setActiveTab("employees")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-sans font-bold transition-all duration-200 whitespace-nowrap border flex items-center gap-1.5 hover:scale-[1.02] ${
                activeTab === 'employees'
                  ? 'bg-purple-600 text-white border-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.35)]'
                  : 'bg-[#27103a]/30 text-purple-400 border-purple-950 hover:border-purple-500/40 hover:bg-[#27103a]/55'
              }`}
            >
              <Users size={15} />
              <span>تهيئة صلاحيات الموظفين / Staff</span>
            </button>
          )}

          {/* Dedicated Employee Portal */}
          <button
            onClick={() => setActiveTab("portal")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-sans font-bold transition-all duration-200 whitespace-nowrap border flex items-center gap-1.5 hover:scale-[1.02] ${
              activeTab === 'portal'
                ? 'bg-teal-600 text-white border-teal-400 shadow-[0_0_12px_rgba(20,184,166,0.35)]'
                : 'bg-[#0f2e27]/30 text-teal-400 border-teal-950 hover:border-teal-500/40 hover:bg-[#0f2e27]/55'
            }`}
          >
            <RefreshCw size={15} className="animate-spin text-teal-350" style={{ animationDuration: '6s' }} />
            <span>واجهة الموظف والشفتات / Employee Portal</span>
          </button>

          {isAdminOrSuper && (
            <button
              onClick={() => setActiveTab("inventory")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-sans font-bold transition-all duration-200 whitespace-nowrap border flex items-center gap-1.5 hover:scale-[1.02] ${
                activeTab === 'inventory'
                  ? 'bg-amber-600 text-white border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                  : 'bg-[#2e1d0c]/30 text-amber-400 border-amber-950 hover:border-amber-500/40 hover:bg-[#2e1d0c]/55'
              }`}
            >
              <Package size={15} />
              <span>المخزون والمستودعات / Inventory</span>
            </button>
          )}

          <button
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-sans font-bold transition-all duration-200 whitespace-nowrap border flex items-center gap-1.5 hover:scale-[1.02] ${
              activeTab === 'settings'
                ? 'bg-slate-600 text-white border-slate-400 shadow-[0_0_12px_rgba(148,163,184,0.35)]'
                : 'bg-[#1a1d23]/30 text-slate-400 border-slate-950 hover:border-slate-500/40 hover:bg-[#1a1d23]/55'
            }`}
          >
            <Settings2 size={15} />
            <span>الإعدادات / Settings</span>
          </button>

          <button
            onClick={() => setActiveTab("chat")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-sans font-bold transition-all duration-200 whitespace-nowrap border flex items-center gap-1.5 hover:scale-[1.02] ${
              activeTab === 'chat'
                ? 'bg-rose-600 text-white border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
                : 'bg-[#3b1222]/30 text-rose-400 border-rose-950 hover:border-rose-500/40 hover:bg-[#3b1222]/55'
            }`}
          >
            <MessageSquare size={15} />
            <span>لقاء الفدرات وغرفة الدردشة / Chat ({chatMessages.length})</span>
          </button>

          {/* Connection badge */}
          <div className="flex-grow flex justify-end items-center gap-3">
            {onlineStatus && (
              <button
                onClick={handleManualSync}
                disabled={isSyncing}
                className="px-3.5 py-1.5 bg-indigo-950 text-indigo-400 hover:bg-indigo-900 hover:text-white font-sans font-bold text-[11px] rounded-xl border border-indigo-800/40 shadow-[0_0_10px_rgba(79,70,229,0.15)] flex items-center gap-1.5 transition-all duration-300"
                title="تحديث ورفع محلي فوري لقاعدة البيانات السحابية"
              >
                <RefreshCw size={11} className={isSyncing ? 'animate-spin' : ''} />
                <span>{isSyncing ? "جاري الرفع..." : "مزامنة السحابة ☁️"}</span>
              </button>
            )}
            
            <span className="text-[10px] text-slate-500 font-mono font-bold hidden sm:inline">
              {onlineStatus ? "ONLINE (Cloud Active)" : "OFFLINE LOCAL DATABASE"}
            </span>
            <div className={`p-2 rounded-xl border ${onlineStatus ? 'bg-indigo-950/80 border-indigo-700/60 text-indigo-400 shadow-[0_0_10px_rgba(79,70,229,0.2)]' : 'bg-red-950/80 border-red-900/60 text-red-400'}`}>
              {onlineStatus ? <Wifi size={14} /> : <WifiOff size={14} />}
            </div>
          </div>

        </div>

        {/* Dynamic active view output */}
        <div className="mt-6 flex-grow">
          
          {/* TAB 1: ACTIVE TABLES GRID (The absolute heart of daily use) */}
          {activeTab === "tables" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in align-start">
              
              {/* Left Column: Tables Registry (takes up 8 of 12 columns on desktop) */}
              <div className="lg:col-span-8 space-y-6 order-2 lg:order-1">
                {/* Kitchen notification if kitchen account */}
                {isKitchenUser && (
                  <div className="bg-[#1e133a]/65 border border-purple-900/60 p-4 rounded-2xl flex items-center gap-3 justify-end text-purple-100 text-xs sm:text-sm leading-relaxed mb-4 shadow-sm text-right">
                    <span>أنت مسجل حالياً برتبة <strong>عداد مطبخ وبار / Chef Bar</strong>. هذه الواجهة مخصصة لك لقراءة الطلبات الجارية وتأكيد إشعار الجاهزية لإخطار القرصون بتسليمها مباشرة!</span>
                    <ChefHat size={20} className="text-purple-400" />
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-2 border-b border-indigo-950/80">
                  <div className="text-right w-full sm:w-auto">
                    <h3 className="font-sans font-black text-lg text-white">إدارة الطاولات المفتوحة / Session Cards</h3>
                    <p className="text-indigo-400/60 text-xs mt-1">انقر على بطاولة لتعديل الفواتير، إضافة الأصناف، أو بدء عدادات الشحن للابتوب.</p>
                  </div>

                  {!isKitchenUser && (
                    <button
                      onClick={() => setShowAddTableModal(true)}
                      className="w-full sm:w-auto px-5 py-2.5 bg-indigo-650 hover:bg-indigo-550 text-white text-xs font-bold rounded-xl border border-indigo-400/50 flex items-center justify-center gap-2 glow-blue-btn shadow-[0_0_15px_rgba(79,70,229,0.35)] transition-all duration-300"
                    >
                      <Plus size={16} />
                      <span>جلسة / طاولة كافتيريا جديدة</span>
                    </button>
                  )}
                </div>

                {/* Grid content */}
                {(() => {
                  const activeOpenTables = tables.filter(t => t.status === 'open');
                  if (activeOpenTables.length === 0) {
                    return (
                      <div className="text-center py-20 text-indigo-300/60 text-sm bg-transparent rounded-3xl border border-dashed border-indigo-950/80">
                        لا توجد طاولات أو جلسات مفتوحة حالياً بالصالة.
                        {!isKitchenUser && (
                          <button
                            onClick={() => setShowAddTableModal(true)}
                            className="mt-4 block mx-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-bold text-xs rounded-xl border border-emerald-450 shadow-[0_0_15px_rgba(16,185,129,0.45)] transition-all duration-300 transform active:scale-95 animate-none"
                          >
                            افتح طاولة جديدة الآن
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {activeOpenTables.map(tbl => (
                        <div key={tbl.id} className="relative">
                          {isKitchenUser ? (
                            /* Kitchen specific panel box styles */
                            <div className="border border-purple-200/60 p-5 bg-white rounded-2xl shadow-sm text-right h-48 flex flex-col justify-between">
                              <div>
                                <div className="flex justify-between items-start">
                                  <span className="text-[10px] bg-purple-150 text-purple-700 bg-purple-100 font-mono font-bold px-2 py-0.5 rounded-full">
                                    {tbl.name}
                                  </span>
                                  {tbl.isKitchenReady && (
                                    <span className="text-[10px] font-bold text-emerald-700">جاهز! ✔</span>
                                  )}
                                </div>
                                <h4 className="font-bold text-base text-stone-900 mt-2">{tbl.customerName}</h4>
                                <p className="text-[11px] text-[#2c1a11]/60 mt-1 line-clamp-2 leading-relaxed">
                                  {tbl.items.map(i => `${i.name} (x${i.quantity})`).join(' - ') || "لا توجد مشروبات مضافة"}
                                </p>
                              </div>
                              
                              <button
                                onClick={() => handleFlagKitchenReady(tbl)}
                                className="w-full py-1.5 bg-purple-700 hover:bg-purple-900 text-white font-bold text-xs rounded-xl"
                              >
                                مشروب جاهز / Send Alert 🔔
                              </button>
                            </div>
                          ) : (
                            <TableCard
                              table={tbl}
                              onSelect={() => setSelectedTable(tbl)}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}

              </div>

              {/* Right Column: Live Cashbox Widget (takes up 4 of 12 columns on desktop) */}
              <div className="lg:col-span-4 order-1 lg:order-2 h-fit">
                {currentEmployee && (
                  <LiveCashBoxWidget
                    currentEmployee={currentEmployee}
                    cashMovements={cashMovements}
                    sessions={sessions}
                    onAddCashMovement={handleAddCashMovement}
                    onOpenSession={handleOpenCashBoxSession}
                    todayTablesClosedCount={(() => {
                      const todayStr = new Date().toISOString().split('T')[0];
                      return tables.filter(t => t.status === 'paid' && t.updatedAt.startsWith(todayStr)).length;
                    })()}
                    todayTablesClosedRevenue={(() => {
                      const todayStr = new Date().toISOString().split('T')[0];
                      // Get sum of closed cash/bank payments today
                      return tables
                        .filter(t => t.status === 'paid' && t.paymentMethod === 'cash' && t.updatedAt.startsWith(todayStr))
                        .reduce((sum, t) => sum + t.totalAmount, 0);
                    })()}
                  />
                )}
              </div>

            </div>
          )}

          {/* TAB 2: PRICE SETTINGS (Admin Panel) */}
          {activeTab === "menu" && (
            <MenuCatalogManager
              menuItems={menuItems}
              onAddMenuItem={handleAddMenuItem}
              onDeleteMenuItem={handleDeleteMenuItem}
              laptopHourlyRate={laptopHourlyRate}
              onUpdateLaptopRate={handleUpdateLaptopRate}
              isAdmin={isAdminOrSuper}
            />
          )}

          {/* TAB 3: STAFF ROLES MANAGERS */}
          {activeTab === "employees" && (
            <EmployeeManagementSection
              employees={employees}
              employeeShifts={employeeShifts}
              employeeDebts={employeeDebts}
              currentEmployee={currentEmployee}
              onAddEmployee={handleAddEmployee}
              onDeleteEmployee={handleDeleteEmployee}
              onAddShift={handleAddEmployeeShift}
              onDeleteShift={handleDeleteEmployeeShift}
              onAddEmployeeDebt={handleAddEmployeeDebt}
              onDeleteEmployeeDebt={handleDeleteEmployeeDebt}
            />
          )}

          {/* TAB 3.5: DEDICATED EMPLOYEE INTERFACE */}
          {activeTab === "portal" && (
            <EmployeePortal
              currentEmployee={currentEmployee}
              employees={employees}
              employeeDebts={employeeDebts}
              onAddEmployeeDebt={handleAddEmployeeDebt}
              onDeleteEmployeeDebt={handleDeleteEmployeeDebt}
              employeeShifts={employeeShifts}
              onAddEmployeeShift={handleAddEmployeeShift}
            />
          )}

          {activeTab === "inventory" && (
            <InventoryManager
              inventoryItems={inventoryItems}
              inventoryMovements={inventoryMovements}
              onAddItem={handleAddInventoryItem}
              onUpdateItem={handleAddInventoryItem}
              onDeleteItem={handleDeleteInventoryItem}
              onAddMovement={handleAddInventoryMovement}
              currentEmployee={currentEmployee}
            />
          )}

          {/* TAB 4: FINANCE REPORT closing and lists */}
          {activeTab === "closings" && (
            <div className="space-y-8" id="tab-daily-closings-wrapper">
              {/* Only the Financial Dashboard with its integrated live closing and archive reports */}
              <FinanceDashboard
                currentEmployee={currentEmployee}
                tables={tables}
                bankPayments={bankPayments}
                debts={debts}
                closings={closings}
                menuItems={menuItems}
                cashMovements={cashMovements}
                employeeShifts={employeeShifts}
                employeeDebts={employeeDebts}
                inventoryItems={inventoryItems}
                inventoryMovements={inventoryMovements}
                tableExpenses={tableExpenses}
                onAddClosing={handleAddDailyClosing}
                onDeleteClosing={handleDeleteDailyClosing}
                laptopHourlyRate={laptopHourlyRate}
                onClearDebtItem={handleClearDebtItem}
                onDeleteDebt={handleDeleteDebt}
                onAddTableExpense={handleAddTableExpense}
                onDeleteTableExpense={handleDeleteTableExpense}
              />
            </div>
          )}

          {/* TAB 5: INTERNAL INTERCOM CHAT MESSAGES */}
          {activeTab === "chat" && (
            <ChatFeed
              messages={chatMessages}
              onSendMessage={handlePostChatMessage}
              currentEmployee={currentEmployee}
            />
          )}

          {/* TAB 6: SETTINGS */}
          {activeTab === "settings" && (
            <FirebaseSettings
              onSyncNow={handleManualSync}
              isSyncing={isSyncing}
              syncSuccessMessage={syncSuccessMessage}
            />
          )}

        </div>

      </div>

      {/* MODAL: ADD CUSTOM NEW TABLE CARD SESSION */}
      {showAddTableModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-center items-center p-4">
          <div className="bg-[#0f172a] w-full max-w-sm rounded-3xl shadow-2xl border border-slate-800 overflow-hidden text-right text-indigo-100">
            
            <div className="bg-[#090d16] text-[#6366f1] p-4 font-sans font-bold text-sm border-b border-slate-850">
              فتح طاولة أو جلسة صالة جديدة
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">رمز أو اسم الطاولة:</label>
                <input
                  type="text"
                  value={newTableName}
                  onChange={(e) => setNewTableName(e.target.value)}
                  placeholder="مثال: طاولة 4"
                  className="px-3.5 py-2 bg-slate-800 border border-slate-705 text-white rounded-xl text-xs w-full text-right focus:outline-none focus:border-indigo-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">اسم الزبون / حجز باسم:</label>
                <input
                  type="text"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="اسم الزبون لتقييد حسابه اليومي"
                  className="px-3.5 py-2 bg-slate-800 border border-slate-705 text-white rounded-xl text-xs w-full text-right focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="p-4 bg-[#090d16] flex gap-2 border-t border-slate-850">
              <button
                onClick={handleCreateNewTable}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-bold text-xs rounded-xl border border-emerald-450 shadow-[0_0_15px_rgba(16,185,129,0.45)] transition-all duration-300 transform active:scale-95 animate-none"
              >
                تنشيط الطاولة الآن / Open Table
              </button>
              
              <button
                onClick={() => setShowAddTableModal(false)}
                className="py-2.5 px-4 bg-slate-850 border border-slate-800 rounded-xl text-slate-300 text-xs font-semibold hover:bg-slate-800 transition-all"
              >
                تراجع / Cancel
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Sliding Table Billing Editor slider popup */}
      {selectedTable && (
        <TableEditor
          table={selectedTable}
          menuItems={menuItems}
          onClose={() => setSelectedTable(null)}
          onSave={handleSaveTableUpdate}
          onDelete={handleDeleteTable}
          onAddBankPayment={handleAddBankPayment}
          onAddDebt={handleAddDebt}
          currentEmployee={currentEmployee}
          laptopHourlyRate={laptopHourlyRate}
        />
      )}

      {/* Centralized Deletion Confirm Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title={deleteDialog.title}
        message={deleteDialog.message}
        onConfirm={deleteDialog.onConfirm}
        onCancel={() => setDeleteDialog(prev => ({ ...prev, isOpen: false }))}
      />

    </div>
  );
}

// ----------------- Employee Management Section (with sub-tabs) -----------------
const EmployeeManagementSection: React.FC<{
  employees: Employee[];
  employeeShifts: EmployeeShift[];
  employeeDebts: EmployeeDebt[];
  currentEmployee: Employee;
  onAddEmployee: (emp: Employee) => void;
  onDeleteEmployee: (id: string) => void;
  onAddShift: (shift: EmployeeShift) => void;
  onDeleteShift: (id: string) => void;
  onAddEmployeeDebt: (debt: EmployeeDebt) => void;
  onDeleteEmployeeDebt: (id: string) => void;
}> = ({
  employees, employeeShifts, employeeDebts, currentEmployee,
  onAddEmployee, onDeleteEmployee,
  onAddShift, onDeleteShift,
  onAddEmployeeDebt, onDeleteEmployeeDebt
}) => {
  const [subTab, setSubTab] = useState<'staff' | 'attendance' | 'loans'>('staff');

  return (
    <div className="space-y-4">
      {/* Sub-tab navigation */}
      <div className="flex gap-2 bg-[#0a0e17] p-1.5 rounded-xl border border-slate-800 w-fit">
        <button
          onClick={() => setSubTab('staff')}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
            subTab === 'staff'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-emerald-500 hover:text-white hover:bg-[#0c1914]'
          }`}
        >
          إدارة الموظفين
        </button>
        <button
          onClick={() => setSubTab('attendance')}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
            subTab === 'attendance'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-emerald-500 hover:text-white hover:bg-[#0c1914]'
          }`}
        >
          الحضور والغياب
        </button>
        <button
          onClick={() => setSubTab('loans')}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
            subTab === 'loans'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-emerald-500 hover:text-white hover:bg-[#0c1914]'
          }`}
        >
          السحوبات والديون
        </button>
      </div>

      {subTab === 'staff' && (
        <EmployeeManager
          employees={employees}
          onAddEmployee={onAddEmployee}
          onDeleteEmployee={onDeleteEmployee}
          currentEmployee={currentEmployee}
        />
      )}

      {subTab === 'attendance' && (
        <EmployeeShiftManager
          employees={employees}
          shifts={employeeShifts}
          currentEmployee={currentEmployee}
          onAddShift={onAddShift}
          onDeleteShift={onDeleteShift}
        />
      )}

      {subTab === 'loans' && (
        <EmployeeDebtsManager
          employees={employees}
          employeeDebts={employeeDebts}
          currentEmployee={currentEmployee}
          onAddEmployeeDebt={onAddEmployeeDebt}
          onDeleteEmployeeDebt={onDeleteEmployeeDebt}
        />
      )}
    </div>
  );
};
