import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, DollarSign, Calendar, Clock, Lock, CheckCircle, 
  AlertCircle, ShieldAlert, FileText, ArrowUpRight, ArrowDownLeft, BarChart3, PieChart,
  Printer, Wallet, Plus, Minus, ReceiptText, Trash2, Check, 
  Building, Smartphone, CreditCard, Banknote, Phone
} from 'lucide-react';
import { Table, BankPaymentDetails, DebtItem, DailyClosing, Employee, UserRole, CashMovement, CashBoxSession, MenuItem, EmployeeShift, EmployeeDebt, InventoryItem, InventoryMovement, TableExpense } from '../types';
import { getCashMovements, saveCashMovement, getCashBoxSessions, saveCashBoxSession } from '../lib/clientDb';
import { ConfirmDialog } from './ConfirmDialog';

// Arabic RTL PDF Print Engine for Daily Closings
export function printDailyClosingPDF(c: DailyClosing, cafeName = "مقهى قهوتنا") {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("يرجى السماح بفتح النوافذ المنبثقة (Popups) في متصفحك لطباعة التقارير.");
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <title>التقرير المالي الرسمي وجرد الخزينة - ${c.date}</title>
      <style>
        body {
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          background-color: #fff;
          color: #1c1917;
          margin: 0;
          padding: 40px;
          direction: rtl;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #224233;
          padding-bottom: 15px;
          margin-bottom: 25px;
        }
        .logo-section h1 {
          font-size: 24px;
          margin: 0;
          color: #106b43;
          font-weight: 850;
        }
        .logo-section p {
          font-size: 11px;
          color: #57534e;
          margin: 4px 0 0 0;
        }
        .stamp-section {
          text-align: left;
          font-size: 11px;
          color: #44403c;
          line-height: 1.6;
        }
        .title {
          text-align: center;
          margin: 20px 0 30px 0;
        }
        .title h2 {
          font-size: 19px;
          margin: 0;
          color: #1c1917;
          border-bottom: 1px solid #e7e5e4;
          display: inline-block;
          padding-bottom: 6px;
        }
        .invoice-details-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 30px;
          background-color: #fcfbf9;
          border: 1px solid #e7e5e4;
          border-radius: 12px;
          padding: 16px;
        }
        .detail-item {
          font-size: 13px;
          color: #44403c;
        }
        .detail-item strong {
          color: #1c1917;
        }
        .ledger-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 35px;
        }
        .ledger-table th {
          background-color: #12281e;
          color: #ffffff;
          font-size: 12px;
          padding: 12px;
          text-align: right;
          border: 1px solid #224233;
        }
        .ledger-table td {
          padding: 12px;
          font-size: 13px;
          border-bottom: 1px solid #e5e7eb;
          border-left: 1px solid #f3f4f6;
          border-right: 1px solid #f3f4f6;
        }
        .ledger-table tr:nth-child(even) {
          background-color: #fafaf9;
        }
        .amount-col {
          font-family: monospace;
          font-weight: bold;
          font-size: 14px;
          color: #111827;
        }
        .total-row {
          background-color: #e6f4ea !important;
          border-top: 2px solid #137333;
          border-bottom: 2px solid #137333;
          font-weight: bold;
        }
        .total-row td {
          color: #137333;
          font-size: 15px;
        }
        .notes-section {
          background-color: #fafaf9;
          border-right: 4px solid #10b981;
          padding: 15px;
          border-radius: 4px;
          margin-bottom: 45px;
          font-size: 11px;
          color: #57534e;
          line-height: 1.6;
        }
        .signatures {
          display: flex;
          justify-content: space-between;
          margin-top: 50px;
        }
        .sig-block {
          width: 250px;
          border-top: 1px dashed #10b981;
          padding-top: 10px;
          text-align: center;
          font-size: 12px;
          color: #44403c;
        }
        .print-btn-section {
          text-align: center;
          margin-top: 15px;
          margin-bottom: 15px;
        }
        .print-button {
          background-color: #106b43;
          color: #fff;
          border: none;
          padding: 10px 24px;
          font-size: 13px;
          font-weight: bold;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.2s;
        }
        .print-button:hover {
          background-color: #12281e;
        }
        @media print {
          .print-btn-section {
            display: none;
          }
          body {
            padding: 10px 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="print-btn-section">
        <button class="print-button" onclick="window.print()">طباعة هذا التقرير الجاري / حفظ كملف PDF 📄</button>
      </div>

      <div class="header">
        <div class="logo-section">
          <h1>${cafeName}</h1>
          <p>كافتيريا - مساحات عمل هادئة - شحن لابتوبات وألعاب ☕</p>
        </div>
        <div class="stamp-section">
          <div><strong>النوع:</strong> كشف تسوية الصندوق وجرد الوردية</div>
          <div><strong>رقم الجلسة:</strong> ${c.id}</div>
          <div><strong>زمن الطباعة وطباعة الكشف:</strong> ${new Date().toLocaleString('ar-EG')}</div>
        </div>
      </div>

      <div class="title">
        <h2>بيان جرد الخزينة المالي وجلسات الصالة جرد وردية</h2>
      </div>

      <div class="invoice-details-grid">
        <div class="detail-item"><strong>تاريخ غلق الوردية:</strong> ${c.date}</div>
        <div class="detail-item"><strong>المحاسب المستلم:</strong> ${c.closedBy}</div>
        <div class="detail-item"><strong>إجمالي الطاولات والجلسات:</strong> ${c.totalTables} طاولة</div>
        <div class="detail-item"><strong>طاولات منجزة وسددت كاش:</strong> ${c.completedTables} مستخلصة</div>
      </div>

      <table class="ledger-table">
        <thead>
          <tr>
            <th>تفصيل بنود الجرد ومداخيل الكافتيريا</th>
            <th>القيمة المستخلصة بالشيكل (₪)</th>
          </tr>
        </thead>
        <tbody>
          ${c.openingBalance !== undefined ? `
          <tr>
            <td>الرصيد الافتتاحي للصندوق عند البدء (Opening Cash)</td>
            <td class="amount-col">${c.openingBalance} ₪</td>
          </tr>
          <tr>
            <td>قيمة مبيعات الكافية المستلمة كاش (Cash Sales)</td>
            <td class="amount-col" style="color: #047857;">+${c.cashRevenue} ₪</td>
          </tr>
          <tr>
            <td>إجمالي الإيداعات النقدية الإضافية (Manual Deposits)</td>
            <td class="amount-col" style="color: #047857;">+${c.totalDeposits || 0} ₪</td>
          </tr>
          <tr>
            <td>إجمالي المسحوبات والمصروفات النقدية (Manual Withdrawals)</td>
            <td class="amount-col" style="color: #b91c1c;">-${c.totalWithdrawals || 0} ₪</td>
          </tr>
          <tr style="background-color: #f1fbf7;">
            <td><strong>الرصيد النقدي الفعلي المتوقع بداخل الصندوق المالية</strong></td>
            <td class="amount-col" style="color: #106b43; font-size: 14px;"><strong>${c.expectedCashInDrawer} ₪</strong></td>
          </tr>
          ` : `
          <tr>
            <td>توليفة الصندوق النقدي كاش (Cash Revenue)</td>
            <td class="amount-col">${c.cashRevenue} ₪</td>
          </tr>
          `}
          <tr>
            <td>الحوالات المباشرة بنك بيمو/الحساب الجاري (Bank Payments)</td>
            <td class="amount-col">${c.bankRevenue} ₪</td>
          </tr>
          <tr>
            <td>طاولات تم ترحيلها لديون معلقة ذمة (Active Debt Tables)</td>
            <td class="amount-col" style="color: #b91c1c;">${c.debtTables} طاولات دين جاري</td>
          </tr>
          <tr class="total-row">
            <td>صافي الإيرادات الكلية للوردية اليوم (Net Revenue Today)</td>
            <td class="amount-col">${c.totalRevenue} ₪</td>
          </tr>
        </tbody>
      </table>

      <div class="notes-section">
        * <strong>تنويه نظام المحاسبة المعتمد:</strong><br/>
        تتحمل الوردية المسؤولة صحة جرد الكاش الفعلي في الصندوق ومطابقته للتقرير المالي المورد. يتم ترحيل الديون تلقائياً لدفتر الديون لتتم متابعتها بشكل منفصل مع الزبائن.
      </div>

      <div class="signatures">
        <div class="sig-block">
          توقيع مسؤول الوردية:<br/><strong>${c.closedBy}</strong><br/>
          <span style="font-size: 10px; color: #a1a1aa; margin-top: 10px; display: block">التوقيع: ............................</span>
        </div>
        <div class="sig-block">
          اعتماد ومطابقة مدقق شؤون الإدارة المالية:<br/><br/>
          <span style="font-size: 10px; color: #a1a1aa; margin-top: 10px; display: block">التوقيع والختم: ............................</span>
        </div>
      </div>

      <script>
        window.addEventListener('load', () => {
          setTimeout(() => {
            window.print();
          }, 350);
        });
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

// Arabic RTL PDF Print Engine for General Debts Ledger
export function printDebtsLedgerPDF(debtsList: DebtItem[], cafeName = "مقهى قهوتنا") {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("يرجى السماح بفتح النوافذ المنبثقة (Popups) في متصفحك لطباعة التقارير.");
    return;
  }

  const unpaidDebts = debtsList.filter(d => d.status === 'unpaid');
  const totalUnpaidAmount = unpaidDebts.reduce((sum, d) => sum + d.amount, 0);

  const html = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <title>تقرير الذمم والديون المعلقة - ${new Date().toLocaleDateString('ar-EG')}</title>
      <style>
        body {
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          background-color: #fff;
          color: #1a1a1a;
          margin: 0;
          padding: 40px;
          direction: rtl;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #b91c1c;
          padding-bottom: 15px;
          margin-bottom: 25px;
        }
        .logo-section h1 {
          font-size: 24px;
          margin: 0;
          color: #b91c1c;
          font-weight: 850;
        }
        .logo-section p {
          font-size: 11px;
          color: #555;
          margin: 4px 0 0 0;
        }
        .stamp-section {
          text-align: left;
          font-size: 11px;
          color: #444;
          line-height: 1.6;
        }
        .title {
          text-align: center;
          margin: 20px 0 30px 0;
        }
        .title h2 {
          font-size: 19px;
          color: #111;
          border-bottom: 1px solid #e5e7eb;
          display: inline-block;
          padding-bottom: 6px;
        }
        .summary-banner {
          background-color: #fef2f2;
          border: 1px solid #fca5a5;
          border-radius: 12px;
          padding: 16px 20px;
          margin-bottom: 30px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .summary-val {
          font-size: 20px;
          font-weight: bold;
          color: #991b1b;
          font-family: monospace;
        }
        .summary-lbl {
          font-size: 13px;
          font-weight: bold;
          color: #7f1d1d;
        }
        .ledger-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 40px;
        }
        .ledger-table th {
          background-color: #b91c1c;
          color: #ffffff;
          font-size: 12px;
          padding: 12px;
          text-align: right;
          border: 1px solid #b91c1c;
        }
        .ledger-table td {
          padding: 12px;
          font-size: 13px;
          border-bottom: 1px solid #e5e3e3;
        }
        .amount-col {
          font-family: monospace;
          font-weight: bold;
          font-size: 14px;
        }
        .unpaid-badge {
          background-color: #fee2e2;
          color: #991b1b;
          padding: 3px 8px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: bold;
        }
        .paid-badge {
          background-color: #dcfce7;
          color: #14532d;
          padding: 3px 8px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: bold;
        }
        .signatures {
          display: flex;
          justify-content: space-between;
          margin-top: 50px;
        }
        .sig-block {
          width: 250px;
          border-top: 1px dashed #b91c1c;
          padding-top: 10px;
          text-align: center;
          font-size: 12px;
          color: #444;
        }
        .print-btn-section {
          text-align: center;
          margin-top: 20px;
          margin-bottom: 20px;
        }
        .print-button {
          background-color: #b91c1c;
          color: #fff;
          border: none;
          padding: 10px 24px;
          font-size: 13px;
          font-weight: bold;
          border-radius: 8px;
          cursor: pointer;
        }
        @media print {
          .print-btn-section {
            display: none;
          }
        }
      </style>
    </head>
    <body>
      <div class="print-btn-section">
        <button class="print-button" onclick="window.print()">طباعة كشف الديون الحالي / حفظ كملف PDF 📄</button>
      </div>

      <div class="header">
        <div class="logo-section">
          <h1>${cafeName}</h1>
          <p>كشف الذمم وعجز الحسابات والمستحقات المعلقة على الرواد والزبائن ☕</p>
        </div>
        <div class="stamp-section">
          <div><strong>المستند:</strong> سجل الديون والوصايا المالية</div>
          <div><strong>مجموع السجلات النشطة:</strong> ${unpaidDebts.length} ذمم معلقة</div>
          <div><strong>زمن جرد كشف التدقيق:</strong> ${new Date().toLocaleString('ar-EG')}</div>
        </div>
      </div>

      <div class="title">
        <h2>كشف تفصيلي بالديون وعجوزات الذمم للزبائن</h2>
      </div>

      <div class="summary-banner">
        <span class="summary-lbl">إجمالي المديونية الجارية المستحقة السداد (ذمم مدينة):</span>
        <span class="summary-val">${totalUnpaidAmount} ₪</span>
      </div>

      <table class="ledger-table">
        <thead>
          <tr>
            <th>اسم الزبون</th>
            <th>موقع الطاولة أو الوردية</th>
            <th>قيمة المديونية المعلقة</th>
            <th>تاريخ القيد الأولي</th>
            <th>حالة السداد الحالية</th>
            <th>تفاصيل الحساب والملاحظات</th>
          </tr>
        </thead>
        <tbody>
          ${debtsList.map(d => `
            <tr>
              <td><strong>${d.customerName}</strong></td>
              <td>${d.tableName}</td>
              <td class="amount-col" style="${d.status === 'unpaid' ? 'color:#b91c1c;' : 'color:#047857;'}">${d.amount} ₪</td>
              <td>${new Date(d.dafterDate).toLocaleDateString('ar-EG')}</td>
              <td>
                <span class="${d.status === 'unpaid' ? 'unpaid-badge' : 'paid-badge'}">
                  ${d.status === 'unpaid' ? 'نشطة (غير محصلة)' : 'مسددة وشطبت'}
                </span>
              </td>
              <td style="font-size: 11px; color: #555;">${d.notes || '—'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="signatures">
        <div class="sig-block">
          توقيع محاسب الصندوق المتدرب:<br/>
          <span style="font-size: 10px; color: #888; margin-top: 10px; display:block">التوقيع: ............................</span>
        </div>
        <div class="sig-block">
          اعتماد ومطابقة مدقق شؤون الإدارة المالية:<br/>
          <span style="font-size: 10px; color: #888; margin-top: 10px; display:block">التوقيع والخاتم المعتمد: ............................</span>
        </div>
      </div>

      <script>
        window.addEventListener('load', () => {
          setTimeout(() => {
            window.print();
          }, 350);
        });
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

interface FinanceDashboardProps {
  currentEmployee: Employee;
  tables: Table[];
  bankPayments: BankPaymentDetails[];
  debts: DebtItem[];
  closings: DailyClosing[];
  menuItems: MenuItem[];
  cashMovements: CashMovement[];
  employeeShifts: EmployeeShift[];
  employeeDebts: EmployeeDebt[];
  inventoryItems: InventoryItem[];
  inventoryMovements: InventoryMovement[];
  tableExpenses: TableExpense[];
  onAddClosing: (closing: DailyClosing) => void;
  onDeleteClosing: (id: string) => void;
  laptopHourlyRate: number;
  onClearDebtItem?: (id: string) => void;
  onDeleteDebt?: (id: string) => void;
  onAddTableExpense?: (exp: TableExpense) => void;
  onDeleteTableExpense?: (id: string) => void;
}

export const FinanceDashboard: React.FC<FinanceDashboardProps> = ({
  currentEmployee,
  tables,
  bankPayments,
  debts,
  closings,
  menuItems,
  cashMovements: propCashMovements,
  employeeShifts,
  employeeDebts,
  inventoryItems,
  inventoryMovements,
  tableExpenses,
  onAddClosing,
  onDeleteClosing,
  laptopHourlyRate,
  onClearDebtItem,
  onDeleteDebt,
  onAddTableExpense,
  onDeleteTableExpense,
}) => {
  const [closingDate, setClosingDate] = useState(new Date().toISOString().split('T')[0]);
  const [isClosingSuccess, setIsClosingSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeDashboardTab, setActiveDashboardTab] = useState<'live' | 'archive' | 'debts' | 'expenses' | 'analytics'>('live');
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(null);
  const [archiveSearchQuery, setArchiveSearchQuery] = useState("");

  const isAdmin = currentEmployee.role === UserRole.ADMIN || currentEmployee.role === UserRole.SUPER_ADMIN;

  // Cash Box States
  const [cashMovements, setCashMovements] = useState<CashMovement[]>([]);
  const [sessions, setSessions] = useState<CashBoxSession[]>([]);
  const [openingBalanceInput, setOpeningBalanceInput] = useState("");
  const [movementAmount, setMovementAmount] = useState("");
  const [movementReason, setMovementReason] = useState("");
  const [movementType, setMovementType] = useState<"deposit" | "withdrawal">("deposit");

  const refreshCashBoxData = async () => {
    const allMovs = await getCashMovements();
    const dailyMovs = allMovs.filter(m => m.timestamp.startsWith(closingDate));
    setCashMovements(dailyMovs);

    const allSessions = await getCashBoxSessions();
    setSessions(allSessions);
  };

  useEffect(() => {
    refreshCashBoxData();
  }, [closingDate]);

  // Handle open session
  const handleOpenSession = async () => {
    const amt = Number(openingBalanceInput) || 0;
    const newSess: CashBoxSession = {
      id: `session-${closingDate}-${Date.now()}`,
      isOpen: true,
      openedAt: new Date(closingDate + "T08:00:00").toISOString(),
      openedBy: currentEmployee.name,
      openingBalance: amt
    };
    await saveCashBoxSession(newSess);
    setOpeningBalanceInput("");
    await refreshCashBoxData();
  };

  // Handle add movement
  const handleAddMovement = async () => {
    const amt = Number(movementAmount) || 0;
    if (amt <= 0 || !movementReason.trim()) return;

    const newMov: CashMovement = {
      id: `movement-${Date.now()}`,
      type: movementType,
      amount: amt,
      reason: movementReason.trim(),
      byEmployee: currentEmployee.name,
      timestamp: new Date().toISOString()
    };
    await saveCashMovement(newMov);
    setMovementAmount("");
    setMovementReason("");
    await refreshCashBoxData();
  };

  // 1. Calculations for Daily closing proposal
  const closedTablesToday = tables.filter(t => t.status === 'paid' && t.updatedAt.startsWith(closingDate));
  const debtTablesToday = tables.filter(t => t.status === 'debt' && t.updatedAt.startsWith(closingDate));
  
  const cashIncomeToday = closedTablesToday
    .filter(t => t.paymentMethod === 'cash')
    .reduce((sum, t) => sum + t.totalAmount, 0);

  const bankIncomeToday = bankPayments
    .filter(p => p.date.startsWith(closingDate))
    .reduce((sum, p) => sum + p.amount, 0);

  // Breakdown by transfer channel
  const bankPalestineToday = bankPayments
    .filter(p => p.date.startsWith(closingDate) && p.transferChannel === 'bank_of_palestine')
    .reduce((sum, p) => sum + p.amount, 0);
  const jawwalPayToday = bankPayments
    .filter(p => p.date.startsWith(closingDate) && p.transferChannel === 'jawwal_pay')
    .reduce((sum, p) => sum + p.amount, 0);
  const digitalWalletToday = bankPayments
    .filter(p => p.date.startsWith(closingDate) && p.transferChannel === 'digital_wallet')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalRevenueToday = cashIncomeToday + bankIncomeToday;

  // Cash Box session analysis
  const activeSessionForDate = sessions.find(s => s.openedAt.startsWith(closingDate));
  const openingBalance = activeSessionForDate ? activeSessionForDate.openingBalance : 0;

  const totalDeposits = cashMovements
    .filter(m => m.type === "deposit")
    .reduce((sum, m) => sum + m.amount, 0);

  const totalWithdrawals = cashMovements
    .filter(m => m.type === "withdrawal")
    .reduce((sum, m) => sum + m.amount, 0);

  const expectedCashInDrawer = openingBalance + cashIncomeToday + totalDeposits - totalWithdrawals;

  // 2. Ledger status
  const totalUnpaidDebts = debts
    .filter(d => d.status === 'unpaid')
    .reduce((sum, d) => sum + d.amount, 0);

  const totalPaidDebts = debts
    .filter(d => d.status === 'paid')
    .reduce((sum, d) => sum + d.amount, 0);

  // 3. Propose/Submit a daily closing session
  const handleSubmitClosing = () => {
    // Check if closing already submitted for this date
    const alreadyExists = closings.some(c => c.date === closingDate);
    if (alreadyExists) {
      setErrorMessage("تم تشطيب هذا اليوم مسبقاً في النظام ولا يمكن تكراره.");
      return;
    }
    setErrorMessage("");

    const newClosing: DailyClosing = {
      id: `closing-${closingDate}`,
      date: closingDate,
      closedBy: currentEmployee.name,
      totalTables: closedTablesToday.length + debtTablesToday.length,
      completedTables: closedTablesToday.length,
      debtTables: debtTablesToday.length,
      cashRevenue: cashIncomeToday,
      bankRevenue: bankIncomeToday,
      totalRevenue: totalRevenueToday,
      isClosed: true,
      timestamp: new Date().toISOString(),
      openingBalance: openingBalance,
      totalDeposits: totalDeposits,
      totalWithdrawals: totalWithdrawals,
      expectedCashInDrawer: expectedCashInDrawer,
      actualCashInDrawer: expectedCashInDrawer
    };

    onAddClosing(newClosing);
    setIsClosingSuccess(true);
    setTimeout(() => setIsClosingSuccess(false), 5000);
  };

  // 4. Analytics Data Aggregations for Custom gorgeous SVG chart
  const monthlyRevenueData = [
    { label: "Jan", amount: 1560 },
    { label: "Feb", amount: 2430 },
    { label: "Mar", amount: 3780 },
    { label: "Apr", amount: 2900 },
    { label: "May", amount: 4890 },
    { label: "Jun", amount: totalRevenueToday > 0 ? totalRevenueToday + 4100 : 5340 },
  ];

  const categoriesSales = [
    { name: "مشروبات ساخنة وباردة", percent: 65, count: 240, color: "bg-emerald-500" },
    { name: "شحن لابتوب وطاقة", percent: 18, count: 72, color: "bg-teal-500" },
    { name: "بطاقات إنترنت", percent: 12, count: 45, color: "bg-emerald-600" },
    { name: "مأكولات خفيفة", percent: 5, count: 18, color: "bg-[#10b981]" },
  ];

  // SVG dimensions for revenue trends
  const chartHeight = 160;
  const chartWidth = 500;
  const maxAmount = Math.max(...monthlyRevenueData.map(d => d.amount));

  return (
    <div className="space-y-6 text-right font-sans text-emerald-100" id="finance-dashboard-root">

      {/* Internal Sub-Tab Switches */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-[#0d1713] p-3 rounded-2xl border border-emerald-950/60 shadow shadow-emerald-950/50" id="finance-sub-navigation">
        <div className="text-right">
          <h2 className="text-sm font-black text-white flex items-center gap-2 justify-end sm:justify-start">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span>لوحة التحكم المالية وجرد اليوميات</span>
          </h2>
          <p className="text-[10px] text-emerald-500/80 mt-0.5">تابع رصيد الخزينة والتحويلات البنكية أو تصفح أرشيف التشطيبات اليومية السابقة.</p>
        </div>

        <div className="flex gap-1.5 bg-[#050807] p-1.5 rounded-xl border border-emerald-900/40 w-full sm:w-auto">
          <button
            id="btn-live-closings"
            onClick={() => {
              setActiveDashboardTab('live');
              setSelectedArchiveId(null);
            }}
            className={`flex-1 sm:flex-initial py-1.5 px-3.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
              activeDashboardTab === 'live'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-emerald-500 hover:text-white hover:bg-[#0c1914]'
            }`}
          >
            <BarChart3 size={13} />
            <span>الجرد والتحليلات الحية</span>
          </button>
          
          <button
            id="btn-archive-reports"
            onClick={() => {
              setActiveDashboardTab('archive');
              setSelectedArchiveId(null);
            }}
            className={`flex-1 sm:flex-initial py-1.5 px-3.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
              activeDashboardTab === 'archive'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-emerald-500 hover:text-white hover:bg-[#0c1914]'
            }`}
          >
            <ReceiptText size={13} />
            <span>تقارير الأرشيف ({closings?.length || 0})</span>
          </button>

          <button
            id="btn-debts-ledger"
            onClick={() => {
              setActiveDashboardTab('debts');
              setSelectedArchiveId(null);
            }}
            className={`flex-1 sm:flex-initial py-1.5 px-3.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
              activeDashboardTab === 'debts'
                ? 'bg-rose-700 text-white shadow-md'
                : 'text-rose-450 hover:text-white hover:bg-[#1a0c0f]'
            }`}
          >
            <ReceiptText size={13} />
            <span>دفتر ذمم وديون الزبائن ({debts.filter(d=>d.status==='unpaid').length})</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => setActiveDashboardTab('expenses')}
              className={`flex-1 sm:flex-initial py-1.5 px-3.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
                activeDashboardTab === 'expenses'
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'text-amber-500 hover:text-white hover:bg-[#1a140c]'
              }`}
            >
              <ReceiptText size={13} />
              <span>مصاريف الطاولات ({tableExpenses?.length || 0})</span>
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => setActiveDashboardTab('analytics')}
              className={`flex-1 sm:flex-initial py-1.5 px-3.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
                activeDashboardTab === 'analytics'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-indigo-500 hover:text-white hover:bg-[#0c0f1a]'
              }`}
            >
              <BarChart3 size={13} />
              <span>تحليل مالي شهري</span>
            </button>
          )}
        </div>
      </div>

      {activeDashboardTab === 'live' && (
        <>
          {/* Grid summarizing core financial values */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="live-financial-grid">
        
        <div className="bg-[#14221c] p-5 rounded-2xl border border-emerald-900/60 shadow-lg">
          <div className="flex justify-between items-start">
            <span className="p-2.5 bg-emerald-700/60 text-emerald-300 rounded-xl border border-emerald-600/30">
              <DollarSign size={20} />
            </span>
            <span className="text-emerald-400 text-xs font-semibold">إجمالي الإيرادات اليومية</span>
          </div>
          <h4 className="text-2xl font-mono font-black text-white mt-2.5">
            {totalRevenueToday} ₪
          </h4>
          <span className="text-[10px] text-emerald-500/60 block mt-1 leading-3">يشمل الكاش والمبيعات البنكية لتاريخ اليوم</span>
        </div>

        <div className="bg-[#1a1a2e] p-5 rounded-2xl border border-indigo-900/60 shadow-lg">
          <div className="flex justify-between items-start">
            <span className="p-2.5 bg-indigo-600/60 text-indigo-300 rounded-xl border border-indigo-500/30">
              <Building size={20} />
            </span>
            <span className="text-indigo-400 text-xs font-semibold">المبيعات البنكية اليوم</span>
          </div>
          <h4 className="text-2xl font-mono font-black text-indigo-300 mt-2.5">
            {bankIncomeToday} ₪
          </h4>
          <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-indigo-900/40">
            {bankPalestineToday > 0 && (
              <span className="text-[9px] bg-indigo-600/20 text-indigo-300 border border-indigo-600/30 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                <Building size={9} /> بنك فلسطين: {bankPalestineToday} ₪
              </span>
            )}
            {jawwalPayToday > 0 && (
              <span className="text-[9px] bg-emerald-600/20 text-emerald-300 border border-emerald-600/30 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                <Smartphone size={9} /> جوال باي: {jawwalPayToday} ₪
              </span>
            )}
            {digitalWalletToday > 0 && (
              <span className="text-[9px] bg-teal-600/20 text-teal-300 border border-teal-600/30 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                <Wallet size={9} /> محفظة: {digitalWalletToday} ₪
              </span>
            )}
            {bankIncomeToday === 0 && (
              <span className="text-[9px] text-slate-500">لا توجد حوالات اليوم</span>
            )}
          </div>
        </div>

        <div className="bg-[#2a1717] p-5 rounded-2xl border border-rose-950 shadow-lg">
          <div className="flex justify-between items-start">
            <span className="p-2.5 bg-rose-950 text-rose-400 rounded-xl border border-rose-900/40">
              <ShieldAlert size={20} />
            </span>
            <span className="text-rose-400 text-xs font-semibold">الديون والذمم غير المحصلة</span>
          </div>
          <h4 className="text-2xl font-mono font-black text-rose-350 mt-2.5">
            {totalUnpaidDebts} ₪
          </h4>
          <span className="text-[10px] text-rose-450 block mt-1 leading-3">ديون نشطة مسجلة على ذمة الزبائن</span>
        </div>

        <div className="bg-[#14221c] p-5 rounded-2xl border border-emerald-900/60 shadow-lg">
          <div className="flex justify-between items-start">
            <span className="p-2.5 bg-emerald-800/80 text-emerald-300 rounded-xl border border-emerald-700/50">
              <TrendingUp size={20} />
            </span>
            <span className="text-emerald-400 text-xs font-semibold">مستردات الديون المحصلة</span>
          </div>
          <h4 className="text-2xl font-mono font-black text-[#10b981] mt-2.5">
            {totalPaidDebts} ₪
          </h4>
          <span className="text-[10px] text-emerald-500/60 block mt-1 leading-3">ديون سابقة تم سدادها وشطبها</span>
        </div>

      </div>

      {/* Main double column dashboards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Column 1 & 2: Charts and logs */}
        <div className="lg:col-span-2 col-span-1 space-y-6">
          
          {/* SVG Custom Revenue Chart */}
          <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-emerald-900/40">
              <div className="flex items-center gap-2">
                <BarChart3 className="text-emerald-400" size={18} />
                <h3 className="font-sans font-bold text-base text-white">تحليل المبيعات الشهرية / Financial Analytics</h3>
              </div>
              <span className="text-xs text-emerald-500/60 font-mono">لعام ٢٠٢٦ م (بالشيكل / NIS)</span>
            </div>

            {!isAdmin ? (
              <div className="py-20 text-center text-emerald-500/60 text-xs flex flex-col items-center justify-center gap-2 bg-[#1b2d25]/50 rounded-xl border border-dashed border-emerald-850">
                <Lock size={20} className="text-emerald-700" />
                <span>رؤية الدفاتر والتحليلات للسنوات والشهور السابقة محصورة بالإدارة والمدراء فقط.</span>
              </div>
            ) : (
              <div className="flex flex-col items-center pt-3">
                {/* SVG Visual container */}
                <div className="w-full overflow-x-auto no-scrollbar flex justify-center">
                  <svg width={chartWidth} height={chartHeight} className="overflow-visible font-mono text-[10px]">
                    {/* Grids background */}
                    <line x1="0" y1={chartHeight - 20} x2={chartWidth} y2={chartHeight - 20} stroke="#1b3027" strokeWidth="1" />
                    <line x1="0" y1={(chartHeight - 20) / 2} x2={chartWidth} y2={(chartHeight - 20) / 2} stroke="#172720" strokeWidth="1" />
                    <line x1="0" y1="10" x2={chartWidth} y2="10" stroke="#172720" strokeWidth="1" />

                    {/* Rendering dynamic bars */}
                    {monthlyRevenueData.map((d, i) => {
                      const barGap = 70;
                      const barWidth = 32;
                      const startX = 30 + i * barGap;
                      const percentage = maxAmount > 0 ? d.amount / maxAmount : 0;
                      const barHeight = percentage * (chartHeight - 40);
                      const startY = chartHeight - 20 - barHeight;

                      return (
                        <g key={d.label} className="group cursor-pointer">
                          {/* Hover background tooltip indicator */}
                          <rect
                            x={startX - 10}
                            y="10"
                            width={barWidth + 20}
                            height={chartHeight - 30}
                            fill="transparent"
                            className="hover:fill-emerald-950/30 transition-all duration-200"
                          />
                          
                          {/* Main bar */}
                          <rect
                            x={startX}
                            y={startY}
                            width={barWidth}
                            height={barHeight}
                            rx="6"
                            fill="#10b981"
                            className="group-hover:fill-emerald-400 transition-all duration-300 shadow-sm"
                          />

                          {/* Float Value Label */}
                          <text
                            x={startX + barWidth / 2}
                            y={startY - 6}
                            textAnchor="middle"
                            className="text-[9px] font-bold fill-emerald-300 opacity-0 group-hover:opacity-100 transition-all duration-300"
                          >
                            {d.amount} ₪
                          </text>

                          {/* Label bottom */}
                          <text
                            x={startX + barWidth / 2}
                            y={chartHeight - 4}
                            textAnchor="middle"
                            className="fill-emerald-500 font-sans"
                          >
                            {d.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
                
                {/* Custom Legend */}
                <div className="flex gap-4 mt-4 text-[10px] text-emerald-400">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-emerald-500" /> مبيعات مقيدة بنظام الكاش والتحصيل</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-[#1b2d25] border border-emerald-800" /> سقف الكفاية المالية المتوقعة</span>
                </div>
              </div>
            )}
          </div>

          {/* Top Selling Categories */}
          {isAdmin && (
            <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg">
              <div className="flex items-center gap-2 mb-4">
                <PieChart size={18} className="text-emerald-400" />
                <h3 className="font-sans font-bold text-base text-white">الأصناف الأكثر طلباً ومبيعاً / Top Selling Products</h3>
              </div>

              <div className="space-y-4">
                {categoriesSales.map(cat => (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-emerald-300">
                      <span>{cat.count} طلبيات / Orders</span>
                      <span className="text-white">{cat.name}</span>
                    </div>
                    {/* Visual progress track */}
                    <div className="w-full bg-[#1b2d25] h-3 rounded-full overflow-hidden border border-emerald-800/40">
                      <div 
                        className={`h-full ${cat.color} rounded-full transition-all duration-1000`} 
                        style={{ width: `${cat.percent}%` }}
                      />
                    </div>
                    <div className="text-left text-[9px] font-mono text-emerald-500">
                      {cat.percent}% من المبيعات الكلية الكافيتيريا
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bank payments tracking ledger */}
          <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-emerald-900/40">
              <div className="flex items-center gap-2">
                <CreditCard className="text-indigo-400" size={18} />
                <span className="text-sm font-bold text-white">سجل الإيداعات البنكية / Bank Payments log</span>
              </div>
              <span className="text-xs bg-emerald-950 text-[#10b981] font-semibold px-2 py-0.5 rounded-full border border-emerald-800/40">
                {bankPayments.length} حوالات جارية
              </span>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto no-scrollbar pr-1">
              {bankPayments.length === 0 ? (
                <div className="text-center py-8 text-emerald-500/60 text-xs">
                  لا توجد حوالات بنكية مسجلة اليوم.
                </div>
              ) : (
                [...bankPayments].reverse().map((pay, i) => {
                  const channelIcon = pay.transferChannel === 'bank_of_palestine' ? <Building size={14} /> 
                    : pay.transferChannel === 'jawwal_pay' ? <Smartphone size={14} /> 
                    : <Wallet size={14} />;
                  const channelColor = pay.transferChannel === 'bank_of_palestine' ? 'bg-indigo-600/20 text-indigo-300 border-indigo-600/30' 
                    : pay.transferChannel === 'jawwal_pay' ? 'bg-emerald-600/20 text-emerald-300 border-emerald-600/30' 
                    : 'bg-teal-600/20 text-teal-300 border-teal-600/30';
                  const channelLabel = pay.transferChannel === 'bank_of_palestine' ? 'بنك فلسطين' 
                    : pay.transferChannel === 'jawwal_pay' ? 'جوال باي' 
                    : pay.transferChannel === 'digital_wallet' ? 'محفظة' 
                    : 'تحويل بنكي';

                  return (
                    <div key={i} className="bg-[#1b2d25] p-3 rounded-xl border border-emerald-900/30 text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-emerald-100 hover:border-emerald-700/50 transition-all">
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className={`p-2 rounded-xl border ${channelColor}`}>
                          {channelIcon}
                        </div>
                        <div>
                          <span className="font-mono font-bold text-[#10b981] block text-sm">{pay.amount} ₪</span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${channelColor}`}>
                              {channelLabel}
                            </span>
                            <span className="text-emerald-500/60 text-[9px]">{new Date(pay.date).toLocaleTimeString()}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right w-full sm:w-auto">
                        <span className="font-bold text-white block text-xs leading-tight">{pay.customerName} - {pay.tableName}</span>
                        <span className="text-emerald-400/80 text-[10px] block mt-0.5 leading-tight">
                          من: {pay.senderName} | رقم الحوالة: {pay.transactionNumber}
                        </span>
                        {pay.senderPhoneNumber && (
                          <span className="text-indigo-400/70 text-[9px] block mt-0.5 leading-tight" dir="ltr">
                            <Phone size={9} className="inline mr-1" />{pay.senderPhoneNumber}
                          </span>
                        )}
                        {pay.receivingAccount && (
                          <span className="text-teal-400/70 text-[9px] block mt-0.5 leading-tight">
                            الحساب المستلم: {pay.receivingAccount}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* Column 3: Daily Session Closing interface card */}
        <div className="col-span-1 space-y-6">
          
          {/* Cash Box (صندوق نقدية الوردية) Panel */}
          <div className="bg-[#101b17] p-5 rounded-2xl border border-teal-850/80 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-teal-950">
              <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-emerald-400">
                {activeSessionForDate ? "● الصندوق مفتوح" : "● الصندوق مغلق"}
              </span>
              <div className="flex items-center gap-1.5 align-middle">
                <Wallet className="text-teal-400" size={18} />
                <h3 className="font-sans font-bold text-sm text-white">صندوق نقدية الوردية / Cash Box</h3>
              </div>
            </div>

            {!activeSessionForDate ? (
              <div className="space-y-3">
                <p className="text-[11px] text-emerald-500/70 leading-relaxed text-right">
                  الرجاء إدخال الرصيد الافتتاحي وبدء تشغيل صندوق النقدية لبدء تسجيل حركات السحب والإيداع ومبيعات الطاولات الكاش.
                </p>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-emerald-400 block text-right">الرصيد الافتتاحي للصندوق (₪):</label>
                  <input
                    type="number"
                    value={openingBalanceInput}
                    onChange={(e) => setOpeningBalanceInput(e.target.value)}
                    placeholder="مثال: 500 شيكل"
                    className="px-3.5 py-2.5 bg-[#1b2d25] border border-emerald-900 rounded-xl text-xs w-full text-center text-white focus:outline-none focus:border-teal-400 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleOpenSession}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 animate-pulse"
                  >
                    افتتاح صندوق النقدية اليومي 💼
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Real-time cash details */}
                <div className="grid grid-cols-2 gap-2 bg-[#12241d] p-3 rounded-xl border border-emerald-950">
                  <div className="text-center p-1 border-r border-[#152e25]">
                    <span className="text-[9px] text-emerald-500 block">واردات إضافية</span>
                    <span className="text-xs font-mono font-bold text-emerald-400">+{totalDeposits} ₪</span>
                  </div>
                  <div className="text-center p-1">
                    <span className="text-[9px] text-emerald-500 block">رصيد افتتاحي</span>
                    <span className="text-xs font-mono font-bold text-emerald-300">{openingBalance} ₪</span>
                  </div>
                  <div className="text-center p-2 border-t border-r border-[#152e25] mt-1">
                    <span className="text-[9px] text-rose-400 block">مصروفات/سحوبات</span>
                    <span className="text-xs font-mono font-bold text-rose-400">-{totalWithdrawals} ₪</span>
                  </div>
                  <div className="text-center p-2 border-t border-[#152e25] mt-1">
                    <span className="text-[9px] text-amber-400 block">مبيعات كاش اليوم</span>
                    <span className="text-xs font-mono font-bold text-amber-500">+{cashIncomeToday} ₪</span>
                  </div>
                </div>

                <div className="p-3 bg-emerald-950/40 rounded-xl border border-emerald-900/40 flex justify-between items-center">
                  <span className="text-[12px] font-mono font-black text-emerald-300 bg-emerald-900/60 px-3 py-1 rounded-full">{expectedCashInDrawer} ₪</span>
                  <span className="text-[10px] font-bold text-emerald-450 text-right">الرصيد الفعلي في الدرج:</span>
                </div>

                {/* Quick Add Movements Form */}
                <div className="space-y-2 border-t border-teal-950/70 pt-2.5">
                  <span className="text-[10px] font-bold text-teal-300 block text-right">تسجيل حركة نقدية يدوي (إيداع / سحب):</span>
                  
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setMovementType("deposit")}
                      className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold transition ${movementType === "deposit" ? "bg-teal-600 text-white" : "bg-emerald-950 text-emerald-500 hover:bg-emerald-900"}`}
                    >
                      إيداع مال 📥
                    </button>
                    <button
                      type="button"
                      onClick={() => setMovementType("withdrawal")}
                      className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold transition ${movementType === "withdrawal" ? "bg-rose-900 text-white" : "bg-rose-950/20 text-rose-500 hover:bg-rose-950/50"}`}
                    >
                      سحب مصروفات 📤
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="number"
                      value={movementAmount}
                      onChange={(e) => setMovementAmount(e.target.value)}
                      placeholder="القيمة"
                      className="col-span-1 px-2 py-1.5 bg-[#1b2d25] border border-emerald-900 rounded-lg text-xs font-mono text-center text-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={movementReason}
                      onChange={(e) => setMovementReason(e.target.value)}
                      placeholder="برجاء إدخال السبب"
                      className="col-span-2 px-2 py-1.5 bg-[#1b2d25] border border-emerald-900 rounded-lg text-xs text-right text-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleAddMovement}
                    className="w-full py-1.5 bg-teal-650 hover:bg-teal-555 text-white text-xs font-semibold rounded-lg shadow-sm transition-all"
                  >
                    اعتماد الحركة النقدية 💾
                  </button>
                </div>

                {/* Today movements list */}
                <div className="space-y-1.5 max-h-36 overflow-y-auto no-scrollbar pt-1">
                  <span className="text-[9px] font-bold text-emerald-500 block text-right border-b border-emerald-950 pb-1">سجل حركات اليوم الجاري:</span>
                  {cashMovements.length === 0 ? (
                    <p className="text-[9px] text-emerald-600/50 text-center py-2">لا توجد حركات نقدية يدوية مسجلة اليوم.</p>
                  ) : (
                    cashMovements.map(m => (
                      <div key={m.id} className="p-2 bg-[#12201a] rounded-lg border border-emerald-950 text-[10px] flex justify-between items-center">
                        <span className={`font-mono font-bold ${m.type === "deposit" ? "text-emerald-400" : "text-rose-400"}`}>
                          {m.type === "deposit" ? "+" : "-"}{m.amount} ₪
                        </span>
                        <div className="text-right">
                          <span className="text-white block font-sans">{m.reason}</span>
                          <span className="text-[8px] text-emerald-500/50 block mt-0.5">{m.byEmployee} | {new Date(m.timestamp).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sessions closer board */}
          <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-emerald-900/40">
                <Clock className="text-emerald-400" size={18} />
                <h3 className="font-sans font-bold text-base text-white">تشطيب الوردية واليومية</h3>
              </div>

              <p className="text-xs text-emerald-300 leading-relaxed">
                تقوم هذه الخدمة بتسجيل مجمل حركة الصندوق (الكاش والحوالات) المسلمة، وتوريد الديون الحالية للذمة لتصفير فواتير الطاولات وبدء وردية عمل نظيفة.
              </p>

              {/* Status information items */}
              <div className="bg-[#1b2d25] p-4 rounded-xl border border-emerald-800/40 my-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <input
                    type="date"
                    value={closingDate}
                    onChange={(e) => setClosingDate(e.target.value)}
                    className="bg-emerald-950 border border-emerald-800 text-white rounded px-1.5 py-0.5 text-[10px]"
                  />
                  <span className="text-emerald-400 font-bold">تاريخ الإغلاق اليومي</span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="font-mono font-bold text-white">{closedTablesToday.length}</span>
                  <span className="text-emerald-400">الطاولات المستخلصة كاش</span>
                </div>

                <div className="flex justify-between items-center text-xs">
                  <span className="font-mono font-bold text-white">{debtTablesToday.length}</span>
                  <span className="text-emerald-400">طاولات معلقة ديون</span>
                </div>

                <div className="flex justify-between items-center text-xs text-emerald-300 border-t border-dashed border-emerald-800 pt-2 font-bold">
                  <span className="font-mono text-[#10b981]">{cashIncomeToday} ₪</span>
                  <span>صندوق كاش مقترح</span>
                </div>

                <div className="flex justify-between items-center text-xs text-emerald-300 font-bold">
                  <span className="font-mono text-indigo-400">{bankIncomeToday} ₪</span>
                  <span>صندوق بنك مقترح</span>
                </div>
                {bankIncomeToday > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {bankPalestineToday > 0 && (
                      <span className="text-[8px] bg-indigo-600/20 text-indigo-300/80 border border-indigo-600/20 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                        <Building size={8} /> بنك فلسطين: {bankPalestineToday} ₪
                      </span>
                    )}
                    {jawwalPayToday > 0 && (
                      <span className="text-[8px] bg-emerald-600/20 text-emerald-300/80 border border-emerald-600/20 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                        <Smartphone size={8} /> جوال باي: {jawwalPayToday} ₪
                      </span>
                    )}
                    {digitalWalletToday > 0 && (
                      <span className="text-[8px] bg-teal-600/20 text-teal-300/80 border border-teal-600/20 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                        <Wallet size={8} /> محفظة: {digitalWalletToday} ₪
                      </span>
                    )}
                  </div>
                )}
              </div>

              {errorMessage && (
                <div className="mb-4 bg-rose-950/40 border border-rose-900/30 text-rose-350 p-2.5 rounded-lg flex items-center gap-2 text-xs font-semibold">
                  <AlertCircle size={14} className="flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {isClosingSuccess && (
                <div className="mb-4 bg-emerald-950/50 border border-emerald-800/40 text-emerald-300 p-2.5 rounded-lg flex items-center gap-2 text-xs font-semibold">
                  <CheckCircle size={14} className="flex-shrink-0" />
                  <span>تم إجراء الجرد والتشطيب بنجاح على قاعدة البيانات.</span>
                </div>
              )}
            </div>

            <div>
              <button
                onClick={handleSubmitClosing}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-bold text-xs rounded-xl shadow-md transition-all"
              >
                إغلاق الصندوق حالياً / Closing day
              </button>
              
              <button
                onClick={() => {
                  const previewClosing: DailyClosing = {
                    id: `closing-temp-${closingDate}`,
                    date: closingDate,
                    closedBy: currentEmployee.name,
                    totalTables: closedTablesToday.length + debtTablesToday.length,
                    completedTables: closedTablesToday.length,
                    debtTables: debtTablesToday.length,
                    cashRevenue: cashIncomeToday,
                    bankRevenue: bankIncomeToday,
                    totalRevenue: totalRevenueToday,
                    isClosed: false,
                    timestamp: new Date().toISOString()
                  };
                  printDailyClosingPDF(previewClosing);
                }}
                className="w-full mt-2 py-2 bg-emerald-950 hover:bg-[#1a2d25] text-[#10b981] font-sans font-bold text-[11px] rounded-xl border border-emerald-800 flex items-center justify-center gap-1.5 transition-all"
              >
                <Printer size={13} strokeWidth={2.5} />
                <span>معاينة وتصدير تقرير اليوم الحالي (PDF) 📄</span>
              </button>

              <span className="text-[10px] text-emerald-500/60 text-center block mt-2">تسجل العملية باسم المحاسب: {currentEmployee.name}</span>
            </div>
          </div>

          {/* Historical closed logs journal */}
          <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg text-emerald-100">
            <h3 className="font-sans font-bold text-sm text-white mb-4 pb-2 border-b border-emerald-900/40">سجل التشطيبات التاريخي / Saved Closings</h3>

            <div className="space-y-3.5 max-h-60 overflow-y-auto no-scrollbar">
              {closings.length === 0 ? (
                <div className="text-center py-6 text-emerald-500/60 text-xs">
                  لم يتم إتمام أي عمليات إغلاق سابقة بعد.
                </div>
              ) : (
                closings.map(c => (
                  <div key={c.id} className="bg-[#1b2d25] border border-emerald-900/40 p-3 rounded-xl">
                    <div className="flex justify-between items-center text-xs pb-1.5 border-b border-dashed border-emerald-900/40">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => printDailyClosingPDF(c)}
                          className="p-1 px-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-md text-[10px] font-sans font-bold flex items-center gap-1 transition-all"
                          title="تصدير للطباعة أو الحفظ كتقرير رسمي PDF"
                        >
                          <Printer size={11} />
                          <span>طباعة تقرير PDF</span>
                        </button>

                        <button
                          onClick={() => {
                            if (window.confirm("هل تريد حذف هذا التقرير الإغلاقي نهائياً؟")) {
                              onDeleteClosing(c.id);
                            }
                          }}
                          className="p-1 bg-[#1c0c11] border border-rose-950 text-rose-500 hover:bg-rose-950 hover:text-rose-400 rounded-md transition-all"
                          title="حذف التصفية اليومية"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                      <span className="font-mono text-white font-bold">{c.date}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] text-emerald-400 mt-2 text-right">
                      <div>المحاسب: <span className="font-semibold text-white">{c.closedBy}</span></div>
                      <div>الكاش: <span className="font-mono font-bold text-white">{c.cashRevenue} ₪</span></div>
                      <div>الحوالات البنكية: <span className="font-mono font-bold text-teal-300">{c.bankRevenue} ₪</span></div>
                      <div>العموم: <span className="font-mono font-extrabold text-[#10b981]">{c.totalRevenue} ₪</span></div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
      </>
      )}

      {activeDashboardTab === 'archive' && (
        <div className="space-y-6 animate-fadeIn" id="archive-reports-tab">
          {selectedArchiveId ? (() => {
            const c = closings.find(x => x.id === selectedArchiveId);
            if (!c) return <p className="text-center py-12 text-slate-400">التقرير المالي غير موجود أو تم حذفه.</p>;
            return (
              <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-xl space-y-6" id="archive-detail-card">
                {/* Header card info */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-emerald-900/40">
                  <div className="text-right">
                    <div className="flex items-center gap-2 justify-end md:justify-start">
                      <span className="p-0.5 px-2 bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-bold rounded">تقرير رسمي معتمد</span>
                      <h3 className="text-lg font-black text-white">تفاصيل الإغلاق المالي ليوم {c.date}</h3>
                    </div>
                    <p className="text-xs text-emerald-500 mt-1 font-mono">ID: {c.id} • تم التشطيب: {new Date(c.timestamp).toLocaleString('ar-YE')}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      id="btn-print-archive-pdf"
                      onClick={() => printDailyClosingPDF(c)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-sans font-bold flex items-center gap-2 transition shadow cursor-pointer"
                    >
                      <Printer size={14} />
                      <span>طباعة التقرير PDF</span>
                    </button>

                    {isAdmin && (
                      <button
                        id="btn-delete-archive-report"
                        onClick={() => {
                          if (window.confirm("هل تريد حذف هذا التقرير الإغلاقي نهائياً؟")) {
                            onDeleteClosing(c.id);
                            setSelectedArchiveId(null);
                          }
                        }}
                        className="p-2 bg-rose-955 text-rose-500 hover:bg-rose-950 rounded-xl border border-rose-900/40 transition cursor-pointer"
                        title="حذف التقرير"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}

                    <button
                      id="btn-back-to-archive-list"
                      onClick={() => setSelectedArchiveId(null)}
                      className="px-4 py-2 bg-[#1b2d25] border border-emerald-900/40 hover:bg-[#1f352b] text-white rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      رجوع للأرشيف
                    </button>
                  </div>
                </div>

                {/* Dashboard detailed sub-grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-[#1b2d25] p-5 rounded-xl border border-emerald-900/40 text-center">
                    <span className="text-xs text-emerald-400 block mb-1">المبيعات النقدية (الكاش)</span>
                    <span className="text-2xl font-mono font-black text-white">{c.cashRevenue} ₪</span>
                  </div>
                  <div className="bg-[#1b2d25] p-5 rounded-xl border border-emerald-900/40 text-center">
                    <span className="text-xs text-emerald-400 block mb-1">المبيعات البنكية والحوالات</span>
                    <span className="text-2xl font-mono font-black text-teal-400">{c.bankRevenue} ₪</span>
                  </div>
                  <div className="bg-[#1b2d25] p-5 rounded-xl border border-emerald-900/40 text-center">
                    <span className="text-xs text-emerald-400 block mb-1">المجموع الصافي للإيرادات</span>
                    <span className="text-2xl font-mono font-black text-emerald-400">{c.totalRevenue} ₪</span>
                  </div>
                </div>

                {/* Table details */}
                <div className="bg-[#0b1011] p-5 rounded-xl border border-emerald-950 space-y-4">
                  <h4 className="text-xs font-bold text-emerald-400 border-b border-emerald-900/30 pb-2 text-right">تفاصيل تدفق الخدمة والمبيعات</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                    <div className="p-3 bg-[#14221c] rounded-lg text-right">
                      <span className="text-[10px] text-emerald-500 block">المحاسب المسؤول</span>
                      <strong className="text-white text-sm block mt-1">{c.closedBy}</strong>
                    </div>
                    <div className="p-3 bg-[#14221c] rounded-lg text-right">
                      <span className="text-[10px] text-emerald-500 block">إجمالي الطاولات المنجزة</span>
                      <strong className="text-white text-sm font-mono block mt-1">{c.totalTables} طاولة</strong>
                    </div>
                    <div className="p-3 bg-[#14221c] rounded-lg text-right">
                      <span className="text-[10px] text-emerald-500 block">طاولات مخلصة كاش</span>
                      <strong className="text-white text-sm font-mono block mt-1">{c.completedTables} طاولة</strong>
                    </div>
                    <div className="p-3 bg-[#14221c] rounded-lg text-right">
                      <span className="text-[10px] text-emerald-500 block">طاولات مرحلة ديون ذمة</span>
                      <strong className="text-white text-sm font-mono block mt-1">{c.debtTables} طاولة</strong>
                    </div>
                  </div>
                </div>
              </div>
            );
          })() : (
            <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-emerald-900/30">
                <div className="text-right">
                  <h3 className="font-sans font-bold text-base text-white">سجلات جرد الوردية والتشطيب التاريخي المحفوظ</h3>
                  <p className="text-xs text-emerald-500 mt-0.5">تصفح التقارير المالية لليوميات السابقة المصدرة وحالتها لضمان المراجعة الفعالة.</p>
                </div>

                {/* Search query input */}
                <div className="w-full md:w-64">
                  <input
                    type="text"
                    value={archiveSearchQuery}
                    onChange={(e) => setArchiveSearchQuery(e.target.value)}
                    placeholder="البحث بالتاريخ أو اسم المحاسب..."
                    className="w-full px-3 py-1.5 bg-[#0b1410] border border-emerald-900 text-white rounded-xl text-xs text-right focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              {/* Archive grid listing layout */}
              <div className="space-y-3">
                {(() => {
                  const filtered = closings
                    .filter(c => 
                      c.date.includes(archiveSearchQuery) || 
                      c.closedBy.toLowerCase().includes(archiveSearchQuery.toLowerCase())
                    )
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

                  if (filtered.length === 0) {
                    return (
                      <div className="text-center py-12 text-emerald-600/70 text-xs">
                        لا توجد أي تقارير إغلاق سابقة مطابقة للبحث حالياً.
                      </div>
                    );
                  }

                  return filtered.map(c => (
                    <div 
                      key={c.id} 
                      className="bg-[#1b2d25] border border-emerald-900/40 p-4 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-3 hover:border-emerald-700/60 transition duration-150"
                    >
                      <div className="space-y-1 text-right w-full md:w-auto">
                        <div className="flex items-center gap-2 justify-end md:justify-start">
                          <span className="font-mono text-white text-sm font-black">{c.date}</span>
                          <span className="text-[10px] bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded border border-emerald-900/40">بواسطة: {c.closedBy}</span>
                        </div>
                        <div className="flex gap-4 text-[11px] text-emerald-400 justify-end md:justify-start">
                          <span>إجمالي الطاولات: <strong className="text-white font-mono">{c.totalTables}</strong></span>
                          <span>•</span>
                          <span>الكاش: <strong className="text-emerald-300 font-mono">{c.cashRevenue} ₪</strong></span>
                          <span>•</span>
                          <span>البنك: <strong className="text-teal-300 font-mono">{c.bankRevenue} ₪</strong></span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                        <button
                          onClick={() => setSelectedArchiveId(c.id)}
                          className="px-3.5 py-1.5 bg-[#14221c] hover:bg-emerald-950 text-emerald-300 border border-emerald-900/50 rounded-lg text-xs font-bold transition cursor-pointer"
                        >
                          عرض التفاصيل الكاملة
                        </button>
                        
                        <button
                          onClick={() => printDailyClosingPDF(c)}
                          className="p-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition cursor-pointer"
                          title="طباعة PDF"
                        >
                          <Printer size={13} />
                        </button>

                        {isAdmin && (
                          <button
                            onClick={() => {
                              if (window.confirm("هل تريد حذف هذا التقرير الإغلاقي نهائياً؟")) {
                                onDeleteClosing(c.id);
                              }
                            }}
                            className="p-1.5 bg-[#250d12] hover:bg-rose-950 text-rose-500 rounded-lg transition cursor-pointer"
                            title="حذف"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {activeDashboardTab === 'debts' && (
        <div className="space-y-5 animate-fade-in" id="customer-debts-ledger-tab">
          {/* Header Controls for debts search and operations */}
          <div className="bg-[#14221c] p-4 rounded-2xl border border-emerald-900/60 shadow-lg flex flex-col md:flex-row justify-between items-center gap-3 text-right">
            <div className="w-full md:w-auto text-right">
              <h3 className="font-sans font-black text-sm text-white">دفتر ديون وذمم زبائن الكافيتيريا</h3>
              <p className="text-emerald-400 text-[10px] mt-0.5">تتبع كافة الديون المرجأة المسجلة باسم العملاء، وسدد ذممهم مباشرة لحساب الصندوق.</p>
            </div>

            <div className="flex flex-wrap gap-1.5 w-full md:w-auto justify-end">
              <button
                onClick={() => {
                  const unpaidList = debts.filter(d => d.status === 'unpaid');
                  printDebtsLedgerPDF(unpaidList);
                }}
                className="px-3.5 py-1.5 bg-rose-900 hover:bg-rose-800 text-white font-sans font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
              >
                <Printer size={13} />
                <span>تحميل وتقفيل ذمم الديون المسجلة (PDF) 📃</span>
              </button>

              <button
                onClick={() => printDebtsLedgerPDF(debts)}
                className="px-3.5 py-1.5 bg-[#1b2d25] border border-emerald-800 text-[#10b981] hover:bg-[#203a2e] text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer font-sans"
              >
                <Printer size={13} />
                <span>طباعة السجل بالكامل</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#0c1220]/20 p-1.5 rounded-2xl border border-indigo-950/30">
            {/* Quick stats on debts */}
            <div className="bg-[#14221c] p-3 border border-emerald-900/40 rounded-xl text-center md:text-right">
              <span className="text-[10px] text-emerald-400 font-bold block mb-0.5">العملاء المدينون نشطاً</span>
              <span className="text-lg font-mono font-black text-[#10b981]">
                {debts.filter(d => d.status === 'unpaid').length} حسابات
              </span>
            </div>

            <div className="bg-[#14221c] p-3 border border-emerald-900/40 rounded-xl text-center md:text-right">
              <span className="text-[10px] text-emerald-400 font-bold block mb-0.5">إجمالي الديون المسددة ومصفاة</span>
              <span className="text-lg font-mono font-black text-[#10b981]">
                {debts.filter(d => d.status === 'paid').length} إيصالات
              </span>
            </div>

            <div className="bg-rose-950/20 p-3 border border-rose-900/40 rounded-xl text-center md:text-right col-span-2">
              <span className="text-[10px] text-rose-400 font-black block mb-0.5">إجمالي الذمم المعلقة المطالب بها</span>
              <span className="text-lg font-mono font-black text-rose-400">{debts.filter(d => d.status === 'unpaid').reduce((sum, d) => sum + d.amount, 0)} ₪</span>
            </div>
          </div>

          <div className="bg-[#14221c] p-4 rounded-2xl border border-emerald-900/60 shadow-lg" id="customer-debts-list-container">
            {/* Search Input & filters */}
            <div className="pb-3 border-b border-emerald-950 flex flex-col md:flex-row gap-3 items-center justify-between">
              <div className="relative w-full md:w-80">
                <input
                  type="text"
                  placeholder="ابحث باسم الزبون أو الطاولة أو الملاحظة..."
                  value={archiveSearchQuery}
                  onChange={(e) => setArchiveSearchQuery(e.target.value)}
                  className="px-3.5 py-1.5 w-full bg-[#080f0c] border border-emerald-950 rounded-xl text-xs text-right text-emerald-100 placeholder-emerald-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex gap-2 w-full md:w-auto justify-end">
                <span className="text-xs text-emerald-500 font-semibold font-sans">دفتر ديون وتصفية ذمم زبائن الكافيه العام</span>
              </div>
            </div>

            {/* List Table of Debts */}
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-emerald-950 text-emerald-400 font-bold">
                    <th className="pb-2 text-[#10b981] text-right">اسم الزبون الكريم</th>
                    <th className="pb-2 text-right">الطاولة</th>
                    <th className="pb-2 text-right">قيمة الدين</th>
                    <th className="pb-2 text-center">الأصناف</th>
                    <th className="pb-2 text-center">تاريخ القيد</th>
                    <th className="pb-2 text-center">البيان</th>
                    <th className="pb-2 text-center">حالة الحساب</th>
                    <th className="pb-2 text-left">التحكم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-950/40">
                  {(() => {
                    const filtered = debts.filter(d => {
                      if (!archiveSearchQuery.trim()) return true;
                      const q = archiveSearchQuery.toLowerCase();
                      return (
                        d.customerName?.toLowerCase().includes(q) ||
                        d.tableName?.toLowerCase().includes(q) ||
                        d.notes?.toLowerCase().includes(q)
                      );
                    });

                    if (filtered.length === 0) {
                      return (
                        <tr>
                          <td colSpan={8} className="text-center py-10 text-emerald-500/60">
                            لا توجد أي ديون تطابق معايير المربع الباحث.
                          </td>
                        </tr>
                      );
                    }

                    return filtered.map(d => {
                      const itemSummary = d.items?.map(i => `${i.name} x${i.quantity}`).join(', ') || '';
                      return (
                      <tr key={d.id} className="hover:bg-[#1b2d25]/20 transition">
                        <td className="py-2.5 font-bold text-white text-[12px] text-right">{d.customerName}</td>
                        <td className="py-2.5 text-emerald-300 font-semibold text-right">{d.tableName}</td>
                        <td className="py-2.5 font-mono font-black text-amber-500 text-[13px] text-right">{d.amount} ₪</td>
                        <td className="py-2.5 text-center">
                          {d.items && d.items.length > 0 ? (
                            <span className="text-[9px] text-indigo-300/80 cursor-help" title={itemSummary}>
                              {d.items.reduce((s, i) => s + i.quantity, 0)} قطعة
                            </span>
                          ) : (
                            <span className="text-[9px] text-slate-600">—</span>
                          )}
                        </td>
                        <td className="py-2.5 text-center text-emerald-500/80 text-[10px]">{new Date(d.dafterDate).toLocaleDateString('ar-EG')}</td>
                        <td className="py-2.5 text-center text-emerald-400 text-[11px] max-w-[120px] truncate" title={d.notes}>{d.notes || "بلا بيان"}</td>
                        <td className="py-2.5 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                            d.status === 'paid'
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                              : 'bg-rose-950 text-rose-400 border border-rose-900/40 animate-pulse'
                          }`}>
                            {d.status === 'paid' ? 'تم السداد وببرئ الذمة' : 'معلق ذمة / غير مسدد'}
                          </span>
                        </td>
                        <td className="py-2.5 text-left">
                          <div className="flex gap-1.5 items-center justify-end">
                            {d.status === 'unpaid' && onClearDebtItem && (
                              <button
                                onClick={() => {
                                  if (window.confirm(`هل أنت متأكد من استلام وسداد قيد حساب العميل الكريم ${d.customerName} بقيمة ${d.amount} شيكل وتصفيره بالصندوق؟`)) {
                                    onClearDebtItem(d.id);
                                  }
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold shadow-md transition-all cursor-pointer flex items-center gap-1"
                              >
                                <Check size={11} />
                                <span>سداد الحساب / Settle</span>
                              </button>
                            )}

                            {onDeleteDebt && (
                              <button
                                onClick={() => {
                                  if (window.confirm("هل أنت متأكد من شطب وحذف هذا القيد المالي للذمة نهائياً؟")) {
                                    onDeleteDebt(d.id);
                                  }
                                }}
                                className="p-1 px-1.5 bg-[#200e12] border border-rose-950/20 text-rose-500 hover:bg-rose-950/70 rounded-lg transition-colors cursor-pointer"
                                title="حذف شطب"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>);
                    })
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeDashboardTab === 'expenses' && (
        <TableExpensesPanel
          tableExpenses={tableExpenses}
          onAddTableExpense={onAddTableExpense}
          onDeleteTableExpense={onDeleteTableExpense}
          currentEmployee={currentEmployee}
          closings={closings}
        />
      )}

      {activeDashboardTab === 'analytics' && (
        <AnalyticsPanel
          closings={closings}
          bankPayments={bankPayments}
          debts={debts}
          tables={tables}
          menuItems={menuItems}
          cashMovements={propCashMovements}
          employeeShifts={employeeShifts}
          employeeDebts={employeeDebts}
          inventoryItems={inventoryItems}
          inventoryMovements={inventoryMovements}
          tableExpenses={tableExpenses}
        />
      )}

    </div>
  );
};

// ----------------- Table Expenses Panel -----------------
const TableExpensesPanel: React.FC<{
  tableExpenses: TableExpense[];
  onAddTableExpense?: (exp: TableExpense) => void;
  onDeleteTableExpense?: (id: string) => void;
  currentEmployee: Employee;
  closings: DailyClosing[];
}> = ({ tableExpenses, onAddTableExpense, onDeleteTableExpense, currentEmployee, closings }) => {
  const isAdmin = currentEmployee.role === UserRole.ADMIN || currentEmployee.role === UserRole.SUPER_ADMIN;
  const [expenseDesc, setExpenseDesc] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("مشتريات");
  const [showAddForm, setShowAddForm] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayExpenses = tableExpenses.filter(e => e.timestamp.startsWith(todayStr));
  const totalToday = todayExpenses.reduce((s, e) => s + e.amount, 0);
  const totalAll = tableExpenses.reduce((s, e) => s + e.amount, 0);

  const categories = ["مشتريات", "صيانة", "فواتير", "مواصلات", "أخرى"];

  const handleSubmitExpense = () => {
    if (!expenseDesc.trim() || !expenseAmount || !onAddTableExpense) return;
    const amt = Number(expenseAmount);
    if (isNaN(amt) || amt <= 0) return;
    onAddTableExpense({
      id: `exp-${Date.now()}`,
      description: expenseDesc.trim(),
      amount: amt,
      category: expenseCategory,
      byEmployee: currentEmployee.name,
      timestamp: new Date().toISOString()
    } as TableExpense);
    setExpenseDesc("");
    setExpenseAmount("");
    setShowAddForm(false);
  };

  return (
    <div className="bg-[#14221c] p-6 rounded-2xl border border-amber-900/60 shadow-lg text-amber-100">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-900/40">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-extrabold text-amber-400">{totalAll} ₪</span>
          <span className="text-xs text-amber-500/80">إجمالي المصروفات</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-amber-300">مصاريف الطاولات والتشغيل</span>
          <ReceiptText size={18} className="text-amber-400" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="bg-[#1b2d25] p-4 rounded-xl border border-amber-900/30 text-center">
          <div className="text-2xl font-extrabold text-amber-400">{totalToday} ₪</div>
          <div className="text-[10px] text-amber-500/80">مصروفات اليوم</div>
        </div>
        <div className="bg-[#1b2d25] p-4 rounded-xl border border-amber-900/30 text-center">
          <div className="text-2xl font-extrabold text-white">{tableExpenses.length}</div>
          <div className="text-[10px] text-amber-500/80">عدد القيود</div>
        </div>
        <div className="bg-[#1b2d25] p-4 rounded-xl border border-amber-900/30 text-center">
          <div className="text-2xl font-extrabold text-emerald-400">
            {closings.length > 0
              ? (totalAll / closings.length).toFixed(1)
              : "0"} ₪
          </div>
          <div className="text-[10px] text-amber-500/80">متوسط المصروف/يوم</div>
        </div>
      </div>

      {isAdmin && (
        <div className="mb-4">
          {!showAddForm ? (
            <button
              onClick={() => setShowAddForm(true)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5"
            >
              <Plus size={14} />
              <span>تسجيل مصروف جديد</span>
            </button>
          ) : (
            <div className="bg-[#1b2d25] p-4 rounded-xl border border-amber-900/40 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-amber-400 block mb-1">البيان</label>
                  <input
                    type="text"
                    value={expenseDesc}
                    onChange={e => setExpenseDesc(e.target.value)}
                    placeholder="مثال: فحم، غاز، خضار"
                    className="px-3 py-2 bg-[#0e1c15] border border-amber-900/60 rounded-lg text-xs w-full text-right text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-amber-400 block mb-1">المبلغ</label>
                  <input
                    type="number"
                    value={expenseAmount}
                    onChange={e => setExpenseAmount(e.target.value)}
                    placeholder="₪"
                    className="px-3 py-2 bg-[#0e1c15] border border-amber-900/60 rounded-lg text-xs w-full text-center font-mono text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-amber-400 block mb-1">التصنيف</label>
                  <select
                    value={expenseCategory}
                    onChange={e => setExpenseCategory(e.target.value)}
                    className="px-3 py-2 bg-[#0e1c15] border border-amber-900/60 rounded-lg text-xs w-full text-right text-white focus:outline-none focus:border-amber-500"
                  >
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <button
                    onClick={handleSubmitExpense}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all"
                  >
                    حفظ
                  </button>
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="py-2 px-3 bg-[#1d1414] text-rose-400 text-xs rounded-xl border border-rose-900/40 hover:bg-rose-950"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5 max-h-[55vh] overflow-y-auto no-scrollbar">
        {tableExpenses.length === 0 ? (
          <div className="text-center py-8 text-amber-500/40 text-xs">لا توجد مصروفات مسجلة</div>
        ) : (
          [...tableExpenses].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).map(exp => (
            <div key={exp.id} className="flex items-center justify-between bg-[#0e1c15] p-3 rounded-xl border border-amber-900/25 hover:border-amber-700/40 transition-all">
              <div className="flex items-center gap-2">
                {onDeleteTableExpense && (
                  <button
                    onClick={() => {
                      if (window.confirm("حذف هذا المصروف؟")) onDeleteTableExpense(exp.id);
                    }}
                    className="p-1 text-rose-500 hover:bg-rose-950/60 rounded-lg transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
                <div className="text-[10px] text-amber-500/70">
                  {new Date(exp.timestamp).toLocaleDateString('ar-EG')}
                </div>
              </div>
              <div className="flex-1 text-right px-3">
                <div className="text-xs font-bold text-white">{exp.description}</div>
                <div className="text-[9px] text-amber-500/60">
                  {exp.category} · {exp.byEmployee}
                </div>
              </div>
              <div className="font-mono font-extrabold text-rose-400 text-sm">{exp.amount} ₪</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ----------------- Analytics Panel -----------------
const AnalyticsPanel: React.FC<{
  closings: DailyClosing[];
  bankPayments: BankPaymentDetails[];
  debts: DebtItem[];
  tables: Table[];
  menuItems: MenuItem[];
  cashMovements: CashMovement[];
  employeeShifts: EmployeeShift[];
  employeeDebts: EmployeeDebt[];
  inventoryItems: InventoryItem[];
  inventoryMovements: InventoryMovement[];
  tableExpenses: TableExpense[];
}> = ({ closings, bankPayments, debts, tables, menuItems, cashMovements, employeeShifts, employeeDebts, inventoryItems, inventoryMovements, tableExpenses }) => {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  // Compute monthly data
  const monthClosings = closings.filter(c => c.date?.startsWith(selectedMonth));
  const monthBankPayments = bankPayments.filter(b => b.date?.startsWith(selectedMonth));
  const monthDebts = debts.filter(d => d.dafterDate?.startsWith(selectedMonth));
  const monthExpenses = tableExpenses.filter(e => e.timestamp?.startsWith(selectedMonth));

  const totalRevenue = monthClosings.reduce((s, c) => s + (c.totalRevenue || 0), 0);
  const totalCash = monthClosings.reduce((s, c) => s + (c.cashRevenue || 0), 0);
  const totalBank = monthClosings.reduce((s, c) => s + (c.bankRevenue || 0), 0);
  const totalDebts = monthDebts.reduce((s, d) => s + d.amount, 0);
  const collectedDebts = debts.filter(d => d.status === 'paid' && d.paidDate?.startsWith(selectedMonth))
    .reduce((s, d) => s + d.amount, 0);
  const totalExpenses = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;
  const totalDays = monthClosings.length;
  const avgDaily = totalDays > 0 ? (totalRevenue / totalDays) : 0;

  // Category breakdown (most sold items based on order history)
  const categorySales: Record<string, number> = {};
  tables.forEach(t => {
    (t.items || []).forEach(item => {
      const menuItem = menuItems.find(m => m.id === item.id);
      const cat = menuItem?.category || 'other';
      categorySales[cat] = (categorySales[cat] || 0) + (item.price * item.quantity);
    });
  });

  const mapCategoryArabic = (cat: string) => {
    switch (cat) {
      case 'drinks': return 'مشروبات'; case 'food': return 'مأكولات';
      case 'cards': return 'بطاقات'; case 'amenities': return 'خدمات';
      default: return 'أخرى';
    }
  };

  // Chart dimensions
  const chartW = 600;
  const chartH = 180;
  const pad = { top: 10, right: 10, bottom: 25, left: 45 };
  const plotW = chartW - pad.left - pad.right;
  const plotH = chartH - pad.top - pad.bottom;

  // Generate daily revenue data for the chart
  const daysInMonth = new Date(Number(selectedMonth.split('-')[0]), Number(selectedMonth.split('-')[1]), 0).getDate();
  const dailyData: { day: number; revenue: number; label: string }[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = `${selectedMonth}-${String(d).padStart(2, '0')}`;
    const dayClosing = monthClosings.find(c => c.date === dayStr);
    dailyData.push({
      day: d,
      revenue: dayClosing?.totalRevenue || 0,
      label: String(d)
    });
  }

  const maxRevenue = Math.max(...dailyData.map(d => d.revenue), 1);
  const barW = Math.max(2, Math.min(12, plotW / daysInMonth - 1));

  return (
    <div className="space-y-6 text-indigo-100">
      {/* Month selector */}
      <div className="flex items-center justify-between bg-[#141c2c] p-4 rounded-2xl border border-indigo-900/60">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-indigo-300">اختر الشهر:</span>
          <input
            type="month"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="px-3 py-2 bg-[#0c1220] border border-indigo-900 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-2xl font-extrabold text-emerald-400">{totalRevenue.toFixed(0)} ₪</span>
          <span className="text-[10px] text-indigo-400">إيرادات الشهر</span>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="bg-[#14221c] p-3 rounded-xl border border-emerald-900/40 text-center">
          <div className="text-lg font-extrabold text-emerald-400">{totalCash.toFixed(0)} ₪</div>
          <div className="text-[9px] text-emerald-500/80">كاش</div>
        </div>
        <div className="bg-[#141c2c] p-3 rounded-xl border border-indigo-900/40 text-center">
          <div className="text-lg font-extrabold text-indigo-400">{totalBank.toFixed(0)} ₪</div>
          <div className="text-[9px] text-indigo-500/80">بنكي</div>
        </div>
        <div className="bg-[#2c1414] p-3 rounded-xl border border-rose-900/40 text-center">
          <div className="text-lg font-extrabold text-rose-400">{totalDebts.toFixed(0)} ₪</div>
          <div className="text-[9px] text-rose-500/80">ديون</div>
        </div>
        <div className="bg-[#1c2c14] p-3 rounded-xl border border-emerald-900/40 text-center">
          <div className="text-lg font-extrabold text-emerald-400">{collectedDebts.toFixed(0)} ₪</div>
          <div className="text-[9px] text-emerald-500/80">محصل ديون</div>
        </div>
        <div className="bg-[#2c1c0c] p-3 rounded-xl border border-amber-900/40 text-center">
          <div className="text-lg font-extrabold text-amber-400">{totalExpenses.toFixed(0)} ₪</div>
          <div className="text-[9px] text-amber-500/80">مصروفات</div>
        </div>
        <div className={`p-3 rounded-xl border text-center ${netProfit >= 0 ? 'bg-[#14221c] border-emerald-900/40' : 'bg-[#2c1414] border-rose-900/40'}`}>
          <div className={`text-lg font-extrabold ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {netProfit.toFixed(0)} ₪
          </div>
          <div className="text-[9px] text-indigo-500/80">صافي الربح</div>
        </div>
      </div>

      {/* Daily Revenue Bar Chart */}
      <div className="bg-[#0c1220] p-4 rounded-2xl border border-indigo-900/60 overflow-x-auto">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] text-indigo-400">{maxRevenue.toFixed(0)} ₪</span>
          <span className="text-xs font-bold text-white">الإيرادات اليومية (شهر {selectedMonth})</span>
          <span className="text-[10px] text-indigo-400">0</span>
        </div>
        <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
            const y = pad.top + plotH * (1 - ratio);
            const val = maxRevenue * ratio;
            return (
              <g key={ratio}>
                <line x1={pad.left} y1={y} x2={chartW - pad.right} y2={y} stroke="#1e3a5f" strokeWidth="0.5" />
                <text x={pad.left - 4} y={y + 3} textAnchor="end" fill="#818cf8" fontSize="7">{val.toFixed(0)}</text>
              </g>
            );
          })}
          {/* Bars */}
          {dailyData.map(d => {
            const barH = d.revenue > 0 ? (d.revenue / maxRevenue) * plotH : 0;
            const x = pad.left + (d.day - 1) * (barW + 1);
            const y = pad.top + plotH - barH;
            return (
              <g key={d.day}>
                <rect x={x} y={y} width={barW} height={barH || 1}
                  fill={d.revenue > 0 ? '#10b981' : '#1e293b'}
                  rx="1" />
                {daysInMonth <= 31 && (
                  <text x={x + barW / 2} y={chartH - pad.bottom + 12}
                    textAnchor="middle" fill="#64748b" fontSize="6">{d.label}</text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Top selling categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#14221c] p-4 rounded-2xl border border-emerald-900/60">
          <h4 className="text-xs font-bold text-white mb-3 pb-2 border-b border-emerald-900/40">مبيعات الفئات</h4>
          {Object.entries(categorySales).length === 0 ? (
            <div className="text-center py-4 text-emerald-500/40 text-[10px]">لا توجد مبيعات مسجلة</div>
          ) : (
            <div className="space-y-2">
              {Object.entries(categorySales)
                .sort(([, a], [, b]) => b - a)
                .map(([cat, val]) => {
                  const pct = totalRevenue > 0 ? ((val / totalRevenue) * 100) : 0;
                  return (
                    <div key={cat} className="flex items-center gap-2">
                      <div className="flex-1">
                        <div className="flex justify-between text-[10px] mb-0.5">
                          <span className="font-bold text-white">{mapCategoryArabic(cat)}</span>
                          <span className="font-mono text-emerald-400">{val.toFixed(0)} ₪</span>
                        </div>
                        <div className="h-1.5 bg-[#0e1c15] rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        <div className="bg-[#141c2c] p-4 rounded-2xl border border-indigo-900/60">
          <h4 className="text-xs font-bold text-white mb-3 pb-2 border-b border-indigo-900/40">مؤشرات الأداء</h4>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-[10px] text-indigo-400">عدد أيام العمل</span>
              <span className="text-xs font-bold text-white">{totalDays} يوم</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[10px] text-indigo-400">متوسط الإيراد اليومي</span>
              <span className="text-xs font-bold text-emerald-400">{avgDaily.toFixed(0)} ₪</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[10px] text-indigo-400">إجمالي المبيعات البنكية</span>
              <span className="text-xs font-bold text-indigo-400">{totalBank.toFixed(0)} ₪</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[10px] text-indigo-400">نسبة المصروفات</span>
              <span className="text-xs font-bold text-amber-400">{totalRevenue > 0 ? ((totalExpenses / totalRevenue) * 100).toFixed(1) : '0'}%</span>
            </div>
            <div className="flex justify-between border-t border-indigo-900/40 pt-2">
              <span className="text-[10px] font-bold text-white">صافي الربح</span>
              <span className={`text-xs font-extrabold ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {netProfit.toFixed(0)} ₪
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent closings in this month */}
      <div className="bg-[#0c1220] p-4 rounded-2xl border border-indigo-900/60">
        <h4 className="text-xs font-bold text-white mb-3 pb-2 border-b border-indigo-900/40">تقارير الإغلاق (شهر {selectedMonth})</h4>
        {monthClosings.length === 0 ? (
          <div className="text-center py-6 text-indigo-500/40 text-[10px]">لا توجد تقارير إغلاق لهذا الشهر</div>
        ) : (
          <div className="space-y-1 max-h-[30vh] overflow-y-auto no-scrollbar">
            {monthClosings.sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(c => (
              <div key={c.id} className="flex items-center justify-between bg-[#0a0f1a] p-2 rounded-lg border border-indigo-950/60">
                <div className="text-[10px] text-indigo-400 font-mono">{c.date}</div>
                <div className="flex gap-4 text-[10px]">
                  <span className="text-emerald-400 font-mono">{c.cashRevenue?.toFixed(0) || 0} ₪</span>
                  <span className="text-indigo-400 font-mono">{c.bankRevenue?.toFixed(0) || 0} ₪</span>
                  <span className="text-white font-mono font-bold">{c.totalRevenue?.toFixed(0) || 0} ₪</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
