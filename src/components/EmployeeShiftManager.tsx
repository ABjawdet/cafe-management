import React, { useState, useEffect } from 'react';
import { 
  Clock, Play, Square, Users, Calendar, History, ShieldAlert, Edit2, Check, X, AlertCircle 
} from 'lucide-react';
import { Employee, EmployeeShift, UserRole } from '../types';

interface EmployeeShiftManagerProps {
  employees: Employee[];
  shifts: EmployeeShift[];
  currentEmployee: Employee;
  onAddShift: (shift: EmployeeShift) => void;
  onDeleteShift: (id: string) => void;
}

export const EmployeeShiftManager: React.FC<EmployeeShiftManagerProps> = ({
  employees,
  shifts,
  currentEmployee,
  onAddShift,
  onDeleteShift,
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [customInTime, setCustomInTime] = useState("");
  const [activeTab, setActiveTab] = useState<'roster' | 'logs'>('roster');
  
  // Super Admin edit states
  const [editingShiftId, setEditingShiftId] = useState<string | null>(null);
  const [editHoursValue, setEditHoursValue] = useState("");
  const [editInValue, setEditInValue] = useState("");
  const [editOutValue, setEditOutValue] = useState("");

  const isSuperAdmin = currentEmployee.role === UserRole.SUPER_ADMIN;

  // Track live timers for running shifts
  const [ticks, setTicks] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setTicks(Date.now()), 10000); // refresh every 10s
    return () => clearInterval(timer);
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  // Helper to get present/absent status of each employee today
  const getEmployeeTodayShift = (empId: string) => {
    return shifts.find(s => s.employeeId === empId && s.date === todayStr);
  };

  const handleClockIn = (empId: string, customIn?: string) => {
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;

    const existingToday = getEmployeeTodayShift(empId);
    if (existingToday) {
      alert("هذا الموظف لديه شفت حضور مسجل لليوم بالفعل.");
      return;
    }

    let checkInDate = new Date();
    if (customIn) {
      // Parse custom hour (e.g., 08:00) on today
      const [h, m] = customIn.split(':').map(Number);
      checkInDate.setHours(h, m, 0, 0);
    }

    const newShift: EmployeeShift = {
      id: `shift-${empId}-${Date.now()}`,
      employeeId: empId,
      employeeName: emp.name,
      date: todayStr,
      clockIn: checkInDate.toISOString(),
      clockOut: null,
      totalHours: 0,
      status: "present"
    };

    onAddShift(newShift);
    setSelectedEmpId("");
    setCustomInTime("");
  };

  const handleClockOut = (shift: EmployeeShift) => {
    const outTime = new Date();
    const inTime = new Date(shift.clockIn);
    
    // Total hours calculated mathematically
    const elapsedMs = outTime.getTime() - inTime.getTime();
    const decimalHours = Math.max(0.1, Math.round((elapsedMs / (1000 * 60 * 60)) * 100) / 100);

    const updated: EmployeeShift = {
      ...shift,
      clockOut: outTime.toISOString(),
      totalHours: decimalHours
    };

    onAddShift(updated);
  };

  const handleMarkAbsent = (empId: string) => {
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;

    const existingToday = getEmployeeTodayShift(empId);
    if (existingToday) return;

    const newShift: EmployeeShift = {
      id: `shift-absent-${empId}-${Date.now()}`,
      employeeId: empId,
      employeeName: emp.name,
      date: todayStr,
      clockIn: new Date().toISOString(),
      clockOut: new Date().toISOString(),
      totalHours: 0,
      status: "absent"
    };

    onAddShift(newShift);
  };

  const handleSaveSuperEdit = (shift: EmployeeShift) => {
    const parsedHours = parseFloat(editHoursValue);
    if (isNaN(parsedHours) || parsedHours < 0) {
      alert("الرجاء إدخال عدد ساعات صحيح.");
      return;
    }

    const updated: EmployeeShift = {
      ...shift,
      clockIn: editInValue ? new Date(editInValue).toISOString() : shift.clockIn,
      clockOut: editOutValue ? new Date(editOutValue).toISOString() : shift.clockOut,
      totalHours: parsedHours,
      manuallyEdited: true
    };

    onAddShift(updated);
    setEditingShiftId(null);
  };

  // Compute live duration formatted string
  const getLiveDuration = (clockInISO: string) => {
    const start = new Date(clockInISO).getTime();
    const elapsedMs = ticks - start;
    if (elapsedMs < 0) return "0 دقيقة";
    
    const minutes = Math.floor(elapsedMs / (1000 * 60));
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    
    if (h === 0) return `${m} دقيقة`;
    return `${h} ساعة و ${m} دقيقة`;
  };

  return (
    <div className="bg-[#1b1424] p-6 rounded-3xl border border-purple-950 text-right text-purple-100 space-y-6 shadow-lg">
      
      {/* Header sections */}
      <div className="flex flex-col sm:flex-row items-center justify-between pb-4 border-b border-purple-950 gap-4">
        <div className="flex bg-[#120a1c] p-1 rounded-xl border border-purple-950 text-xs font-bold gap-1">
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-1.5 rounded-lg flex items-center gap-1 ${activeTab === 'logs' ? 'bg-purple-800 text-white' : 'text-purple-400'}`}
          >
            <History size={13} />
            <span>سِـجل الدوام والارشـيف</span>
          </button>
          
          <button
            onClick={() => setActiveTab('roster')}
            className={`px-4 py-1.5 rounded-lg flex items-center gap-1 ${activeTab === 'roster' ? 'bg-purple-800 text-white' : 'text-purple-400'}`}
          >
            <Users size={13} />
            <span>حضور وانصراف يومي مباشر</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="text-purple-400" size={18} />
          <h3 className="font-sans font-bold text-base text-white">إدارة الحضور والانصراف وساعات عمل الموظفين</h3>
        </div>
      </div>

      {activeTab === 'roster' ? (
        <div className="space-y-6">
          {/* Quick Manual Login attendance controller */}
          <div className="bg-[#120a1c] p-4 rounded-2xl border border-purple-955/65 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2.5 items-center w-full md:w-auto">
              {/* Preset arrival clocks */}
              <button
                onClick={() => handleClockIn(selectedEmpId, "08:00")}
                disabled={!selectedEmpId}
                className="px-3.5 py-1.5 bg-purple-950 hover:bg-purple-850 text-purple-200 text-[11px] rounded-lg border border-purple-900/40 disabled:opacity-50"
              >
                حضور معيارى الـ 8:00 صباحاً 🕒
              </button>
              
              <button
                onClick={() => handleClockIn(selectedEmpId)}
                disabled={!selectedEmpId}
                className="px-3.5 py-1.5 bg-emerald-650 hover:bg-emerald-500 text-white text-[11px] font-sans font-bold rounded-lg disabled:opacity-50"
              >
                حضور بالـوقت الجاري الآن 🟢
              </button>
            </div>

            <div className="flex items-center gap-3.5 w-full md:w-auto justify-end">
              <select
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="px-3 py-1.5 bg-[#1b1229] border border-purple-900 focus:border-purple-500 rounded-xl text-xs text-purple-100 text-right focus:outline-none w-56"
              >
                <option value="">-- اختر موظف لتسجيل حضوره --</option>
                {employees.filter(emp => emp.role !== UserRole.SUPER_ADMIN).map(emp => {
                  const todayShift = getEmployeeTodayShift(emp.id);
                  return (
                    <option key={emp.id} value={emp.id} disabled={!!todayShift}>
                      {emp.name} {todayShift ? "(مسجل اليوم)" : ""}
                    </option>
                  );
                })}
              </select>
              <span className="text-xs text-purple-300 font-bold font-sans">تسجيل حضور سريع:</span>
            </div>
          </div>

          {/* Present employee grid cards */}
          <div className="space-y-3.5">
            <h4 className="font-sans font-bold text-xs text-purple-300">قائمة حضور الوردية لليوم ({todayStr}):</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {employees.filter(emp => emp.role !== UserRole.SUPER_ADMIN).map(emp => {
                const shift = getEmployeeTodayShift(emp.id);

                return (
                  <div key={emp.id} className="bg-[#120a1c] p-5 rounded-2xl border border-purple-950 flex flex-col justify-between space-y-3.5">
                    <div className="flex justify-between items-start">
                      <div>
                        {shift ? (
                          shift.status === 'absent' ? (
                            <span className="px-2 py-0.5 bg-rose-950 text-rose-400 border border-rose-900/40 text-[9px] font-bold rounded-full">
                              غائب مسبقاً 🔴
                            </span>
                          ) : shift.clockOut ? (
                            <span className="px-2 py-0.5 bg-[#14232d] text-sky-400 border border-sky-900/40 text-[9px] font-bold rounded-full">
                              أنهى الشـفت {shift.totalHours} ساعة 🏁
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-900/40 text-[9px] font-bold rounded-full animate-pulse">
                              على رأس عمله 🟢 Present
                            </span>
                          )
                        ) : (
                          <span className="px-2 py-0.5 bg-[#201c24] text-purple-400 border border-purple-900/30 text-[9px] font-bold rounded-full">
                            خارج الدوام / Off-Duty ⚪
                          </span>
                        )}
                      </div>

                      <div className="text-right">
                        <h4 className="font-bold text-sm text-white leading-none">{emp.name}</h4>
                        <span className="text-[10px] text-purple-400 block mt-1">{String(emp.role)}</span>
                      </div>
                    </div>

                    {/* Timer visualization */}
                    {shift && shift.status === 'present' && !shift.clockOut && (
                      <div className="p-2.5 bg-emerald-950/20 border border-emerald-950 rounded-xl flex justify-between items-center text-xs font-mono">
                        <span className="text-emerald-400 font-bold">{getLiveDuration(shift.clockIn)}</span>
                        <span className="text-purple-400">زمن الدوام حتى الآن:</span>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex gap-2 pt-2 border-t border-purple-950">
                      {!shift ? (
                        <>
                          <button
                            onClick={() => handleMarkAbsent(emp.id)}
                            className="flex-1 py-1.5 bg-rose-950 text-rose-450 hover:bg-rose-900 rounded-lg text-[10px] font-bold border border-rose-900/30 transition"
                          >
                            غـياب اليوم
                          </button>
                          
                          <button
                            onClick={() => handleClockIn(emp.id)}
                            className="flex-1 py-1.5 bg-emerald-650 hover:bg-emerald-555 text-white rounded-lg text-[10px] font-sans font-bold transition flex items-center justify-center gap-1"
                          >
                            <Play size={10} />
                            <span>حـضـور الان</span>
                          </button>
                        </>
                      ) : shift.status === 'present' && !shift.clockOut ? (
                        <button
                          onClick={() => handleClockOut(shift)}
                          className="w-full py-1.5 bg-rose-650 hover:bg-rose-600 text-white rounded-lg text-[10px] font-sans font-bold transition flex items-center justify-center gap-1 border border-rose-500/30 shadow-sm"
                        >
                          <Square size={10} />
                          <span>تثبيت انصراف وإنهاء الوردية / Exit Timer</span>
                        </button>
                      ) : (
                        <div className="text-center w-full text-[10px] text-purple-400/60 py-1">
                          {shift.status === 'absent' ? "تم تسجيل غياب لليوم وبصمة غياب" : `سجل اليوم: ${shift.totalHours} ساعة`}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Render historical shifts archive list */
        <div className="space-y-4">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-purple-400">إجمالي الحضور والغياب المؤرشف: {shifts.length} قيود دورية</span>
            <span className="text-xs font-bold text-white">سجلات التسوية الزمنية للموظفين</span>
          </div>

          <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
            {shifts.length === 0 ? (
              <div className="text-center py-12 text-xs text-purple-400/50">
                لا توجد سجلات حضور معتمدة مسبقاً في الأرشيف المالي.
              </div>
            ) : (
              shifts.slice().reverse().map(s => {
                const isEditing = editingShiftId === s.id;

                return (
                  <div key={s.id} className="p-4 bg-[#120a1c] border border-purple-950 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4 text-xs">
                    {/* Actions and inputs for super admin */}
                    <div className="text-left w-full sm:w-auto flex items-center gap-2">
                      {isEditing ? (
                        <div className="flex flex-col sm:flex-row gap-2.5 bg-purple-950/40 p-3 rounded-xl border border-purple-900/60">
                          <div>
                            <label className="text-[10px] text-purple-300 block mb-1">إجمالي الساعات (ساعة):</label>
                            <input
                              type="number"
                              step="0.1"
                              value={editHoursValue}
                              onChange={(e) => setEditHoursValue(e.target.value)}
                              className="px-2 py-1 bg-[#150f1e] border border-purple-850 rounded text-center w-20 text-white font-mono"
                            />
                          </div>
                          
                          <div className="flex items-end gap-1.5 pt-2 sm:pt-0">
                            <button
                              onClick={() => handleSaveSuperEdit(s)}
                              className="p-1 px-2 bg-emerald-650 hover:bg-emerald-500 rounded text-[10px] text-white font-bold flex items-center gap-0.5"
                            >
                              <Check size={11} />
                              <span>حفظ</span>
                            </button>
                            
                            <button
                              onClick={() => setEditingShiftId(null)}
                              className="p-1 px-2 bg-stone-700 hover:bg-stone-600 rounded text-[10px] text-stone-250 flex items-center gap-0.5"
                            >
                              <X size={11} />
                              <span>إلغاء</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {isSuperAdmin && (
                            <button
                              onClick={() => {
                                setEditingShiftId(s.id);
                                setEditHoursValue(s.totalHours.toString());
                                setEditInValue(s.clockIn);
                                setEditOutValue(s.clockOut || "");
                              }}
                              className="px-2 py-1 bg-[#261f36] hover:bg-purple-850 text-purple-300 rounded-lg flex items-center gap-1 transition"
                            >
                              <Edit2 size={11} />
                              <span>تعديل الساعات (SuperAdmin Override)</span>
                            </button>
                          )}
                          
                          <button
                            onClick={() => {
                              if (window.confirm("هل بالتأكيد تريد حذف بطاقة الشفت هذه نهائياً؟")) {
                                onDeleteShift(s.id);
                              }
                            }}
                            className="p-1 text-rose-455 hover:bg-rose-950/20 rounded"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Left stats summary details */}
                    <div className="text-right flex-1 px-2">
                      <div className="flex items-center gap-2 justify-end">
                        {s.status === 'absent' ? (
                          <span className="text-[10px] bg-rose-950 text-rose-400 px-2 py-0.5 rounded-full border border-rose-900/30">غُيِّب غياب بصمة</span>
                        ) : (
                          <span className="text-[10px] bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-900/30">
                            حضور {s.totalHours} ساعة عمل
                          </span>
                        )}
                        {s.manuallyEdited && (
                          <span className="text-[9px] text-[#ffcc00] bg-yellow-950 px-1.5 py-0.5 rounded-md border border-yellow-900/35">تم التعديل إدارياً ✏️</span>
                        )}
                        <h4 className="font-bold text-sm text-white">الموظف: {s.employeeName}</h4>
                      </div>

                      <div className="text-[10px] text-purple-400 mt-1 block">
                        تاريخ اليوم المالي: {s.date} | حضور: {new Date(s.clockIn).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                        {s.clockOut && ` | انصراف: ${new Date(s.clockOut).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

    </div>
  );
};
