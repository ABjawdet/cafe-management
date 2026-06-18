export enum UserRole {
  SUPER_ADMIN = "super_admin",
  ADMIN = "admin",
  CASHIER = "cashier",
  WAITER = "waiter",
  KITCHEN = "kitchen",
}

export interface Employee {
  id: string;
  username: string;
  pin: string; // Used for passcode logins
  role: UserRole | string; // Can be predefined UserRole or a custom role name
  name: string;
  status: "active" | "blocked";
  createdAt: string;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: "drinks" | "food" | "cards" | "amenities" | "other";
  isLaptopTimer?: boolean;
  icon?: string; // emoji icon for display
}

export interface LaptopTimer {
  startTime: string | null;
  isRunning: boolean;
  hourlyRate: number;
  elapsedSeconds: number; // For keeping local state sync accurate
  totalCost: number;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Table {
  id: string;
  name: string; // e.g., "Table 1" or table identifier
  customerName: string; // Customer current session name
  items: OrderItem[];
  laptopTimer?: LaptopTimer;
  paymentMethod: "cash" | "bank" | "debt" | null;
  status: "open" | "paid" | "debt";
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  isKitchenReady?: boolean; // Kitchen notifies waiter it's ready
}

export interface BankPaymentDetails {
  tableId: string;
  tableName: string;
  customerName: string;
  amount: number;
  senderName: string;
  transactionNumber: string;
  receivingAccount: string;
  managerAccountName: string;
  date: string;
  senderPhoneNumber?: string;
  transferChannel?: "bank_of_palestine" | "jawwal_pay" | "digital_wallet";
}

export interface DebtItem {
  id: string;
  customerName: string;
  tableName: string;
  amount: number;
  dafterDate: string;
  status: "unpaid" | "paid";
  paidDate?: string;
  notes?: string;
  items?: OrderItem[];
  totalAmount?: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  timestamp: string;
  targetRole?: UserRole | "all"; // Optional roles filters
}

export interface DailyClosing {
  id: string;
  date: string; // YYYY-MM-DD
  closedBy: string; // Employee name
  totalTables: number;
  completedTables: number;
  debtTables: number;
  cashRevenue: number;
  bankRevenue: number;
  totalRevenue: number;
  isClosed: boolean;
  timestamp: string;
  openingBalance?: number;
  totalDeposits?: number;
  totalWithdrawals?: number;
  expectedCashInDrawer?: number;
  actualCashInDrawer?: number;
}

export interface CashMovement {
  id: string;
  type: "deposit" | "withdrawal";
  amount: number;
  reason: string;
  byEmployee: string;
  timestamp: string;
  paymentType?: "cash" | "bank";
}

export interface CashBoxSession {
  id: string;
  isOpen: boolean;
  openedAt: string;
  openedBy: string;
  openingBalance: number;
  closedAt?: string;
  closedBy?: string;
  closingBalance?: number;
}

export interface EmployeeDebt {
  id: string;
  employeeId: string;
  employeeName: string;
  amount: number;
  reason: string;
  timestamp: string;
  byEmployee: string;
  status: "unpaid" | "paid";
  settledAt?: string;
}

export interface EmployeeShift {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  clockIn: string;
  clockOut: string | null;
  totalHours: number;
  status: "present" | "absent" | "late";
  manuallyEdited?: boolean;
  notes?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  minQuantity: number;
  category: string;
  costPrice: number;
  supplier?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: "in" | "out";
  quantity: number;
  reason: string;
  byEmployee: string;
  timestamp: string;
  cost?: number;
}

export interface TableExpense {
  id: string;
  tableId?: string;
  tableName?: string;
  description: string;
  amount: number;
  byEmployee: string;
  timestamp: string;
  category: string;
}
