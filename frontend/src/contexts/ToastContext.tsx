import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

export interface ToastContextValue {
  toasts: Toast[];
  push: (message: string, type?: ToastType) => number;
  success: (message: string) => number;
  error: (message: string) => number;
  info: (message: string) => number;
  warning: (message: string) => number;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const timers = useRef<number[]>([]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const push = useCallback((message: string, type: ToastType = 'info'): number => {
    const id = nextId.current;
    nextId.current += 1;
    setToasts((previous) => [...previous, { id, message, type }]);
    const timer = window.setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id));
      timers.current = timers.current.filter((item) => item !== timer);
    }, 5000);
    timers.current.push(timer);
    return id;
  }, []);

  const success = useCallback((message: string) => push(message, 'success'), [push]);
  const error = useCallback((message: string) => push(message, 'error'), [push]);
  const info = useCallback((message: string) => push(message, 'info'), [push]);
  const warning = useCallback((message: string) => push(message, 'warning'), [push]);

  const value = useMemo<ToastContextValue>(() => ({
    toasts,
    push,
    success,
    error,
    info,
    warning,
  }), [toasts, push, success, error, info, warning]);

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
