"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";

export function AdminLoginView() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Redirect already authenticated admin to /admin
  useEffect(() => {
    api.auth.me().then((user) => {
      if (user && user.role === "admin") {
        window.location.replace("/admin");
      }
    });
  }, []);

  // Reset loading state if restored from bfcache
  useEffect(() => {
    const onPageShow = () => setLoading(false);
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      await api.auth.login({ email: email.trim(), password, rememberMe });
      window.location.replace("/admin");
    } catch (err) {
      setError((err as Error).message || "Invalid email or password. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <img src="/assets/up-logo.png" alt="UP Logo" className="main-logo" />
          <h1>Alumni Relations Office</h1>
          <p>University of the Philippines Baguio</p>
        </div>

        <div className="login-body">
          <h1>Welcome, Admin!</h1>
          <p>Log in to manage the alumni tracer system.</p>

          {error && (
            <div className="error-message">
              <i className="fas fa-exclamation-circle" />
              <span>{error}</span>
            </div>
          )}

          <form id="loginForm" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                <i className="fas fa-envelope" style={{ marginRight: "6px" }} />
                Email Address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                className="form-input"
                placeholder="admin@upbaguio.edu.ph"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">
                <i className="fas fa-lock" style={{ marginRight: "6px" }} />
                Password
              </label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  id="passwordToggle"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((s) => !s)}
                >
                  <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`} />
                </button>
              </div>
            </div>

            <div className="form-footer">
              <div className="checkbox-group">
                <input
                  type="checkbox"
                  id="remember_me"
                  name="remember_me"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={loading}
                />
                <label htmlFor="remember_me">Remember me</label>
              </div>
            </div>

            <button
              type="submit"
              className={`btn-login${loading ? " loading" : ""}`}
              id="submitBtn"
              disabled={loading}
            >
              <i className="fas fa-sign-in-alt" style={{ marginRight: "8px" }} />
              Log In
            </button>
          </form>

          <div className="login-footer">
            <p>
              Don&apos;t have admin access? <a href="/">Return to Home</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
