"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { formatLongDate, getTodayDateInput } from "@/lib/format";
import { ToastContainer, useToasts } from "@/components/ui/ToastContainer";
import type { AlbumDetail, AlbumPhoto } from "@/types/gallery";

interface QueuedPhoto {
  id: string;
  file: File;
  previewUrl: string;
  caption: string;
}

function normalizeFileCore(filename: string): string {
  return filename
    .replace(/\.[^/.]+$/, "")
    .replace(/\s*\(\d+\)\s*$/, "")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();
}

interface GalleryAlbumDetailViewProps {
  albumId: number;
  isAdmin: boolean;
}

export function GalleryAlbumDetailView({ albumId, isAdmin }: GalleryAlbumDetailViewProps) {
  const { toasts, showToast, dismissToast } = useToasts();
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  // Lightbox
  const [lightboxPhoto, setLightboxPhoto] = useState<AlbumPhoto | null>(null);

  // Admin Modals
  const [editAlbumOpen, setEditAlbumOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");

  const [editCaptionPhoto, setEditCaptionPhoto] = useState<AlbumPhoto | null>(null);
  const [captionText, setCaptionText] = useState("");

  const [addPhotosOpen, setAddPhotosOpen] = useState(false);
  const [queuedPhotos, setQueuedPhotos] = useState<QueuedPhoto[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 2-step Password Delete (Album or Photo)
  const [deleteStep1, setDeleteStep1] = useState<{
    type: "album" | "photo";
    id: number;
    label: string;
  } | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [deleteStep2Open, setDeleteStep2Open] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setAppliedSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const loadAlbum = useCallback(async () => {
    setLoading(true);
    const data = await api.gallery.getAlbum(albumId, appliedSearch);
    setAlbum(data);
    if (data && typeof document !== "undefined") {
      document.title = `ARO - ${data.title}`;
    }
    setLoading(false);
  }, [albumId, appliedSearch]);

  useEffect(() => {
    loadAlbum();
  }, [loadAlbum]);

  // Escape closes lightbox
  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxPhoto(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightboxPhoto]);

  const handleSaveAlbumDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!album) return;
    setBusy(true);
    try {
      await api.gallery.updateAlbum(album.id, { title: editTitle, eventDate: editDate });
      setEditAlbumOpen(false);
      showToast("success", "Updated", "Album details updated successfully.");
      await loadAlbum();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCaption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCaptionPhoto) return;
    setBusy(true);
    try {
      await api.gallery.editCaption(editCaptionPhoto.id, captionText);
      setEditCaptionPhoto(null);
      showToast("success", "Updated", "Photo caption saved.");
      await loadAlbum();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Failed to update caption.");
    } finally {
      setBusy(false);
    }
  };

  const handleFilesAdded = async (fileList: FileList | File[]) => {
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith("image/")) {
        showToast("error", "Invalid File", `"${file.name}" is not an image.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast("error", "File Too Large", `"${file.name}" exceeds 10MB.`);
        continue;
      }
      const core = normalizeFileCore(file.name);
      if (queuedPhotos.some((q) => normalizeFileCore(q.file.name) === core || q.file.size === file.size)) {
        showToast("error", "Duplicate", `"${file.name}" is already queued.`);
        continue;
      }
      if (await api.gallery.checkDuplicateImage(file.name)) {
        showToast("error", "Duplicate", `"${file.name}" already exists in the gallery.`);
        continue;
      }
      setQueuedPhotos((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random()}`, file, previewUrl: URL.createObjectURL(file), caption: "" },
      ]);
    }
  };

  const handleUploadPhotos = async () => {
    if (!album || queuedPhotos.length === 0) return;
    setBusy(true);
    try {
      await api.gallery.addPhotos(
        album.id,
        queuedPhotos.map((q) => ({ file: q.file, caption: q.caption }))
      );
      queuedPhotos.forEach((q) => URL.revokeObjectURL(q.previewUrl));
      setQueuedPhotos([]);
      setAddPhotosOpen(false);
      showToast("success", "Uploaded", "Photos added to album.");
      await loadAlbum();
    } catch (err) {
      showToast("error", "Upload Failed", (err as Error).message || "Could not upload photos.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyDeletePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteStep1) return;
    setBusy(true);
    try {
      if (deleteStep1.type === "album") {
        await api.gallery.deleteAlbum(deleteStep1.id, deletePassword, true);
      } else {
        await api.gallery.deletePhoto(deleteStep1.id, deletePassword, true);
      }
      setDeleteStep2Open(true);
    } catch (err) {
      showToast("error", "Verification Failed", (err as Error).message || "Incorrect password.");
    } finally {
      setBusy(false);
    }
  };

  const handleExecuteDelete = async () => {
    if (!deleteStep1) return;
    setBusy(true);
    try {
      if (deleteStep1.type === "album") {
        await api.gallery.deleteAlbum(deleteStep1.id, deletePassword, false);
        showToast("success", "Deleted", "Album deleted successfully.");
        window.setTimeout(() => {
          window.location.href = "/admin/gallery";
        }, 500);
      } else {
        await api.gallery.deletePhoto(deleteStep1.id, deletePassword, false);
        setDeleteStep2Open(false);
        setDeleteStep1(null);
        setDeletePassword("");
        showToast("success", "Deleted", "Photo removed successfully.");
        await loadAlbum();
      }
    } catch (err) {
      showToast("error", "Deletion Failed", (err as Error).message || "Failed to delete item.");
    } finally {
      setBusy(false);
    }
  };

  const backHref = isAdmin ? "/admin/gallery" : "/gallery";

  return (
    <main className="gallery-container" id="main-gallery-area">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {loading ? (
        <p style={{ textAlign: "center", padding: "60px 0", color: "var(--light-gray)" }}>
          Loading album...
        </p>
      ) : !album ? (
        <div className="empty-state">
          <i className="fas fa-exclamation-triangle" />
          <h2>Album Not Found</h2>
          <a href={backHref} className="back-link" style={{ marginTop: "20px" }}>
            RETURN TO GALLERY
          </a>
        </div>
      ) : (
        <>
          <div className="global-toolbar">
            <a
              href={backHref}
              className="back-link"
              style={{ margin: 0, padding: "0 20px", height: "44px", borderRadius: "6px", display: "flex" }}
            >
              <i className="fas fa-arrow-left" /> BACK TO ALBUMS
            </a>
            <div className="search-container">
              <i className="fas fa-search search-icon" />
              <input
                type="text"
                id="gallerySearch"
                className="search-bar"
                placeholder="Search photo captions..."
                maxLength={255}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <i
                className="fas fa-times clear-search-icon"
                id="clearPhotoSearchBtn"
                title="Clear Search"
                style={{ display: searchInput ? "block" : "none" }}
                onClick={() => {
                  setSearchInput("");
                  setAppliedSearch("");
                }}
              />
            </div>

            {isAdmin && (
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn-admin-add"
                  onClick={() => {
                    setQueuedPhotos([]);
                    setAddPhotosOpen(true);
                  }}
                >
                  <i className="fas fa-plus" /> Add Photos
                </button>
                <button
                  type="button"
                  className="btn-admin-edit"
                  onClick={() => {
                    setEditTitle(album.title);
                    setEditDate(album.eventDate);
                    setEditAlbumOpen(true);
                  }}
                >
                  <i className="fas fa-edit" /> Edit Details
                </button>
                <button
                  type="button"
                  className="btn-admin-delete"
                  onClick={() => {
                    setDeletePassword("");
                    setDeleteStep2Open(false);
                    setDeleteStep1({ type: "album", id: album.id, label: album.title });
                  }}
                >
                  <i className="fas fa-trash-alt" /> Delete Album
                </button>
              </div>
            )}
          </div>

          <h1 className="banner-title">{album.title}</h1>
          <div className="album-meta">
            <span>
              <i className="fas fa-calendar-alt" /> {formatLongDate(album.eventDate)}
            </span>
          </div>

          <div id="dynamic-gallery-wrapper">
            {album.photos.length > 0 ? (
              <div className="photos-grid">
                {album.photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="photo-item"
                    onClick={() => setLightboxPhoto(photo)}
                  >
                    <img src={photo.imageUrl} alt={photo.caption || "Gallery Image"} />
                    {isAdmin && (
                      <div
                        className="photo-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="photo-action-btn edit"
                          title="Edit Caption"
                          onClick={() => {
                            setCaptionText(photo.caption || "");
                            setEditCaptionPhoto(photo);
                          }}
                        >
                          <i className="fas fa-edit" />
                        </button>
                        <button
                          type="button"
                          className="photo-action-btn delete"
                          title="Delete Photo"
                          onClick={() => {
                            setDeletePassword("");
                            setDeleteStep2Open(false);
                            setDeleteStep1({
                              type: "photo",
                              id: photo.id,
                              label: photo.caption || "this photo",
                            });
                          }}
                        >
                          <i className="fas fa-trash-alt" />
                        </button>
                      </div>
                    )}
                    {photo.caption && (
                      <div className="photo-overlay">
                        <p className="photo-caption">{photo.caption}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <i className="fas fa-images" />
                <h2>No photos found</h2>
                <p>Try adjusting your search terms.</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Lightbox Modal */}
      <div
        id="lightbox"
        className={`lightbox-modal${lightboxPhoto ? " show" : ""}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setLightboxPhoto(null);
        }}
      >
        <span
          className="lightbox-close"
          id="lightbox-close"
          onClick={() => setLightboxPhoto(null)}
        >
          &times;
        </span>
        {lightboxPhoto && (
          <>
            <img
              className="lightbox-content"
              id="lightbox-img"
              src={lightboxPhoto.imageUrl}
              alt={lightboxPhoto.caption || "Gallery Photo"}
            />
            <div className="lightbox-caption" id="lightbox-caption">
              {lightboxPhoto.caption}
            </div>
          </>
        )}
      </div>

      {/* Admin Edit Album Details Modal */}
      {isAdmin && editAlbumOpen && (
        <div
          id="editAlbumOverlay"
          className="popup-overlay active"
          onClick={() => setEditAlbumOpen(false)}
        >
          <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Edit Album Details</h3>
              <button type="button" className="popup-close" onClick={() => setEditAlbumOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveAlbumDetails}>
              <div className="popup-body">
                <div className="popup-row">
                  <label>
                    Album Title <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={254}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>
                <div className="popup-row">
                  <label>
                    Event Date <span className="required">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    max={getTodayDateInput()}
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setEditAlbumOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-apply-actions" disabled={busy}>
                  {busy ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit Caption Modal */}
      {isAdmin && editCaptionPhoto && (
        <div
          id="editCaptionOverlay"
          className="popup-overlay active"
          onClick={() => setEditCaptionPhoto(null)}
        >
          <div className="popup-modal" style={{ maxWidth: "460px" }} onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Edit Photo Caption</h3>
              <button
                type="button"
                className="popup-close"
                onClick={() => setEditCaptionPhoto(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveCaption}>
              <div className="popup-body">
                <div className="popup-row">
                  <label>Caption</label>
                  <input
                    type="text"
                    maxLength={200}
                    value={captionText}
                    onChange={(e) => setCaptionText(e.target.value)}
                  />
                </div>
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setEditCaptionPhoto(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-apply-actions" disabled={busy}>
                  {busy ? "Saving..." : "Update Caption"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Add Photos Modal */}
      {isAdmin && addPhotosOpen && (
        <div
          id="addPhotosOverlay"
          className="popup-overlay active"
          onClick={() => setAddPhotosOpen(false)}
        >
          <div className="popup-modal" style={{ maxWidth: "600px" }} onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Add Photos to Album</h3>
              <button type="button" className="popup-close" onClick={() => setAddPhotosOpen(false)}>
                &times;
              </button>
            </div>
            <div className="popup-body">
              <div
                className={`dropzone${dragOver ? " dz-drag-hover" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (e.dataTransfer.files?.length) handleFilesAdded(e.dataTransfer.files);
                }}
              >
                <div className="dz-message">
                  <i className="fas fa-cloud-upload-alt" />
                  <span>Drop photos here or click to browse (max 10MB each)</span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => {
                    if (e.target.files?.length) handleFilesAdded(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>

              {queuedPhotos.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
                  {queuedPhotos.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "8px",
                        border: "1px solid var(--border-color)",
                        borderRadius: "8px",
                      }}
                    >
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        style={{ width: "52px", height: "52px", objectFit: "cover", borderRadius: "6px" }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>{item.file.name}</div>
                        <input
                          type="text"
                          maxLength={200}
                          placeholder="Optional caption..."
                          value={item.caption}
                          onChange={(e) =>
                            setQueuedPhotos((prev) =>
                              prev.map((p) =>
                                p.id === item.id ? { ...p, caption: e.target.value } : p
                              )
                            )
                          }
                          style={{ width: "100%", padding: "6px 10px", marginTop: "4px" }}
                        />
                      </div>
                      <button
                        type="button"
                        className="popup-close"
                        onClick={() => {
                          URL.revokeObjectURL(item.previewUrl);
                          setQueuedPhotos((prev) => prev.filter((p) => p.id !== item.id));
                        }}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="popup-footer">
              <button
                type="button"
                className="btn-clear-actions"
                onClick={() => setAddPhotosOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-apply-actions"
                disabled={busy || queuedPhotos.length === 0}
                onClick={handleUploadPhotos}
              >
                {busy ? "Uploading..." : `Upload ${queuedPhotos.length} Photo(s)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Step Password Delete Modal */}
      {isAdmin && deleteStep1 && !deleteStep2Open && (
        <div id="deleteAlbumOverlay" className="popup-overlay active">
          <div className="popup-modal" style={{ maxWidth: "440px" }}>
            <div className="popup-header">
              <h3>{deleteStep1.type === "album" ? "Delete Album" : "Delete Photo"}</h3>
              <button
                type="button"
                className="popup-close"
                onClick={() => setDeleteStep1(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleVerifyDeletePassword}>
              <div className="popup-body">
                <p style={{ marginBottom: "14px" }}>
                  Enter your admin password to continue deleting{" "}
                  <strong>{deleteStep1.label}</strong>.
                </p>
                <div className="popup-row">
                  <label>
                    Admin Password <span className="required">*</span>
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showPwd ? "text" : "password"}
                      required
                      placeholder="Enter admin password"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      style={{ paddingRight: "40px" }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((s) => !s)}
                      style={{
                        position: "absolute",
                        right: "10px",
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
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setDeleteStep1(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-apply-actions"
                  disabled={busy || !deletePassword.trim()}
                >
                  {busy ? "Verifying..." : "Verify & Continue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAdmin && deleteStep1 && deleteStep2Open && (
        <div id="confirmDeleteOverlay" className="popup-overlay active" style={{ zIndex: 10030 }}>
          <div className="popup-modal" style={{ maxWidth: "420px" }}>
            <div className="popup-header">
              <h3>Final Confirmation</h3>
            </div>
            <div className="popup-body">
              <p>
                Password verified. Are you sure you want to permanently delete{" "}
                <strong>{deleteStep1.label}</strong>? This cannot be undone.
              </p>
            </div>
            <div className="popup-footer">
              <button
                type="button"
                className="btn-clear-actions"
                onClick={() => {
                  setDeleteStep2Open(false);
                  setDeleteStep1(null);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-apply-actions"
                disabled={busy}
                onClick={handleExecuteDelete}
              >
                {busy ? "Deleting..." : "Yes, Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
