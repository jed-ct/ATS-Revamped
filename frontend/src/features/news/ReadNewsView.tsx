"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatLongDate, getTodayDateInput, toDateInputValue } from "@/lib/format";
import { ToastContainer, useToasts } from "@/components/ui/ToastContainer";
import type { NewsArticle, NewsImageSlot } from "@/types/news";

const FALLBACK_IMAGES = [
  "/assets/aro_oblation.jpg",
  "/assets/aro_inanglaya.jpg",
  "/assets/aro_upb.jpg",
];

interface ReadNewsViewProps {
  articleId: number;
  isAdmin: boolean;
}

export function ReadNewsView({ articleId, isAdmin }: ReadNewsViewProps) {
  const { toasts, showToast, dismissToast } = useToasts();
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);

  // Admin modals
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSlot, setDeleteSlot] = useState<NewsImageSlot | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit state
  const [title, setTitle] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<[File | null, File | null, File | null]>([null, null, null]);
  const [previews, setPreviews] = useState<[string, string, string]>(["", "", ""]);

  const loadArticle = useCallback(async () => {
    setLoading(true);
    const data = await api.news.getById(articleId);
    setArticle(data);
    if (data && typeof document !== "undefined") {
      document.title = `ARO News - ${data.title}`;
    }
    setLoading(false);
  }, [articleId]);

  useEffect(() => {
    loadArticle();
  }, [loadArticle]);

  const realSlides: Array<{ slot: NewsImageSlot; url: string }> = [];
  if (article?.imageUrl) realSlides.push({ slot: "image_url", url: article.imageUrl });
  if (article?.image2) realSlides.push({ slot: "image_2", url: article.image2 });
  if (article?.image3) realSlides.push({ slot: "image_3", url: article.image3 });

  const slides =
    realSlides.length > 0
      ? realSlides.map((s) => ({ ...s, isReal: true }))
      : FALLBACK_IMAGES.map((url, idx) => ({
          slot: (["image_url", "image_2", "image_3"][idx] as NewsImageSlot),
          url,
          isReal: false,
        }));

  // 5000ms auto-advance hero slider
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const openEditModal = () => {
    if (!article) return;
    setTitle(article.title);
    setCreatedAt(toDateInputValue(article.createdAt) || getTodayDateInput());
    setSummary(article.contentSummary);
    setContent(article.content);
    setFiles([null, null, null]);
    setPreviews([article.imageUrl || "", article.image2 || "", article.image3 || ""]);
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!article) return;
    setSaving(true);
    try {
      await api.news.update(article.id, {
        title,
        createdAt,
        contentSummary: summary,
        content,
        image: files[0],
        image2: files[1],
        image3: files[2],
      });
      setEditOpen(false);
      showToast("success", "Updated", "Article updated successfully.");
      await loadArticle();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Failed to update article.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteImage = async () => {
    if (!article || !deleteSlot) return;
    setSaving(true);
    try {
      await api.news.deleteImage(article.id, deleteSlot);
      setDeleteSlot(null);
      setSlideIdx(0);
      showToast("success", "Removed", "Image removed successfully.");
      await loadArticle();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Failed to remove image.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!article) return;
    setSaving(true);
    try {
      await api.news.delete(article.id, deletePassword);
      showToast("success", "Deleted", "Article deleted successfully.");
      window.setTimeout(() => {
        window.location.href = "/admin/news?view=news";
      }, 600);
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Incorrect password.");
      setSaving(false);
    }
  };

  const backHref = isAdmin ? "/admin/news?view=news" : "/news?view=news";

  if (loading) {
    return (
      <main className="article-container">
        <p style={{ textAlign: "center", padding: "60px 0", color: "var(--light-gray)" }}>
          Loading article...
        </p>
      </main>
    );
  }

  if (!article) {
    return (
      <main className="article-container">
        <div className="error-state">
          <i className="far fa-newspaper" />
          <h2>Article Not Found</h2>
          <p>The news article you are looking for may have been removed.</p>
          <a href={backHref} className="back-to-news" style={{ marginTop: "20px" }}>
            <i className="fas fa-arrow-left" /> Go Back
          </a>
        </div>
      </main>
    );
  }

  const safeSlideIdx = slideIdx % slides.length;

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
          <i className="fas fa-arrow-left" /> Go Back
        </a>

        {isAdmin && (
          <div style={{ display: "flex", gap: "10px" }}>
            <button type="button" className="btn-action-edit" onClick={openEditModal}>
              <i className="fas fa-edit" /> Edit Article
            </button>
            <button
              type="button"
              className="btn-delete"
              onClick={() => {
                setDeletePassword("");
                setDeleteOpen(true);
              }}
            >
              <i className="fas fa-trash-alt" /> Delete Article
            </button>
          </div>
        )}
      </div>

      <header className="article-header">
        <span className="article-category">General News</span>
        <h1 className="article-title">{article.title}</h1>
        <div className="article-meta">
          <span>
            <i className="far fa-calendar-alt" /> {formatLongDate(article.createdAt)}
          </span>
          <span>
            <i className="fas fa-user-edit" /> By Alumni Relations Office
          </span>
        </div>
      </header>

      <div className="hero-slider" id="newsCarousel">
        <div className="hero-slides">
          {slides.map((s, idx) => (
            <div key={`${s.slot}-${idx}`} className={`hero-slide${idx === safeSlideIdx ? " active" : ""}`}>
              <img src={s.url} alt={`${article.title} slide ${idx + 1}`} />
              {isAdmin && s.isReal && (
                <button
                  type="button"
                  className="btn-delete-image"
                  title="Delete this image"
                  onClick={() => setDeleteSlot(s.slot)}
                >
                  <i className="fas fa-trash-alt" />
                </button>
              )}
            </div>
          ))}
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              className="slider-arrow slider-prev"
              aria-label="Previous image"
              onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
            >
              <i className="fas fa-chevron-left" />
            </button>
            <button
              type="button"
              className="slider-arrow slider-next"
              aria-label="Next image"
              onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
            >
              <i className="fas fa-chevron-right" />
            </button>
            <div className="slider-dots">
              {slides.map((_, idx) => (
                <span
                  key={idx}
                  className={`slider-dot${idx === safeSlideIdx ? " active" : ""}`}
                  onClick={() => setSlideIdx(idx)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <article className="article-content">
        {article.contentSummary && (
          <p style={{ fontWeight: 700, whiteSpace: "pre-line" }}>{article.contentSummary}</p>
        )}
        <div style={{ whiteSpace: "pre-line" }}>{article.content}</div>
      </article>

      {/* Admin Edit Modal */}
      {isAdmin && editOpen && (
        <div
          id="editNewsModal"
          className="popup-overlay active"
          onClick={() => setEditOpen(false)}
        >
          <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Edit News Article</h3>
              <button type="button" className="popup-close" onClick={() => setEditOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="popup-body">
                <div className="form-group">
                  <label className="form-label">
                    Title <span className="required">*</span>
                  </label>
                  <input
                    className="form-control"
                    type="text"
                    required
                    maxLength={255}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Publish Date <span className="required">*</span>
                  </label>
                  <input
                    className="form-control"
                    type="date"
                    required
                    max={getTodayDateInput()}
                    value={createdAt}
                    onChange={(e) => setCreatedAt(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Summary <span className="required">*</span>
                  </label>
                  <textarea
                    className="form-control"
                    required
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Full Content <span className="required">*</span>
                  </label>
                  <textarea
                    className="form-control"
                    rows={5}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                </div>
                {([0, 1, 2] as const).map((slot) => (
                  <div className="form-group" key={slot}>
                    <label className="form-label">Image {slot + 1}</label>
                    <div className={`image-upload-wrapper${previews[slot] ? "" : " no-image"}`}>
                      <img className="image-preview" src={previews[slot] || undefined} alt="Preview" />
                      <div className="image-placeholder">
                        <i className="fas fa-image" />
                      </div>
                      <input
                        className="file-input"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0] || null;
                          const nextF: [File | null, File | null, File | null] = [...files];
                          nextF[slot] = f;
                          setFiles(nextF);
                          if (f) {
                            const r = new FileReader();
                            r.onload = () =>
                              setPreviews((prev) => {
                                const c: [string, string, string] = [...prev];
                                c[slot] = String(r.result || "");
                                return c;
                              });
                            r.readAsDataURL(f);
                          }
                        }}
                      />
                    </div>
                  </div>
                ))}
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
                  {saving ? "Saving..." : "Update Article"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Single Image Confirmation */}
      {isAdmin && deleteSlot && (
        <div id="confirmModal" className="popup-overlay active">
          <div className="popup-modal" style={{ maxWidth: "420px" }}>
            <div className="popup-header">
              <h3>Remove Image</h3>
              <button type="button" className="popup-close" onClick={() => setDeleteSlot(null)}>
                &times;
              </button>
            </div>
            <div className="popup-body">
              <p>Are you sure you want to remove this image from the article?</p>
            </div>
            <div className="popup-footer">
              <button
                type="button"
                className="btn-clear-actions"
                onClick={() => setDeleteSlot(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-apply-actions"
                disabled={saving}
                onClick={handleDeleteImage}
              >
                {saving ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Article Modal */}
      {isAdmin && deleteOpen && (
        <div id="deleteNewsModal" className="popup-overlay active">
          <div className="popup-modal" style={{ maxWidth: "440px" }}>
            <div className="popup-header">
              <h3>Delete Article</h3>
              <button type="button" className="popup-close" onClick={() => setDeleteOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleDeleteArticle}>
              <div className="popup-body">
                <p style={{ marginBottom: "14px" }}>
                  Enter your admin password to permanently delete this article.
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
