import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Tick02Icon as CheckCircle2,
  InformationCircleIcon as Info,
  CancelCircleIcon as XCircle,
} from 'hugeicons-react';

// =====================================================================
// اعلان‌های لحظه‌ای رابط کاربری (toast) — ساده و بدون وابستگی به store
// =====================================================================

export type ToastKind = 'success' | 'info' | 'error';

interface ToastItem {
  id: number;
  text: string;
  kind: ToastKind;
}

let listeners: Array<(t: ToastItem) => void> = [];
let counter = 0;

export function toast(text: string, kind: ToastKind = 'success'): void {
  counter += 1;
  const item = { id: counter, text, kind };
  listeners.forEach((l) => l(item));
}

const KIND_ICON: Record<ToastKind, React.ComponentType<{ size?: number | string }>> = {
  success: CheckCircle2,
  info: Info,
  error: XCircle,
};

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const listener = (t: ToastItem) => {
      setItems((prev) => [...prev.slice(-3), t]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== t.id));
      }, 3600);
    };
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => {
          const Icon = KIND_ICON[t.kind];
          return (
            <motion.div
              key={t.id}
              className={`toast-stack__item toast-stack__item--${t.kind}`}
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            >
              <Icon size={17} />
              <span>{t.text}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
