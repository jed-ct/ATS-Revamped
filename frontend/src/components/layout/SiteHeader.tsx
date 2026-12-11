"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";

interface SiteHeaderProps {
  isAdmin?: boolean;
}

export function SiteHeader({ isAdmin = false }: SiteHeaderProps) {
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navRef = useRef<HTMLElement | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const isScrolledRef = useRef(false);

  // Exact scroll hysteresis matching shared/template/footer.php (>100 on, <50 off)
  useEffect(() => {
    const getScrollTop = () =>
      window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;

    const updateHeaderScrollState = () => {
      window.requestAnimationFrame(() => {
        const scrollTop = getScrollTop();
        if (!isScrolledRef.current && scrollTop > 100) {
          isScrolledRef.current = true;
          setIsScrolled(true);
        } else if (isScrolledRef.current && scrollTop < 50) {
          isScrolledRef.current = false;
          setIsScrolled(false);
        }
      });
    };

    updateHeaderScrollState();
    window.addEventListener("scroll", updateHeaderScrollState, { passive: true });
    window.addEventListener("load", updateHeaderScrollState);
    return () => {
      window.removeEventListener("scroll", updateHeaderScrollState);
      window.removeEventListener("load", updateHeaderScrollState);
    };
  }, []);

  // Outside click closes mobile nav drawer
  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        navRef.current &&
        !navRef.current.contains(target) &&
        toggleBtnRef.current &&
        !toggleBtnRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [menuOpen]);

  // Escape key closes logout confirmation modal
  useEffect(() => {
    if (!logoutOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLogoutOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [logoutOpen]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await api.auth.logout();
    } finally {
      window.location.replace("/admin/login");
    }
  };

  const isHomeActive = isAdmin ? pathname === "/admin" : pathname === "/";
  const isAnalyticsActive = isAdmin
    ? pathname.startsWith("/admin/analytics")
    : pathname.startsWith("/analytics");
  const isNewsActive = isAdmin
    ? pathname.startsWith("/admin/news") || pathname.startsWith("/admin/featured-alumni")
    : pathname.startsWith("/news") || pathname.startsWith("/featured-alumni");
  const isGalleryActive = isAdmin
    ? pathname.startsWith("/admin/gallery")
    : pathname.startsWith("/gallery");
  const isSurveyActive = !isAdmin && pathname.startsWith("/survey");
  const isDatabaseActive = isAdmin && pathname.startsWith("/admin/database");

  const headerClass = [
    "combined-header",
    isAdmin ? "admin-mode" : "",
    isScrolled ? (isAdmin ? "scrolled-admin" : "scrolled") : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <header id="combined-header" className={headerClass}>
        <div className="header-inner-container">
          <a href={isAdmin ? "/admin" : "/"} className="logo-link">
            <img src="/assets/up-logo.png" alt="UP Logo" className="main-logo" />
            <div className="system-title-container">
              <div className="title-line-1">
                {isAdmin ? "Alumni Relations Office (Admin)" : "Alumni Relations Office"}
              </div>
              <div className="title-line-2">University of the Philippines Baguio</div>
            </div>
          </a>

          <button
            ref={toggleBtnRef}
            id="mobile-menu"
            type="button"
            className="menu-toggle"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen(true)}
          >
            <i className="fas fa-bars" />
          </button>

          <nav ref={navRef} id="nav-links" className={`nav-links${menuOpen ? " active" : ""}`}>
            <button
              type="button"
              className="nav-close-btn"
              aria-label="Close navigation menu"
              onClick={() => setMenuOpen(false)}
            >
              <i className="fas fa-times" />
            </button>
            <ul>
              <li className={isHomeActive ? "active" : ""}>
                <a href={isAdmin ? "/admin" : "/"}>Home</a>
              </li>
              <li className={isAnalyticsActive ? "active" : ""}>
                <a href={isAdmin ? "/admin/analytics" : "/analytics"}>Analytics</a>
              </li>
              <li className={isNewsActive ? "active" : ""}>
                <a href={isAdmin ? "/admin/news" : "/news"}>News</a>
              </li>
              <li className={isGalleryActive ? "active" : ""}>
                <a href={isAdmin ? "/admin/gallery" : "/gallery"}>Gallery</a>
              </li>
              {isAdmin ? (
                <>
                  <li className={isDatabaseActive ? "active" : ""}>
                    <a href="/admin/database">Database</a>
                  </li>
                  <li className="logout-item">
                    <button
                      type="button"
                      id="logout-btn"
                      className="logout-link"
                      aria-label="Logout"
                      onClick={() => {
                        setMenuOpen(false);
                        setLogoutOpen(true);
                      }}
                    >
                      <i className="fas fa-sign-out-alt" />
                      Logout
                    </button>
                  </li>
                </>
              ) : (
                <li className={isSurveyActive ? "active" : ""}>
                  <a href="/survey">Take the Survey!</a>
                </li>
              )}
            </ul>
          </nav>
        </div>
      </header>

      {isAdmin && (
        <div
          id="logout-overlay"
          className={`popup-overlay${logoutOpen ? " active" : ""}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLogoutOpen(false);
          }}
        >
          <div className="popup-modal" style={{ maxWidth: "420px" }}>
            <div className="popup-header">
              <h3>Confirm Logout</h3>
              <button
                type="button"
                className="popup-close"
                aria-label="Close"
                onClick={() => setLogoutOpen(false)}
              >
                &times;
              </button>
            </div>
            <div className="popup-body">
              <p>Are you sure you want to logout? You will be redirected to the login page.</p>
            </div>
            <div className="popup-footer">
              <button
                type="button"
                className="btn-clear-actions"
                onClick={() => setLogoutOpen(false)}
                disabled={loggingOut}
              >
                Cancel
              </button>
              <button
                type="button"
                id="confirm-logout-btn"
                className="btn-apply-actions"
                onClick={handleConfirmLogout}
                disabled={loggingOut}
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
