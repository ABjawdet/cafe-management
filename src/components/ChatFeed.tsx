import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare, Coffee, Bell, Smile, ShieldAlert } from 'lucide-react';
import { ChatMessage, Employee, UserRole } from '../types';

interface ChatFeedProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  currentEmployee: Employee;
}

export const ChatFeed: React.FC<ChatFeedProps> = ({
  messages,
  onSendMessage,
  currentEmployee,
}) => {
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  // Quick Kitchen-ready alerts
  const handleQuickAlert = (alertText: string) => {
    onSendMessage(alertText);
  };

  const getRoleBadgeStyle = (role: UserRole) => {
    switch (role) {
      case UserRole.SUPER_ADMIN: return "bg-rose-950/80 text-rose-300 border-rose-900/40";
      case UserRole.ADMIN: return "bg-amber-950/80 text-amber-300 border-amber-900/40";
      case UserRole.CASHIER: return "bg-sky-950/80 text-sky-300 border-sky-900/40";
      case UserRole.WAITER: return "bg-emerald-950/80 text-emerald-300 border-emerald-900/40";
      case UserRole.KITCHEN: return "bg-purple-950/80 text-purple-300 border-purple-900/40";
      default: return "bg-zinc-950/80 text-zinc-300 border-zinc-900/40";
    }
  };

  const getRoleArabicName = (role: UserRole) => {
    switch (role) {
      case UserRole.SUPER_ADMIN: return "أدمن عام";
      case UserRole.ADMIN: return "إدارة";
      case UserRole.CASHIER: return "محاسب";
      case UserRole.WAITER: return "قرصون";
      case UserRole.KITCHEN: return "مطبخ/بار";
      default: return "";
    }
  };

  // Kitchen alerts list
  const kitchenQuickAlerts = [
    { label: "فنجان قهوة جاهز ☕", text: "الطلب جاهز: فنجان قهوة سريع على البار!" },
    { label: "طلب الشاي والنعناع جاهز 🍵", text: "الطلب جاهز: كوب الشاي بالميرمية والنعنع جاهز!" },
    { label: "توست الجبنة والخدمة 🥪", text: "الطلب جاهز: شطيرة توست دافئة جاهزة للتسليم!" },
    { label: "كوكا كولا باردة 🥤", text: "الطلب جاهز: علبة الصودا الباردة على الرف!" },
    { label: "قفل شريحة لابتوب 🔌", text: "تنبيه: انتهى شحن طاولة Laptop ومستعدون للفحص!" },
  ];

  return (
    <div className="bg-[#0b120e]/95 rounded-2xl border border-emerald-950 shadow-2xl h-[72vh] flex flex-col overflow-hidden text-right">
      
      {/* Header Intercom Banner */}
      <div className="bg-[#0e2116] px-5 py-3.5 border-b border-emerald-950 flex justify-between items-center">
        <span className="text-[10px] bg-emerald-950/80 text-emerald-400 font-bold px-2 py-0.5 rounded-full font-mono border border-emerald-800/60">
          قنوات فورية
        </span>
        <div className="flex items-center gap-2">
          <MessageSquare size={18} className="text-emerald-400 drop-shadow-[0_0_5px_rgba(34,197,94,0.4)]" />
          <h3 className="font-sans font-bold text-sm text-white">محادثات الطاقم والطلبات الفورية / Chat Room</h3>
        </div>
      </div>

      {/* Message Stream */}
      <div className="flex-1 p-5 overflow-y-auto space-y-3.5 no-scrollbar bg-[#080d09]/60">
        {messages.length === 0 ? (
          <div className="text-center py-20 text-emerald-500/40 text-xs">
            لا تزال قائمة الرسائل فارغة. تواصل مع بقية الفريق أو أطلق إشارات الجاهزية.
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.senderId === currentEmployee.id;

            return (
              <div 
                key={msg.id} 
                className={`flex flex-col max-w-[85%] ${
                  isSelf ? 'mr-auto items-start' : 'ml-auto items-end'
                }`}
              >
                {/* Meta details */}
                <div className="flex items-center gap-1.5 mb-1 text-[10px] text-emerald-400/60 font-sans">
                  <span className="font-mono">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  <span className={`px-1.5 py-0.5 border rounded-full font-sans text-[8px] leading-none ${getRoleBadgeStyle(msg.senderRole)}`}>
                    {getRoleArabicName(msg.senderRole)}
                  </span>
                  <span className="font-bold text-emerald-200">{msg.senderName}</span>
                </div>

                {/* Message Bubble text */}
                <div 
                  className={`p-3 rounded-2xl text-xs sm:text-sm font-sans break-words ${
                    isSelf 
                      ? 'bg-emerald-600 text-white rounded-tr-none shadow-[0_0_12px_rgba(16,185,129,0.3)]' 
                      : 'bg-[#131d16] border border-emerald-950 text-emerald-100 rounded-tl-none shadow-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick alert bar for busy employees and BAR */}
      <div className="px-4 py-2 bg-[#0a0f0b] border-t border-emerald-950/60 overflow-x-auto whitespace-nowrap flex gap-1.5 no-scrollbar">
        {currentEmployee.role === UserRole.KITCHEN || currentEmployee.role === UserRole.SUPER_ADMIN ? (
          <>
            <span className="text-[9px] font-bold text-emerald-500/50 self-center pl-1 font-sans">إشعارات جاهزة:</span>
            {kitchenQuickAlerts.map((alert, i) => (
              <button
                key={i}
                onClick={() => handleQuickAlert(alert.text)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] bg-purple-950/85 hover:bg-purple-900/60 text-purple-300 border-purple-900/40 border rounded-lg transition-colors whitespace-nowrap font-serif"
              >
                <Coffee size={10} className="text-purple-400" />
                <span>{alert.label}</span>
              </button>
            ))}
          </>
        ) : (
          <>
            <span className="text-[9px] font-bold text-emerald-500/40 self-center pl-1 font-sans">إشعارات عامة:</span>
            <button
              onClick={() => handleQuickAlert(`يرجى من الصالة والقرصون تلبية طاولة جديدة وجاهزية كرت نت!`)}
              className="px-2.5 py-1 text-[10px] bg-emerald-950/65 hover:bg-emerald-900/40 text-emerald-300 border border-emerald-900/55 rounded-lg transition-colors"
            >
              مساعدة لتفعيل كرت شبكة 📶
            </button>
            <button
              onClick={() => handleQuickAlert(`المحاسب: يرجى جلب كاش فوري لتشطيب والتدقيق.`)}
              className="px-2.5 py-1 text-[10px] bg-emerald-950/65 hover:bg-emerald-900/40 text-emerald-300 border border-emerald-900/55 rounded-lg transition-colors"
            >
              استخراج جرف كاش 💸
            </button>
          </>
        )}
      </div>

      {/* Message input bar */}
      <form onSubmit={handleSend} className="p-3 border-t border-emerald-950 bg-[#0c120e] flex gap-2">
        <button
          type="submit"
          className="p-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition shadow-md flex items-center justify-center transform active:scale-95 glow-green-btn"
        >
          <Send size={15} className="rotate-180" />
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="اكتب رسالة للطاقم... Write text"
          className="flex-grow px-4 py-2 bg-[#060a07] border border-emerald-950 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 text-right text-emerald-100 leading-none"
        />
      </form>

    </div>
  );
};
