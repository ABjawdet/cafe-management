import React, { useState } from 'react';
import { Plus, Coffee, DollarSign, ShieldAlert, Trash2, Edit2, CheckCircle } from 'lucide-react';
import { MenuItem } from '../types';

interface MenuCatalogManagerProps {
  menuItems: MenuItem[];
  onAddMenuItem: (item: MenuItem) => void;
  onDeleteMenuItem: (id: string) => void;
  laptopHourlyRate: number;
  onUpdateLaptopRate: (rate: number) => void;
  isAdmin: boolean;
}

export const MenuCatalogManager: React.FC<MenuCatalogManagerProps> = ({
  menuItems,
  onAddMenuItem,
  onDeleteMenuItem,
  laptopHourlyRate,
  onUpdateLaptopRate,
  isAdmin,
}) => {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState<"drinks" | "food" | "cards" | "amenities" | "other">("drinks");
  const [icon, setIcon] = useState("");
  const [rateInput, setRateInput] = useState(laptopHourlyRate.toString());
  
  const [errorMSG, setErrorMSG] = useState("");
  const [successMSG, setSuccessMSG] = useState("");
  const [rateSuccess, setRateSuccess] = useState(false);

  const handleSubmitItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price) {
      setErrorMSG("الرجاء إدخال اسم المشروب/الصنف وسعره لتوريده.");
      return;
    }
    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      setErrorMSG("السعر يجب أن يكون رقماً صحيحاً أو عشرياً موجباً.");
      return;
    }

    const newItem: MenuItem = {
      id: `item-${Date.now()}`,
      name: name.trim(),
      price: parsedPrice,
      category: category,
      icon: icon.trim() || undefined
    };

    onAddMenuItem(newItem);
    setName("");
    setPrice("");
    setIcon("");
    setErrorMSG("");
    setSuccessMSG("تمت إضافة الصنف الجديد بنجاح في القائمة.");
    setTimeout(() => setSuccessMSG(""), 4000);
  };

  const handleUpdateRate = () => {
    const parsed = parseFloat(rateInput);
    if (isNaN(parsed) || parsed < 0) {
      return;
    }
    onUpdateLaptopRate(parsed);
    setRateSuccess(true);
    setTimeout(() => setRateSuccess(false), 3000);
  };

  const mapCategoryArabic = (cat: string) => {
    switch (cat) {
      case 'drinks': return 'مشروب / Drink';
      case 'food': return 'مأكولات / Food';
      case 'cards': return 'بطاقات نت / Cards';
      case 'amenities': return 'خدمات عامة / Amenities';
      default: return 'صنف مضاف / Other';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-right font-sans text-emerald-100">

      {/* Column 1: Config Laptop Charging hour + Add Items Form */}
      <div className="space-y-6">
        
        {/* Laptop charging hourly configuration */}
        <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg">
          <h3 className="font-sans font-bold text-base text-white pb-2.5 border-b border-emerald-900/40 mb-3.5">سعر ساعة شحن اللابتوب</h3>
          <p className="text-xs text-emerald-400 mb-4 leading-relaxed">تعديل قيمة ساعة حجز وتوصيل شحن لابتوب الزائر للعملاء والرواد بالمقهى.</p>
          
          <div className="flex gap-2 items-center justify-between">
            <span className="text-xs font-bold text-emerald-400 font-sans whitespace-nowrap">شيكل / ساعة</span>
            <input
              type="number"
              value={rateInput}
              disabled={!isAdmin}
              onChange={(e) => setRateInput(e.target.value)}
              className="px-3 py-2 bg-[#1b2d25] border border-emerald-800/60 focus:border-emerald-400 font-mono font-bold text-sm rounded-lg text-center w-28 text-white focus:outline-none"
            />
          </div>

          {isAdmin && (
            <button
              onClick={handleUpdateRate}
              className="mt-3.5 w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md"
            >
              حفظ القيمة الجديدة ساعة الشحن
            </button>
          )}

          {rateSuccess && (
            <span className="text-[10px] text-emerald-300 font-bold block mt-2 text-center bg-emerald-950/40 py-1.5 rounded-lg border border-emerald-900/40">
              تم تحديث سعر الخدمة بنجاح.
            </span>
          )}
        </div>

        {/* Add MenuItem Form */}
        <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg">
          <h3 className="font-sans font-bold text-base text-white pb-2.5 border-b border-emerald-900/40 mb-3.5 flex items-center justify-end gap-2">
            <span>إضافة صنف كافتيريا جديد</span>
            <Plus size={18} className="text-emerald-400" />
          </h3>

          {!isAdmin ? (
            <div className="text-center py-6 text-emerald-500/60 text-xs font-sans">
              صلاحية مراجعة وتوريد الصنف مقفلة لمسؤولي الصالة ذوي رتب الإدارة.
            </div>
          ) : (
            <form onSubmit={handleSubmitItem} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-emerald-400 block mb-1">اسم المشروب / الصنف:</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: نسكافيه بحليب"
                  className="px-3.5 py-2.5 bg-[#1b2d25] border border-emerald-800/60 focus:border-emerald-400 rounded-xl text-xs w-full text-right text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-emerald-400 block mb-1">أيقونة / إيموجي (اختياري):</label>
                <input
                  type="text"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  placeholder="مثال: ☕ 🍔 🌮"
                  className="px-3.5 py-2.5 bg-[#1b2d25] border border-emerald-800/60 focus:border-emerald-400 rounded-xl text-xs w-full text-center text-white focus:outline-none"
                  maxLength={4}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-emerald-400 block mb-1">الفئة (Category):</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="px-2 py-2.5 bg-[#1b2d25] border border-emerald-800/60 focus:border-emerald-400 rounded-xl text-xs w-full text-right text-white focus:outline-none"
                  >
                    <option value="drinks">المشروب / Drinks</option>
                    <option value="food">مأكولات / Food</option>
                    <option value="cards">كرت نت / Cards</option>
                    <option value="amenities">خدمات / Amenities</option>
                    <option value="other">أصناف أخرى / Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-emerald-400 block mb-1">السعر بالشيكل (₪):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="مثال: 5"
                    className="px-3 py-2.5 bg-[#1b2d25] border border-emerald-800/60 focus:border-emerald-400 rounded-xl text-xs w-full text-center font-mono text-white focus:outline-none"
                  />
                </div>
              </div>

              {errorMSG && (
                <p className="text-[10px] text-rose-300 font-bold bg-rose-950/40 p-2 rounded-lg border border-rose-900/30">{errorMSG}</p>
              )}

              {successMSG && (
                <p className="text-[10px] text-emerald-300 font-bold bg-[#1b2d25] p-2 rounded-lg border border-emerald-800 flex items-center justify-center gap-1">
                  <CheckCircle size={12} className="text-emerald-400" />
                  <span>{successMSG}</span>
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all"
              >
                تنزيل في القائمة الفورية
              </button>
            </form>
          )}
        </div>

      </div>

      {/* Column 2 & 3: Active Menu Items list */}
      <div className="lg:col-span-2 bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg text-emerald-100">
        <h3 className="font-sans font-bold text-base text-white pb-2.5 border-b border-emerald-900/40 mb-4 flex items-center justify-end gap-2">
          <span>قائمة وقائمة مأكولات ومشروبات الصالة</span>
          <Coffee size={18} className="text-emerald-400" />
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[75vh] overflow-y-auto pr-1 no-scrollbar">
          {menuItems.map(item => (
            <div key={item.id} className="p-3 bg-[#1b2d25] border border-emerald-900/40 hover:border-emerald-500/30 rounded-2xl flex justify-between items-center transition-all">
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <button
                    onClick={() => onDeleteMenuItem(item.id)}
                    className="p-1.5 hover:bg-rose-950 text-emerald-500 hover:text-rose-400 rounded-lg transition-colors border border-emerald-900/10"
                    title="حذف"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
                
                <div className="text-left font-mono font-black text-[#10b981] text-sm">
                  {item.price} ₪
                </div>
              </div>

              <div className="text-right">
                <span className="font-sans font-bold text-xs text-white block">{item.icon && <span className="ml-1.5 text-base">{item.icon}</span>}{item.name}</span>
                <span className="text-[9px] bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded-full mt-1.5 inline-block border border-emerald-800/40">
                  {mapCategoryArabic(item.category)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
