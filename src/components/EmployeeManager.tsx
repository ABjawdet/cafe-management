import React, { useState, useEffect } from 'react';
import { User, Key, ShieldCheck, AlertOctagon, Trash2, UserPlus, CheckCircle, Edit3, X, Check, Settings2, PlusCircle } from 'lucide-react';
import { Employee, UserRole } from '../types';
import { getCustomJobs, saveCustomJob, deleteCustomJob } from '../lib/clientDb';

interface EmployeeManagerProps {
  employees: Employee[];
  onAddEmployee: (emp: Employee) => void;
  onDeleteEmployee: (id: string) => void;
  currentEmployee: Employee;
}

export const EmployeeManager: React.FC<EmployeeManagerProps> = ({
  employees,
  onAddEmployee,
  onDeleteEmployee,
  currentEmployee,
}) => {
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [role, setRole] = useState<UserRole | string>(UserRole.WAITER);
  const [errorMSG, setErrorMSG] = useState("");
  const [successMSG, setSuccessMSG] = useState("");

  // Custom roles lists
  const [customJobs, setCustomJobs] = useState<string[]>([]);
  const [newJobInput, setNewJobInput] = useState("");
  const [showAddJobInline, setShowAddJobInline] = useState(false);
  const [showManageJobsSection, setShowManageJobsSection] = useState(false);

  useEffect(() => {
    getCustomJobs().then(jobs => setCustomJobs(jobs));
  }, []);

  // States for inline pin edit
  const [editingPinEmployeeId, setEditingPinEmployeeId] = useState<string | null>(null);
  const [newPinValue, setNewPinValue] = useState("");

  const isSuperAdminValue = currentEmployee.role === UserRole.SUPER_ADMIN || 
                            currentEmployee.role === UserRole.ADMIN;

  const handleAddNewJobType = async () => {
    if (!newJobInput.trim()) return;
    await saveCustomJob(newJobInput.trim());
    setCustomJobs([...customJobs, newJobInput.trim()]);
    setRole(newJobInput.trim());
    setNewJobInput("");
    setShowAddJobInline(false);
    setSuccessMSG(`تمت إضافة وظيفة "${newJobInput.trim()}" بنجاح.`);
    setTimeout(() => setSuccessMSG(""), 3005);
  };

  const handleDeleteJobType = async (job: string) => {
    await deleteCustomJob(job);
    setCustomJobs(customJobs.filter(j => j !== job));
    if (role === job) {
      setRole(UserRole.WAITER);
    }
    setSuccessMSG(`تم حذف المسمى "${job}" بنجاح.`);
    setTimeout(() => setSuccessMSG(""), 3005);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !name.trim() || !pin.trim()) {
      setErrorMSG("الرجاء تعبئة جميع معلومات الموظف الجديدة.");
      return;
    }
    if (pin.length < 4) {
      setErrorMSG("كلمة السر أو PIN يجب أن تتكون من 4 أرقام على الأقل للسلامة.");
      return;
    }
    
    // Check if user already exists
    const exists = employees.some(emp => emp.username.toLowerCase() === username.trim().toLowerCase());
    if (exists) {
      setErrorMSG("اسم حساب هذا المستخدم مستعمل بالفعل.");
      return;
    }

    const newEmp: Employee = {
      id: `emp-${Date.now()}`,
      username: username.trim().toLowerCase(),
      pin: pin.trim(),
      role: role,
      name: name.trim(),
      status: "active",
      createdAt: new Date().toISOString()
    };

    onAddEmployee(newEmp);
    setUsername("");
    setName("");
    setPin("");
    setErrorMSG("");
    setSuccessMSG("تم إنشاء وحفظ بطاقة حساب الموظف للخدمة.");
    setTimeout(() => setSuccessMSG(""), 4000);
  };

  const handleToggleStatus = (emp: Employee) => {
    // Cannot block ourselves
    if (emp.id === currentEmployee.id) return;
    
    const updated: Employee = {
      ...emp,
      status: emp.status === 'active' ? 'blocked' : 'active'
    };
    onAddEmployee(updated);
  };

  const handleSavePin = (emp: Employee) => {
    if (newPinValue.trim().length < 4) {
      setErrorMSG("رمز الـ PIN يجب أن يكون من 4 أرقام على الأقل.");
      return;
    }

    const updated: Employee = {
      ...emp,
      pin: newPinValue.trim()
    };

    onAddEmployee(updated);
    setEditingPinEmployeeId(null);
    setNewPinValue("");
    setErrorMSG("");
    setSuccessMSG(`تم تحديث الرمز السري (PIN) للموظف ${emp.name} بنجاح.`);
    setTimeout(() => setSuccessMSG(""), 4000);
  };

  const mapRoleToArabic = (r: UserRole | string) => {
    switch (r) {
      case UserRole.SUPER_ADMIN: return "المطور / الأدمن العام (SuperAdmin)";
      case UserRole.ADMIN: return "مدير إدارة المقهى (Admin)";
      case UserRole.CASHIER: return "صراف الخزينة (Cashier)";
      case UserRole.WAITER: return "صالة وخدمة (Waiter)";
      case UserRole.KITCHEN: return "مطبخ وبار (Kitchen Bar)";
      default: return String(r);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-right font-sans">
      
      {/* Column 1: Add new Employee */}
      <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg h-fit text-emerald-100">
        <h3 className="font-bold text-base text-white pb-3 border-b border-emerald-900/40 mb-4 flex items-center justify-end gap-2">
          <span>إنشاء حساب موظف جديد</span>
          <UserPlus size={18} className="text-emerald-400" />
        </h3>

        {!isSuperAdminValue ? (
          <div className="text-center py-8 text-emerald-500/60 text-xs flex flex-col items-center justify-center gap-2">
            <AlertOctagon size={24} className="text-emerald-500/40" />
            <span>عذراً، صلاحيات إضافة الموظفين وصلاحيات العمل مقفلة للمشرفين والمدراء الإداريين فقط.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-emerald-400 block mb-1">الاسم الكامل للموظف:</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: صالح جودت"
                className="px-3.5 py-2.5 bg-[#1b2d25] border border-emerald-800/60 focus:border-emerald-400 rounded-xl text-xs w-full text-right text-emerald-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-emerald-400 block mb-1">اسم مستخدم الحساب للهوية (Username):</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="مثال: saleh_waiter"
                className="px-3.5 py-2.5 bg-[#1b2d25] border border-emerald-800/60 focus:border-emerald-400 rounded-xl text-xs w-full text-left font-mono text-emerald-100 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <button
                  type="button"
                  onClick={() => setShowManageJobsSection(!showManageJobsSection)}
                  className="text-[10px] text-teal-400 hover:underline flex items-center gap-1"
                >
                  <Settings2 size={11} />
                  <span>إدارة المسميات المخصصة</span>
                </button>
                <label className="text-xs font-bold text-emerald-400 block">الرتبة والوظيفة (Role):</label>
              </div>
              
              <select
                value={role}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "ADD_NEW_CUSTOM_ROLE") {
                    setShowAddJobInline(true);
                  } else {
                    setRole(val);
                    setShowAddJobInline(false);
                  }
                }}
                className="px-3 py-2.5 bg-[#1b2d25] border border-emerald-800/60 focus:border-emerald-400 rounded-xl text-xs w-full text-right text-emerald-100 focus:outline-none"
              >
                <optgroup label="الوظائف القياسية للنظام">
                  <option value={UserRole.WAITER}>قرصون / Waiter</option>
                  <option value={UserRole.CASHIER}>محاسب / Cashier</option>
                  <option value={UserRole.KITCHEN}>المطبخ والبار / Bar Kitchen</option>
                  <option value={UserRole.ADMIN}>إدارة كافيتيريا / Admin</option>
                  <option value={UserRole.SUPER_ADMIN}>مطور المقهى / SuperAdmin</option>
                </optgroup>
                
                {customJobs.length > 0 && (
                  <optgroup label="وظائف مضافة مخصصة">
                    {customJobs.map(jb => (
                      <option key={jb} value={jb}>{jb}</option>
                    ))}
                  </optgroup>
                )}
                
                <option value="ADD_NEW_CUSTOM_ROLE" className="text-emerald-400 font-bold">➕ إضافة مسمى وظيفي جديد...</option>
              </select>

              {/* Add job inline input form */}
              {showAddJobInline && (
                <div className="mt-2.5 p-3.5 bg-[#12221b] border border-teal-900 rounded-2xl space-y-2 flex flex-col">
                  <span className="text-[10px] text-teal-300 font-bold block">إضافة مسمى وظيفي جديد تماماً للوردية:</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleAddNewJobType}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 rounded-xl text-white text-xs font-bold"
                    >
                      إضافة
                    </button>
                    <input
                      type="text"
                      value={newJobInput}
                      onChange={(e) => setNewJobInput(e.target.value)}
                      placeholder="مثال: عامل أرجيلة / حارس مالي"
                      className="px-3 py-1.5 bg-[#1b2d25] border border-emerald-950 rounded-xl text-xs flex-grow text-right text-emerald-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* Manage custom jobs listing panel */}
              {showManageJobsSection && (
                <div className="mt-2.5 p-3.5 bg-[#131b18] border border-teal-950 rounded-2xl space-y-2">
                  <span className="text-[10px] text-teal-400 font-bold block border-b border-teal-950 pb-1.5">حذف المسميات الوظيفية المخصصة:</span>
                  {customJobs.length === 0 ? (
                    <p className="text-[10px] text-emerald-600/50 text-center py-1">لا توجد وظائف مضافة مخصصة حالياً.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {customJobs.map(jb => (
                        <div key={jb} className="flex items-center gap-1 px-2.5 py-1 bg-emerald-950/60 border border-emerald-900 rounded-lg text-[10px] text-emerald-100">
                          <button
                            type="button"
                            onClick={() => handleDeleteJobType(jb)}
                            className="text-rose-400 hover:text-rose-350 transition"
                          >
                            <Trash2 size={10} />
                          </button>
                          <span>{jb}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-emerald-400 block mb-1">رمز الدخول السريع (PIN Code / كلمة المرور):</label>
              <input
                type="password"
                maxLength={8}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder="رمز رقمي للدخول السريع"
                className="px-3.5 py-2.5 bg-[#1b2d25] border border-emerald-800/60 focus:border-emerald-400 rounded-xl text-xs w-full text-center font-mono tracking-widest text-emerald-100 focus:outline-none"
              />
            </div>

            {errorMSG && (
              <p className="text-[10px] text-rose-300 font-bold bg-rose-950/40 p-2.5 rounded-lg border border-rose-900/30">{errorMSG}</p>
            )}

            {successMSG && (
              <p className="text-[10px] text-emerald-300 font-bold bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-900/30 flex items-center justify-center gap-1">
                <CheckCircle size={12} />
                <span>{successMSG}</span>
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-md transition-all"
            >
              تسجيل الموظف باليوميات / Add Account
            </button>
          </form>
        )}
      </div>

      {/* Column 2 & 3: Employees list */}
      <div className="lg:col-span-2 bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg text-emerald-100">
        <h3 className="font-bold text-base text-white pb-3 border-b border-emerald-900/40 mb-4 flex items-center justify-end gap-2">
          <span>سجل وبطاقات العاملين بالمقهى والصلاحيات</span>
          <User size={18} className="text-emerald-400" />
        </h3>

        <div className="space-y-3.5">
          {employees.map(emp => (
            <div 
              key={emp.id} 
              className={`p-4 rounded-2xl border flex flex-col md:flex-row justify-between items-center gap-4 transition-all ${
                emp.status === 'blocked' 
                  ? 'bg-rose-950/20 border-rose-900/50 text-rose-200' 
                  : 'bg-[#1b2d25] border-emerald-900/40 hover:border-emerald-500/30'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-center gap-3.5 order-2 md:order-1 w-full md:w-auto">
                <div className={`p-2.5 rounded-full ${emp.status === 'blocked' ? 'bg-rose-950 text-rose-500' : 'bg-emerald-950 text-emerald-400'}`}>
                  <User size={20} />
                </div>
                <div className="text-center sm:text-right">
                  <h4 className="font-bold text-sm text-white leading-none">
                    {emp.name}
                  </h4>
                  <span className="text-[10px] text-emerald-500/60 block mt-1 leading-3">
                    مستعمل: <span className="font-mono text-emerald-400">{emp.username}</span> | رمز الـ PIN: <span className="font-mono text-white tracking-widest">{isSuperAdminValue || emp.id === currentEmployee.id ? emp.pin : "****"}</span>
                  </span>

                  {/* Pin Modifier interface requested by the user */}
                  {isSuperAdminValue && (
                    <div className="mt-2 text-right">
                      {editingPinEmployeeId === emp.id ? (
                        <div className="flex items-center gap-1.5 mt-1 justify-center sm:justify-end">
                          <input
                            type="password"
                            maxLength={8}
                            value={newPinValue}
                            onChange={(e) => setNewPinValue(e.target.value.replace(/\D/g, ""))}
                            placeholder="PIN جديد"
                            className="px-2 py-1 bg-emerald-950 border border-emerald-800 focus:border-emerald-400 rounded-lg text-[11px] w-28 text-center text-white font-mono tracking-widest focus:outline-none"
                          />
                          <button
                            onClick={() => handleSavePin(emp)}
                            className="p-1.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-white ml-1"
                            title="حفظ"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            onClick={() => {
                              setEditingPinEmployeeId(null);
                              setNewPinValue("");
                            }}
                            className="p-1.5 bg-stone-700 hover:bg-stone-600 rounded-lg text-stone-300"
                            title="إلغاء"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            // Rule: Admin cannot edit Super Admin PIN, only Super Admin can edit Super Admin pin
                            if (emp.role === UserRole.SUPER_ADMIN && currentEmployee.role !== UserRole.SUPER_ADMIN) {
                              alert("عذراً، لا يمكن لأي حساب إداري تعديل كود الـ PIN الخاص بحساب المطور/الأدمن العام إلا المطور نفسه لحريز السرية والأمان.");
                              return;
                            }
                            // Also: Normal admin profiles shouldn't have other admin credentials modified unless super admin.
                            if (emp.role === UserRole.ADMIN && currentEmployee.role !== UserRole.SUPER_ADMIN && emp.id !== currentEmployee.id) {
                              alert("عذراً، لا يمكنك تعديل رمز PIN الخاص بحساب إدارة آخر إلا عبر صلاحيات الأدمن العام (SuperAdmin).");
                              return;
                            }
                            setEditingPinEmployeeId(emp.id);
                            setNewPinValue(emp.pin);
                          }}
                          className="text-[10px] text-emerald-400 hover:text-emerald-300 underline font-semibold flex items-center justify-center sm:justify-start gap-1"
                        >
                          ✏️ تعديل كود الـ PIN السريع
                        </button>
                      )}
                    </div>
                  )}

                </div>
              </div>

              <div className="flex md:flex-row items-center gap-3 w-full md:w-auto justify-end order-1 md:order-2">
                <div className="text-center md:text-right">
                  <span className="text-xs font-semibold text-emerald-300 block text-[11px] pb-1">
                    {mapRoleToArabic(emp.role)}
                  </span>
                  <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full text-center ${
                    emp.status === 'active' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40' : 'bg-rose-950 text-rose-400 border border-rose-900/40'
                  }`}>
                    {emp.status === 'active' ? 'نشط / Active' : 'محظور / Blocked'}
                  </span>
                </div>

                {isSuperAdminValue && emp.id !== currentEmployee.id && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleToggleStatus(emp)}
                      className={`text-[10px] font-bold px-3 py-1 rounded-lg border transition-all ${
                        emp.status === 'active'
                          ? 'bg-rose-950/40 border-rose-900/50 text-rose-350 hover:bg-rose-950'
                          : 'bg-emerald-950/40 border-emerald-900/50 text-emerald-300 hover:bg-emerald-950'
                      }`}
                    >
                      {emp.status === 'active' ? "حظر حساب" : "تنشيط الخدمة"}
                    </button>

                    <button
                      onClick={() => {
                        if (emp.role === UserRole.SUPER_ADMIN) {
                          alert("لا يمكن حذف حساب الأدمن المطور الرئيسي.");
                          return;
                        }
                        if (window.confirm(`هل أنت متأكد من حذف حساب الموظف ${emp.name} نهائياً؟`)) {
                          onDeleteEmployee(emp.id);
                        }
                      }}
                      className="p-1.5 bg-emerald-950 hover:bg-rose-950/60 text-emerald-500 hover:text-rose-400 rounded-lg transition-colors border border-emerald-900/30"
                      title="حذف الحساب"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
