import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = "نعم، متأكد واحذف الآن",
  cancelLabel = "تراجع وإلغاء الأمر",
  onConfirm,
  onCancel,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm">
          {/* Backdrop wrapper animation */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 cursor-pointer"
            onClick={onCancel}
          />

          {/* Modal box */}
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 15 }}
            transition={{ type: 'spring', damping: 24, stiffness: 350 }}
            className="relative bg-[#0d1425] border border-rose-950/80 rounded-3xl p-6 max-w-md w-full shadow-[0_20px_50px_rgba(224,30,74,0.18)] text-right z-10 space-y-4 font-sans"
            id="confirmation-dialog-box"
          >
            {/* Elegant warning icon header line */}
            <div className="flex items-start justify-between gap-3 flex-row-reverse pb-1 border-b border-rose-950/30">
              <div className="flex items-center gap-2 flex-row-reverse text-rose-450">
                <div className="p-2 bg-rose-950/40 rounded-xl border border-rose-900/30 text-rose-500">
                  <AlertTriangle size={20} />
                </div>
                <h3 className="text-sm font-black text-white">{title}</h3>
              </div>
              <button
                onClick={onCancel}
                className="p-1 text-slate-500 hover:text-white hover:bg-slate-900 rounded-lg transition"
              >
                <X size={16} />
              </button>
            </div>

            {/* Message info */}
            <div className="text-xs text-rose-200/90 leading-6 whitespace-pre-line py-1">
              {message}
            </div>

            {/* Danger alert badge */}
            <div className="p-3 bg-[#1e131d]/60 border border-rose-955/20 rounded-2xl flex items-center gap-2 justify-end text-[10px] text-rose-400">
              <span>تحذير: هذا الإجراء نهائي ويفصل المستندات تماماً ولا رجعة فيه.</span>
              <Trash2 size={12} className="text-rose-500 flex-shrink-0" />
            </div>

            {/* Custom footer buttons */}
            <div className="flex gap-2.5 pt-2">
              <button
                onClick={onConfirm}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all text-center cursor-pointer"
              >
                <Trash2 size={14} />
                <span>{confirmLabel}</span>
              </button>

              <button
                onClick={onCancel}
                className="flex-1 py-2.5 bg-[#172138] border border-slate-800 hover:bg-[#1a2641] text-slate-300 text-xs font-bold rounded-xl active:scale-95 transition-all text-center cursor-pointer"
              >
                <span>{cancelLabel}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
