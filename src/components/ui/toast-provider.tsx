"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider as RadixToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";

type ToastInput = {
  title: string;
  description?: string;
  variant?: "default" | "destructive";
};

type ToastItem = ToastInput & { id: number };

const ToastContext = createContext<{
  toast: (input: ToastInput) => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const toast = useCallback((input: ToastInput) => {
    const id = ++nextId.current;
    setToasts((current) => [...current, { ...input, id }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  return (
    <RadixToastProvider swipeDirection="right">
      <ToastContext.Provider value={{ toast }}>
        {children}
        {toasts.map(({ id, title, description, variant }) => (
          <Toast
            key={id}
            onOpenChange={(open) => {
              if (!open) dismiss(id);
            }}
            variant={variant}
          >
            <div className="grid gap-1">
              <ToastTitle>{title}</ToastTitle>
              {description && <ToastDescription>{description}</ToastDescription>}
            </div>
            <ToastClose />
          </Toast>
        ))}
        <ToastViewport />
      </ToastContext.Provider>
    </RadixToastProvider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast, ToastProvider içinde kullanılmalıdır.");
  }
  return context;
}
