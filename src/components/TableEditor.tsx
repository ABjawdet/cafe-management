import React, { useState, useEffect } from 'react';
import { 
  X, Plus, Minus, Trash2, Clock, Play, Pause, Square, 
  CreditCard, Banknote, ShieldAlert, CheckCircle2, AlertCircle, ShoppingBag,
  Building, Smartphone, Wallet
} from 'lucide-react';
import { Table, MenuItem, OrderItem, BankPaymentDetails, DebtItem, Employee, UserRole } from '../types';

interface TableEditorProps {
  table: Table;
  menuItems: MenuItem[];
  onClose: () => void;
  onSave: (updated: Table) => void;
  onDelete: () => void;
  onAddBankPayment: (bankDetails: BankPaymentDetails) => void;
  onAddDebt: (debtDetails: DebtItem) => void;
  currentEmployee: Employee;
  laptopHourlyRate: number;
}

export const TableEditor: React.FC<TableEditorProps> = ({
  table,
  menuItems,
  onClose,
  onSave,
  onDelete,
  onAddBankPayment,
  onAddDebt,
  currentEmployee,
  laptopHourlyRate,
}) => {
  const [customerName, setCustomerName] = useState(table.customerName);
  const [items, setItems] = useState<OrderItem[]>(table.items || []);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  
  // Timer States
  const [timerRunning, setTimerRunning] = useState(table.laptopTimer?.isRunning || false);
  const [elapsed, setElapsed] = useState(table.laptopTimer?.elapsedSeconds || 0);
  const [startTime, setStartTime] = useState<string | null>(table.laptopTimer?.startTime || null);
  
  // Payment states
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "bank" | "debt">("cash");
  
  // Bank transfer inputs
  const [senderName, setSenderName] = useState("");
  const [transactionNumber, setTransactionNumber] = useState("");
  const [receivingAccount, setReceivingAccount] = useState("بنك فلسطين - الحساب المجمع 3329");
  const [managerAccountName, setManagerAccountName] = useState("حساب المقهى الرئيسي - أبو الجود");
  const [transferChannel, setTransferChannel] = useState<"bank_of_palestine" | "jawwal_pay" | "digital_wallet">("bank_of_palestine");
  const [senderPhoneNumber, setSenderPhoneNumber] = useState("");

  // Store owner constants states (editable by Admin, persistent through localStorage)
  const [bopAccountName, setBopAccountName] = useState(() => localStorage.getItem("owner_bop_name") || "أبو الجود - كافيه الزعيم");
  const [bopAccountNumber, setBopAccountNumber] = useState(() => localStorage.getItem("owner_bop_number") || "بنك فلسطين - حساب رقم 3329");
  
  const [jawwalPayName, setJawwalPayName] = useState(() => localStorage.getItem("owner_jp_name") || "حذيفة الزعيم - محفظة");
  const [jawwalPayPhone, setJawwalPayPhone] = useState(() => localStorage.getItem("owner_jp_phone") || "0597123456");

  const [walletName, setWalletName] = useState(() => localStorage.getItem("owner_wl_name") || "حذيفة الزعيم - كاش");
  const [walletId, setWalletId] = useState(() => localStorage.getItem("owner_wl_id") || "987654321");

  const updateBopName = (val: string) => { setBopAccountName(val); localStorage.setItem("owner_bop_name", val); };
  const updateBopNumber = (val: string) => { setBopAccountNumber(val); localStorage.setItem("owner_bop_number", val); };
  const updateJpName = (val: string) => { setJawwalPayName(val); localStorage.setItem("owner_jp_name", val); };
  const updateJpPhone = (val: string) => { setJawwalPayPhone(val); localStorage.setItem("owner_jp_phone", val); };
  const updateWlName = (val: string) => { setWalletName(val); localStorage.setItem("owner_wl_name", val); };
  const updateWlId = (val: string) => { setWalletId(val); localStorage.setItem("owner_wl_id", val); };
  
  // Debt notes
  const [debtNotes, setDebtNotes] = useState("");
  const [errorText, setErrorText] = useState("");

  const categories = [
    { id: "all", name: "الكل / All" },
    { id: "drinks", name: "المشروبات / Drinks" },
    { id: "food", name: "المأكولات / Food" },
    { id: "cards", name: "البطاقات / Cards" },
    { id: "amenities", name: "الخدمات / Amenities" },
  ];

  // Live Timer internal clocks
  useEffect(() => {
    let interval: number;
    if (timerRunning && startTime) {
      const start = new Date(startTime).getTime();
      interval = window.setInterval(() => {
        const secondsNow = Math.floor((Date.now() - start) / 1000);
        setElapsed(secondsNow);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerRunning, startTime]);

  // Sync state if table prop switches
  useEffect(() => {
    setCustomerName(table.customerName);
    setItems(table.items || []);
    setTimerRunning(table.laptopTimer?.isRunning || false);
    setElapsed(table.laptopTimer?.elapsedSeconds || 0);
    setStartTime(table.laptopTimer?.startTime || null);
    setShowCheckout(false);
    setErrorText("");
  }, [table]);

  useEffect(() => {
    if (showCheckout && !senderName && customerName) {
      setSenderName(customerName);
    }
  }, [showCheckout, customerName]);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);

  const handlePersistChanges = () => {
    const rate = laptopHourlyRate || 3;
    const hoursFraction = elapsed / 3600;
    const currentTimerCost = parseFloat((hoursFraction * rate).toFixed(2));
    const baseSum = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const updatedTable: Table = {
      ...table,
      customerName: customerName,
      items: items,
      laptopTimer: {
        startTime: startTime,
        isRunning: timerRunning,
        hourlyRate: laptopHourlyRate,
        elapsedSeconds: elapsed,
        totalCost: currentTimerCost,
      },
      totalAmount: baseSum,
      updatedAt: new Date().toISOString()
    };
    onSave(updatedTable);
    setHasUnsavedChanges(false);
    setShowSaveSuccess(true);
    setTimeout(() => setShowSaveSuccess(false), 2500);
  };

  const handleAddItem = (menuItem: MenuItem) => {
    const existingIndex = items.findIndex(i => i.id === menuItem.id);
    let updatedList: OrderItem[] = [];
    if (existingIndex !== -1) {
      updatedList = [...items];
      updatedList[existingIndex].quantity += 1;
    } else {
      updatedList = [...items, {
        id: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: 1
      }];
    }
    setItems(updatedList);
    setHasUnsavedChanges(true);
  };

  const handleAdjustQuantity = (itemId: string, direction: number) => {
    const updatedList = items.map(item => {
      if (item.id === itemId) {
        return { ...item, quantity: Math.max(0, item.quantity + direction) };
      }
      return item;
    }).filter(i => i.quantity > 0);
    setItems(updatedList);
    setHasUnsavedChanges(true);
  };

  const handleRemoveItem = (itemId: string) => {
    const updatedList = items.filter(i => i.id !== itemId);
    setItems(updatedList);
    setHasUnsavedChanges(true);
  };

  // Laptop Timer controls
  const handleStartTimer = () => {
    const nowStr = new Date().toISOString();
    setStartTime(nowStr);
    setTimerRunning(true);
    setHasUnsavedChanges(true);
  };

  const handlePauseTimer = () => {
    setTimerRunning(false);
    setHasUnsavedChanges(true);
  };

  const handleResetTimer = () => {
    setStartTime(null);
    setElapsed(0);
    setTimerRunning(false);
    setHasUnsavedChanges(true);
  };

  const calculateTimerCost = () => {
    const rate = laptopHourlyRate || 3;
    const hoursFraction = elapsed / 3600;
    return parseFloat((hoursFraction * rate).toFixed(2));
  };

  const timerCost = calculateTimerCost();
  const baseItemsSum = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalBillCost = parseFloat((baseItemsSum + timerCost).toFixed(2));

  // Checkout submission
  const handleFinalCheckOut = () => {
    if (!customerName.trim()) {
      setErrorText("الرجاء إدخال اسم الزبون.");
      return;
    }

    const currentTimerCost = calculateTimerCost();
    const subTotal = baseItemsSum;
    const grandTotal = parseFloat((subTotal + currentTimerCost).toFixed(2));

    // For Laptop timer: save final static cost inside table items, and clear timer
    let finalItems = [...items];
    if (elapsed > 0) {
      finalItems.push({
        id: `laptop-charge-${Date.now()}`,
        name: `شحن لابتوب (${Math.floor(elapsed / 60)} دقيقة / Min)`,
        price: currentTimerCost,
        quantity: 1
      });
    }

    if (paymentMethod === "bank") {
      if (!senderName.trim() || !transactionNumber.trim() || !senderPhoneNumber.trim()) {
        setErrorText("الرجاء تعبئة بيانات الحوالة كاملة (اسم المحول، رقم الهاتف المحول منه ورقم العملية).");
        return;
      }
      
      let computedReceivingAccount = "";
      let computedManagerAccountName = "";
      
      if (transferChannel === "bank_of_palestine") {
        computedReceivingAccount = bopAccountNumber;
        computedManagerAccountName = bopAccountName;
      } else if (transferChannel === "jawwal_pay") {
        computedReceivingAccount = jawwalPayPhone;
        computedManagerAccountName = jawwalPayName;
      } else {
        computedReceivingAccount = walletId;
        computedManagerAccountName = walletName;
      }

      const bankDetails: BankPaymentDetails = {
        tableId: table.id,
        tableName: table.name,
        customerName: customerName,
        amount: grandTotal,
        senderName,
        transactionNumber,
        receivingAccount: computedReceivingAccount,
        managerAccountName: computedManagerAccountName,
        senderPhoneNumber: senderPhoneNumber,
        transferChannel: transferChannel,
        date: new Date().toISOString()
      };
      onAddBankPayment(bankDetails);
    } 
    
    if (paymentMethod === "debt") {
      const debtDetails: DebtItem = {
        id: `debt-${table.id}-${Date.now()}`,
        customerName: customerName,
        tableName: table.name,
        amount: grandTotal,
        dafterDate: new Date().toISOString(),
        status: "unpaid",
        notes: debtNotes,
        items: finalItems,
        totalAmount: grandTotal
      };
      onAddDebt(debtDetails);
    }

    const finalTable: Table = {
      ...table,
      customerName,
      items: finalItems,
      laptopTimer: undefined, // Clear timer since it's checked out
      paymentMethod: paymentMethod === 'cash' ? 'cash' : paymentMethod === 'bank' ? 'bank' : 'debt',
      status: paymentMethod === 'debt' ? 'debt' : 'paid',
      totalAmount: grandTotal,
      updatedAt: new Date().toISOString()
    };

    onSave(finalTable);
    onClose();
  };

  // Filter items in catalog
  const filteredMenuItems = menuItems.filter(item => {
    if (activeCategory === "all") return true;
    return item.category === activeCategory;
  });

  // Calculate timer string
  const formatSecondsString = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Limit checkout to allowed cashier level
  const canCheckOut = currentEmployee.role === UserRole.CASHIER || 
                      currentEmployee.role === UserRole.ADMIN || 
                      currentEmployee.role === UserRole.SUPER_ADMIN;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-center items-center p-4">
      <div className="bg-[#0b0f19] w-full max-w-5xl h-[88vh] rounded-3xl shadow-2xl border border-indigo-950 flex flex-col overflow-hidden text-indigo-100 text-right">
        
        {/* Header section */}
        <div className="bg-[#060a12] px-6 py-4 flex items-center justify-between border-b border-indigo-950">
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-indigo-950 text-indigo-500 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
          
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold font-sans text-white">تعديل طلبات الطاولة / Table Editor</h2>
            <span className="text-xs font-mono bg-[#141c2c] font-bold text-indigo-400 px-3 py-1 rounded-full border border-indigo-900/40">
              {table.name}
            </span>
          </div>
        </div>

        {/* Top input bar */}
        <div className="px-6 py-3 bg-[#0d1424] border-b border-indigo-950 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <label className="text-xs font-bold text-indigo-300 whitespace-nowrap">اسم الزبون / Customer Name:</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => {
                const val = e.target.value;
                setCustomerName(val);
                setHasUnsavedChanges(true);
              }}
              className="px-4 py-2 bg-[#090d18] border border-indigo-900 text-white rounded-xl w-full md:w-64 text-right leading-none focus:outline-none focus:border-indigo-500"
              placeholder="مثال: ذو الكفل الشنطي"
            />
          </div>

          <div className="flex gap-2 items-center">
            {showSaveSuccess ? (
              <span className="px-4 py-2 bg-emerald-950 text-emerald-400 font-sans font-extrabold text-xs rounded-xl border border-emerald-800 flex items-center gap-1.5 animate-none">
                <CheckCircle2 size={13} className="text-emerald-400" />
                <span>تم الحفظ بنجاح! ✔</span>
              </span>
            ) : (
              <button
                onClick={handlePersistChanges}
                className={`px-4 py-2 font-sans font-extrabold text-xs rounded-xl transition-all whitespace-nowrap border flex items-center gap-1.5 cursor-pointer ${
                  hasUnsavedChanges
                    ? 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)] animate-pulse'
                    : 'bg-[#121c35]/65 text-[#818cf8]/80 border-indigo-950 hover:text-white hover:border-indigo-500/40 hover:bg-[#121c35]'
                }`}
              >
                <span>حفظ التعديلات / Save Changes</span>
              </button>
            )}

            {canCheckOut && (
              <button
                onClick={() => setShowCheckout(true)}
                className="px-5 py-2 bg-indigo-600 text-white font-sans font-bold text-xs rounded-xl hover:bg-indigo-550 shadow-md transition-all whitespace-nowrap"
              >
                دفع وحساب / Check Out
              </button>
            )}

            <button
              onClick={onDelete}
              className="p-2.5 bg-[#2a1414] text-rose-400 hover:bg-rose-950 hover:text-rose-300 rounded-xl border border-rose-900/40 transition-all flex items-center justify-center"
              title="مسح / حذف الطاولة"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>

        {/* Content body split dashboard */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Main Left - Items in current table */}
          <div className="w-full md:w-1/2 p-6 flex flex-col justify-between border-indigo-950 bg-[#0b0e17] border-l">
            <div>
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-indigo-950/45">
                <span className="text-xs text-indigo-400">POS Bill Items</span>
                <span className="text-sm font-bold text-white">أصناف الفاتورة الجارية</span>
              </div>

              {/* Items List container */}
              <div className="space-y-2.5 max-h-[38vh] overflow-y-auto pr-1 no-scrollbar">
                {items.length === 0 && !startTime && (
                  <div className="text-center py-10 text-indigo-500/50 text-xs">
                    لا توجد مشروبات أو أصناف حالية. قم بإضافتها من القائمة الجانبية.
                  </div>
                )}

                {/* Regular items list */}
                {items.map(item => (
                  <div key={item.id} className="flex justify-between items-center bg-[#151b2a] p-3 rounded-xl border border-indigo-950">
                    <button
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-indigo-400/60 hover:text-rose-450 transition-colors p-1"
                    >
                      <Trash2 size={15} />
                    </button>

                    <div className="flex items-center gap-3.5">
                      <div className="font-mono font-bold text-indigo-400 w-16 text-left text-xs">
                        {parseFloat((item.price * item.quantity).toFixed(2))} ₪
                      </div>

                      <div className="flex items-center gap-2 bg-[#0c1220] border border-indigo-900 rounded-lg p-1">
                        <button
                          onClick={() => handleAdjustQuantity(item.id, -1)}
                          className="p-1 text-indigo-400 hover:bg-indigo-950/80 rounded-md"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="font-mono font-bold text-xs text-white w-5 text-center">{item.quantity}</span>
                        <button
                          onClick={() => handleAddItem({ id: item.id, name: item.name, price: item.price, category: 'drinks' })}
                          className="p-1 text-indigo-400 hover:bg-slate-950 rounded-md"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 text-xs font-semibold text-white mr-2">
                      {menuItems.find(m => m.id === item.id)?.icon && (
                        <span className="ml-1 text-sm">{menuItems.find(m => m.id === item.id)?.icon}</span>
                      )}
                      {item.name}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Laptop charging timer controls */}
            <div className="mt-4 p-4 bg-[#231b14]/50 rounded-2xl border border-amber-900/35">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-amber-400 font-mono font-semibold bg-amber-955/65 rounded-full px-2.5 py-0.5 border border-amber-800/40">
                  الساعة بـ {laptopHourlyRate} ₪
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">عداد شحن اللابتوب / Laptop Timer</span>
                  <Clock size={16} className="text-amber-500" />
                </div>
              </div>

              <div className="flex items-center justify-between">
                {/* Control elements */}
                <div className="flex items-center gap-2">
                  {!timerRunning ? (
                    <button
                      onClick={handleStartTimer}
                      className="flex items-center gap-1 px-4 py-2 bg-amber-600 hover:bg-amber-550 text-white text-[11px] font-bold rounded-xl transition shadow-md"
                    >
                      <Play size={10} fill="currentColor" /> بدء / تشغيل
                    </button>
                  ) : (
                    <button
                      onClick={handlePauseTimer}
                      className="flex items-center gap-1 px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-white text-[11px] font-bold rounded-xl transition shadow-md"
                    >
                      <Pause size={10} fill="currentColor" /> إيقاف مؤقت
                    </button>
                  )}

                  <button
                    onClick={handleResetTimer}
                    className="p-2 bg-slate-900 hover:bg-slate-850 text-amber-550 rounded-xl border border-slate-800"
                    title="تصفير العداد"
                  >
                    <Square size={11} fill="currentColor" className="text-amber-500" />
                  </button>
                </div>

                {/* Timer text */}
                <div className="flex flex-col text-left">
                  <span className="text-lg font-mono font-bold tracking-tight text-white">
                    {formatSecondsString(elapsed)}
                  </span>
                  <span className="text-[10px] text-amber-405/80">القيمة: {timerCost} شيكل</span>
                </div>
              </div>
            </div>

            {/* Price Calculations */}
            <div className="mt-4 pt-4 border-t border-indigo-950/60 space-y-2">
              <div className="flex justify-between text-xs text-indigo-400">
                <span className="font-mono">{baseItemsSum} ₪</span>
                <span>مجموع المشروبات / Base total:</span>
              </div>
              <div className="flex justify-between text-xs text-indigo-400">
                <span className="font-mono">{timerCost} ₪</span>
                <span>تأجير وشحن لابتوب / Laptop extra:</span>
              </div>
              
              <div className="flex justify-between text-sm font-extrabold text-white border-t border-dashed border-indigo-950/45 pt-2">
                <span className="font-mono text-base text-emerald-400">{totalBillCost} ₪</span>
                <span>المجموع الكلي:</span>
              </div>
            </div>

          </div>

          {/* Main Right - Menu Item Catalog */}
          <div className="hidden md:flex w-1/2 p-6 flex-col justify-between bg-[#080b14] overflow-hidden">
            <div>
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-indigo-950/45 w-fit self-end mr-auto">
                <ShoppingBag size={18} className="text-indigo-400 font-bold" />
                <span className="text-xs font-bold text-indigo-300">قائمة الطلبات والمشروبات / Cafe Menu</span>
              </div>

              {/* Categorization chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-3 mb-3.5 no-scrollbar scroll-smooth">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-sans font-semibold whitespace-nowrap transition-all border ${
                      activeCategory === cat.id
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md animate-none'
                        : 'bg-[#151b2a] text-indigo-350 border-indigo-950/60 hover:border-indigo-400/30'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Grid of items to click and add */}
              <div className="grid grid-cols-2 gap-2.5 max-h-[50vh] overflow-y-auto pr-1 no-scrollbar">
                {filteredMenuItems.map(item => (
                  <button
                    key={item.id}
                    onClick={() => handleAddItem(item)}
                    className="flex flex-col justify-between text-right p-3 bg-[#151b2a] hover:bg-[#1a2337] border border-indigo-955/65 hover:border-indigo-500/30 rounded-xl transition-all group h-22"
                  >
                    <span className="text-[12px] font-bold text-white leading-tight group-hover:text-indigo-300">
                      {item.icon && <span className="ml-1 text-base">{item.icon}</span>}
                      {item.name}
                    </span>
                    <div className="flex items-center justify-between w-full mt-2">
                      <span className="font-mono font-extrabold text-indigo-400 text-xs">
                        {item.price} ₪
                      </span>
                      <span className="text-[9px] bg-[#0c1220] text-indigo-300 rounded px-1.5 py-0.5 font-mono border border-indigo-950/40">
                        {item.category}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="text-center text-[10px] text-indigo-500/50 pt-3 border-t border-indigo-950/45">
              انقر على أي صنف من الأصناف الجانبية لإضافته مباشرة لفاتورة الطاولة الحالية.
            </div>
          </div>
          
        </div>

        {/* Dynamic checkout popup */}
        {showCheckout && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-xs flex justify-center items-center z-50 p-4">
            <div className="bg-[#0b0e17] w-full max-w-lg rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-indigo-950">
              <div className="bg-indigo-650 p-5 flex justify-between items-center text-white">
                <button
                  onClick={() => {
                    setShowCheckout(false);
                    setErrorText("");
                  }}
                  className="p-1 rounded-full hover:bg-slate-900 text-indigo-100 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base font-sans">تسليم الحساب وإغلاق الطاولة</h3>
                  <CheckCircle2 size={20} />
                </div>
              </div>

              <div className="p-6 flex-1 overflow-y-auto space-y-4">
                {/* Method selector */}
                <div>
                  <label className="text-xs font-bold text-indigo-300 block mb-2">اختر طريقة الدفع / Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => {
                        setPaymentMethod("cash");
                        setErrorText("");
                      }}
                      className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200 ${
                        paymentMethod === 'cash'
                          ? 'bg-emerald-950/50 border-emerald-500 text-emerald-200 font-bold shadow-[0_0_15px_rgba(16,185,129,0.25)]'
                          : 'bg-slate-900/80 border-slate-700/50 text-slate-500 hover:bg-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className={`p-2 rounded-xl mb-1.5 ${
                        paymentMethod === 'cash' ? 'bg-emerald-600/30' : 'bg-slate-800'
                      }`}>
                        <Banknote size={22} className={paymentMethod === 'cash' ? 'text-emerald-300' : 'text-slate-500'} />
                      </div>
                      <span className="text-xs font-sans font-bold">كاش / Cash</span>
                      <span className="text-[9px] text-slate-500 mt-0.5">نقداً</span>
                    </button>

                    <button
                      onClick={() => {
                        setPaymentMethod("bank");
                        setErrorText("");
                      }}
                      className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200 ${
                        paymentMethod === 'bank'
                          ? 'bg-indigo-950/50 border-indigo-500 text-indigo-200 font-bold shadow-[0_0_15px_rgba(99,102,241,0.25)]'
                          : 'bg-slate-900/80 border-slate-700/50 text-slate-500 hover:bg-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className={`p-2 rounded-xl mb-1.5 ${
                        paymentMethod === 'bank' ? 'bg-indigo-600/30' : 'bg-slate-800'
                      }`}>
                        <Building size={22} className={paymentMethod === 'bank' ? 'text-indigo-300' : 'text-slate-500'} />
                      </div>
                      <span className="text-xs font-sans font-bold">تحويل بنكي</span>
                      <span className="text-[9px] text-slate-500 mt-0.5">بنك/جوال/محفظة</span>
                    </button>

                    <button
                      onClick={() => {
                        setPaymentMethod("debt");
                        setErrorText("");
                      }}
                      className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200 ${
                        paymentMethod === 'debt'
                          ? 'bg-rose-950/50 border-rose-500 text-rose-200 font-bold shadow-[0_0_15px_rgba(244,63,94,0.25)]'
                          : 'bg-slate-900/80 border-slate-700/50 text-slate-500 hover:bg-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className={`p-2 rounded-xl mb-1.5 ${
                        paymentMethod === 'debt' ? 'bg-rose-600/30' : 'bg-slate-800'
                      }`}>
                        <ShieldAlert size={22} className={paymentMethod === 'debt' ? 'text-rose-300' : 'text-slate-500'} />
                      </div>
                      <span className="text-xs font-sans font-bold">ذمة دين</span>
                      <span className="text-[9px] text-slate-500 mt-0.5">دفتر</span>
                    </button>
                  </div>
                </div>

                {/* Sub Total */}
                <div className="bg-[#151a2d] p-4 rounded-2xl border border-dashed border-indigo-900 text-center">
                  <span className="text-indigo-400 text-xs block leading-4">المجموع الكلي المترتب على الزبون</span>
                  <span className="text-3xl font-mono font-extrabold text-emerald-400 leading-9">{totalBillCost} ₪</span>
                </div>

                {/* Conditional inputs */}
                {paymentMethod === "bank" && (
                  <div className="space-y-3 bg-[#121829] p-4 rounded-2xl border border-indigo-950 text-right">
                    <h4 className="text-xs font-bold text-center pb-2 border-b border-indigo-950/50 text-white">معلومات الحوالة والدفع البنكي الإلكتروني</h4>
                    
                    {/* Channel Selector */}
                    <div>
                      <label className="text-[11px] font-bold text-indigo-300 block mb-1">حدد بوابة الدفع / المحفظة:</label>
                      <div className="grid grid-cols-3 gap-1.5 p-1 bg-indigo-950/40 rounded-xl border border-indigo-950">
                        <button
                          type="button"
                          onClick={() => setTransferChannel("bank_of_palestine")}
                          className={`flex flex-col items-center gap-0.5 py-2 rounded-lg text-xs font-sans font-bold transition-all ${
                            transferChannel === "bank_of_palestine"
                              ? "bg-indigo-600 text-white shadow-md font-extrabold"
                              : "text-indigo-400 hover:text-indigo-200 hover:bg-indigo-950/60"
                          }`}
                        >
                          <Building size={16} />
                          <span>بنك فلسطين</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTransferChannel("jawwal_pay")}
                          className={`flex flex-col items-center gap-0.5 py-2 rounded-lg text-xs font-sans font-bold transition-all ${
                            transferChannel === "jawwal_pay"
                              ? "bg-emerald-600 text-white shadow-md font-extrabold"
                              : "text-indigo-400 hover:text-indigo-200 hover:bg-indigo-950/60"
                          }`}
                        >
                          <Smartphone size={16} />
                          <span>جوال باي</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTransferChannel("digital_wallet")}
                          className={`flex flex-col items-center gap-0.5 py-2 rounded-lg text-xs font-sans font-bold transition-all ${
                            transferChannel === "digital_wallet"
                              ? "bg-teal-600 text-white shadow-md font-extrabold"
                              : "text-indigo-400 hover:text-indigo-200 hover:bg-indigo-950/60"
                          }`}
                        >
                          <Wallet size={16} />
                          <span>محفظة</span>
                        </button>
                      </div>
                    </div>

                    {/* Store Owner Constants - Admin editable, otherwise Read-only instructions */}
                    <div className="p-3 bg-[#0d1220] rounded-xl border border-indigo-950/85 space-y-2">
                      <div className="flex items-center justify-between border-b border-indigo-950/40 pb-1">
                        {(currentEmployee?.role === UserRole.SUPER_ADMIN || currentEmployee?.role === UserRole.ADMIN) ? (
                          <span className="text-[9px] bg-indigo-950 text-indigo-400 px-1.5 py-0.5 rounded border border-indigo-900/30">
                            صلاحية الأدمن: تعديل الثوابت نشطة
                          </span>
                        ) : (
                          <span className="text-[9px] bg-slate-900/70 text-indigo-400/80 px-1.5 py-0.5 rounded">
                            بيانات التحويل الثابتة للمحل
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-white">بيانات المستلم (صاحب الكافيه)</span>
                      </div>

                      {transferChannel === "bank_of_palestine" && (
                        <div className="space-y-1.5">
                          <div>
                            <label className="text-[9px] text-indigo-400 block">اسم صاحب الحساب (ثابت):</label>
                            {(currentEmployee?.role === UserRole.SUPER_ADMIN || currentEmployee?.role === UserRole.ADMIN) ? (
                              <input
                                type="text"
                                value={bopAccountName}
                                onChange={(e) => updateBopName(e.target.value)}
                                className="px-2 py-1 bg-[#050810] border border-indigo-950/70 rounded text-xs w-full text-right text-indigo-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                            ) : (
                              <div className="text-xs text-white font-bold bg-[#070b14] px-2 py-1.5 rounded border border-indigo-950/40">{bopAccountName}</div>
                            )}
                          </div>
                          <div>
                            <label className="text-[9px] text-indigo-400 block">رقم الحساب البنكي (ثابت):</label>
                            {(currentEmployee?.role === UserRole.SUPER_ADMIN || currentEmployee?.role === UserRole.ADMIN) ? (
                              <input
                                type="text"
                                value={bopAccountNumber}
                                onChange={(e) => updateBopNumber(e.target.value)}
                                className="px-2 py-1 bg-[#050810] border border-indigo-950/70 rounded text-xs w-full text-right text-indigo-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                            ) : (
                              <div className="text-xs text-emerald-400 font-mono font-bold bg-[#070b14] px-2 py-1.5 rounded border border-indigo-950/40 text-left">{bopAccountNumber}</div>
                            )}
                          </div>
                        </div>
                      )}

                      {transferChannel === "jawwal_pay" && (
                        <div className="space-y-1.5">
                          <div>
                            <label className="text-[9px] text-indigo-400 block">اسم صاحب محفظة جوال باي (ثابت):</label>
                            {(currentEmployee?.role === UserRole.SUPER_ADMIN || currentEmployee?.role === UserRole.ADMIN) ? (
                              <input
                                type="text"
                                value={jawwalPayName}
                                onChange={(e) => updateJpName(e.target.value)}
                                className="px-2 py-1 bg-[#050810] border border-indigo-950/70 rounded text-xs w-full text-right text-indigo-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                            ) : (
                              <div className="text-xs text-white font-bold bg-[#070b14] px-2 py-1.5 rounded border border-indigo-950/40">{jawwalPayName}</div>
                            )}
                          </div>
                          <div>
                            <label className="text-[9px] text-indigo-400 block">رقم هاتف المحفظة (ثابت):</label>
                            {(currentEmployee?.role === UserRole.SUPER_ADMIN || currentEmployee?.role === UserRole.ADMIN) ? (
                              <input
                                type="text"
                                value={jawwalPayPhone}
                                onChange={(e) => updateJpPhone(e.target.value)}
                                className="px-2 py-1 bg-[#050810] border border-indigo-950/70 rounded text-xs w-full text-right text-indigo-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                            ) : (
                              <div className="text-xs text-emerald-400 font-mono font-bold bg-[#070b14] px-2 py-1.5 rounded border border-indigo-950/40 text-left">{jawwalPayPhone}</div>
                            )}
                          </div>
                        </div>
                      )}

                      {transferChannel === "digital_wallet" && (
                        <div className="space-y-1.5">
                          <div>
                            <label className="text-[9px] text-indigo-400 block">اسم المحفظة / المستفيد (ثابت):</label>
                            {(currentEmployee?.role === UserRole.SUPER_ADMIN || currentEmployee?.role === UserRole.ADMIN) ? (
                              <input
                                type="text"
                                value={walletName}
                                onChange={(e) => updateWlName(e.target.value)}
                                className="px-2 py-1 bg-[#050810] border border-indigo-950/70 rounded text-xs w-full text-right text-indigo-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                            ) : (
                              <div className="text-xs text-white font-bold bg-[#070b14] px-2 py-1.5 rounded border border-indigo-950/40">{walletName}</div>
                            )}
                          </div>
                          <div>
                            <label className="text-[9px] text-indigo-400 block">رقم أو عنوان المحفظة (ثابت):</label>
                            {(currentEmployee?.role === UserRole.SUPER_ADMIN || currentEmployee?.role === UserRole.ADMIN) ? (
                              <input
                                type="text"
                                value={walletId}
                                onChange={(e) => updateWlId(e.target.value)}
                                className="px-2 py-1 bg-[#050810] border border-indigo-950/70 rounded text-xs w-full text-right text-indigo-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                            ) : (
                              <div className="text-xs text-emerald-400 font-mono font-bold bg-[#070b14] px-2 py-1.5 rounded border border-indigo-950/40 text-left">{walletId}</div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Customer Info (Variable/متغيـر) */}
                    <div className="border-t border-indigo-950/50 pt-2 space-y-2">
                      <div>
                        <label className="text-[11px] font-bold text-indigo-300 block mb-1">اسم الزبون المحول (متغير):</label>
                        <input
                          type="text"
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="اسم المرسل كامل من شاشة التحويل"
                          className="px-3 py-1.5 bg-[#090d16] border border-indigo-950 rounded-lg text-xs w-full text-right text-white focus:outline-none focus:border-indigo-550"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-indigo-300 block mb-1">رقم هاتف الزبون المحول منه (متغير):</label>
                        <input
                          type="text"
                          value={senderPhoneNumber}
                          onChange={(e) => setSenderPhoneNumber(e.target.value)}
                          placeholder="مثال: 059XXXXXXX"
                          className="px-3 py-1.5 bg-[#090d16] border border-indigo-950 rounded-lg text-xs w-full text-right text-white font-mono focus:outline-none focus:border-indigo-550 text-left"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-indigo-300 block mb-1">رقم المعاملة / كود التحويل من الإشعار:</label>
                        <input
                          type="text"
                          value={transactionNumber}
                          onChange={(e) => setTransactionNumber(e.target.value)}
                          placeholder="مثال: 4429013"
                          className="px-3 py-1.5 bg-[#090d16] border border-indigo-950 rounded-lg text-xs w-full text-right text-white focus:outline-none focus:border-indigo-550 text-left"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === "debt" && (
                  <div className="space-y-2 bg-rose-950/10 p-4 rounded-2xl border border-rose-900/40 text-right">
                    <h4 className="text-xs font-bold text-rose-350 text-center pb-2 border-b border-rose-900/20">تسجيل الدفتر والديون على الزبون</h4>
                    <p className="text-[10px] text-rose-400 text-center">سيتم تحويل هذه الطاولة لقائمة الديون وسحبها من مبيعات الكاش الفورية حتى يسدد الزبون.</p>
                    
                    <div>
                      <label className="text-[11px] font-bold text-rose-350 block mb-1">اسم العميل بالدفتر:</label>
                      <span className="text-xs font-bold font-mono text-white block bg-[#1d1116] px-3 py-1.5 border border-rose-950 rounded-lg">{customerName}</span>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-rose-350 block mb-1">ملاحظات الذمة:</label>
                      <textarea
                        value={debtNotes}
                        onChange={(e) => setDebtNotes(e.target.value)}
                        placeholder="مثال: شحن لابتوب وطالب جامعة تعديل كرت نت"
                        className="px-3 py-1.5 bg-[#1d1116] border border-rose-950 rounded-lg text-xs w-full h-14 text-right text-white focus:outline-none focus:border-rose-900"
                      />
                    </div>
                  </div>
                )}

                {errorText && (
                  <div className="bg-rose-950/50 text-rose-450 p-3 rounded-xl flex items-center gap-2 text-xs border border-rose-900/30 font-medium">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    <span>{errorText}</span>
                  </div>
                )}
              </div>

              <div className="bg-[#070b13] p-4 border-t border-indigo-950 flex gap-2">
                <button
                  onClick={handleFinalCheckOut}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-bold text-sm shadow-md transition-all"
                >
                  إغلاق وتفريغ الطاولة / Settle
                </button>
                <button
                  onClick={() => {
                    setShowCheckout(false);
                    setErrorText("");
                  }}
                  className="py-2.5 px-5 rounded-xl border border-slate-800 bg-[#121929] hover:bg-[#19243d] text-slate-300 font-sans font-semibold text-xs transition-all"
                >
                  تراجع / Cancel
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
