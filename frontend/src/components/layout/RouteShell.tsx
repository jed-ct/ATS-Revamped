"use client";

import React from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { BackToTopButton } from "./BackToTopButton";
import { AdminAuthGuard } from "./AdminAuthGuard";

interface RouteShellProps {
  isAdmin?: boolean;
  children: React.ReactNode;
}

export function RouteShell({ isAdmin = false, children }: RouteShellProps) {
  const inner = (
    <>
      <SiteHeader isAdmin={isAdmin} />
      {children}
      <BackToTopButton />
      <SiteFooter />
    </>
  );

  return isAdmin ? <AdminAuthGuard>{inner}</AdminAuthGuard> : inner;
}
