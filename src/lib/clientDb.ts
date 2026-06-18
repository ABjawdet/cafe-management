import { initializeApp } from 'firebase/app';
import { 
  getFirestore, doc, collection, setDoc, getDocs, 
  deleteDoc, onSnapshot, getDocFromServer 
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { 
  Table, MenuItem, Employee, BankPaymentDetails, DebtItem, ChatMessage, DailyClosing, UserRole,
  CashMovement, CashBoxSession, EmployeeDebt, EmployeeShift,
  InventoryItem, InventoryMovement, TableExpense
} from '../types';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// LocalStorage Keys for Offline Fallback
const KEYS = {
  EMPLOYEES: "cafe_employees",
  MENU_ITEMS: "cafe_menu_items",
  TABLES: "cafe_tables",
  BANK_PAYMENTS: "cafe_bank_payments",
  DEBTS: "cafe_debts",
  MESSAGES: "cafe_messages",
  DAILY_CLOSINGS: "cafe_daily_closings",
  CURRENT_USER: "cafe_current_user",
  SYNC_QUEUE: "cafe_sync_queue",
  CASH_MOVEMENTS: "cafe_cash_movements",
  CASH_BOX_SESSIONS: "cafe_cash_box_sessions",
  CUSTOM_JOBS: "cafe_custom_jobs",
  EMPLOYEE_DEBTS: "cafe_employee_debts",
  EMPLOYEE_SHIFTS: "cafe_employee_shifts",
  INVENTORY_ITEMS: "cafe_inventory_items",
  INVENTORY_MOVEMENTS: "cafe_inventory_movements",
  TABLE_EXPENSES: "cafe_table_expenses",
};

// Help detect online/offline status
export function isOnline(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

// Ensure first/default items exist locally
const DEFAULT_MENU_ITEMS: MenuItem[] = [
  { id: "item-1", name: "كوب نسكافيه (Nescafe)", price: 5, category: "drinks", icon: "☕" },
  { id: "item-2", name: "فنجان قهوة (Coffee)", price: 3, category: "drinks", icon: "☕" },
  { id: "item-3", name: "علبة سبرايت/كولا (Soda)", price: 7, category: "drinks", icon: "🥤" },
  { id: "item-4", name: "بطاقة انترنت (Wifi Voucher)", price: 3, category: "cards", icon: "📶" },
  { id: "item-5", name: "إيجار كرسي مريح (Chair Rental)", price: 2, category: "amenities", icon: "🪑" },
  { id: "item-6", name: "شريحة شحن لابتوب (Laptop Charging Hour)", price: 3, category: "amenities", isLaptopTimer: true, icon: "💻" },
  { id: "item-7", name: "شطيرة جبنة (Cheese Toast)", price: 10, category: "food", icon: "🥪" },
  { id: "item-8", name: "كوب شاي بالميرمية (Sage Tea)", price: 2, category: "drinks", icon: "🫖" },
];

const DEFAULT_EMPLOYEES: Employee[] = [
  {
    id: "emp-owner",
    username: "admin1",
    pin: "1234",
    role: UserRole.SUPER_ADMIN,
    name: "حذيفة (Super Admin)",
    status: "active",
    createdAt: new Date().toISOString(),
  }
];

// Local Helpers
function getLocal<T>(key: string, fallback: T[]): T[] {
  try {
    const data = localStorage.getItem(key);
    if (!data) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(data);
  } catch (e) {
    console.error("Failed to parse local storage for key: " + key, e);
    return fallback;
  }
}

function setLocal<T>(key: string, value: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Failed to save local storage for key: " + key, e);
  }
}

// Test Connection as mandated by Firebases guidelines
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firebase connection verified successfully.");
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Please check your Firebase configuration or network state. The app will seamlessly utilize its local offline capabilities.");
    }
  }
}

// ------------------- SECURITY / FIRESTORE ERROR HANDLERS -------------------
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ------------------- BACKGROUND DUAL-PERSISTENCE AUTO-SYNC QUEUE ENGINE -------------------
export interface QueueItem {
  id: string;
  action: 'save' | 'delete';
  collection: 'employees' | 'menuItems' | 'tables' | 'bankPayments' | 'debts' | 'chatMessages' | 'dailyClosings' | 'cashMovements' | 'cashBoxSessions' | 'employeeDebts' | 'employeeShifts' | 'inventoryItems' | 'inventoryMovements' | 'tableExpenses';
  docId: string;
  data?: any;
  timestamp: number;
}

function getQueue(): QueueItem[] {
  try {
    const data = localStorage.getItem(KEYS.SYNC_QUEUE);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function saveQueue(queue: QueueItem[]): void {
  try {
    localStorage.setItem(KEYS.SYNC_QUEUE, JSON.stringify(queue));
  } catch (e) {
    console.error("Failed to save sync queue", e);
  }
}

function pushItemToQueueOnly(
  action: 'save' | 'delete',
  collection: 'employees' | 'menuItems' | 'tables' | 'bankPayments' | 'debts' | 'chatMessages' | 'dailyClosings' | 'cashMovements' | 'cashBoxSessions' | 'employeeDebts' | 'employeeShifts' | 'inventoryItems' | 'inventoryMovements' | 'tableExpenses',
  docId: string,
  data?: any
) {
  const queue = getQueue();
  const exists = queue.some(item => item.collection === collection && item.docId === docId && item.action === action);
  if (!exists) {
    queue.push({
      id: `task-${collection}-${docId}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      action,
      collection,
      docId,
      data,
      timestamp: Date.now()
    });
    saveQueue(queue);
  }
}

export function addToQueue(
  action: 'save' | 'delete',
  collection: 'employees' | 'menuItems' | 'tables' | 'bankPayments' | 'debts' | 'chatMessages' | 'dailyClosings' | 'cashMovements' | 'cashBoxSessions' | 'employeeDebts' | 'employeeShifts' | 'inventoryItems' | 'inventoryMovements' | 'tableExpenses',
  docId: string,
  data?: any
): void {
  const queue = getQueue();
  const filtered = queue.filter(item => !(item.collection === collection && item.docId === docId));
  
  filtered.push({
    id: `tx-${collection}-${docId}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    action,
    collection,
    docId,
    data,
    timestamp: Date.now()
  });
  
  saveQueue(filtered);
  triggerQueueProcessing().catch(err => console.error("Trigger queue processing failed:", err));
}

let isProcessingQueue = false;

export async function triggerQueueProcessing(): Promise<{ success: boolean; syncedCount: number }> {
  if (isProcessingQueue) {
    return { success: false, syncedCount: 0 };
  }
  if (!isOnline()) {
    return { success: false, syncedCount: 0 };
  }

  isProcessingQueue = true;
  let syncedCount = 0;
  const queue = getQueue();

  if (queue.length === 0) {
    isProcessingQueue = false;
    return { success: true, syncedCount: 0 };
  }

  console.log(`[SyncWorker] Background worker processing started. ${queue.length} pending operations in queue...`);

  const remainingQueue: QueueItem[] = [...queue];
  let connectionLost = false;

  while (remainingQueue.length > 0 && !connectionLost) {
    const item = remainingQueue[0];
    try {
      if (item.action === 'save') {
        await setDoc(doc(db, item.collection, item.docId), item.data);
      } else if (item.action === 'delete') {
        await deleteDoc(doc(db, item.collection, item.docId));
      }
      
      remainingQueue.shift();
      saveQueue(remainingQueue);
      syncedCount++;
    } catch (err) {
      console.error(`[SyncWorker] Failed to sync item ${item.docId} in ${item.collection}:`, err);
      if (!isOnline()) {
        console.warn("[SyncWorker] Processing suspended due to internet offline.");
        connectionLost = true;
      } else {
        console.warn("[SyncWorker] Discarding corrupt/permissive queue element to resume flow.");
        remainingQueue.shift();
        saveQueue(remainingQueue);
      }
    }
  }

  isProcessingQueue = false;
  console.log(`[SyncWorker] Background worker cycle finished. Synced ${syncedCount} items.`);
  return { success: !connectionLost, syncedCount };
}

// ------------------- EMPLOYEES DB OPERATIONS -------------------
export async function getEmployees(): Promise<Employee[]> {
  const localList = getLocal<Employee>(KEYS.EMPLOYEES, DEFAULT_EMPLOYEES);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "employees"));
    if (snapshot.empty) {
      for (const emp of localList) {
        addToQueue('save', 'employees', emp.id, emp);
      }
      return localList;
    }
    const remotes: Employee[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as Employee));
    setLocal(KEYS.EMPLOYEES, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "employees");
    return localList;
  }
}

export async function saveEmployee(emp: Employee): Promise<void> {
  const list = getLocal<Employee>(KEYS.EMPLOYEES, DEFAULT_EMPLOYEES);
  const index = list.findIndex(e => e.id === emp.id);
  if (index !== -1) list[index] = emp;
  else list.push(emp);
  setLocal(KEYS.EMPLOYEES, list);

  addToQueue('save', 'employees', emp.id, emp);
}

export async function deleteEmployee(id: string): Promise<void> {
  const list = getLocal<Employee>(KEYS.EMPLOYEES, DEFAULT_EMPLOYEES);
  const updated = list.filter(e => e.id !== id);
  setLocal(KEYS.EMPLOYEES, updated);

  if (isOnline()) {
    try {
      await deleteDoc(doc(db, "employees", id));
    } catch (err) {
      console.error("Direct delete employee failed, relying on queue:", err);
    }
  }
  addToQueue('delete', 'employees', id);
}

// ------------------- MENU DB OPERATIONS -------------------
export async function getMenuItems(): Promise<MenuItem[]> {
  const localList = getLocal<MenuItem>(KEYS.MENU_ITEMS, DEFAULT_MENU_ITEMS);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "menuItems"));
    if (snapshot.empty) {
      for (const m of localList) {
        addToQueue('save', 'menuItems', m.id, m);
      }
      return localList;
    }
    const remotes: MenuItem[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as MenuItem));
    setLocal(KEYS.MENU_ITEMS, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "menuItems");
    return localList;
  }
}

export async function saveMenuItem(item: MenuItem): Promise<void> {
  const list = getLocal<MenuItem>(KEYS.MENU_ITEMS, DEFAULT_MENU_ITEMS);
  const index = list.findIndex(m => m.id === item.id);
  if (index !== -1) list[index] = item;
  else list.push(item);
  setLocal(KEYS.MENU_ITEMS, list);

  addToQueue('save', 'menuItems', item.id, item);
}

export async function deleteMenuItem(id: string): Promise<void> {
  const list = getLocal<MenuItem>(KEYS.MENU_ITEMS, DEFAULT_MENU_ITEMS);
  const updated = list.filter(m => m.id !== id);
  setLocal(KEYS.MENU_ITEMS, updated);

  if (isOnline()) {
    try {
      await deleteDoc(doc(db, "menuItems", id));
    } catch (err) {
      console.error("Direct delete menuItem failed, relying on queue:", err);
    }
  }
  addToQueue('delete', 'menuItems', id);
}

// ------------------- TABLES MANAGEMENT OPERATIONS -------------------
export async function getTables(): Promise<Table[]> {
  const localList = getLocal<Table>(KEYS.TABLES, []);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "tables"));
    const remotes: Table[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as Table));
    setLocal(KEYS.TABLES, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "tables");
    return localList;
  }
}

export async function saveTable(table: Table): Promise<void> {
  const list = getLocal<Table>(KEYS.TABLES, []);
  const index = list.findIndex(t => t.id === table.id);
  if (index !== -1) list[index] = table;
  else list.push(table);
  setLocal(KEYS.TABLES, list);

  addToQueue('save', 'tables', table.id, table);
}

export async function deleteTable(id: string): Promise<void> {
  const list = getLocal<Table>(KEYS.TABLES, []);
  const updated = list.filter(t => t.id !== id);
  setLocal(KEYS.TABLES, updated);

  if (isOnline()) {
    try {
      await deleteDoc(doc(db, "tables", id));
    } catch (err) {
      console.error("Direct delete table failed, relying on queue:", err);
    }
  }
  addToQueue('delete', 'tables', id);
}

// ------------------- BANK PAYMENTS OPERATIONS -------------------
export async function getBankPayments(): Promise<BankPaymentDetails[]> {
  const localList = getLocal<BankPaymentDetails>(KEYS.BANK_PAYMENTS, []);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "bankPayments"));
    const remotes: BankPaymentDetails[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as BankPaymentDetails));
    setLocal(KEYS.BANK_PAYMENTS, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "bankPayments");
    return localList;
  }
}

export async function saveBankPayment(payment: BankPaymentDetails): Promise<void> {
  const list = getLocal<BankPaymentDetails>(KEYS.BANK_PAYMENTS, []);
  list.push(payment);
  setLocal(KEYS.BANK_PAYMENTS, list);

  const paymentId = `bank-pay-${payment.tableId}-${Date.now()}`;
  addToQueue('save', 'bankPayments', paymentId, payment);
}

// ------------------- DEBTS LEDGER OPERATIONS -------------------
export async function getDebts(): Promise<DebtItem[]> {
  const localList = getLocal<DebtItem>(KEYS.DEBTS, []);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "debts"));
    const remotes: DebtItem[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as DebtItem));
    setLocal(KEYS.DEBTS, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "debts");
    return localList;
  }
}

export async function saveDebt(debt: DebtItem): Promise<void> {
  const list = getLocal<DebtItem>(KEYS.DEBTS, []);
  const index = list.findIndex(d => d.id === debt.id);
  if (index !== -1) list[index] = debt;
  else list.push(debt);
  setLocal(KEYS.DEBTS, list);

  addToQueue('save', 'debts', debt.id, debt);
}

export async function deleteDebt(id: string): Promise<void> {
  const list = getLocal<DebtItem>(KEYS.DEBTS, []);
  const updated = list.filter(d => d.id !== id);
  setLocal(KEYS.DEBTS, updated);

  if (isOnline()) {
    try {
      await deleteDoc(doc(db, "debts", id));
    } catch (err) {
      console.error("Direct delete debt failed, relying on queue:", err);
    }
  }
  addToQueue('delete', 'debts', id);
}

// ------------------- CHAT & MESSAGING OPERATIONS -------------------
export async function getMessages(): Promise<ChatMessage[]> {
  const localList = getLocal<ChatMessage>(KEYS.MESSAGES, []);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "chatMessages"));
    const remotes: ChatMessage[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as ChatMessage));
    remotes.sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    setLocal(KEYS.MESSAGES, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "chatMessages");
    return localList;
  }
}

export async function addMessage(msg: ChatMessage): Promise<void> {
  const list = getLocal<ChatMessage>(KEYS.MESSAGES, []);
  list.push(msg);
  setLocal(KEYS.MESSAGES, list);

  addToQueue('save', 'chatMessages', msg.id, msg);
}

// Listen for updates (Real-time update stream)
export function subscribeToMessages(callback: (messages: ChatMessage[]) => void) {
  if (!isOnline()) {
    callback(getLocal<ChatMessage>(KEYS.MESSAGES, []));
    return () => {};
  }

  return onSnapshot(collection(db, "chatMessages"), (snapshot) => {
    const msgs: ChatMessage[] = [];
    snapshot.forEach(doc => {
      msgs.push(doc.data() as ChatMessage);
    });
    msgs.sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    setLocal(KEYS.MESSAGES, msgs);
    callback(msgs);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, "chatMessages");
    callback(getLocal<ChatMessage>(KEYS.MESSAGES, []));
  });
}

// Listen for Table updates
export function subscribeToTables(callback: (tables: Table[]) => void) {
  if (!isOnline()) {
    callback(getLocal<Table>(KEYS.TABLES, []));
    return () => {};
  }

  return onSnapshot(collection(db, "tables"), (snapshot) => {
    const tbls: Table[] = [];
    snapshot.forEach(doc => {
      tbls.push(doc.data() as Table);
    });
    setLocal(KEYS.TABLES, tbls);
    callback(tbls);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, "tables");
    callback(getLocal<Table>(KEYS.TABLES, []));
  });
}

// ------------------- DAILY CLOSINGS OPERATIONS -------------------
export async function getDailyClosings(): Promise<DailyClosing[]> {
  const localList = getLocal<DailyClosing>(KEYS.DAILY_CLOSINGS, []);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "dailyClosings"));
    const remotes: DailyClosing[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as DailyClosing));
    remotes.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setLocal(KEYS.DAILY_CLOSINGS, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "dailyClosings");
    return localList;
  }
}

export async function saveDailyClosing(closing: DailyClosing): Promise<void> {
  const list = getLocal<DailyClosing>(KEYS.DAILY_CLOSINGS, []);
  const index = list.findIndex(c => c.id === closing.id);
  if (index !== -1) list[index] = closing;
  else list.push(closing);
  setLocal(KEYS.DAILY_CLOSINGS, list);

  addToQueue('save', 'dailyClosings', closing.id, closing);
}

export async function deleteDailyClosing(id: string): Promise<void> {
  const list = getLocal<DailyClosing>(KEYS.DAILY_CLOSINGS, []);
  const updated = list.filter(c => c.id !== id);
  setLocal(KEYS.DAILY_CLOSINGS, updated);

  if (isOnline()) {
    try {
      await deleteDoc(doc(db, "dailyClosings", id));
    } catch (err) {
      console.error("Direct delete dailyClosing failed, relying on queue:", err);
    }
  }
  addToQueue('delete', 'dailyClosings', id);
}

// ------------------- RECONCILIATION & AUTO-SYNC ENGINE -------------------
export async function syncLocalDataToFirebase(): Promise<{ success: boolean; syncedCount: number }> {
  if (!isOnline()) return { success: false, syncedCount: 0 };
  
  const queue = getQueue();
  if (queue.length === 0) {
    console.log("[Auto-Sync] Sync queue clean. Building reconciliation task backlog from current local storage state...");
    
    const emps = getLocal<Employee>(KEYS.EMPLOYEES, DEFAULT_EMPLOYEES);
    for (const emp of emps) {
      pushItemToQueueOnly('save', 'employees', emp.id, emp);
    }

    const menu = getLocal<MenuItem>(KEYS.MENU_ITEMS, DEFAULT_MENU_ITEMS);
    for (const m of menu) {
      pushItemToQueueOnly('save', 'menuItems', m.id, m);
    }

    const tbls = getLocal<Table>(KEYS.TABLES, []);
    for (const t of tbls) {
      pushItemToQueueOnly('save', 'tables', t.id, t);
    }

    const bankPay = getLocal<BankPaymentDetails>(KEYS.BANK_PAYMENTS, []);
    for (const p of bankPay) {
      const payId = `bank-pay-${p.tableId}-${p.date.replace(/[^a-zA-Z0-9]/g, '')}`;
      pushItemToQueueOnly('save', 'bankPayments', payId, p);
    }

    const dbt = getLocal<DebtItem>(KEYS.DEBTS, []);
    for (const d of dbt) {
      pushItemToQueueOnly('save', 'debts', d.id, d);
    }

    const msgs = getLocal<ChatMessage>(KEYS.MESSAGES, []);
    for (const m of msgs) {
      pushItemToQueueOnly('save', 'chatMessages', m.id, m);
    }

    const clos = getLocal<DailyClosing>(KEYS.DAILY_CLOSINGS, []);
    for (const c of clos) {
      pushItemToQueueOnly('save', 'dailyClosings', c.id, c);
    }
  }

  return triggerQueueProcessing();
}

// Global active listener for browser network restoration
if (typeof window !== "undefined") {
  window.addEventListener('online', () => {
    console.log("Internet connection restored! Activating background synchronization queue worker immediately...");
    triggerQueueProcessing().catch(e => console.error("Reconnection sync failed:", e));
  });

  // Background worker runs every 20 seconds to retry if items are pending
  setInterval(() => {
    if (isOnline() && getQueue().length > 0) {
      console.log("[Background Worker] Periodic queue sync verification...");
      triggerQueueProcessing().catch(e => console.error("Periodic background sync failure:", e));
    }
  }, 20000);
}

// ------------------- CASH MOVEMENTS OPERATIONS -------------------
export async function getCashMovements(): Promise<CashMovement[]> {
  const localList = getLocal<CashMovement>(KEYS.CASH_MOVEMENTS, []);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "cashMovements"));
    const remotes: CashMovement[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as CashMovement));
    remotes.sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    setLocal(KEYS.CASH_MOVEMENTS, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "cashMovements");
    return localList;
  }
}

export async function saveCashMovement(movement: CashMovement): Promise<void> {
  const list = getLocal<CashMovement>(KEYS.CASH_MOVEMENTS, []);
  list.push(movement);
  setLocal(KEYS.CASH_MOVEMENTS, list);

  addToQueue('save', 'cashMovements', movement.id, movement);
}

// ------------------- CASH BOX SESSIONS OPERATIONS -------------------
export async function getCashBoxSessions(): Promise<CashBoxSession[]> {
  const localList = getLocal<CashBoxSession>(KEYS.CASH_BOX_SESSIONS, []);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "cashBoxSessions"));
    const remotes: CashBoxSession[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as CashBoxSession));
    remotes.sort((a,b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime());
    setLocal(KEYS.CASH_BOX_SESSIONS, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "cashBoxSessions");
    return localList;
  }
}

export async function saveCashBoxSession(session: CashBoxSession): Promise<void> {
  const list = getLocal<CashBoxSession>(KEYS.CASH_BOX_SESSIONS, []);
  const index = list.findIndex(s => s.id === session.id);
  if (index !== -1) list[index] = session;
  else list.push(session);
  setLocal(KEYS.CASH_BOX_SESSIONS, list);

  addToQueue('save', 'cashBoxSessions', session.id, session);
}

// ------------------- CUSTOM JOBS OPERATIONS -------------------
const DEFAULT_CUSTOM_JOBS: string[] = ["حارس أمن الصالة", "مسؤول الألعاب والكهرباء", "عامل نظافة وتجهيز"];

export async function getCustomJobs(): Promise<string[]> {
  const localList = getLocal<string>(KEYS.CUSTOM_JOBS, DEFAULT_CUSTOM_JOBS);
  return localList;
}

export async function saveCustomJob(jobName: string): Promise<void> {
  const list = getLocal<string>(KEYS.CUSTOM_JOBS, DEFAULT_CUSTOM_JOBS);
  if (!list.includes(jobName)) {
    list.push(jobName);
    setLocal(KEYS.CUSTOM_JOBS, list);
  }
}

export async function deleteCustomJob(jobName: string): Promise<void> {
  const list = getLocal<string>(KEYS.CUSTOM_JOBS, DEFAULT_CUSTOM_JOBS);
  const updated = list.filter(j => j !== jobName);
  setLocal(KEYS.CUSTOM_JOBS, updated);
}

// ------------------- EMPLOYEE DEBTS OPERATIONS -------------------
export async function getEmployeeDebts(): Promise<EmployeeDebt[]> {
  const localList = getLocal<EmployeeDebt>(KEYS.EMPLOYEE_DEBTS, []);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "employeeDebts"));
    const remotes: EmployeeDebt[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as EmployeeDebt));
    setLocal(KEYS.EMPLOYEE_DEBTS, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "employeeDebts");
    return localList;
  }
}

export async function saveEmployeeDebt(debt: EmployeeDebt): Promise<void> {
  const list = getLocal<EmployeeDebt>(KEYS.EMPLOYEE_DEBTS, []);
  const index = list.findIndex(d => d.id === debt.id);
  if (index !== -1) list[index] = debt;
  else list.push(debt);
  setLocal(KEYS.EMPLOYEE_DEBTS, list);

  addToQueue('save', 'employeeDebts', debt.id, debt);
}

export async function deleteEmployeeDebt(id: string): Promise<void> {
  const list = getLocal<EmployeeDebt>(KEYS.EMPLOYEE_DEBTS, []);
  const updated = list.filter(d => d.id !== id);
  setLocal(KEYS.EMPLOYEE_DEBTS, updated);

  if (isOnline()) {
    try {
      await deleteDoc(doc(db, "employeeDebts", id));
    } catch (err) {
      console.error("Direct delete employeeDebt failed, relying on queue:", err);
    }
  }
  addToQueue('delete', 'employeeDebts', id);
}

// ------------------- EMPLOYEE SHIFTS / ATTENDANCE OPERATIONS -------------------
export async function getEmployeeShifts(): Promise<EmployeeShift[]> {
  const localList = getLocal<EmployeeShift>(KEYS.EMPLOYEE_SHIFTS, []);
  if (!isOnline()) return localList;

  try {
    const snapshot = await getDocs(collection(db, "employeeShifts"));
    const remotes: EmployeeShift[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as EmployeeShift));
    setLocal(KEYS.EMPLOYEE_SHIFTS, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "employeeShifts");
    return localList;
  }
}

export async function saveEmployeeShift(shift: EmployeeShift): Promise<void> {
  const list = getLocal<EmployeeShift>(KEYS.EMPLOYEE_SHIFTS, []);
  const index = list.findIndex(s => s.id === shift.id);
  if (index !== -1) list[index] = shift;
  else list.push(shift);
  setLocal(KEYS.EMPLOYEE_SHIFTS, list);

  addToQueue('save', 'employeeShifts', shift.id, shift);
}

export async function deleteEmployeeShift(id: string): Promise<void> {
  const list = getLocal<EmployeeShift>(KEYS.EMPLOYEE_SHIFTS, []);
  const updated = list.filter(s => s.id !== id);
  setLocal(KEYS.EMPLOYEE_SHIFTS, updated);

  if (isOnline()) {
    try {
      await deleteDoc(doc(db, "employeeShifts", id));
    } catch (err) {
      console.error("Direct delete employeeShift failed, relying on queue:", err);
    }
  }
  addToQueue('delete', 'employeeShifts', id);
}

// ------------------- INVENTORY ITEMS OPERATIONS -------------------
export async function getInventoryItems(): Promise<InventoryItem[]> {
  const localList = getLocal<InventoryItem>(KEYS.INVENTORY_ITEMS, []);
  if (!isOnline()) return localList;
  try {
    const snapshot = await getDocs(collection(db, "inventoryItems"));
    const remotes: InventoryItem[] = [];
    snapshot.forEach(doc => remotes.push(doc.data() as InventoryItem));
    setLocal(KEYS.INVENTORY_ITEMS, remotes);
    return remotes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "inventoryItems");
    return localList;
  }
}

export async function saveInventoryItem(item: InventoryItem): Promise<void> {
  const list = getLocal<InventoryItem>(KEYS.INVENTORY_ITEMS, []);
  const index = list.findIndex(i => i.id === item.id);
  if (index !== -1) list[index] = item;
  else list.push(item);
  setLocal(KEYS.INVENTORY_ITEMS, list);
  addToQueue('save', 'inventoryItems', item.id, item);
}

export async function deleteInventoryItem(id: string): Promise<void> {
  const list = getLocal<InventoryItem>(KEYS.INVENTORY_ITEMS, []);
  const updated = list.filter(i => i.id !== id);
  setLocal(KEYS.INVENTORY_ITEMS, updated);
  if (isOnline()) {
    try { await deleteDoc(doc(db, "inventoryItems", id)); } catch (err) { console.error(err); }
  }
  addToQueue('delete', 'inventoryItems', id);
}

// ------------------- INVENTORY MOVEMENTS OPERATIONS -------------------
export async function getInventoryMovements(): Promise<InventoryMovement[]> {
  return getLocal<InventoryMovement>(KEYS.INVENTORY_MOVEMENTS, []);
}

export async function saveInventoryMovement(mov: InventoryMovement): Promise<void> {
  const list = getLocal<InventoryMovement>(KEYS.INVENTORY_MOVEMENTS, []);
  list.push(mov);
  setLocal(KEYS.INVENTORY_MOVEMENTS, list);
  addToQueue('save', 'inventoryMovements', mov.id, mov);
}

// ------------------- TABLE EXPENSES OPERATIONS -------------------
export async function getTableExpenses(): Promise<TableExpense[]> {
  return getLocal<TableExpense>(KEYS.TABLE_EXPENSES, []);
}

export async function saveTableExpense(exp: TableExpense): Promise<void> {
  const list = getLocal<TableExpense>(KEYS.TABLE_EXPENSES, []);
  list.push(exp);
  setLocal(KEYS.TABLE_EXPENSES, list);
  addToQueue('save', 'tableExpenses', exp.id, exp);
}

export async function deleteTableExpense(id: string): Promise<void> {
  const list = getLocal<TableExpense>(KEYS.TABLE_EXPENSES, []);
  const updated = list.filter(e => e.id !== id);
  setLocal(KEYS.TABLE_EXPENSES, updated);
  addToQueue('delete', 'tableExpenses', id);
}

export function getLocalWorkspaceDataSync() {
  const emps = getLocal<Employee>(KEYS.EMPLOYEES, DEFAULT_EMPLOYEES);
  const menu = getLocal<MenuItem>(KEYS.MENU_ITEMS, DEFAULT_MENU_ITEMS);
  const tbls = getLocal<Table>(KEYS.TABLES, []);
  const bankPay = getLocal<BankPaymentDetails>(KEYS.BANK_PAYMENTS, []);
  const dbt = getLocal<DebtItem>(KEYS.DEBTS, []);
  const clos = getLocal<DailyClosing>(KEYS.DAILY_CLOSINGS, []);
  const msgs = getLocal<ChatMessage>(KEYS.MESSAGES, []);
  const empDebts = getLocal<EmployeeDebt>(KEYS.EMPLOYEE_DEBTS, []);
  const empShifts = getLocal<EmployeeShift>(KEYS.EMPLOYEE_SHIFTS, []);
  const cashMovs = getLocal<CashMovement>(KEYS.CASH_MOVEMENTS, []);
  const allSess = getLocal<CashBoxSession>(KEYS.CASH_BOX_SESSIONS, []);
  const invItems = getLocal<InventoryItem>(KEYS.INVENTORY_ITEMS, []);
  const invMovs = getLocal<InventoryMovement>(KEYS.INVENTORY_MOVEMENTS, []);
  const tblExp = getLocal<TableExpense>(KEYS.TABLE_EXPENSES, []);

  return {
    employees: emps,
    menuItems: menu,
    tables: tbls,
    bankPayments: bankPay,
    debts: dbt,
    closings: clos,
    chatMessages: msgs,
    employeeDebts: empDebts,
    employeeShifts: empShifts,
    cashMovements: cashMovs,
    sessions: allSess,
    inventoryItems: invItems,
    inventoryMovements: invMovs,
    tableExpenses: tblExp
  };
}

export async function wipeAllDataFromServerAndLocal(): Promise<void> {
  const freshHothifa: Employee[] = [
    {
      id: "emp-owner",
      username: "admin1",
      pin: "1234",
      role: UserRole.SUPER_ADMIN,
      name: "حذيفة (Super Admin)",
      status: "active",
      createdAt: new Date().toISOString(),
    }
  ];

  localStorage.setItem(KEYS.EMPLOYEES, JSON.stringify(freshHothifa));
  localStorage.setItem(KEYS.MENU_ITEMS, JSON.stringify(DEFAULT_MENU_ITEMS));
  localStorage.setItem(KEYS.TABLES, JSON.stringify([]));
  localStorage.setItem(KEYS.BANK_PAYMENTS, JSON.stringify([]));
  localStorage.setItem(KEYS.DEBTS, JSON.stringify([]));
  localStorage.setItem(KEYS.MESSAGES, JSON.stringify([]));
  localStorage.setItem(KEYS.DAILY_CLOSINGS, JSON.stringify([]));
  localStorage.setItem(KEYS.SYNC_QUEUE, JSON.stringify([]));
  localStorage.setItem(KEYS.CASH_MOVEMENTS, JSON.stringify([]));
  localStorage.setItem(KEYS.CASH_BOX_SESSIONS, JSON.stringify([]));
  localStorage.setItem(KEYS.EMPLOYEE_DEBTS, JSON.stringify([]));
  localStorage.setItem(KEYS.EMPLOYEE_SHIFTS, JSON.stringify([]));
  localStorage.removeItem(KEYS.CURRENT_USER);

  if (isOnline()) {
    // Run server-side wipe in the background without awaiting it to avoid blocking UI loading
    setTimeout(async () => {
      console.log("[WipeWorker] Detached background server wipe started...");
      const collectionsToWipe = [
        "employees",
        "menuItems",
        "tables",
        "bankPayments",
        "debts",
        "chatMessages",
        "dailyClosings",
        "cashMovements",
        "cashBoxSessions",
        "employeeDebts",
        "employeeShifts"
      ];

      for (const collName of collectionsToWipe) {
        try {
          const snapshot = await getDocs(collection(db, collName));
          for (const docSnap of snapshot.docs) {
            if (collName === "employees" && docSnap.id === "emp-owner") {
              continue;
            }
            await deleteDoc(doc(db, collName, docSnap.id));
          }
        } catch (err) {
          console.error(`Failed to wipe collection online: ${collName}`, err);
        }
      }

      try {
        await setDoc(doc(db, "employees", "emp-owner"), freshHothifa[0]);
        console.log("[WipeWorker] Detached background server wipe completed.");
      } catch (err) {
        console.error("Failed to re-save Hothifa on Firebase during wipe:", err);
      }
    }, 0);
  }
}
