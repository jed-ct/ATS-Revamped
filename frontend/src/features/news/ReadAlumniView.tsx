"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatLongDate } from "@/lib/format";
import { ToastContainer, useToasts } from "@/components/ui/ToastContainer";
import type { FeaturedAlumnus } from "@/types/news";

interface ReadAlumniViewProps {
  alumniId: number;
  isAdmin: boolean;
}

export function ReadAlumniView({ alumniId, isAdmin }: ReadAlumniViewProps) {
  const { toasts, showToast, dismissToast } = useToasts();
  const [alumnus, setAlumnus] = useState<FeaturedAlumnus | null>(null);
  const [loading, setLoading] = useState(true);

  const [editOpen, setEditOpen] = useState(false);
  const [deletePhotoOpen, setDeletePhotoOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [degree, setDegree] = useState("");
  const [story, setStory] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  const loadAlumni = useCallback(async () => {
    setLoading(true);
    const data = await api.featuredAlumni.getById(alumniId);
    setAlumnus(data);
    if (data && typeof document !== "undefined") {
      document.title = `Featured Alumni - ${data.alumniName}`;
    }
    setLoading(false);
  }, [alumniId]);

  useEffect(() => {
    loadAlumni();
  }, [loadAlumni]);

  const openEdit = () => {
    if (!alumnus) return;
    setName(alumnus.alumniName);
    setDegree(alumnus.degreeName || "");
    setStory(alumnus.shortStory);
    setFile(null);
    setPreview(alumnus.imageUrl || "");
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alumnus) return;
    setSaving(true);
    try {
      await api.featuredAlumni.update(alumnus.id, {
        alumniName: name,
        degreeName: degree,
        shortStory: story,
        image: file,
      });
      setEditOpen(false);
      showToast("success", "Updated", "Featured alumni updated successfully.");
      await loadAlumni();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePhoto = async () => {
    if (!alumnus) return;
    setSaving(true);
    try {
      await api.featuredAlumni.deleteImage(alumnus.id);
      setDeletePhotoOpen(false);
      showToast("success", "Removed", "Profile photo removed.");
      await loadAlumni();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Failed to remove photo.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alumnus) return;
    setSaving(true);
    try {
      await api.featuredAlumni.delete(alumnus.id, deletePassword);
      showToast("success", "Deleted", "Featured alumni deleted successfully.");
      window.setTimeout(() => {
        window.location.href = "/admin/news?view=featured";
      }, 600);
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Incorrect password.");
      setSaving(false);
    }
  };

  const backHref = isAdmin ? "/admin/news?view=featured" : "/news?view=featured";

  if (loading) {
    return (
      <main className="article-container">
        <p style={{ textAlign: "center", padding: "60px 0", color: "var(--light-gray)" }}>
          Loading profile...
        </p>
      </main>
    );
  }

  if (!alumnus) {
    return (
      <main className="article-container">
        <div className="error-state">
          <i className="fas fa-user-graduate" />
          <h2>Featured Alumni Not Found</h2>
          <a href={backHref} className="back-to-news" style={{ marginTop: "20px" }}>
            <i className="fas fa-arrow-left" /> GO BACK
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="article-container">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <a href={backHref} className="back-to-news" style={{ marginBottom: 0 }}>
          <i className="fas fa-arrow-left" /> GO BACK
        </a>

        {isAdmin && (
          <div style={{ display: "flex", gap: "10px" }}>
            <button type="button" className="btn-action-edit" onClick={openEdit}>
              <i className="fas fa-edit" /> Edit Alumni
            </button>
            <button
              type="button"
              className="btn-delete"
              onClick={() => {
                setDeletePassword("");
                setDeleteOpen(true);
              }}
            >
              <i className="fas fa-trash-alt" /> Delete Alumni
            </button>
          </div>
        )}
      </div>

      <header className="article-header">
        <span className="article-category">
          <i className="fas fa-star" /> Featured Alumni
        </span>
        <h1 className="article-title">{alumnus.alumniName}</h1>
        <div className="article-credentials">
          {alumnus.degreeName && (
            <span>
              <i className="fas fa-graduation-cap" /> {alumnus.degreeName}
            </span>
          )}
          <span>
            <i className="far fa-calendar-alt" /> {formatLongDate(alumnus.createdAt)}
          </span>
        </div>
      </header>

      <div className="hero-slider alumni-hero" style={{ position: "relative" }}>
        <div className="hero-slides">
          <div className="hero-slide active">
            <img src={alumnus.imageUrl || "/assets/aro_upb.jpg"} alt={alumnus.alumniName} />
            {isAdmin && alumnus.imageUrl && (
              <button
                type="button"
                className="btn-delete-image"
                title="Remove profile photo"
                onClick={() => setDeletePhotoOpen(true)}
              >
                <i className="fas fa-trash-alt" />
              </button>
            )}
          </div>
        </div>
      </div>

      <article className="article-content">
        <div style={{ whiteSpace: "pre-line" }}>{alumnus.shortStory}</div>
      </article>

      {isAdmin && editOpen && (
        <div
          id="editAlumniModal"
          className="popup-overlay active"
          onClick={() => setEditOpen(false)}
        >
          <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Edit Featured Alumni</h3>
              <button type="button" className="popup-close" onClick={() => setEditOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="popup-body">
                <div className="form-group">
                  <label className="form-label">
                    Alumni Name <span className="required">*</span>
                  </label>
                  <input
                    className="form-control"
                    type="text"
                    required
                    maxLength={255}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Degree / Credentials</label>
                  <input
                    className="form-control"
                    type="text"
                    maxLength={255}
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Story <span className="required">*</span>
                  </label>
                  <textarea
                    className="form-control"
                    rows={5}
                    required
                    value={story}
                    onChange={(e) => setStory(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Profile Photo</label>
                  <div className={`image-upload-wrapper${preview ? "" : " no-image"}`}>
                    <img className="image-preview" src={preview || undefined} alt="Preview" />
                    <div className="image-placeholder">
                      <i className="fas fa-user" />
                    </div>
                    <input
                      className="file-input"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setFile(f);
                        if (f) {
                          const r = new FileReader();
                          r.onload = () => setPreview(String(r.result || ""));
                          r.readAsDataURL(f);
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setEditOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-apply-actions" disabled={saving}>
                  {saving ? "Saving..." : "Update Alumni"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAdmin && deletePhotoOpen && (
        <div id="confirmModal" className="popup-overlay active">
          <div className="popup-modal" style={{ maxWidth: "420px" }}>
            <div className="popup-header">
              <h3>Remove Photo</h3>
              <button
                type="button"
                className="popup-close"
                onClick={() => setDeletePhotoOpen(false)}
              >
                &times;
              </button>
            </div>
            <div className="popup-body">
              <p>Are you sure you want to remove this featured alumni profile photo?</p>
            </div>
            <div className="popup-footer">
              <button
                type="button"
                className="btn-clear-actions"
                onClick={() => setDeletePhotoOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-apply-actions"
                disabled={saving}
                onClick={handleDeletePhoto}
              >
                {saving ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}

      {isAdmin && deleteOpen && (
        <div id="deleteAlumniModal" className="popup-overlay active">
          <div className="popup-modal" style={{ maxWidth: "440px" }}>
            <div className="popup-header">
              <h3>Delete Featured Alumni</h3>
              <button type="button" className="popup-close" onClick={() => setDeleteOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleDeleteRecord}>
              <div className="popup-body">
                <p style={{ marginBottom: "14px" }}>
                  Enter your admin password to permanently delete{" "}
                  <strong>{alumnus.alumniName}</strong>.
                </p>
                <div style={{ position: "relative" }}>
                  <input
                    className="form-control"
                    type={showPwd ? "text" : "password"}
                    required
                    placeholder="Admin password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#666",
                    }}
                  >
                    <i className={`fas ${showPwd ? "fa-eye-slash" : "fa-eye"}`} />
                  </button>
                </div>
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setDeleteOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-apply-actions"
                  disabled={saving || !deletePassword.trim()}
                >
                  {saving ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
