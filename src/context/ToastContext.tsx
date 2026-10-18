'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X, HelpCircle } from 'lucide-react';
import { sound } from '@/lib/sound';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

interface ToastContextType {
  toast: {
    success: (msg: string) => void;
    error: (msg: string) => void;
    info: (msg: string) => void;
  };
  showConfirm: (opts: ConfirmOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmOptions | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);

    if (type === 'success') {
      sound.playSuccess();
    } else {
      sound.playPing();
    }

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showConfirm = useCallback((opts: ConfirmOptions) => {
    sound.playPing();
    setConfirmDialog(opts);
  }, []);

  const handleConfirmAction = async () => {
    if (!confirmDialog) return;
    setConfirmLoading(true);
    try {
      await confirmDialog.onConfirm();
    } finally {
      setConfirmLoading(false);
      setConfirmDialog(null);
    }
  };

  const toast = {
    success: (msg: string) => addToast('success', msg),
    error: (msg: string) => addToast('error', msg),
    info: (msg: string) => addToast('info', msg),
  };

  return (
    <ToastContext.Provider value={{ toast, showConfirm }}>
      {children}

      {/* Floating Toasts Stack */}
      <div className="fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 p-4 rounded-2xl shadow-2xl backdrop-blur-xl border transition-all animate-in fade-in slide-in-from-bottom-3 duration-300 ${
              item.type === 'success'
                ? 'bg-[#06180E]/95 border-emerald-500/50 text-emerald-200 shadow-[0_0_25px_rgba(34,197,94,0.25)]'
                : item.type === 'error'
                ? 'bg-[#200A0A]/95 border-red-500/50 text-red-200 shadow-[0_0_25px_rgba(239,68,68,0.25)]'
                : 'bg-[#0E1811]/95 border-emerald-500/30 text-stone-200'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs font-bold leading-snug">
              {item.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              {item.type === 'error' && <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />}
              {item.type === 'info' && <Info className="w-4 h-4 text-emerald-400 shrink-0" />}
              <span>{item.message}</span>
            </div>
            <button
              onClick={() => removeToast(item.id)}
              className="p-1 text-stone-400 hover:text-white rounded-lg transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* High-End Dark Luxury Confirmation Dialog Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-[#09150E] border border-emerald-500/40 rounded-3xl p-6 sm:p-7 shadow-[0_0_50px_rgba(34,197,94,0.2)] text-stone-100 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                  confirmDialog.isDestructive
                    ? 'bg-red-500/20 border-red-500/30 text-red-400'
                    : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                }`}
              >
                {confirmDialog.isDestructive ? (
                  <AlertCircle className="w-6 h-6" />
                ) : (
                  <HelpCircle className="w-6 h-6" />
                )}
              </div>
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  {confirmDialog.title}
                </h3>
                <p className="text-xs text-stone-300 leading-relaxed">
                  {confirmDialog.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={confirmLoading}
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2.5 rounded-xl border border-emerald-500/25 bg-[#060C08] text-xs font-bold text-stone-300 hover:text-white hover:border-emerald-500/50 transition-all disabled:opacity-50"
              >
                {confirmDialog.cancelText || 'Bekor qilish'}
              </button>
              <button
                type="button"
                disabled={confirmLoading}
                onClick={handleConfirmAction}
                className={`px-5 py-2.5 rounded-xl text-xs font-black shadow-lg transition-all disabled:opacity-50 ${
                  confirmDialog.isDestructive
                    ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-900/40'
                    : 'btn-neon shadow-emerald-500/30'
                }`}
              >
                {confirmLoading ? '...' : confirmDialog.confirmText || 'Tasdiqlash'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
