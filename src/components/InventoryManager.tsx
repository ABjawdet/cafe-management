import React, { useState, useMemo } from 'react';
import { Package, Plus, Trash2, TrendingDown, TrendingUp, AlertTriangle, ClipboardList, X, Edit2, Search, CheckCircle } from 'lucide-react';
import { InventoryItem, InventoryMovement, UserRole } from '../types';

interface InventoryManagerProps {
  inventoryItems: InventoryItem[];
  inventoryMovements: InventoryMovement[];
  onAddItem: (item: InventoryItem) => void;
  onUpdateItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
  onAddMovement: (mov: InventoryMovement) => void;
  currentEmployee: { name: string; role: string };
}

const units = ["قطعة", "كيلو", "لتر", "كرتون", "علبة"];
const categories = ["مشروبات", "مواد غذائية", "تنظيف", "قرطاسية", "أخرى"];

const categoryColors: Record<string, string> = {
  مشروبات: "bg-cyan-950 text-cyan-300 border-cyan-800/50",
  "مواد غذائية": "bg-emerald-950 text-emerald-300 border-emerald-800/50",
  تنظيف: "bg-blue-950 text-blue-300 border-blue-800/50",
  قرطاسية: "bg-purple-950 text-purple-300 border-purple-800/50",
  أخرى: "bg-slate-800 text-slate-300 border-slate-700/50",
};

export const InventoryManager: React.FC<InventoryManagerProps> = ({
  inventoryItems,
  inventoryMovements,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onAddMovement,
  currentEmployee,
}) => {
  const isAdmin = currentEmployee.role === UserRole.ADMIN || currentEmployee.role === UserRole.SUPER_ADMIN;

  const [activeTab, setActiveTab] = useState<"items" | "movements" | "report">("items");
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [movementItem, setMovementItem] = useState<InventoryItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const emptyItemForm = (): Omit<InventoryItem, "id" | "createdAt" | "updatedAt"> => ({
    name: "",
    quantity: 0,
    unit: "قطعة",
    minQuantity: 5,
    category: "مشروبات",
    costPrice: 0,
    supplier: "",
  });

  const [itemForm, setItemForm] = useState<Omit<InventoryItem, "id" | "createdAt" | "updatedAt">>(emptyItemForm());

  const [movementType, setMovementType] = useState<"in" | "out">("in");
  const [movementQuantity, setMovementQuantity] = useState(0);
  const [movementReason, setMovementReason] = useState("");

  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const lowStockItems = useMemo(() => inventoryItems.filter(i => i.quantity < i.minQuantity), [inventoryItems]);

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return inventoryItems;
    const q = searchQuery.toLowerCase();
    return inventoryItems.filter(i => i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q) || i.supplier?.toLowerCase().includes(q));
  }, [inventoryItems, searchQuery]);

  const resetItemForm = () => {
    setItemForm(emptyItemForm());
    setFormError("");
  };

  const openAddItemModal = () => {
    setEditingItem(null);
    resetItemForm();
    setShowItemModal(true);
  };

  const openEditItemModal = (item: InventoryItem) => {
    setEditingItem(item);
    setItemForm({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      minQuantity: item.minQuantity,
      category: item.category,
      costPrice: item.costPrice,
      supplier: item.supplier || "",
    });
    setShowItemModal(true);
  };

  const openMovementModal = (item: InventoryItem) => {
    setMovementItem(item);
    setMovementType("in");
    setMovementQuantity(0);
    setMovementReason("");
    setFormError("");
    setShowMovementModal(true);
  };

  const handleSaveItem = () => {
    if (!itemForm.name.trim()) {
      setFormError("الرجاء إدخال اسم الصنف");
      return;
    }
    if (itemForm.quantity < 0) {
      setFormError("الكمية يجب أن تكون صفر أو أكثر");
      return;
    }
    if (itemForm.minQuantity < 0) {
      setFormError("الحد الأدنى يجب أن يكون صفر أو أكثر");
      return;
    }
    if (itemForm.costPrice < 0) {
      setFormError("سعر التكلفة يجب أن يكون صفر أو أكثر");
      return;
    }

    if (editingItem) {
      const updated: InventoryItem = {
        ...editingItem,
        ...itemForm,
        updatedAt: new Date().toISOString(),
      };
      onUpdateItem(updated);
      setSuccessMsg("تم تحديث الصنف بنجاح");
    } else {
      const newItem: InventoryItem = {
        id: `inv-${Date.now()}`,
        ...itemForm,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      onAddItem(newItem);
      setSuccessMsg("تمت إضافة الصنف بنجاح");
    }

    setShowItemModal(false);
    setEditingItem(null);
    resetItemForm();
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const handleConfirmDelete = (id: string) => {
    onDeleteItem(id);
    setConfirmDeleteId(null);
  };

  const handleSaveMovement = () => {
    if (!movementItem) return;
    if (movementQuantity <= 0) {
      setFormError("الكمية يجب أن تكون أكبر من صفر");
      return;
    }
    if (!movementReason.trim()) {
      setFormError("الرجاء إدخال سبب الحركة");
      return;
    }
    if (movementType === "out" && movementQuantity > movementItem.quantity) {
      setFormError("الكمية المطلوبة للصرف أكبر من المتوفر في المخزون");
      return;
    }

    const mov: InventoryMovement = {
      id: `mov-${Date.now()}-${Math.random().toString(36).substring(4)}`,
      itemId: movementItem.id,
      itemName: movementItem.name,
      type: movementType,
      quantity: movementQuantity,
      reason: movementReason.trim(),
      byEmployee: currentEmployee.name,
      timestamp: new Date().toISOString(),
      cost: movementType === "out" ? movementQuantity * movementItem.costPrice : undefined,
    };

    onAddMovement(mov);

    const newQty = movementType === "in"
      ? movementItem.quantity + movementQuantity
      : movementItem.quantity - movementQuantity;

    const updated: InventoryItem = {
      ...movementItem,
      quantity: newQty,
      updatedAt: new Date().toISOString(),
    };
    onUpdateItem(updated);

    setShowMovementModal(false);
    setMovementItem(null);
    setSuccessMsg(`تم تسجيل حركة ${movementType === "in" ? "إضافة" : "صرف"} بنجاح`);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const usageReport = useMemo(() => {
    const outMovements = inventoryMovements.filter(m => m.type === "out");
    const grouped: Record<string, { itemName: string; totalQty: number; totalCost: number; movements: InventoryMovement[] }> = {};
    for (const m of outMovements) {
      if (!grouped[m.itemId]) {
        grouped[m.itemId] = { itemName: m.itemName, totalQty: 0, totalCost: 0, movements: [] };
      }
      grouped[m.itemId].totalQty += m.quantity;
      grouped[m.itemId].totalCost += m.cost || 0;
      grouped[m.itemId].movements.push(m);
    }
    return Object.entries(grouped).map(([itemId, data]) => ({ itemId, ...data }));
  }, [inventoryMovements]);

  const totalUsageCost = useMemo(() => usageReport.reduce((s, r) => s + r.totalCost, 0), [usageReport]);

  const renderTabButtons = () => (
    <div className="flex gap-2 mb-4">
      <button
        onClick={() => setActiveTab("items")}
        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
          activeTab === "items"
            ? "bg-indigo-600 text-white border-indigo-400 shadow-[0_0_12px_rgba(79,70,229,0.35)]"
            : "bg-[#121c35]/65 text-indigo-400 border-indigo-950 hover:border-indigo-500/40"
        }`}
      >
        <Package size={14} />
        <span>المخزون</span>
      </button>
      <button
        onClick={() => setActiveTab("movements")}
        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
          activeTab === "movements"
            ? "bg-amber-600 text-white border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.35)]"
            : "bg-[#2e1d0c]/30 text-amber-400 border-amber-950 hover:border-amber-500/40"
        }`}
      >
        <ClipboardList size={14} />
        <span>حركات المخزون</span>
      </button>
      <button
        onClick={() => setActiveTab("report")}
        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
          activeTab === "report"
            ? "bg-emerald-600 text-white border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.35)]"
            : "bg-[#102d20]/30 text-emerald-400 border-emerald-950 hover:border-emerald-500/40"
        }`}
      >
        <TrendingDown size={14} />
        <span>تقرير الاستهلاك</span>
      </button>
    </div>
  );

  const renderLowStockBanner = () => {
    if (lowStockItems.length === 0) return null;
    return (
      <div className="bg-rose-950/40 border border-rose-800/50 p-3 rounded-2xl flex items-center gap-3 mb-4 text-right">
        <AlertTriangle size={20} className="text-rose-400 flex-shrink-0" />
        <div className="flex-1">
          <span className="text-xs font-bold text-rose-300">تنبيه: أصناف منخفضة المخزون</span>
          <div className="text-[11px] text-rose-200/80 mt-0.5">
            {lowStockItems.map(i => `${i.name} (${i.quantity} ${i.unit})`).join(" - ")}
          </div>
        </div>
      </div>
    );
  };

  const renderItemsTab = () => (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-indigo-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث عن صنف..."
              className="w-full pr-9 pl-3 py-2 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-right focus:outline-none focus:border-indigo-500"
            />
          </div>
          <span className="text-xs text-indigo-400">{inventoryItems.length} صنف</span>
        </div>
        {isAdmin && (
          <button
            onClick={openAddItemModal}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-md"
          >
            <Plus size={14} />
            <span>إضافة صنف</span>
          </button>
        )}
      </div>

      {inventoryItems.length === 0 ? (
        <div className="text-center py-16 text-indigo-400/60 text-sm bg-[#0b0f19] rounded-3xl border border-dashed border-indigo-950/80">
          لا توجد أصناف في المخزون
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredItems.map(item => {
            const isLow = item.quantity < item.minQuantity;
            const catColor = categoryColors[item.category] || "bg-slate-800 text-slate-300 border-slate-700/50";
            return (
              <div
                key={item.id}
                onClick={() => openMovementModal(item)}
                className="bg-[#0f172a] border border-indigo-950 rounded-2xl p-4 hover:border-indigo-700/60 transition-all cursor-pointer group relative overflow-hidden"
              >
                {isAdmin && (
                  <div className="absolute top-2 left-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button
                      onClick={(e) => { e.stopPropagation(); openEditItemModal(item); }}
                      className="p-1.5 bg-indigo-600/80 hover:bg-indigo-500 text-white rounded-lg transition-colors"
                      title="تعديل"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(item.id); }}
                      className="p-1.5 bg-rose-600/80 hover:bg-rose-500 text-white rounded-lg transition-colors"
                      title="حذف"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )}
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${catColor}`}>
                    {item.category}
                  </span>
                  {isLow && <AlertTriangle size={14} className="text-rose-400" />}
                </div>
                <h4 className="font-bold text-sm text-white mb-2">{item.name}</h4>
                <div className="flex items-baseline justify-between">
                  <div className="text-right">
                    <span className={`text-2xl font-mono font-extrabold ${isLow ? "text-rose-400" : "text-emerald-400"}`}>
                      {item.quantity}
                    </span>
                    <span className="text-xs text-indigo-300 mr-1">{item.unit}</span>
                  </div>
                  <div className="text-left">
                    {item.costPrice > 0 && (
                      <span className="text-[10px] text-indigo-400/70 block">تكلفة: {item.costPrice} ₪</span>
                    )}
                    {item.supplier && (
                      <span className="text-[9px] text-indigo-500/50 block">{item.supplier}</span>
                    )}
                  </div>
                </div>
                {isLow && (
                  <div className="mt-2 text-[10px] text-rose-400/80 font-bold flex items-center gap-1">
                    <TrendingDown size={10} />
                    <span>الحد الأدنى: {item.minQuantity} {item.unit}</span>
                  </div>
                )}
                <div className="mt-2 text-[9px] text-indigo-500/40 text-center">
                  اضغط لتسجيل حركة مخزون
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-center items-center p-4">
          <div className="bg-[#0f172a] w-full max-w-sm rounded-3xl shadow-2xl border border-indigo-950 overflow-hidden">
            <div className="p-5 text-center space-y-3">
              <AlertTriangle size={32} className="text-rose-400 mx-auto" />
              <h3 className="text-sm font-bold text-white">تأكيد حذف الصنف</h3>
              <p className="text-xs text-indigo-300/70">هل أنت متأكد من حذف هذا الصنف من المخزون؟</p>
            </div>
            <div className="p-4 bg-[#090d18] flex gap-2 border-t border-indigo-950">
              <button
                onClick={() => handleConfirmDelete(confirmDeleteId)}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition-all"
              >
                حذف
              </button>
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="py-2.5 px-5 bg-[#121c35] border border-indigo-950 rounded-xl text-indigo-300 text-xs font-semibold hover:bg-[#1a2440] transition-all"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderMovementsTab = () => (
    <div>
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-indigo-400">{inventoryMovements.length} حركة</span>
      </div>
      {inventoryMovements.length === 0 ? (
        <div className="text-center py-16 text-indigo-400/60 text-sm bg-[#0b0f19] rounded-3xl border border-dashed border-indigo-950/80">
          لا توجد حركات مخزون مسجلة
        </div>
      ) : (
        <div className="space-y-2 max-h-[60vh] overflow-y-auto no-scrollbar">
          {[...inventoryMovements].reverse().map(mov => (
            <div key={mov.id} className="bg-[#0f172a] border border-indigo-950 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-xl ${
                  mov.type === "in" ? "bg-emerald-950/60" : "bg-rose-950/60"
                }`}>
                  {mov.type === "in" ? (
                    <TrendingUp size={14} className="text-emerald-400" />
                  ) : (
                    <TrendingDown size={14} className="text-rose-400" />
                  )}
                </div>
                <div>
                  <span className="font-bold text-xs text-white">{mov.itemName}</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-xs font-mono font-extrabold ${
                      mov.type === "in" ? "text-emerald-400" : "text-rose-400"
                    }`}>
                      {mov.type === "in" ? "+" : "-"}{mov.quantity}
                    </span>
                    <span className="text-[10px] text-indigo-400/60">{mov.reason}</span>
                  </div>
                </div>
              </div>
              <div className="text-left">
                <span className="text-[9px] text-indigo-500/50 block">{mov.byEmployee}</span>
                <span className="text-[9px] text-indigo-500/40 block">{new Date(mov.timestamp).toLocaleString("ar-SA")}</span>
                {mov.cost !== undefined && mov.cost > 0 && (
                  <span className="text-[9px] text-amber-400/60 block font-mono">{mov.cost} ₪</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderReportTab = () => (
    <div>
      {usageReport.length === 0 ? (
        <div className="text-center py-16 text-indigo-400/60 text-sm bg-[#0b0f19] rounded-3xl border border-dashed border-indigo-950/80">
          لا توجد حركات استهلاك (صرف) مسجلة
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-[#0f172a] border border-indigo-950 rounded-2xl p-4 flex items-center justify-between">
            <span className="text-xs text-indigo-400">إجمالي تكلفة الاستهلاك</span>
            <span className="text-lg font-mono font-extrabold text-amber-400">{totalUsageCost.toFixed(2)} ₪</span>
          </div>
          {usageReport.map(report => (
            <div key={report.itemId} className="bg-[#0f172a] border border-indigo-950 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-bold text-amber-400">{report.totalCost.toFixed(2)} ₪</span>
                <span className="font-bold text-sm text-white">{report.itemName}</span>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown size={14} className="text-rose-400" />
                <span className="text-xs text-rose-300/80">إجمالي الكمية المستهلكة: {report.totalQty}</span>
              </div>
              <div className="space-y-1 pr-4 border-r border-indigo-950/50">
                {report.movements.map(m => (
                  <div key={m.id} className="flex items-center justify-between text-[10px] text-indigo-400/70">
                    <span>{m.reason} - {m.byEmployee}</span>
                    <span className="font-mono">-{m.quantity} {m.cost ? `(${m.cost} ₪)` : ""}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="text-right font-sans text-indigo-100">
      {successMsg && (
        <div className="mb-4 bg-emerald-950/40 border border-emerald-800/50 p-3 rounded-2xl flex items-center gap-2 text-xs text-emerald-300 font-bold">
          <CheckCircle size={14} className="text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {renderLowStockBanner()}
      {renderTabButtons()}

      {activeTab === "items" && renderItemsTab()}
      {activeTab === "movements" && renderMovementsTab()}
      {activeTab === "report" && renderReportTab()}

      {/* Add/Edit Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-center items-center p-4">
          <div className="bg-[#0b0f19] w-full max-w-md rounded-3xl shadow-2xl border border-indigo-950 flex flex-col overflow-hidden">
            <div className="bg-[#060a12] px-5 py-4 flex items-center justify-between border-b border-indigo-950">
              <button
                onClick={() => { setShowItemModal(false); setEditingItem(null); }}
                className="p-1 rounded-full hover:bg-indigo-950 text-indigo-500 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
              <h3 className="text-sm font-bold text-white">
                {editingItem ? "تعديل صنف مخزون" : "إضافة صنف جديد للمخزون"}
              </h3>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto">
              <div>
                <label className="text-xs font-bold text-indigo-300 block mb-1">اسم الصنف</label>
                <input
                  type="text"
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  placeholder="مثال: سكر ناعم"
                  className="w-full px-3.5 py-2.5 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-right focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-indigo-300 block mb-1">الكمية</label>
                  <input
                    type="number"
                    min={0}
                    value={itemForm.quantity}
                    onChange={(e) => setItemForm({ ...itemForm, quantity: Math.max(0, parseFloat(e.target.value) || 0) })}
                    className="w-full px-3.5 py-2.5 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-center font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-indigo-300 block mb-1">الوحدة</label>
                  <select
                    value={itemForm.unit}
                    onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-right focus:outline-none focus:border-indigo-500"
                  >
                    {units.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-indigo-300 block mb-1">الحد الأدنى</label>
                  <input
                    type="number"
                    min={0}
                    value={itemForm.minQuantity}
                    onChange={(e) => setItemForm({ ...itemForm, minQuantity: Math.max(0, parseFloat(e.target.value) || 0) })}
                    className="w-full px-3.5 py-2.5 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-center font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-indigo-300 block mb-1">التصنيف</label>
                  <select
                    value={itemForm.category}
                    onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-right focus:outline-none focus:border-indigo-500"
                  >
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-indigo-300 block mb-1">سعر التكلفة (₪)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={itemForm.costPrice}
                    onChange={(e) => setItemForm({ ...itemForm, costPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                    className="w-full px-3.5 py-2.5 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-center font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-indigo-300 block mb-1">المورد (اختياري)</label>
                  <input
                    type="text"
                    value={itemForm.supplier}
                    onChange={(e) => setItemForm({ ...itemForm, supplier: e.target.value })}
                    placeholder="اسم المورد"
                    className="w-full px-3.5 py-2.5 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-right focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              {formError && (
                <div className="bg-rose-950/40 border border-rose-900/30 p-2.5 rounded-xl text-xs text-rose-300 font-bold flex items-center gap-1.5">
                  <AlertTriangle size={12} />
                  <span>{formError}</span>
                </div>
              )}
            </div>
            <div className="p-4 bg-[#060a12] border-t border-indigo-950 flex gap-2">
              <button
                onClick={handleSaveItem}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md"
              >
                {editingItem ? "حفظ التعديلات" : "إضافة إلى المخزون"}
              </button>
              <button
                onClick={() => { setShowItemModal(false); setEditingItem(null); }}
                className="py-2.5 px-5 bg-[#121c35] border border-indigo-950 rounded-xl text-indigo-300 text-xs font-semibold hover:bg-[#1a2440] transition-all"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Movement Modal */}
      {showMovementModal && movementItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-center items-center p-4">
          <div className="bg-[#0b0f19] w-full max-w-md rounded-3xl shadow-2xl border border-indigo-950 flex flex-col overflow-hidden">
            <div className="bg-[#060a12] px-5 py-4 flex items-center justify-between border-b border-indigo-950">
              <button
                onClick={() => { setShowMovementModal(false); setMovementItem(null); }}
                className="p-1 rounded-full hover:bg-indigo-950 text-indigo-500 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
              <h3 className="text-sm font-bold text-white">تسجيل حركة مخزون</h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-[#0f172a] border border-indigo-950 rounded-2xl p-3 text-center">
                <span className="font-bold text-white text-sm">{movementItem.name}</span>
                <div className="text-xs text-indigo-400 mt-1">
                  المخزون الحالي: <span className="font-mono font-bold text-emerald-400">{movementItem.quantity} {movementItem.unit}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-indigo-300 block mb-2">نوع الحركة</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setMovementType("in")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                      movementType === "in"
                        ? "bg-emerald-950/50 border-emerald-500 text-emerald-200 font-bold"
                        : "bg-slate-900/80 border-slate-700/50 text-slate-500 hover:bg-slate-800"
                    }`}
                  >
                    <TrendingUp size={16} />
                    <span className="text-xs">إضافة للمخزون</span>
                  </button>
                  <button
                    onClick={() => setMovementType("out")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                      movementType === "out"
                        ? "bg-rose-950/50 border-rose-500 text-rose-200 font-bold"
                        : "bg-slate-900/80 border-slate-700/50 text-slate-500 hover:bg-slate-800"
                    }`}
                  >
                    <TrendingDown size={16} />
                    <span className="text-xs">استهلاك/صرف</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-indigo-300 block mb-1">الكمية</label>
                <input
                  type="number"
                  min={0}
                  value={movementQuantity || ""}
                  onChange={(e) => setMovementQuantity(Math.max(0, parseFloat(e.target.value) || 0))}
                  placeholder="أدخل الكمية"
                  className="w-full px-3.5 py-2.5 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-center font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-indigo-300 block mb-1">السبب</label>
                <input
                  type="text"
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                  placeholder={movementType === "in" ? "مثال: توريد من المورد" : "مثال: استخدام في المطبخ"}
                  className="w-full px-3.5 py-2.5 bg-[#090d18] border border-indigo-900 text-white rounded-xl text-xs text-right focus:outline-none focus:border-indigo-500"
                />
              </div>

              {formError && (
                <div className="bg-rose-950/40 border border-rose-900/30 p-2.5 rounded-xl text-xs text-rose-300 font-bold flex items-center gap-1.5">
                  <AlertTriangle size={12} />
                  <span>{formError}</span>
                </div>
              )}
            </div>
            <div className="p-4 bg-[#060a12] border-t border-indigo-950 flex gap-2">
              <button
                onClick={handleSaveMovement}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md"
              >
                تسجيل الحركة
              </button>
              <button
                onClick={() => { setShowMovementModal(false); setMovementItem(null); }}
                className="py-2.5 px-5 bg-[#121c35] border border-indigo-950 rounded-xl text-indigo-300 text-xs font-semibold hover:bg-[#1a2440] transition-all"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
