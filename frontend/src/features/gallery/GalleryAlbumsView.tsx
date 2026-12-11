"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { formatShortDate, getTodayDateInput } from "@/lib/format";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { ToastContainer, useToasts } from "@/components/ui/ToastContainer";
import type { AlbumSummary } from "@/types/gallery";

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

function AlbumCardItem({ album, href }: { album: AlbumSummary; href: string }) {
  const photos = album.previewPhotos.length > 0 ? album.previewPhotos : [album.coverImageUrl || "/assets/aro_oblation.jpg"];
  const [slideIndex, setSlideIndex] = useState(0);
  const [hovering, setHovering] = useState(false);
  const timerRef = useRef<number | null>(null);

  const handleMouseEnter = () => {
    setHovering(true);
    if (photos.length <= 1) return;
    timerRef.current = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % photos.length);
    }, 1500);
  };

  const handleMouseLeave = () => {
    setHovering(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setSlideIndex(0);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  return (
    <a
      href={href}
      className="album-card"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="album-cover">
        <img
          src={photos[slideIndex] || "/assets/aro_oblation.jpg"}
          alt={album.title}
          className="album-cover-img"
        />
        {hovering && photos.length > 1 && (
          <div className="slideshow-indicator">
            {photos.map((_, idx) => (
              <span
                key={idx}
                className={`slideshow-dot${idx === slideIndex ? " active" : ""}`}
              />
            ))}
          </div>
        )}
        <div className="album-badge">
          <i className="fas fa-images" /> {album.photoCount}
        </div>
      </div>
      <div className="album-info">
        <h3 className="album-title">{album.title}</h3>
        <div className="album-date">
          <i className="far fa-calendar-alt" /> {formatShortDate(album.eventDate)}
        </div>
      </div>
    </a>
  );
}

interface GalleryAlbumsViewProps {
  isAdmin: boolean;
}

export function GalleryAlbumsView({ isAdmin }: GalleryAlbumsViewProps) {
  const { toasts, showToast, dismissToast } = useToasts();

  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<number | "">("");

  // Admin Create Album modal state
  const [addAlbumOpen, setAddAlbumOpen] = useState(false);
  const [albumName, setAlbumName] = useState("");
  const [albumDate, setAlbumDate] = useState("");
  const [queuedPhotos, setQueuedPhotos] = useState<QueuedPhoto[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setAppliedSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const loadAlbums = useCallback(async () => {
    const res = await api.gallery.listAlbums({
      q: appliedSearch,
      year: yearFilter,
      page,
      limit: 6,
    });
    setAlbums(res.items);
    setAvailableYears(res.availableYears);
    setTotal(res.total);
    setTotalPages(res.totalPages);
  }, [appliedSearch, yearFilter, page]);

  useEffect(() => {
    loadAlbums();
  }, [loadAlbums]);

  const resetAddAlbumModal = () => {
    queuedPhotos.forEach((q) => URL.revokeObjectURL(q.previewUrl));
    setAlbumName("");
    setAlbumDate(getTodayDateInput());
    setQueuedPhotos([]);
    setAddAlbumOpen(false);
    setUnsavedConfirmOpen(false);
    setSaveConfirmOpen(false);
  };

  const isDirty = Boolean(albumName.trim() || queuedPhotos.length > 0);

  const handleRequestCloseAddModal = () => {
    if (isDirty) {
      setUnsavedConfirmOpen(true);
    } else {
      resetAddAlbumModal();
    }
  };

  const handleFilesAdded = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        showToast("error", "Invalid File", `"${file.name}" is not a valid image file.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast("error", "File Too Large", `"${file.name}" exceeds the 10MB limit.`);
        continue;
      }
      const core = normalizeFileCore(file.name);
      const localDup = queuedPhotos.some(
        (q) => normalizeFileCore(q.file.name) === core || q.file.size === file.size
      );
      if (localDup) {
        showToast("error", "Duplicate Image", `"${file.name}" is already in the upload queue.`);
        continue;
      }
      const dbDup = await api.gallery.checkDuplicateImage(file.name);
      if (dbDup) {
        showToast("error", "Duplicate Image", `"${file.name}" already exists in the gallery.`);
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      setQueuedPhotos((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random()}`, file, previewUrl, caption: "" },
      ]);
    }
  };

  const handleFinalSaveAlbum = async () => {
    setSubmitting(true);
    try {
      await api.gallery.createAlbum({
        title: albumName,
        eventDate: albumDate,
        files: queuedPhotos.map((q) => ({ file: q.file, caption: q.caption })),
      });
      showToast("success", "Album Created", "Album and photos saved successfully.");
      resetAddAlbumModal();
      await loadAlbums();
    } catch (err) {
      showToast("error", "Save Failed", (err as Error).message || "Could not create album.");
    } finally {
      setSubmitting(false);
    }
  };

  const prefix = isAdmin ? "/admin" : "";
  const canSubmitAlbum = Boolean(albumName.trim() && albumDate && queuedPhotos.length > 0);

  return (
    <main className="gallery-container" id="main-gallery-area">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <h1 className="banner-title">Event Albums</h1>

      <div className="global-toolbar">
        <div className="search-container">
          <i className="fas fa-search search-icon" />
          <input
            type="text"
            id="gallerySearch"
            className="search-bar"
            placeholder="Search album titles..."
            maxLength={255}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <i
            className="fas fa-times clear-search-icon"
            id="clearAlbumSearchBtn"
            title="Clear Search"
            style={{ display: searchInput ? "block" : "none" }}
            onClick={() => {
              setSearchInput("");
              setAppliedSearch("");
              setPage(1);
            }}
          />
        </div>

        <div className="sort-dropdown" id="yearFilterContainer">
          <button type="button" className="dropdown-btn" id="yearDropdownBtn">
            <span className="current-sort-label">
              {yearFilter === "" ? (
                <>
                  <i className="far fa-calendar-alt" style={{ marginRight: "4px" }} /> All Years
                </>
              ) : (
                <>
                  <i className="far fa-calendar-check" /> Year: {yearFilter}
                </>
              )}
            </span>
            <i className="fas fa-chevron-down" />
          </button>
          <div className="dropdown-content">
            <a
              href="#year-all"
              className={yearFilter === "" ? "active" : ""}
              onClick={(e) => {
                e.preventDefault();
                setYearFilter("");
                setPage(1);
              }}
            >
              <i className="far fa-calendar-alt" /> All Years
            </a>
            {availableYears.map((yr) => (
              <a
                key={yr}
                href={`#year-${yr}`}
                className={yearFilter === yr ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  setYearFilter(yr);
                  setPage(1);
                }}
              >
                <i className="far fa-calendar-check" /> Year: {yr}
              </a>
            ))}
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn-admin-add"
            onClick={() => {
              setAlbumName("");
              setAlbumDate(getTodayDateInput());
              setQueuedPhotos([]);
              setAddAlbumOpen(true);
            }}
          >
            <i className="fas fa-plus" /> Add Album
          </button>
        )}
      </div>

      <div className="highlighted-description">
        <i className="fas fa-info-circle" />
        <p style={{ margin: 0 }}>
          Browse through collections of our past events, homecomings, and campus memories.
        </p>
      </div>

      <div id="dynamic-gallery-wrapper">
        {albums.length > 0 ? (
          <>
            <div className="albums-grid">
              {albums.map((album) => (
                <AlbumCardItem
                  key={album.id}
                  album={album}
                  href={`${prefix}/gallery/${album.id}`}
                />
              ))}
            </div>
            <PaginationBar
              page={page}
              totalPages={totalPages}
              total={total}
              limit={6}
              onPageChange={setPage}
            />
          </>
        ) : (
          <div className="empty-state">
            <i className="fas fa-folder-open" />
            <h2>No Albums Found</h2>
            <p>No albums matched your current search or filter.</p>
          </div>
        )}
      </div>

      {/* Admin Create Album Modal */}
      {isAdmin && addAlbumOpen && (
        <div
          id="addAlbumOverlay"
          className="popup-overlay active"
          onClick={handleRequestCloseAddModal}
        >
          <div className="popup-modal" style={{ maxWidth: "640px" }} onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Create New Album</h3>
              <button type="button" className="popup-close" onClick={handleRequestCloseAddModal}>
                &times;
              </button>
            </div>
            <div className="popup-body">
              <div className="popup-row">
                <label>
                  Album Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  maxLength={254}
                  placeholder="Enter album title..."
                  value={albumName}
                  onChange={(e) => setAlbumName(e.target.value)}
                />
              </div>
              <div className="popup-row">
                <label>
                  Event Date <span className="required">*</span>
                </label>
                <input
                  type="date"
                  max={getTodayDateInput()}
                  value={albumDate}
                  onChange={(e) => setAlbumDate(e.target.value)}
                />
              </div>
              <div className="popup-row">
                <label>
                  Upload Photos <span className="required">*</span>
                </label>
                <div
                  id="albumDropzone"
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
                    if (e.dataTransfer.files?.length) {
                      handleFilesAdded(e.dataTransfer.files);
                    }
                  }}
                >
                  <div className="dz-message">
                    <i className="fas fa-cloud-upload-alt" />
                    <span>Drag &amp; drop images here, or click to select files (max 10MB each)</span>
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
              </div>

              {queuedPhotos.length > 0 && (
                <div id="albumImagesList" style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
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
                        style={{ width: "54px", height: "54px", objectFit: "cover", borderRadius: "6px" }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600, marginBottom: "4px" }}>
                          {item.file.name}
                        </div>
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
                          style={{ width: "100%", padding: "6px 10px", fontSize: "0.85rem" }}
                        />
                      </div>
                      <button
                        type="button"
                        className="popup-close"
                        title="Remove photo"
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
                onClick={handleRequestCloseAddModal}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`btn-apply-actions${!canSubmitAlbum ? " btn-locked-state" : ""}`}
                disabled={!canSubmitAlbum}
                onClick={() => setSaveConfirmOpen(true)}
              >
                Create Album
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unsaved Changes Guard */}
      {unsavedConfirmOpen && (
        <div id="unsavedChangesOverlay" className="popup-overlay active" style={{ zIndex: 10030 }}>
          <div className="popup-modal" style={{ maxWidth: "420px" }}>
            <div className="popup-header">
              <h3>Unsaved Changes</h3>
            </div>
            <div className="popup-body">
              <p>You have unsaved changes. Are you sure you want to discard them?</p>
            </div>
            <div className="popup-footer">
              <button
                type="button"
                className="btn-clear-actions"
                onClick={() => setUnsavedConfirmOpen(false)}
              >
                Go Back
              </button>
              <button
                type="button"
                className="btn-apply-actions"
                onClick={resetAddAlbumModal}
              >
                Yes, Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Save Modal */}
      {saveConfirmOpen && (
        <div id="confirmSaveOverlay" className="popup-overlay active" style={{ zIndex: 10030 }}>
          <div className="popup-modal" style={{ maxWidth: "420px" }}>
            <div className="popup-header">
              <h3>Confirm Save</h3>
            </div>
            <div className="popup-body">
              <p>
                Create album <strong>{albumName}</strong> with{" "}
                <strong>{queuedPhotos.length}</strong> photo(s)?
              </p>
            </div>
            <div className="popup-footer">
              <button
                type="button"
                className="btn-clear-actions"
                onClick={() => setSaveConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-apply-actions"
                disabled={submitting}
                onClick={handleFinalSaveAlbum}
              >
                {submitting ? "Saving..." : "Confirm Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
