import React, { useState } from 'react';
import { 
  User, DollarSign, NotebookTabs, PlusCircle, Printer, Check, Trash2, ShieldAlert, AlertCircle 
} from 'lucide-react';
import { Employee, EmployeeDebt, UserRole } from '../types';

interface EmployeeDebtsManagerProps {
  employees: Employee[];
  employeeDebts: EmployeeDebt[];
  currentEmployee: Employee;
  onAddEmployeeDebt: (debt: EmployeeDebt) => void;
  onDeleteEmployeeDebt: (id: string) => void;
}

export const EmployeeDebtsManager: React.FC<EmployeeDebtsManagerProps> = ({
  employees,
  employeeDebts,
  currentEmployee,
  onAddEmployeeDebt,
  onDeleteEmployeeDebt,
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [debtAmount, setDebtAmount] = useState("");
  const [useCustomReason, setUseCustomReason] = useState(false);
  const [customReason, setCustomReason] = useState("");
  const [selectedPresetItem, setSelectedPresetItem] = useState("كولا / علبة بيبسي مبردة");
  const [presetPrice, setPresetPrice] = useState("5");
  const [successMsg, setSuccessMsg] = useState("");

  const isAdminOrSuper = currentEmployee.role === UserRole.ADMIN || currentEmployee.role === UserRole.SUPER_ADMIN;

  // Preset prices that management/cashiers control
  const ITEM_PRESETS = [
    { name: "علبة كولا / بيبسي مبردة", price: 5 },
    { name: "شراء قهوة إسبريسو / قهوة ساخنة", price: 4 },
    { name: "فنجان شاي ممتاز / شاي أعشاب", price: 2 },
    { name: "ساندويش توست جبن / وجبة خفيفة", price: 10 },
    { name: "كأس عصير طبيعي فريش", price: 8 },
    { name: "سحب سلفة نقدية كاش / Cash Withdrawal", price: 20 },
    { name: "سحب سلفة مالية مخصصة كبيرة / Advanced Loan", price: 50 },
  ];

  const handleSelectPreset = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const name = e.target.value;
    setSelectedPresetItem(name);
    const preset = ITEM_PRESETS.find(p => p.name === name);
    if (preset) {
      setPresetPrice(preset.price.toString());
    }
  };

  const handleAddDebtLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmpId) {
      alert("الرجاء اختيار الموظف المستفيد أولاً.");
      return;
    }
    const finalAmount = parseFloat(useCustomReason ? debtAmount : presetPrice) || 0;
    const finalReason = useCustomReason ? customReason.trim() : selectedPresetItem;

    if (finalAmount <= 0 || !finalReason) {
      alert("الرجاء إدخال تفاصيل حركة صحيحة وقيمة نقدية.");
      return;
    }

    const employeeObj = employees.find(emp => emp.id === selectedEmpId);
    if (!employeeObj) return;

    const newDebt: EmployeeDebt = {
      id: `emp-debt-${Date.now()}`,
      employeeId: selectedEmpId,
      employeeName: employeeObj.name,
      amount: finalAmount,
      reason: finalReason,
      timestamp: new Date().toISOString(),
      byEmployee: currentEmployee.name,
      status: "unpaid"
    };

    onAddEmployeeDebt(newDebt);
    setDebtAmount("");
    setCustomReason("");
    setSuccessMsg(`تم تسجيل دين/سحوبات بقيمة ${finalAmount} ₪ على الموظف ${employeeObj.name} بنجاح.`);
    setTimeout(() => setSuccessMsg(""), 3500);
  };

  const handleSettleAllForEmployee = (empId: string, empName: string) => {
    if (!window.confirm(`هل تريد تسوية وإبراء ذمة كافة ديون وسحوبات الموظف ${empName} وتصفير حسابه؟`)) {
      return;
    }

    const outstanding = employeeDebts.filter(d => d.employeeId === empId && d.status === 'unpaid');
    outstanding.forEach(d => {
      const updated: EmployeeDebt = {
        ...d,
        status: 'paid',
        settledAt: new Date().toISOString()
      };
      onAddEmployeeDebt(updated);
    });

    setSuccessMsg(`تم تسوية كافة ديون وسحوبات الموظف ${empName} المالية بالكامل.`);
    setTimeout(() => setSuccessMsg(""), 3500);
  };

  // Group debts by employee (excluding Developer/SuperAdmin)
  const employeeSummaries = employees.filter(emp => emp.role !== UserRole.SUPER_ADMIN).map(emp => {
    const unpaidList = employeeDebts.filter(d => d.employeeId === emp.id && d.status === 'unpaid');
    const totalUnpaid = unpaidList.reduce((sum, d) => sum + d.amount, 0);
    return {
      id: emp.id,
      name: emp.name,
      role: emp.role,
      debtsCount: unpaidList.length,
      totalDebt: totalUnpaid
    };
  }).filter(sum => sum.totalDebt > 0);

  const overallTotalEmployeeDebt = employeeSummaries.reduce((sum, s) => sum + s.totalDebt, 0);

  return (
    <div className="bg-[#1b1424] p-6 rounded-3xl border border-purple-950 text-right text-purple-100 space-y-6 shadow-lg">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-center justify-between pb-4 border-b border-purple-950 gap-4">
        <div className="flex items-center gap-2">
          <NotebookTabs className="text-purple-400" size={18} />
          <h3 className="font-sans font-bold text-base text-white">إدارية ديون وسحوبات الموظفين (سلفيات ومشروبات كاشير)</h3>
        </div>
        
        <span className="text-xs bg-rose-950/80 border border-thin border-rose-800 text-rose-300 font-bold px-3 py-1 rounded-full">
          إجمالي الديون المستحقة على الموظفين الفعليين: {overallTotalEmployeeDebt} ₪
        </span>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-900/50 rounded-xl text-center text-xs text-emerald-300 font-bold">
          {successMsg}
        </div>
      )}

      {/* Grid of form & lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Col 1: Record Form controlled by management/cashiers */}
        <div className="bg-[#120a1c] p-5 rounded-2xl border border-purple-955/60 space-y-4">
          <h4 className="font-sans font-bold text-sm text-white flex items-center justify-end gap-1.5 border-b border-purple-950 pb-2">
            <span>تسجيل سحوبات / مشروبات / سلفة موظف</span>
            <PlusCircle size={15} className="text-emerald-400" />
          </h4>

          <form onSubmit={handleAddDebtLog} className="space-y-4">
            {/* Beneficiary selection */}
            <div>
              <label className="text-xs text-purple-300 block mb-1">اختر الموظف المستفيد:</label>
              <select
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="w-full px-3 py-2 bg-[#1b1229] border border-purple-900 focus:border-purple-500 rounded-xl text-xs text-purple-100 text-right focus:outline-none"
              >
                <option value="">-- اختر من موظفي المقهى --</option>
                {employees.filter(emp => emp.role !== UserRole.SUPER_ADMIN).map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({String(emp.role)})
                  </option>
                ))}
              </select>
            </div>

            {/* Toggle pricing mode */}
            <div className="flex bg-[#1b1229] p-1 rounded-lg border border-purple-900/30 text-center text-[10px] gap-1 font-bold">
              <button
                type="button"
                onClick={() => setUseCustomReason(false)}
                className={`flex-1 py-1 rounded-md ${!useCustomReason ? 'bg-purple-800 text-white' : 'text-purple-400'}`}
              >
                اختيار منتج / سلفة معيارية
              </button>
              <button
                type="button"
                onClick={() => setUseCustomReason(true)}
                className={`flex-1 py-1 rounded-md ${useCustomReason ? 'bg-purple-800 text-white' : 'text-purple-400'}`}
              >
                بيان وقيمة يدوية حرة
              </button>
            </div>

            {/* Preset item controls */}
            {!useCustomReason ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-purple-300 block mb-1">المنتج / السلفة والتحكم بالأسعار:</label>
                  <select
                    value={selectedPresetItem}
                    onChange={handleSelectPreset}
                    className="w-full px-3 py-2 bg-[#1b1229] border border-purple-900 focus:border-purple-500 rounded-xl text-xs text-purple-100 text-right focus:outline-none"
                  >
                    {ITEM_PRESETS.map(p => (
                      <option key={p.name} value={p.name}>
                        {p.name} ({p.price} ₪)
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="text-xs text-purple-300 block mb-1">السـعر المحتسب على الموظف (يمكن تعديله):</label>
                  <div className="flex items-center gap-1.5 focus-within:ring-1 focus-within:ring-purple-500 rounded-xl bg-[#1b1229] border border-purple-900 p-1">
                    <span className="text-xs font-mono font-bold text-purple-400 px-2">₪</span>
                    <input
                      type="number"
                      value={presetPrice}
                      onChange={(e) => setPresetPrice(e.target.value)}
                      className="flex-grow bg-transparent text-left font-mono font-bold text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Manual inputs custom reason */
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-purple-300 block mb-1">التفصيل والبيان يدوياً:</label>
                  <input
                    type="text"
                    placeholder="مثال: علبة دخان، غذاء خارجي، سلفة كاش طارئة"
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    className="w-full px-3 py-2 bg-[#1b1229] border border-purple-900 focus:border-purple-500 rounded-xl text-xs text-purple-100 text-right focus:outline-none"
                  />
                </div>
                
                <div>
                  <label className="text-xs text-purple-300 block mb-1">المبلغ المطلوب تقييده:</label>
                  <div className="flex items-center gap-1.5 focus-within:ring-1 focus-within:ring-purple-500 rounded-xl bg-[#1b1229] border border-purple-900 p-1">
                    <span className="text-xs font-mono font-bold text-purple-400 px-2">₪</span>
                    <input
                      type="number"
                      placeholder="امثلة: 15 / 100"
                      value={debtAmount}
                      onChange={(e) => setDebtAmount(e.target.value)}
                      className="flex-grow bg-transparent text-left font-mono font-bold text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-purple-750 hover:bg-purple-650 text-white font-sans font-bold text-xs rounded-xl shadow transition"
            >
              تسجيل وتوريد دين الموظف
            </button>
          </form>
        </div>

        {/* Col 2: Aggregated summary table grouped by active staff debts */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#120a1c] p-5 rounded-2xl border border-purple-955/65 space-y-3.5">
            <h4 className="font-sans font-bold text-sm text-white flex items-center justify-end gap-1 pb-2 border-b border-purple-950">
              <span>ملخص الذمم والديون بحساب كل موظف</span>
              <User size={15} className="text-purple-400" />
            </h4>

            {employeeSummaries.length === 0 ? (
              <div className="text-center py-8 text-xs text-purple-400/50">
                لا توجد ديون مسجلة على العاملين بالمقهى حالياً. جميع الذمم مصفّرة ومسدّدة.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right border-collapse">
                  <thead>
                    <tr className="border-b border-purple-950 text-purple-300 text-[11px] font-bold">
                      <th className="py-2.5">الموظف</th>
                      <th className="py-2.5 text-center">عدد القيود</th>
                      <th className="py-2.5 text-left">مجموع الذمة</th>
                      <th className="py-2.5 text-left">إجراء وإبراء ذمة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employeeSummaries.map(sum => (
                      <tr key={sum.id} className="border-b border-purple-950/40 hover:bg-purple-950/20">
                        <td className="py-3 font-semibold text-white">
                          <div>{sum.name}</div>
                          <span className="text-[10px] text-purple-400">{String(sum.role)}</span>
                        </td>
                        <td className="py-3 text-center font-mono font-bold text-purple-300">{sum.debtsCount} قيد معلق</td>
                        <td className="py-3 text-left font-mono font-black text-rose-400 text-sm">{sum.totalDebt} ₪</td>
                        <td className="py-3 text-left">
                          <button
                            onClick={() => handleSettleAllForEmployee(sum.id, sum.name)}
                            className="px-3 py-1 bg-emerald-650 hover:bg-emerald-500 text-white font-sans font-bold text-[10px] rounded-lg shadow-sm transition"
                          >
                            إبراء ذمة وسداد (Clear)
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Sub-section: Complete dynamic log items list */}
          <div className="bg-[#120a1c] p-5 rounded-2xl border border-purple-955/65 space-y-3.5">
            <h4 className="font-sans font-bold text-sm text-white flex items-center justify-end gap-1 pb-2 border-b border-purple-950">
              <span>كشف حركة تفصيلي ذمم وسحوبات الموظفين</span>
              <NotebookTabs size={15} className="text-purple-400" />
            </h4>

            {employeeDebts.length === 0 ? (
              <div className="text-center py-6 text-xs text-purple-400/50">
                لا توجد حركات تفصيلية مسجلة.
              </div>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {employeeDebts.slice().reverse().map(d => (
                  <div 
                    key={d.id} 
                    className={`p-3 rounded-xl border flex justify-between items-center text-xs ${
                      d.status === 'paid' 
                        ? 'bg-[#152e22]/30 border-emerald-950/40 text-emerald-300' 
                        : 'bg-[#29111c]/30 border-rose-950/40 text-purple-100'
                    }`}
                  >
                    <div className="text-left">
                      <span className={`font-mono font-black text-sm block ${d.status === 'paid' ? 'text-emerald-400 line-through' : 'text-rose-400'}`}>
                        {d.amount} ₪
                      </span>
                      {d.status === 'paid' ? (
                        <span className="text-[9px] bg-emerald-950 text-emerald-450 px-1.5 py-0.5 rounded-full">تم السداد والتسوية</span>
                      ) : (
                        <span className="text-[9px] bg-rose-950 text-rose-400 px-1.5 py-0.5 rounded-full">ذمة معلقة</span>
                      )}
                    </div>

                    <div className="text-right flex-1 px-4">
                      <div className="font-bold text-white">الموظف: {d.employeeName}</div>
                      <div className="text-[10px] text-purple-400 mt-0.5">
                        السبب: {d.reason} | المسجل: {d.byEmployee}
                      </div>
                      <div className="text-[9px] text-purple-400/60 mt-0.5 font-mono">
                        {new Date(d.timestamp).toLocaleString('ar-EG')}
                      </div>
                    </div>

                    {isAdminOrSuper && (
                      <button
                        onClick={() => {
                          onDeleteEmployeeDebt(d.id);
                        }}
                        className="p-1.5 bg-[#0f0714] text-rose-400 hover:text-rose-350 rounded-lg hover:bg-rose-950/40 transition"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
