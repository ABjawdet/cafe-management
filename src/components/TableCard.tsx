import React, { useEffect, useState } from 'react';
import { Clock, Coffee, ShieldAlert, CheckCircle, Smartphone, Banknote, Building } from 'lucide-react';
import { Table } from '../types';

interface TableCardProps {
  table: Table;
  onSelect: () => void;
}

export const TableCard: React.FC<TableCardProps> = ({ table, onSelect }) => {
  const [elapsedString, setElapsedString] = useState("00:00:00");
  const [timerCost, setTimerCost] = useState(0);

  // Active Live Timer count matching cafe Laptop Charging Hours
  useEffect(() => {
    let intervalId: number;
    
    if (table.laptopTimer?.isRunning && table.laptopTimer?.startTime) {
      const start = new Date(table.laptopTimer.startTime).getTime();
      
      const updateTimer = () => {
        const now = Date.now();
        const diffSeconds = Math.max(0, Math.floor((now - start) / 1000));
        
        const hrs = Math.floor(diffSeconds / 3600);
        const mins = Math.floor((diffSeconds % 3600) / 60);
        const secs = diffSeconds % 60;
        
        const pad = (num: number) => num.toString().padStart(2, '0');
        setElapsedString(`${pad(hrs)}:${pad(mins)}:${pad(secs)}`);
        
        // Calculate dynamic cost: e.g. hourly rate
        const hoursFraction = diffSeconds / 3600;
        const currentCost = hoursFraction * (table.laptopTimer?.hourlyRate || 3);
        setTimerCost(parseFloat(currentCost.toFixed(2)));
      };
      
      updateTimer();
      intervalId = window.setInterval(updateTimer, 1000);
    } else if (table.laptopTimer) {
      const diffSeconds = table.laptopTimer.elapsedSeconds || 0;
      const hrs = Math.floor(diffSeconds / 3600);
      const mins = Math.floor((diffSeconds % 3600) / 60);
      const secs = diffSeconds % 60;
      const pad = (num: number) => num.toString().padStart(2, '0');
      
      setElapsedString(`${pad(hrs)}:${pad(mins)}:${pad(secs)}`);
      setTimerCost(table.laptopTimer.totalCost);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [table.laptopTimer]);

  const itemsCount = table.items.reduce((acc, item) => acc + item.quantity, 0);
  const laptopActive = table.laptopTimer?.isRunning;

  return (
    <div
      onClick={onSelect}
      className={`relative overflow-hidden rounded-2xl border-2 p-5 flex flex-col justify-between h-58 transition-all duration-300 transform hover:-translate-y-1 cursor-pointer ${
        table.status === 'paid'
          ? 'bg-[#102d20]/95 border-emerald-500/60 hover:border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)] text-[#dcfce7]'
          : laptopActive
          ? 'bg-[#2e1d0c]/95 border-amber-500 hover:border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)] text-amber-50'
          : table.status === 'debt'
          ? 'bg-[#2b1010]/95 border-rose-500/60 hover:border-rose-400 shadow-[0_0_15px_rgba(239,68,68,0.25)] text-rose-100'
          : 'bg-[#0f1b2d]/95 border-blue-900/80 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] text-blue-100/95'
      }`}
    >
      {/* Background visual motif */}
      <div className={`absolute -right-6 -bottom-6 pointer-events-none ${
        table.status === 'paid'
          ? 'text-emerald-950/30'
          : laptopActive
          ? 'text-amber-950/30'
          : table.status === 'debt'
          ? 'text-rose-950/30'
          : 'text-blue-950/30'
      }`}>
        <Coffee size={120} strokeWidth={1} />
      </div>

      {/* Top row */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <span className={`text-xs font-mono font-bold tracking-wide px-2.5 py-1 rounded-full border ${
              table.status === 'paid'
                ? 'text-emerald-300 bg-emerald-950/80 border-emerald-800/60'
                : laptopActive
                ? 'text-amber-300 bg-amber-950/80 border-amber-900/60'
                : table.status === 'debt'
                ? 'text-rose-300 bg-rose-950/80 border-rose-900/60'
                : 'text-blue-300 bg-blue-950/80 border-blue-900/60'
            }`}>
              {table.name}
            </span>
            {/* Payment Method Badge */}
            {table.status === 'paid' && table.paymentMethod === 'cash' && (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-600/40 text-emerald-300 border border-emerald-600/40 flex items-center gap-1">
                <Banknote size={10} /> كاش
              </span>
            )}
            {table.status === 'paid' && table.paymentMethod === 'bank' && (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-indigo-600/40 text-indigo-300 border border-indigo-600/40 flex items-center gap-1">
                <Building size={10} /> بنك
              </span>
            )}
            {table.status === 'debt' && (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-rose-600/40 text-rose-300 border border-rose-600/40 flex items-center gap-1">
                <ShieldAlert size={10} /> ذمة
              </span>
            )}
          </div>
          <h3 className="mt-2.5 font-sans font-extrabold text-lg tracking-tight text-white line-clamp-1">
            {table.customerName || "طاولة بدون اسم / Guest"}
          </h3>
        </div>

        {/* Dynamic activity glowing badge */}
        {laptopActive ? (
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400"></span>
          </span>
        ) : table.isKitchenReady ? (
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-400"></span>
          </span>
        ) : (
          <span className="flex h-2.5 w-2.5 relative">
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
              table.status === 'paid' ? 'bg-emerald-500' : table.status === 'debt' ? 'bg-rose-500' : 'bg-blue-500'
            }`}></span>
          </span>
        )}
      </div>

      {/* Live indicators */}
      {table.laptopTimer && (
        <div className={`mt-2 flex items-center gap-2 rounded-xl px-3 py-1.5 border border-dashed text-xs ${
          laptopActive 
            ? 'bg-amber-950/60 border-amber-500/55 text-amber-200' 
            : 'bg-slate-900/60 border-slate-750 text-slate-350'
        }`}>
          <Clock size={14} className={laptopActive ? "animate-spin-slow text-amber-400" : "text-gray-500"} />
          <span className="font-mono font-bold tracking-tight">{elapsedString}</span>
          <span className="text-[10px] text-gray-700">|</span>
          <span className="font-sans">شحن: {timerCost} ₪</span>
        </div>
      )}

      {/* Footer statistics */}
      <div className={`flex justify-between items-end mt-4 pt-3 border-t ${
        table.status === 'paid'
          ? 'border-emerald-950/70'
          : laptopActive
          ? 'border-amber-950/70'
          : table.status === 'debt'
          ? 'border-rose-950/70'
          : 'border-blue-950/70'
      }`}>
        <div className={`text-xs font-sans ${
          table.status === 'paid'
            ? 'text-emerald-400/80'
            : laptopActive
            ? 'text-amber-400/80'
            : table.status === 'debt'
            ? 'text-rose-400/80'
            : 'text-blue-400/80'
        }`}>
          <span>{itemsCount} أصناف / Items</span>
        </div>
        
        {/* Money amount tag */}
        <div className="text-right">
          <span className="text-[10px] block text-gray-400/60 leading-3">إجمالي الحساب</span>
          <span className={`text-lg font-extrabold font-mono text-white ${
            table.status === 'paid'
              ? 'text-emerald-300'
              : laptopActive
              ? 'text-amber-300'
              : table.status === 'debt'
              ? 'text-rose-300'
              : 'text-blue-300'
          }`}>
            {parseFloat((table.totalAmount + (table.laptopTimer ? timerCost : 0)).toFixed(2))} ₪
          </span>
        </div>
      </div>

      {/* Kitchen ready text flag */}
      {table.isKitchenReady && (
        <div className="absolute top-1 text-[10px] bg-amber-950/90 border border-amber-600/50 text-amber-300 font-serif font-bold px-2.5 py-0.5 rounded-bl-lg transform ltr:left-0 rtl:right-0">
          الطلب جاهز! ☕
        </div>
      )}
    </div>
  );
};
