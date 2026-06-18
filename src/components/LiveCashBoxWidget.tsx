import React, { useState } from 'react';
import { 
  DollarSign, ArrowUpRight, ArrowDownLeft, Wallet, 
  Plus, Play, FileText, CheckCircle2, History, CreditCard, Banknote,
  Phone, Building, Smartphone, Landmark
} from 'lucide-react';
import { CashMovement, CashBoxSession, Employee } from '../types';

interface LiveCashBoxWidgetProps {
  currentEmployee: Employee;
  cashMovements: CashMovement[];
  sessions: CashBoxSession[];
  onAddCashMovement: (movement: CashMovement) => void;
  onOpenSession: (session: CashBoxSession) => void;
  todayTablesClosedCount: number;
  todayTablesClosedRevenue: number;
}

export const LiveCashBoxWidget: React.FC<LiveCashBoxWidgetProps> = ({
  currentEmployee,
  cashMovements,
  sessions,
  onAddCashMovement,
  onOpenSession,
  todayTablesClosedCount,
  todayTablesClosedRevenue,
}) => {
  const todayDateStr = new Date().toISOString().split('T')[0];
  
  // Active cash session for today
  const activeSession = sessions.find(s => s.openedAt.startsWith(todayDateStr) && s.isOpen);
  
  // Auto-open CashBoxSession automatically if not present for today to ensure unified calendar sessions
  React.useEffect(() => {
    if (!activeSession) {
      const session: CashBoxSession = {
        id: `session-${todayDateStr}-${Date.now()}`,
        isOpen: true,
        openedAt: new Date().toISOString(),
        openedBy: currentEmployee.name,
        openingBalance: 0
      };
      onOpenSession(session);
    }
  }, [activeSession, todayDateStr, currentEmployee, onOpenSession]);
  
  const [openingBalanceInput, setOpeningBalanceInput] = useState("");
  const [movementAmount, setMovementAmount] = useState("");
  const [movementReason, setMovementReason] = useState("");
  const [movementType, setMovementType] = useState<"deposit" | "withdrawal">("withdrawal");
  const [paymentType, setPaymentType] = useState<"cash" | "bank">("cash");
  const [showHistory, setShowHistory] = useState(false);

  // Stats Calculations
  const openingBalance = activeSession ? activeSession.openingBalance : 0;

  // Deposited funds manually today
  const totalDeposits = cashMovements
    .filter(m => m.timestamp.startsWith(todayDateStr) && m.type === 'deposit')
    .reduce((sum, m) => sum + m.amount, 0);

  // Withdrawn/Expense funds manually today
  const totalWithdrawals = cashMovements
    .filter(m => m.timestamp.startsWith(todayDateStr) && m.type === 'withdrawal')
    .reduce((sum, m) => sum + m.amount, 0);

  // Estimated drawer size (includes closed tables cash + manual deposits - manual withdrawals)
  const currentDrawerCash = openingBalance + todayTablesClosedRevenue + totalDeposits - totalWithdrawals;

  const handleStartShiftSession = () => {
    const amt = parseFloat(openingBalanceInput) || 0;
    const session: CashBoxSession = {
      id: `session-${todayDateStr}-${Date.now()}`,
      isOpen: true,
      openedAt: new Date().toISOString(),
      openedBy: currentEmployee.name,
      openingBalance: amt
    };
    onOpenSession(session);
    setOpeningBalanceInput("");
  };

  const handleAddNewMovement = () => {
    const amt = parseFloat(movementAmount) || 0;
    if (amt <= 0 || !movementReason.trim()) {
      alert("الرجاء إدخال مبلغ صحيح وبيان تفصيلي واضح للحركة.");
      return;
    }

    const movement: CashMovement = {
      id: `movement-${Date.now()}`,
      type: movementType,
      amount: amt,
      reason: movementReason.trim(),
      byEmployee: currentEmployee.name,
      timestamp: new Date().toISOString(),
      paymentType: paymentType
    };

    onAddCashMovement(movement);
    setMovementAmount("");
    setMovementReason("");
  };

  return (
    <div className="bg-[#1b1424] rounded-3xl border border-purple-950 p-6 text-right text-purple-100 flex flex-col justify-between h-full shadow-lg">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-purple-950/70 mb-4">
          <button 
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className="text-xs text-purple-400 hover:text-white transition flex items-center gap-1.5 bg-purple-950/40 px-2.5 py-1 rounded-lg border border-purple-900/30"
          >
            <History size={13} />
            <span>{showHistory ? "الـرجوع للتحكم" : "سـجل الحركات اليومية"}</span>
          </button>
          
          <div className="flex items-center gap-2">
            <Wallet className="text-emerald-450" size={18} />
            <span className="font-sans font-black text-sm text-white">صندوق الخزنـة وجرد الوردية الجارية</span>
          </div>
        </div>

        {/* If NO active session is open, prompt to start first */}
        {!activeSession ? (
          <div className="py-8 text-center space-y-3.5">
            <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-purple-500 border-t-transparent"></div>
            <p className="text-xs text-purple-300 leading-relaxed font-sans">
              جاري ربط وتهيئة صندوق الوردية الموحد لليوم تلقائياً...
            </p>
          </div>
        ) : showHistory ? (
          /* Render History logs list on current day */
          <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
            <div className="text-center font-bold text-xs text-purple-400 py-1">
              حركات صندوق الوردية المسجلة اليوم
            </div>
            {cashMovements.length === 0 ? (
              <div className="text-center py-8 text-xs text-purple-400/60">
                لا توجد مسحوبات أو حركات نقدية مسجلة بعد.
              </div>
            ) : (
              <div className="space-y-2">
                  {cashMovements.map(m => (
                      <div key={m.id} className="p-3 bg-[#120e1a] rounded-xl border border-purple-950 flex justify-between items-center text-xs hover:border-purple-800/50 transition-all">
                        <div className="text-left">
                          <span className={`font-mono font-black ${m.type === 'deposit' ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {m.type === 'deposit' ? '+' : '-'}{m.amount} ₪
                          </span>
                          <div className="text-[9px] text-purple-400/60 font-mono mt-0.5">
                            {new Date(m.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <div className="font-bold text-purple-200">{m.reason}</div>
                          <div className="text-[10px] text-purple-400/70 mt-0.5 flex items-center gap-1.5 justify-end">
                            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              m.paymentType === 'bank' 
                                ? 'bg-indigo-950/80 text-indigo-300 border border-indigo-800/50' 
                                : 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/50'
                            }`}>
                              {m.paymentType === 'bank' ? <CreditCard size={9} /> : <Banknote size={9} />}
                              {m.paymentType === 'bank' ? 'تحويل بنكي' : 'كاش نقدية'}
                            </span>
                            <span>بواسطة: {m.byEmployee}</span>
                          </div>
                        </div>
                      </div>
                    ))}
              </div>
            )}
          </div>
        ) : (
          /* Main active panel control */
          <div className="space-y-4">
            {/* Quick statistics panels in grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 bg-[#140e1b] rounded-xl border border-purple-950/60 text-center">
                <span className="text-[10px] text-purple-400 font-bold block">افتتاحية الصندوق</span>
                <span className="font-mono font-black text-xs text-purple-200">{openingBalance} ₪</span>
              </div>
              <div className="p-3 bg-[#140e1b] rounded-xl border border-purple-955/65 text-center">
                <span className="text-[10px] text-purple-400 font-bold block">إجمالي مبيعات الصالة</span>
                <span className="font-mono font-black text-xs text-emerald-400">+{todayTablesClosedRevenue} ₪</span>
                <span className="text-[9px] text-purple-400/60 block">{todayTablesClosedCount} طاولات مغلقة</span>
              </div>
              
              <div className="p-3 bg-[#140e1b] rounded-xl border border-purple-950/60 text-center">
                <span className="text-[10px] text-purple-400 font-bold block">إيداعات وتغذية نقدية</span>
                <span className="font-mono font-black text-xs text-teal-400">+{totalDeposits} ₪</span>
              </div>
              <div className="p-3 bg-[#140e1b] rounded-xl border border-purple-950/60 text-center">
                <span className="text-[10px] text-purple-400 font-bold block">مسحوبات وصرفيات نقدية</span>
                <span className="font-mono font-black text-xs text-rose-450">-{totalWithdrawals} ₪</span>
              </div>
            </div>

            {/* Total balance output card */}
            <div className="p-4 bg-emerald-950/30 border border-emerald-900/50 rounded-2xl flex justify-between items-center shadow-inner">
              <div className="text-left">
                <div className="font-mono font-black text-lg text-emerald-400">{currentDrawerCash} ₪</div>
                <div className="text-[9px] text-emerald-500/70">رصيد الكاش والمبيعات المتوقع</div>
              </div>
              
              <div className="text-right">
                <div className="text-xs font-bold text-white">الرصيد الجاري بالدرج / Expected Cash</div>
                <div className="text-[9px] text-purple-300 mt-0.5">مسؤول الصندوق: {activeSession.openedBy}</div>
              </div>
            </div>

            {/* Form for recording dynamic entries: Withdrawals and deposits */}
            <div className="p-4 bg-[#120d1a] rounded-2xl border border-purple-950 space-y-3">
              <span className="text-xs text-purple-300 font-bold block">تسجيل مصاريف سحب وصرف أو تغذية فورية:</span>
              
              {/* Type toggle selector */}
              <div className="flex bg-purple-950/40 p-1 rounded-xl border border-purple-900/30 gap-1 text-center font-bold text-[10px]">
                <button
                  type="button"
                  onClick={() => setMovementType("deposit")}
                  className={`flex-1 py-1 rounded-lg ${movementType === 'deposit' ? 'bg-emerald-600 text-white' : 'text-purple-400'}`}
                >
                  عملية تغذية / إيداع
                </button>
                <button
                  type="button"
                  onClick={() => setMovementType("withdrawal")}
                  className={`flex-1 py-1 rounded-lg ${movementType === 'withdrawal' ? 'bg-rose-700 text-white' : 'text-purple-400'}`}
                >
                  عملية صرف / مسحوبات
                </button>
              </div>

              {/* Payment mechanism toggle choice (كاش أم بنكي) */}
              <div className="flex bg-purple-950/20 p-1 rounded-lg gap-1 border border-purple-900/20 text-center text-[10px]">
                <button
                  type="button"
                  onClick={() => setPaymentType("cash")}
                  className={`flex-1 py-0.5 rounded-md flex items-center justify-center gap-1 ${paymentType === 'cash' ? 'bg-[#2a243d] text-emerald-450 border border-purple-900/40' : 'text-purple-400'}`}
                >
                  <Banknote size={10} />
                  <span>كاش / Cash</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentType("bank")}
                  className={`flex-1 py-0.5 rounded-md flex items-center justify-center gap-1 ${paymentType === 'bank' ? 'bg-[#2a243d] text-teal-450 border border-purple-900/40' : 'text-purple-400'}`}
                >
                  <CreditCard size={10} />
                  <span>بنكي / Bank</span>
                </button>
              </div>

              {/* Inputs */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="مبلغ الحركة ₪"
                    value={movementAmount}
                    onChange={(e) => setMovementAmount(e.target.value)}
                    className="flex-1 px-3 py-1.5 focus:ring-1 focus:ring-purple-500 bg-[#0c0912] border border-purple-900/40 text-xs rounded-xl text-center text-white font-mono focus:outline-none"
                  />
                </div>
                
                <input
                  type="text"
                  placeholder="شرح تفصيلي للحركة (مثلاً: شراء كولا، بن، تنظيف، سلفة)"
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#0c0912] border border-purple-900/40 text-xs rounded-xl text-right text-purple-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={handleAddNewMovement}
                className="w-full py-1.5 bg-purple-750 hover:bg-purple-650 text-white font-sans font-bold text-xs rounded-xl flex items-center justify-center gap-1 transition"
              >
                <Plus size={12} />
                <span>تسجيل وتثبيت حركة الصندوق</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {activeSession && (
        <div className="mt-4 pt-3 border-t border-purple-955/65 flex justify-between items-center text-[10px] text-purple-400/80">
          <span>شاشـة الصندوق الفوري متزامنة بالكامل</span>
          <span className="flex items-center gap-1 font-bold text-emerald-400">
            <CheckCircle2 size={10} />
            <span>الصندوق نشط</span>
          </span>
        </div>
      )}
    </div>
  );
};
