"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface AdminAuthGuardProps {
  children: React.ReactNode;
}

export function AdminAuthGuard({ children }: AdminAuthGuardProps) {
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    api.auth.me().then((user) => {
      if (!active) return;
      if (!user || user.role !== "admin") {
        window.location.replace("/admin/login");
      } else {
        setAuthorized(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (!authorized) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--light-gray)",
          fontWeight: 600,
        }}
      >
        Verifying admin session...
      </div>
    );
  }

  return <>{children}</>;
}
