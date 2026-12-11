"use client";

import React, { useCallback, useState } from "react";

export interface ToastItem {
  id: number;
  type: "success" | "error";
  title: string;
  message: string;
}

export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((type: "success" | "error", title: string, message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, title, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, showToast, dismissToast };
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      id="toastContainer"
      style={{
        position: "fixed",
        top: "90px",
        right: "20px",
        zIndex: 10050,
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        maxWidth: "380px",
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast-notification toast-${t.type} show`}
          style={{
            background: "#ffffff",
            borderLeft: `5px solid ${t.type === "success" ? "#094424" : "#B43C25"}`,
            boxShadow: "0 10px 25px rgba(0, 0, 0, 0.15)",
            borderRadius: "8px",
            padding: "14px 18px",
            display: "flex",
            alignItems: "flex-start",
            gap: "12px",
            minWidth: "280px",
          }}
        >
          <i
            className={`fas ${t.type === "success" ? "fa-check-circle" : "fa-exclamation-circle"}`}
            style={{
              color: t.type === "success" ? "#094424" : "#B43C25",
              fontSize: "1.25rem",
              marginTop: "2px",
            }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#222" }}>{t.title}</div>
            <div style={{ fontSize: "0.85rem", color: "#555", marginTop: "2px" }}>{t.message}</div>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            style={{
              background: "none",
              border: "none",
              color: "#999",
              fontSize: "1.1rem",
              cursor: "pointer",
              lineHeight: 1,
            }}
            aria-label="Dismiss notification"
          >
            &times;
          </button>
        </div>
      ))}
    </div>
  );
}
