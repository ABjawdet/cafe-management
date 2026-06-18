import React, { useState, useEffect, useMemo } from 'react';
import { 
  Clock, LogIn, LogOut, DollarSign, List, PlusCircle, 
  Calendar, CheckCircle, AlertCircle, Play, Sparkles, UserCheck, 
  ShieldAlert, Users, Search, User, ArrowLeftRight, History, 
  Check, X, TrendingUp, Briefcase, ChevronLeft, CreditCard, Trash2
} from 'lucide-react';
import { Employee, EmployeeDebt, EmployeeShift, UserRole } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface EmployeePortalProps {
  currentEmployee: Employee;
  employees: Employee[];
  employeeDebts: EmployeeDebt[];
  onAddEmployeeDebt: (debt: EmployeeDebt) => Promise<void>;
  onDeleteEmployeeDebt: (id: string) => Promise<void>;
  employeeShifts: EmployeeShift[];
  onAddEmployeeShift: (shift: EmployeeShift) => Promise<void>;
}

export function EmployeePortal({
  currentEmployee,
  employees,
  employeeDebts,
  onAddEmployeeDebt,
  onDeleteEmployeeDebt,
  employeeShifts,
  onAddEmployeeShift
}: EmployeePortalProps) {
  // Navigation Tabs: 'my-workspace' | 'staff-directory'
  const [activePortalTab, setActivePortalTab] = useState<'my-workspace' | 'staff-directory'>('my-workspace');

  // Active user's shift state
  const activeShift = employeeShifts.find(
    s => s.employeeId === currentEmployee.id && s.clockOut === null && s.status === "present"
  );

  const [activeSeconds, setActiveSeconds] = useState(0);
  const [withdrawalAmount, setWithdrawalAmount] = useState("");
  const [withdrawalReason, setWithdrawalReason] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  
  // Clean custom inline confirmations instead of blocking browser prompt windows
  const [showCheckOutConfirm, setShowCheckOutConfirm] = useState(false);
  const [isSyncingAction, setIsSyncingAction] = useState(false);

  // Directory selected target employee
  const [selectedStaffId, setSelectedStaffId] = useState<string>(currentEmployee.id);
  const [staffSearchQuery, setStaffSearchQuery] = useState("");
  // Profile sub-tab: 'attendance' | 'withdrawals'
  const [profileSubTab, setProfileSubTab] = useState<'attendance' | 'withdrawals'>('attendance');
  const [adminWithdrawalAmount, setAdminWithdrawalAmount] = useState("");
  const [adminWithdrawalReason, setAdminWithdrawalReason] = useState("");
  const [confirmDeleteDebtId, setConfirmDeleteDebtId] = useState<string | null>(null);
  const isAdminOrSuper = currentEmployee.role === UserRole.SUPER_ADMIN || currentEmployee.role === UserRole.ADMIN;

  // Continuous clock count
  useEffect(() => {
    if (!activeShift) {
      setActiveSeconds(0);
      return;
    }
    const calcElapsed = () => {
      const start = new Date(activeShift.clockIn).getTime();
      return Math.max(0, Math.floor((Date.now() - start) / 1000));
    };
    
    setActiveSeconds(calcElapsed());
    const interval = setInterval(() => {
      setActiveSeconds(calcElapsed());
    }, 1000);

    return () => clearInterval(interval);
  }, [activeShift]);

  const formatDuration = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Check-In Action
  const handleCheckIn = async () => {
    if (activeShift) {
      setErrorMessage("أنت مسجل حضور بالفعل في شفت نشط حالياً!");
      return;
    }

    setIsSyncingAction(true);
    setErrorMessage("");
    setSuccessMessage("");

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const newShift: EmployeeShift = {
      id: `shift-${currentEmployee.id}-${Date.now()}`,
      employeeId: currentEmployee.id,
      employeeName: currentEmployee.name,
      date: todayStr,
      clockIn: now.toISOString(),
      clockOut: null,
      totalHours: 0,
      status: "present"
    };

    try {
      await onAddEmployeeShift(newShift);
      setSuccessMessage("تم تسجيل حضورك بنجاح! شفت مبارك وعمل رائع بانتظارك 👍");
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err) {
      setErrorMessage("عذراً، فشل تسجيل الحضور الفوري.");
    } finally {
      setIsSyncingAction(false);
    }
  };

  // Confirmed Check-Out Action
  const handleConfirmCheckOut = async () => {
    if (!activeShift) {
      setErrorMessage("لا يوجد شفت نشط مسجل حالياً لتسجيل الانصراف!");
      setShowCheckOutConfirm(false);
      return;
    }

    setIsSyncingAction(true);
    setErrorMessage("");
    setSuccessMessage("");

    const now = new Date();
    const startMs = new Date(activeShift.clockIn).getTime();
    const elapsedHrs = (now.getTime() - startMs) / (1000 * 60 * 60);
    const finalTotalHours = parseFloat(elapsedHrs.toFixed(2));

    const updatedShift: EmployeeShift = {
      ...activeShift,
      clockOut: now.toISOString(),
      totalHours: finalTotalHours
    };

    try {
      await onAddEmployeeShift(updatedShift);
      setSuccessMessage(`تم تسجيل انصرافك بنجاح! إجمالي ساعات العمل المسجلة: ${finalTotalHours} ساعة. قواك الله ويعطيك العافية! ❤️`);
      setShowCheckOutConfirm(false);
      setTimeout(() => setSuccessMessage(""), 5000);
    } catch (err) {
      setErrorMessage("عذراً، فشل تسجيل الانصراف المباشر.");
    } finally {
      setIsSyncingAction(false);
    }
  };

  // Register Daily Withdrawal
  const handleAddWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const val = parseFloat(withdrawalAmount);
    if (isNaN(val) || val <= 0) {
      setErrorMessage("الرجاء إدخال قيمة مبلغ صحيحة أكبر من صفر.");
      return;
    }

    if (!withdrawalReason.trim()) {
      setErrorMessage("الرجاء كتابة سبب أو بيان السحب المالي.");
      return;
    }

    setIsSyncingAction(true);
    const newDebt: EmployeeDebt = {
      id: `emp-debt-${Date.now()}`,
      employeeId: currentEmployee.id,
      employeeName: currentEmployee.name,
      amount: val,
      reason: withdrawalReason,
      timestamp: new Date().toISOString(),
      byEmployee: currentEmployee.name,
      status: "unpaid"
    };

    try {
      await onAddEmployeeDebt(newDebt);
      setSuccessMessage(`تم تسجيل سحبة مالية بمبلغ (${val} شيكل) على حسابك بنجاح!`);
      setWithdrawalAmount("");
      setWithdrawalReason("");
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err) {
      setErrorMessage("فشل تسجيل قيد السلفة المالية.");
    } finally {
      setIsSyncingAction(false);
    }
  };

  // Filter or process general attendance
  const todayDateStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const todayAttendance = useMemo(() => {
    return employeeShifts.filter(s => s.date === todayDateStr);
  }, [employeeShifts, todayDateStr]);

  // Selected Employee computed stats and histories
  const selectedEmployeeObj = useMemo(() => {
    return employees.find(e => e.id === selectedStaffId) || currentEmployee;
  }, [employees, selectedStaffId, currentEmployee]);

  const selectedEmployeeShifts = useMemo(() => {
    return employeeShifts
      .filter(s => s.employeeId === selectedStaffId)
      .sort((a,b) => new Date(b.clockIn).getTime() - new Date(a.clockIn).getTime());
  }, [employeeShifts, selectedStaffId]);

  const selectedEmployeeDebts = useMemo(() => {
    return employeeDebts
      .filter(d => d.employeeId === selectedStaffId)
      .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [employeeDebts, selectedStaffId]);

  const calculatedTotals = useMemo(() => {
    let unpaidTotal = 0;
    let paidTotal = 0;
    selectedEmployeeDebts.forEach(d => {
      if (d.status === 'unpaid') unpaidTotal += d.amount;
      else paidTotal += d.amount;
    });
    return { unpaidTotal, paidTotal, count: selectedEmployeeDebts.length };
  }, [selectedEmployeeDebts]);

  // Filtered employees listing for search directory
  const filteredEmployeesList = useMemo(() => {
    if (!staffSearchQuery.trim()) return employees;
    return employees.filter(e => 
      e.name.toLowerCase().includes(staffSearchQuery.toLowerCase()) || 
      e.username.toLowerCase().includes(staffSearchQuery.toLowerCase())
    );
  }, [employees, staffSearchQuery]);

  // Status mapping
  const getRoleBadgeLabel = (role: UserRole) => {
    switch (role) {
      case UserRole.SUPER_ADMIN: return "الأدمن العام";
      case UserRole.ADMIN: return "إدارة الصالة";
      case UserRole.CASHIER: return "محاسب POS";
      case UserRole.WAITER: return "قرصون تخديم";
      case UserRole.KITCHEN: return "مطبخ وبار";
      default: return "موظف";
    }
  };

  return (
    <div className="space-y-4 text-right font-sans" id="employee-service-portal">
      
      {/* Dynamic Upper Mini Status Indicator */}
      <div className="bg-gradient-to-l from-[#0e172a] to-[#090e1a]/95 border border-indigo-950/80 p-4 rounded-2xl shadow-md flex flex-col md:flex-row justify-between items-center gap-3">
        <div className="text-right">
          <div className="flex items-center gap-2 justify-end md:justify-start">
            <Sparkles className="text-amber-400 animate-pulse" size={14} />
            <span className="p-0.5 px-2 bg-indigo-950 border border-indigo-900/60 text-indigo-300 text-[9px] font-black rounded-md tracking-wider">
              بوابة الخدمات والتشغيل الذاتي للموظفين
            </span>
          </div>
          <h2 className="text-xl font-black text-white mt-0.5">البوابة الذكية للموظفين / {currentEmployee.name}</h2>
          <p className="text-slate-400 text-[11px] mt-0.5">أدر أوقات حضورك ودفاتر مسحوباتك وسجل دوام زملائك بشكل أكثر سرعة ونبضاً.</p>
        </div>

        {/* Tab Switcher Pills */}
        <div className="flex items-center gap-1.5 bg-[#050811]/90 p-1.5 rounded-xl border border-indigo-950">
          <button
            onClick={() => setActivePortalTab('my-workspace')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${
              activePortalTab === 'my-workspace'
                ? 'bg-indigo-600 text-white shadow-inner'
                : 'text-slate-400 hover:text-white hover:bg-indigo-950/40'
            }`}
          >
            <Briefcase size={13} />
            <span>لوحة شفتي ومكتبي</span>
          </button>
          
          <button
            onClick={() => setActivePortalTab('staff-directory')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${
              activePortalTab === 'staff-directory'
                ? 'bg-indigo-600 text-white shadow-inner'
                : 'text-slate-400 hover:text-white hover:bg-indigo-950/40'
            }`}
          >
            <Users size={13} />
            <span>أرشيف وسجلات الموظفين ({employees.length})</span>
          </button>
        </div>
      </div>

      {/* Floating feedback notifications */}
      {(errorMessage || successMessage || isSyncingAction) && (
        <div className="space-y-2">
          {isSyncingAction && !errorMessage && !successMessage && (
            <div className="p-2.5 bg-indigo-950/55 border border-indigo-850 text-indigo-300 rounded-xl text-xs flex items-center justify-between">
              <span className="animate-pulse">جاري عملية المعالجة وتحديث البيانات بلحظة واحدة... 🔄</span>
              <div className="w-3 h-3 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {errorMessage && (
            <div className="p-3 bg-red-950/70 border border-red-900/40 text-red-300 rounded-xl text-xs flex items-center gap-2 justify-end">
              <span>{errorMessage}</span>
              <AlertCircle size={14} className="text-red-400" />
            </div>
          )}
          {successMessage && (
            <div className="p-3 bg-emerald-900/40 border border-emerald-950 text-emerald-300 rounded-xl text-xs flex items-center gap-2 justify-end">
              <span>{successMessage}</span>
              <CheckCircle size={14} className="text-emerald-400" />
            </div>
          )}
        </div>
      )}

      {/* TAB 1: MY WORKSPACE */}
      {activePortalTab === 'my-workspace' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          
          {/* Side action controls: Attendance & New loan form */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Clock-In / Clock-Out Control Card */}
            <div className="bg-[#0b101f]/95 border border-indigo-950/70 rounded-2xl p-4 shadow-sm space-y-3 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-24 h-24 bg-indigo-600/5 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between border-b border-indigo-950/60 pb-2">
                <span className="text-[10px] text-slate-500 font-mono">My shift status</span>
                <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                  <span>ساعة الدوام والحضور الذاتي</span>
                  <Clock size={13} className="text-indigo-400" />
                </h3>
              </div>

              {/* Attendance visual monitor */}
              <div className="p-3 bg-[#060a15] rounded-xl border border-indigo-950/50 text-center space-y-2 relative">
                {activeShift ? (
                  <div className="py-1">
                    <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-900/40 px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                      شفت العمل نشط ومستمر
                    </span>
                    <p className="text-2xl font-mono font-bold text-white tracking-widest mt-1">
                      {formatDuration(activeSeconds)}
                    </p>
                    <div className="text-[10px] text-slate-400 mt-1 flex justify-center gap-2 font-mono">
                      <span>البدء: {new Date(activeShift.clockIn).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })}</span>
                      <span>•</span>
                      <span>التاريخ: {activeShift.date}</span>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    <span className="text-[10px] bg-rose-950/60 text-rose-400 border border-rose-900/30 px-2.5 py-0.5 rounded-full font-sans font-bold inline-block">
                      غير مسجل حضور حالياً 💤
                    </span>
                    <p className="text-xs text-slate-500 mt-1.5">يجب تسجيل الحضور لبدء احتساب ساعات دوامك الرسمي</p>
                  </div>
                )}
              </div>

              {/* Clock Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleCheckIn}
                  disabled={!!activeShift || isSyncingAction}
                  className="py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white disabled:bg-slate-900 disabled:text-slate-600 border border-teal-500/20 disabled:border-slate-800 transition duration-150 font-sans font-black text-xs flex flex-col items-center justify-center gap-1 shadow-md hover:scale-[1.03] active:scale-95 disabled:hover:scale-100 cursor-pointer disabled:cursor-not-allowed"
                >
                  <LogIn size={15} className={activeShift ? "text-slate-700" : "animate-pulse"} />
                  <span>بدء الشفت (حضور)</span>
                </button>

                <button
                  onClick={() => setShowCheckOutConfirm(true)}
                  disabled={!activeShift || isSyncingAction}
                  className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white disabled:bg-slate-900 disabled:text-slate-600 border border-rose-500/20 disabled:border-slate-800 transition duration-150 font-sans font-black text-xs flex flex-col items-center justify-center gap-1 shadow-md hover:scale-[1.03] active:scale-95 disabled:hover:scale-100 cursor-pointer disabled:cursor-not-allowed"
                >
                  <LogOut size={15} />
                  <span>إنهاء الشفت (انصراف)</span>
                </button>
              </div>

              {/* Inline checkout confirmation overlay */}
              {showCheckOutConfirm && (
                <div className="absolute inset-0 bg-[#070c17]/95 backdrop-blur-sm z-10 p-4 rounded-2xl flex flex-col justify-center items-center text-center space-y-3 border border-rose-900/50">
                  <ShieldAlert className="text-rose-400 animate-bounce" size={24} />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-white">هل أنت متأكد من تسجيل الانصراف الآن؟</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">سيتم إغلاق عداد ساعات العمل وحساب الأجر الشفتي.</p>
                  </div>
                  <div className="flex gap-2 w-full max-w-[200px]">
                    <button
                      onClick={handleConfirmCheckOut}
                      className="flex-1 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[11px] font-bold shadow-md transition cursor-pointer"
                    >
                      تأكيد الانصراف
                    </button>
                    <button
                      onClick={() => setShowCheckOutConfirm(false)}
                      className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-bold transition cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Withdrawals / Advance Form */}
            <div className="bg-[#0b101f]/95 border border-indigo-950/70 rounded-2xl p-4 shadow-sm space-y-3 relative">
              <div className="flex items-center justify-between border-b border-indigo-950/60 pb-2">
                <span className="text-[10px] text-slate-500 font-mono">Pre-loans log</span>
                <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                  <span>طلب سلفة وسحبة مالية عاجلة</span>
                  <DollarSign size={13} className="text-emerald-400" />
                </h3>
              </div>

              <form onSubmit={handleAddWithdrawal} className="space-y-3">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1 font-sans font-medium">مبلغ السلفة المطلوب (شيكل)</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      disabled={isSyncingAction}
                      value={withdrawalAmount}
                      onChange={(e) => setWithdrawalAmount(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-[#060a15] border border-indigo-950 text-white rounded-lg text-right font-mono font-bold focus:outline-none focus:border-indigo-500 transition text-xs"
                      placeholder="مثال: 45"
                    />
                    <div className="absolute left-2.5 top-2.5 text-[10px] font-mono font-bold text-slate-500 select-none">ILS</div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1 font-sans font-medium">البيان والسبب التوضيحي</label>
                  <input
                    type="text"
                    disabled={isSyncingAction}
                    value={withdrawalReason}
                    onChange={(e) => setWithdrawalReason(e.target.value)}
                    className="w-full px-3 py-2 bg-[#060a15] border border-indigo-950 text-white rounded-lg text-right text-xs focus:outline-none focus:border-indigo-500 transition"
                    placeholder="مثال: سحبة غداء العمل اليوم"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSyncingAction}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-500/20 text-xs font-bold rounded-lg flex items-center justify-center gap-1 shadow-sm transition hover:scale-[1.02] active:scale-95 cursor-pointer"
                >
                  <PlusCircle size={13} />
                  <span>تسجيل قيد السلفة المباشر</span>
                </button>
              </form>
            </div>
          </div>

          {/* Timeline & Personal summaries log */}
          <div className="lg:col-span-8 space-y-4">
            
            {/* Live Today Attendance list dashboard for encouragement */}
            <div className="bg-[#0b101f]/95 border border-indigo-950/70 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-indigo-950/60 pb-2">
                <span className="text-[10px] bg-indigo-950/65 text-indigo-300 font-bold border border-indigo-900/60 px-2 py-0.5 rounded-md font-mono">
                  شفتات اليوم: {todayDateStr}
                </span>
                <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                  <span>لوحة تشغيل وحضور طاقم كافيه الزعيم اليوم</span>
                  <Users size={14} className="text-indigo-400" />
                </h3>
              </div>

              {todayAttendance.length === 0 ? (
                <div className="py-6 text-center text-slate-500 text-xs space-y-1">
                  <p>لا يوجد موظفين مسجلين في شفتات العمل حتى هذه اللحظة.</p>
                  <p className="text-[10px] text-slate-600">كن المبادِر الأول وسجل حضورك وباشر شغفك!</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-indigo-950/50">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-[#060a15] text-slate-400 border-b border-indigo-950">
                      <tr>
                        <th className="p-2">الموظف</th>
                        <th className="p-2 text-center">وقت الحضور</th>
                        <th className="p-2 text-center">وقت الانصراف</th>
                        <th className="p-2 text-center">أجر الساعات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-950/40">
                      {todayAttendance.map((s) => (
                        <tr key={s.id} className="hover:bg-indigo-950/10 transition">
                          <td className="p-2 font-bold text-white flex items-center gap-1.5 justify-end">
                            <span>{s.employeeName}</span>
                            {s.employeeId === currentEmployee.id && (
                              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" />
                            )}
                          </td>
                          <td className="p-2 text-center text-teal-400 font-mono">
                            {new Date(s.clockIn).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="p-2 text-center text-rose-400 font-mono">
                            {s.clockOut ? (
                              new Date(s.clockOut).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })
                            ) : (
                              <span className="p-0.5 px-1.5 bg-teal-950 text-teal-400 border border-teal-900/40 text-[9px] font-sans font-bold rounded animate-pulse">
                                على رأس العمل ⏰
                              </span>
                            )}
                          </td>
                          <td className="p-2 text-center font-mono font-bold text-indigo-200">
                            {s.clockOut ? `${s.totalHours} ساعة` : "جاري الشغل..."}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Personal logs: Dual timelines for active checking */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* My Shifts Logs */}
              <div className="bg-[#0b101f]/95 border border-indigo-950/70 rounded-2xl p-4 shadow-sm space-y-3">
                <h3 className="text-xs font-black text-white border-b border-indigo-950/60 pb-2 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500">Shifts count: {selectedEmployeeShifts.filter(s => s.employeeId === currentEmployee.id).length}</span>
                  <div className="flex items-center gap-1.5">
                    <span>خط الشفتات والدوام الخاص بي</span>
                    <Calendar size={13} className="text-indigo-400" />
                  </div>
                </h3>

                {selectedEmployeeShifts.filter(s => s.employeeId === currentEmployee.id).length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">لا يوجد شفتات سابقة مسجلة على حساب الموظف.</p>
                ) : (
                  <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                    {selectedEmployeeShifts
                      .filter(s => s.employeeId === currentEmployee.id)
                      .slice(0, 10)
                      .map(s => (
                        <div key={s.id} className="p-2.5 bg-[#060a15] rounded-xl border border-indigo-950/45 flex justify-between items-center text-xs hover:border-indigo-500/30 transition">
                          <div className="text-left font-mono font-black text-indigo-400">
                            {s.clockOut ? `${s.totalHours} ساعة` : "شفت مستمر حالياً"}
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] text-slate-500 font-mono block">{s.date}</span>
                            <span className="text-[11px] font-sans font-bold text-white block mt-0.5">
                              {new Date(s.clockIn).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })}
                              {s.clockOut && ` - ${new Date(s.clockOut).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })}`}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* My Personal Debts Ledger */}
              <div className="bg-[#0b101f]/95 border border-indigo-950/70 rounded-2xl p-4 shadow-sm space-y-3">
                <h3 className="text-xs font-black text-white border-b border-indigo-950/60 pb-2 flex items-center justify-between">
                  <span className="text-[10px] font-mono font-black text-rose-400">
                    الذمم المتبقية: {employeeDebts.filter(d => d.employeeId === currentEmployee.id && d.status === 'unpaid').reduce((acc, current) => acc + current.amount, 0)} شيكل
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span>كشف سلفي ومسحوباتي الشخصية</span>
                    <DollarSign size={13} className="text-emerald-400" />
                  </div>
                </h3>

                {selectedEmployeeDebts.filter(d => d.employeeId === currentEmployee.id).length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">لم تقم بتسجيل أي سحبات مالية سابقة.</p>
                ) : (
                  <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                    {selectedEmployeeDebts
                      .filter(d => d.employeeId === currentEmployee.id)
                      .slice(0, 10)
                      .map(d => (
                        <div key={d.id} className="p-2.5 bg-[#060a15] rounded-xl border border-indigo-950/45 flex justify-between items-center text-xs hover:border-indigo-500/30 transition">
                          <div>
                            {d.status === 'unpaid' ? (
                              <span className="px-1.5 py-0.5 bg-amber-950/60 text-amber-500 border border-amber-900/40 text-[8px] font-sans font-bold rounded">
                                ذمة جارية ⏳
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 bg-teal-950/60 text-teal-400 border border-teal-900/40 text-[8px] font-sans font-bold rounded">
                                تمت التصفية ✓
                              </span>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1 justify-end font-bold">
                              <span className="text-white font-mono font-black">{d.amount} شيكل</span>
                              <span className="text-[9px] text-slate-400">({d.reason})</span>
                            </div>
                            <span className="text-[8px] text-slate-500 font-mono mt-0.5 block">
                              {new Date(d.timestamp).toLocaleDateString('ar-YE')} {new Date(d.timestamp).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

            </div>

          </div>

        </div>
      )}

      {/* TAB 2: STAFF DIRECTORY & COMPLETE ARCHIVES */}
      {activePortalTab === 'staff-directory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          
          {/* Left panel: staff filter & selection index list */}
          <div className="lg:col-span-4 space-y-3">
            
            {/* Search Input Filter */}
            <div className="bg-[#0b101f]/95 border border-indigo-950/75 p-3 rounded-2xl shadow-sm space-y-2">
              <label className="text-[11px] text-slate-400 block font-sans font-bold">البحث الفوري في الموظفين ووظائفهم</label>
              <div className="relative">
                <input
                  type="text"
                  value={staffSearchQuery}
                  onChange={(e) => setStaffSearchQuery(e.target.value)}
                  placeholder="ابحث بالاسم أو الحساب..."
                  className="w-full pl-9 pr-3 py-1.5 bg-[#060a15] text-white border border-indigo-950 rounded-xl text-xs text-right focus:outline-none focus:border-indigo-500 transition"
                />
                <Search size={14} className="absolute left-3 top-2.5 text-slate-500" />
              </div>
            </div>

            {/* Unified Staff list scroll */}
            <div className="bg-[#0b101f]/95 border border-indigo-950/75 p-3 rounded-2xl shadow-sm space-y-2">
              <span className="text-[10px] text-slate-500 font-mono block">Staff database index</span>
              <div className="space-y-1.5 max-h-[350px] overflow-y-auto pr-1 no-scrollbar">
                {filteredEmployeesList.map(e => {
                  const isSelected = e.id === selectedStaffId;
                  const isStaffOnline = employeeShifts.some(s => s.employeeId === e.id && s.clockOut === null && s.status === 'present');
                  
                  return (
                    <button
                      key={e.id}
                      onClick={() => {
                        setSelectedStaffId(e.id);
                        setProfileSubTab('attendance'); // Reset inner tab to attendance
                      }}
                      className={`w-full p-2.5 rounded-xl border transition-all duration-200 text-right flex items-center justify-between hover:scale-[1.01] cursor-pointer ${
                        isSelected 
                          ? 'bg-indigo-955/70 border-indigo-500 text-white shadow-md' 
                          : 'bg-[#060a15] border-indigo-950/60 text-slate-350 hover:bg-slate-900/40 hover:border-indigo-900'
                      }`}
                    >
                      {/* State badge indicator */}
                      <div>
                        {isStaffOnline ? (
                          <span className="px-2 py-0.5 bg-emerald-950/80 text-emerald-400 border border-emerald-900/40 text-[8px] font-sans font-bold rounded-lg animate-pulse inline-flex items-center gap-1">
                            <span className="w-1 h-1 bg-emerald-400 rounded-full" />
                            دوام جاري ⚡
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-slate-950 text-slate-500 border border-slate-900/50 text-[8px] font-sans rounded-lg">
                            مغلق 🔒
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <p className="text-xs font-bold">{e.name}</p>
                          <span className="text-[10px] text-slate-500 block font-mono mt-0.5">@{e.username} • {getRoleBadgeLabel(e.role)}</span>
                        </div>
                        <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-indigo-650 text-white' : 'bg-indigo-950/30 text-indigo-400'}`}>
                          <User size={13} />
                        </div>
                      </div>
                    </button>
                  );
                })}

                {filteredEmployeesList.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-4">لا توجد نتائج مطابقة لبحثك.</p>
                )}
              </div>
            </div>

          </div>

          {/* Right panel: chosen employee timeline and complete withdrawal file */}
          <div className="lg:col-span-8 bg-[#0b101f]/95 border border-indigo-950/75 rounded-2xl p-4 shadow-sm space-y-4">
            
            {/* Staff profile summary overview */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 bg-[#060a15]/80 p-3 rounded-xl border border-indigo-950/50">
              <div className="text-right">
                <div className="flex items-center gap-2 justify-end md:justify-start">
                  <span className="p-0.5 px-2 bg-indigo-950 text-indigo-300 border border-indigo-900/60 rounded text-[9px] font-bold">
                    {getRoleBadgeLabel(selectedEmployeeObj.role)}
                  </span>
                  <p className="text-sm font-black text-white">{selectedEmployeeObj.name}</p>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 font-mono">حساب النظام: @{selectedEmployeeObj.username} • التوظيف: نشط ومتحقق منه</p>
              </div>

              {/* Instant stats counter blocks */}
              <div className="flex gap-2 w-full md:w-auto">
                <div className="p-2 bg-rose-950/35 border border-rose-900/30 rounded-xl flex-1 md:flex-none text-center min-w-[100px]">
                  <span className="text-[9px] text-slate-400 block font-mono">Outstanding Loan</span>
                  <span className="text-xs font-mono font-black text-rose-400">{calculatedTotals.unpaidTotal} شيكل</span>
                </div>
                <div className="p-2 bg-emerald-950/35 border border-emerald-900/30 rounded-xl flex-1 md:flex-none text-center min-w-[100px]">
                  <span className="text-[9px] text-slate-400 block font-mono">Paid/Cleared</span>
                  <span className="text-xs font-mono font-black text-emerald-400">{calculatedTotals.paidTotal} شيكل</span>
                </div>
              </div>
            </div>

            {/* Sub Tabs Selection inside staff file */}
            <div className="flex gap-1.5 border-b border-indigo-950 pb-2">
              <button
                onClick={() => setProfileSubTab('attendance')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  profileSubTab === 'attendance'
                    ? 'bg-indigo-650 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                المخطط الزمني للحضور والانصراف (Shifts Timeline)
              </button>
              
              <button
                onClick={() => setProfileSubTab('withdrawals')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  profileSubTab === 'withdrawals'
                    ? 'bg-indigo-650 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                سجل المبالغ المسحوبة والسلفيات (Withdrawals ledger)
              </button>
            </div>

            {/* Profile Subcontents */}
            {profileSubTab === 'attendance' && (
              <div className="space-y-3">
                <span className="text-[10px] text-slate-500 font-mono block">Complete timeline chronicle</span>
                
                {selectedEmployeeShifts.length === 0 ? (
                  <div className="py-12 text-center text-slate-550 text-xs">
                    لم يقم الموظف بتسجيل أي شفتات عمل سابقة في سجلات هذا الأسبوع.
                  </div>
                ) : (
                  <div className="relative border-r-2 border-indigo-950/60 pr-4 mr-2 space-y-4 max-h-[300px] overflow-y-auto no-scrollbar">
                    {selectedEmployeeShifts.map((s, index) => {
                      const isCurrentActive = s.clockOut === null && s.status === 'present';
                      return (
                        <div key={s.id} className="relative group">
                          {/* Point indicator on vertical line */}
                          <div className={`absolute -right-[21px] top-1.5 w-2 h-2 rounded-full border ${
                            isCurrentActive 
                              ? 'bg-emerald-400 border-emerald-500 animate-ping' 
                              : 'bg-indigo-950 border-indigo-600'
                          }`} />
                          
                          <div className="p-3 bg-[#060a15]/90 rounded-xl border border-indigo-950/40 hover:border-indigo-600/30 transition duration-150 text-right space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-mono text-slate-500">{s.date}</span>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-black font-sans ${
                                isCurrentActive 
                                  ? 'bg-emerald-950 text-emerald-400' 
                                  : 'bg-slate-900 text-slate-400'
                              }`}>
                                {isCurrentActive ? "شفت جاري الآن ⏳" : "مُنتهي ومحسوب ✓"}
                              </span>
                            </div>
                            
                            <div className="flex justify-between items-center pt-1">
                              <div className="text-left font-mono font-bold text-[#b5c2fb] text-xs">
                                {s.clockOut ? `${s.totalHours} ساعات عمل` : "جاري تسجيل ساعات الدوام ..."}
                              </div>
                              <div className="text-right text-xs text-white font-bold flex items-center gap-1">
                                <span>{new Date(s.clockIn).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })}</span>
                                {s.clockOut && (
                                  <>
                                    <span className="text-slate-500">←</span>
                                    <span>{new Date(s.clockOut).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {profileSubTab === 'withdrawals' && (
              <div className="space-y-4 text-right">
                {/* Admin Quick Entry Form for selected staff member */}
                {isAdminOrSuper && (
                  <div className="bg-[#0f172a]/80 p-4 rounded-xl border border-indigo-950/45 space-y-3 relative" id="admin-quick-advance-form">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-indigo-900/20 pb-2 gap-2">
                      <button
                        type="button"
                        id="btn-settle-all-employee-debts"
                        onClick={async () => {
                          if (!window.confirm(`هل أنت متأكد من تسوية وتصفير جميع سلف الموظف القائمة بنجاح؟`)) return;
                          setIsSyncingAction(true);
                          try {
                            const unpaids = employeeDebts.filter(d => d.employeeId === selectedEmployeeObj.id && d.status === 'unpaid');
                            for (const d of unpaids) {
                              await onAddEmployeeDebt({
                                ...d,
                                status: 'paid',
                                settledAt: new Date().toISOString()
                              });
                            }
                            setSuccessMessage(`تم تسوية وإبراء ذمة كافة المستحقات المسجلة للموظف ${selectedEmployeeObj.name} ✓`);
                            setTimeout(() => setSuccessMessage(""), 4000);
                          } catch (err) {
                            setErrorMessage("فشل إجراء التسوية العامة.");
                          } finally {
                            setIsSyncingAction(false);
                          }
                        }}
                        className="py-1 px-2.5 bg-teal-950 hover:bg-emerald-950 text-teal-400 font-sans font-bold text-[10px] border border-teal-900/40 rounded-lg flex items-center gap-1 cursor-pointer transition"
                      >
                        <CheckCircle size={11} />
                        <span>تسوية وإبراء كامل الذمة (تصفير الحساب)</span>
                      </button>

                      <h4 className="text-xs font-black text-indigo-300">تسجيل قيد سحوبات أو سلفة يدوية (بصلاحيات الإدارة)</h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      <div className="md:col-span-5 text-right">
                        <label className="text-[10px] text-slate-400 block mb-1 font-bold">اختر نوع السلفة أو بند الجرد</label>
                        <select
                          value={adminWithdrawalReason}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAdminWithdrawalReason(val);
                            if (val === "علبة كولا / بيبسي مبردة") setAdminWithdrawalAmount("5");
                            else if (val === "شراء قهوة إسبريسو / قهوة ساخنة") setAdminWithdrawalAmount("4");
                            else if (val === "سندويشة توست / وجبة الغداء") setAdminWithdrawalAmount("10");
                            else if (val === "سحب سلفة نقدية كاش / Shift Advance") setAdminWithdrawalAmount("20");
                            else if (val === "سلفة مالية مخصصة كبيرة") setAdminWithdrawalAmount("50");
                          }}
                          className="w-full px-2 py-1.5 bg-[#050811] text-xs text-white border border-indigo-950 rounded-lg text-right focus:outline-none"
                        >
                          <option value="">-- اختر بند مسبق أو اكتب باليد --</option>
                          <option value="علبة كولا / بيبسي مبردة">علبة كولا / بيبسي مبردة - 5 ₪</option>
                          <option value="شراء قهوة إسبريسو / قهوة ساخنة">شراء قهوة إسبريسو / قهوة ساخنة - 4 ₪</option>
                          <option value="سندويشة توست / وجبة الغداء">سندويشة توست / وجبة الغداء - 10 ₪</option>
                          <option value="سحب سلفة نقدية كاش / Shift Advance">سحب سلفة نقدية كاش / Shift Advance - 20 ₪</option>
                          <option value="سلفة مالية مخصصة كبيرة">سلفة مالية مخصصة كبيرة - 50 ₪</option>
                          <option value="مشتريات شخصية متنوعة">مشتريات شخصية متنوعة</option>
                        </select>
                      </div>

                      <div className="md:col-span-4 text-right">
                        <label className="text-[10px] text-slate-400 block mb-1 font-bold">أو اكتب سبب مخصص بالكامل</label>
                        <input
                          type="text"
                          value={adminWithdrawalReason}
                          onChange={(e) => setAdminWithdrawalReason(e.target.value)}
                          placeholder="مثال: فنجان شاي المطبخ..."
                          className="w-full px-2 py-1.5 bg-[#050811] text-xs text-white border border-indigo-950 rounded-lg text-right focus:outline-none placeholder-slate-600"
                        />
                      </div>

                      <div className="md:col-span-2 text-right">
                        <label className="text-[10px] text-slate-400 block mb-1 font-bold">القيمة (₪)</label>
                        <input
                          type="number"
                          step="0.5"
                          placeholder="0"
                          value={adminWithdrawalAmount}
                          onChange={(e) => setAdminWithdrawalAmount(e.target.value)}
                          className="w-full px-2 py-1.5 bg-[#050811] text-xs font-mono font-bold text-white border border-indigo-950 rounded-lg text-right focus:outline-none"
                        />
                      </div>

                      <div className="md:col-span-1">
                        <button
                          type="button"
                          id="btn-submit-admin-withdrawal"
                          onClick={async () => {
                            const val = parseFloat(adminWithdrawalAmount);
                            if (isNaN(val) || val <= 0) {
                              alert("الرجاء إدخال مبلغ صحيح أكبر من صفر.");
                              return;
                            }
                            if (!adminWithdrawalReason.trim()) {
                              alert("الرجاء تحديد أو كتابة سبب السلفة.");
                              return;
                            }
                            setIsSyncingAction(true);
                            const newDebt: EmployeeDebt = {
                              id: `emp-debt-${Date.now()}`,
                              employeeId: selectedEmployeeObj.id,
                              employeeName: selectedEmployeeObj.name,
                              amount: val,
                              reason: adminWithdrawalReason.trim(),
                              timestamp: new Date().toISOString(),
                              byEmployee: currentEmployee.name,
                              status: "unpaid"
                            };
                            try {
                              await onAddEmployeeDebt(newDebt);
                              setAdminWithdrawalAmount("");
                              setAdminWithdrawalReason("");
                              setSuccessMessage(`تم تقييد ذمة سلفة بقيمة (${val} ₪) بنجاح على الموظف.`);
                              setTimeout(() => setSuccessMessage(""), 4000);
                            } catch (err) {
                              setErrorMessage("فشل تسجيل قيد السحوبات لأسف.");
                            } finally {
                              setIsSyncingAction(false);
                            }
                          }}
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-sans font-bold text-xs rounded-lg flex items-center justify-center cursor-pointer transition shadow"
                        >
                          <PlusCircle size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <span className="text-[10px] text-slate-500 font-mono block">Complete salary advance register entries</span>

                {selectedEmployeeDebts.length === 0 ? (
                  <div className="py-12 text-center text-slate-550 text-xs">
                    السجل المالي نظيف تماماً! ليس للموظف أي سلف أو ذمم سابقة مسجلة.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 no-scrollbar border border-indigo-950/30 rounded-xl p-2 bg-[#050811]/40">
                    {selectedEmployeeDebts.map(d => (
                      <div key={d.id} className="p-3 bg-[#060a15]/95 rounded-xl border border-indigo-950/45 flex justify-between items-center text-xs hover:border-indigo-600/30 transition hover:bg-slate-900/35">
                        
                        {/* Right aligned actions / info */}
                        <div className="flex items-center gap-2">
                          {isAdminOrSuper && (
                            <button
                              id={`btn-delete-withdrawal-${d.id}`}
                              onClick={() => {
                                setConfirmDeleteDebtId(d.id);
                              }}
                              className="p-1 px-2 text-rose-500 hover:text-rose-450 bg-rose-950/20 hover:bg-[#341117] border border-rose-900/30 rounded-lg text-[10px] flex items-center gap-1 cursor-pointer transition"
                              title="حذف القيد المالي"
                            >
                              <Trash2 size={11} />
                              <span>حذف</span>
                            </button>
                          )}

                          {d.status === 'unpaid' ? (
                            <span className="p-1 px-2.5 bg-amber-950/70 border border-amber-900/35 text-amber-400 text-[9px] font-sans font-bold rounded-lg select-none">
                              ذمة جارية وغير مستردة 💸
                            </span>
                          ) : (
                            <span className="p-1 px-2.5 bg-teal-950/80 border border-teal-900/35 text-teal-400 text-[9px] font-sans font-bold rounded-lg select-none">
                              تم تسويتها بالخزينة ✓
                            </span>
                          )}
                        </div>
                        
                        <div className="text-right space-y-1">
                          <div className="flex items-center gap-2 justify-end">
                            <span className="font-mono font-black text-white text-sm">{d.amount} شيكل</span>
                            <span className="text-slate-400 text-xs">({d.reason})</span>
                          </div>
                          
                          <div className="text-[8px] text-slate-500 font-mono flex items-center justify-end gap-1.5">
                            <span>مسجل بواسطة: {d.byEmployee || "النظام الفوري"}</span>
                            <span>•</span>
                            <span>{new Date(d.timestamp).toLocaleDateString('ar-YE')} {new Date(d.timestamp).toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

        </div>
      )}

      {confirmDeleteDebtId && (
        <ConfirmDialog
          isOpen={true}
          title="تأكيد حذف قيد السلفة"
          message={`هل أنت متأكد من حذف حركة السلفة/السحوبات الفردية هذه نهائياً للموظف؟ سيتم شطب المبلغ من ملف السجلات بالكمال.`}
          onConfirm={async () => {
            const id = confirmDeleteDebtId;
            setConfirmDeleteDebtId(null);
            setIsSyncingAction(true);
            try {
              await onDeleteEmployeeDebt(id);
              setSuccessMessage("تم حذف القيد المالي الفردي بنجاح ✓");
              setTimeout(() => setSuccessMessage(""), 4500);
            } catch (err) {
              setErrorMessage("فشل حذف القيد.");
            } finally {
              setIsSyncingAction(false);
            }
          }}
          onCancel={() => setConfirmDeleteDebtId(null)}
        />
      )}

    </div>
  );
}
