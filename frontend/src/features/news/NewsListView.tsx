"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { formatLongDate, getTodayDateInput, toDateInputValue } from "@/lib/format";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { ToastContainer, useToasts } from "@/components/ui/ToastContainer";
import type { FeaturedAlumnus, NewsArticle } from "@/types/news";

interface NewsListViewProps {
  isAdmin: boolean;
}

type ViewTab = "all" | "featured" | "news";
type AlumniSort = "newest" | "oldest" | "name_asc" | "name_desc";
type NewsSort = "newest" | "oldest";

const ALUMNI_SORT_LABELS: Record<AlumniSort, string> = {
  newest: "Newest First",
  oldest: "Oldest First",
  name_asc: "Name (A-Z)",
  name_desc: "Name (Z-A)",
};

export function NewsListView({ isAdmin }: NewsListViewProps) {
  const { toasts, showToast, dismissToast } = useToasts();

  const [activeView, setActiveView] = useState<ViewTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [alumniSort, setAlumniSort] = useState<AlumniSort>("newest");
  const [newsSort, setNewsSort] = useState<NewsSort>("newest");
  const [fPage, setFPage] = useState(1);
  const [nPage, setNPage] = useState(1);

  const [featuredItems, setFeaturedItems] = useState<FeaturedAlumnus[]>([]);
  const [featuredTotal, setFeaturedTotal] = useState(0);
  const [featuredTotalPages, setFeaturedTotalPages] = useState(1);

  const [newsItems, setNewsItems] = useState<NewsArticle[]>([]);
  const [newsTotal, setNewsTotal] = useState(0);
  const [newsTotalPages, setNewsTotalPages] = useState(1);

  const [carouselIdx, setCarouselIdx] = useState(0);

  // Admin Modals
  const [addNewsOpen, setAddNewsOpen] = useState(false);
  const [editNewsItem, setEditNewsItem] = useState<NewsArticle | null>(null);
  const [addAlumniOpen, setAddAlumniOpen] = useState(false);
  const [editAlumniItem, setEditAlumniItem] = useState<FeaturedAlumnus | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "news" | "alumni";
    id: number;
    label: string;
  } | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePwd, setShowDeletePwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // News form state (shared by Add / Edit)
  const [newsTitle, setNewsTitle] = useState("");
  const [newsDate, setNewsDate] = useState("");
  const [newsSummary, setNewsSummary] = useState("");
  const [newsContent, setNewsContent] = useState("");
  const [newsFiles, setNewsFiles] = useState<[File | null, File | null, File | null]>([
    null,
    null,
    null,
  ]);
  const [newsPreviews, setNewsPreviews] = useState<[string, string, string]>(["", "", ""]);
  const initialEditNewsSnap = useRef("");

  // Alumni form state
  const [alumName, setAlumName] = useState("");
  const [alumDegree, setAlumDegree] = useState("");
  const [alumStory, setAlumStory] = useState("");
  const [alumFile, setAlumFile] = useState<File | null>(null);
  const [alumPreview, setAlumPreview] = useState("");
  const initialEditAlumSnap = useRef("");

  // Read initial ?view= query param
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const v = sp.get("view");
    if (v === "featured" || v === "news" || v === "all") setActiveView(v);
    const q = sp.get("q");
    if (q) {
      setSearchInput(q);
      setAppliedSearch(q);
    }
  }, []);

  // Debounce search (600ms matching legacy)
  useEffect(() => {
    const t = window.setTimeout(() => {
      setAppliedSearch(searchInput.trim());
      setFPage(1);
      setNPage(1);
    }, 600);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const loadData = useCallback(async () => {
    const [fRes, nRes] = await Promise.all([
      api.featuredAlumni.list({ q: appliedSearch, sort: alumniSort, page: fPage, limit: 5 }),
      api.news.list({ q: appliedSearch, sort: newsSort, page: nPage, limit: 6 }),
    ]);
    setFeaturedItems(fRes.items);
    setFeaturedTotal(fRes.total);
    setFeaturedTotalPages(fRes.totalPages);
    setNewsItems(nRes.items);
    setNewsTotal(nRes.total);
    setNewsTotalPages(nRes.totalPages);
    setCarouselIdx(0);
  }, [appliedSearch, alumniSort, newsSort, fPage, nPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 5000ms featured alumni auto-carousel in "all" view
  const useCarousel = activeView === "all" && featuredItems.length > 1;
  useEffect(() => {
    if (!useCarousel) return;
    const timer = window.setInterval(() => {
      setCarouselIdx((prev) => (prev + 1) % featuredItems.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [useCarousel, featuredItems.length]);

  const switchView = (v: ViewTab) => {
    setActiveView(v);
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      sp.set("view", v);
      window.history.replaceState({}, "", `${window.location.pathname}?${sp.toString()}`);
    }
  };

  // --- Admin Form Handlers ---
  const openAddNews = () => {
    setNewsTitle("");
    setNewsDate(getTodayDateInput());
    setNewsSummary("");
    setNewsContent("");
    setNewsFiles([null, null, null]);
    setNewsPreviews(["", "", ""]);
    setAddNewsOpen(true);
  };

  const openEditNews = (article: NewsArticle) => {
    const d = toDateInputValue(article.createdAt) || getTodayDateInput();
    setNewsTitle(article.title);
    setNewsDate(d);
    setNewsSummary(article.contentSummary);
    setNewsContent(article.content);
    setNewsFiles([null, null, null]);
    setNewsPreviews([article.imageUrl || "", article.image2 || "", article.image3 || ""]);
    initialEditNewsSnap.current = JSON.stringify({
      t: article.title,
      d,
      s: article.contentSummary,
      c: article.content,
    });
    setEditNewsItem(article);
  };

  const openAddAlumni = () => {
    setAlumName("");
    setAlumDegree("");
    setAlumStory("");
    setAlumFile(null);
    setAlumPreview("");
    setAddAlumniOpen(true);
  };

  const openEditAlumni = (item: FeaturedAlumnus) => {
    setAlumName(item.alumniName);
    setAlumDegree(item.degreeName || "");
    setAlumStory(item.shortStory);
    setAlumFile(null);
    setAlumPreview(item.imageUrl || "");
    initialEditAlumSnap.current = JSON.stringify({
      n: item.alumniName,
      d: item.degreeName || "",
      s: item.shortStory,
    });
    setEditAlumniItem(item);
  };

  const handleNewsFileChange = (slot: 0 | 1 | 2, file: File | null) => {
    const nextFiles: [File | null, File | null, File | null] = [...newsFiles];
    nextFiles[slot] = file;
    setNewsFiles(nextFiles);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setNewsPreviews((prev) => {
          const copy: [string, string, string] = [...prev];
          copy[slot] = String(reader.result || "");
          return copy;
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAlumFileChange = (file: File | null) => {
    setAlumFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setAlumPreview(String(reader.result || ""));
      reader.readAsDataURL(file);
    }
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title: newsTitle,
        createdAt: newsDate,
        contentSummary: newsSummary,
        content: newsContent,
        image: newsFiles[0],
        image2: newsFiles[1],
        image3: newsFiles[2],
      };
      if (editNewsItem) {
        await api.news.update(editNewsItem.id, payload);
        showToast("success", "Updated", "Article updated successfully.");
        setEditNewsItem(null);
      } else {
        await api.news.create(payload);
        showToast("success", "Added", "Article added successfully!");
        setAddNewsOpen(false);
      }
      await loadData();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Failed to save article.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAlumni = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        alumniName: alumName,
        degreeName: alumDegree,
        shortStory: alumStory,
        image: alumFile,
      };
      if (editAlumniItem) {
        await api.featuredAlumni.update(editAlumniItem.id, payload);
        showToast("success", "Updated", "Featured alumni updated successfully.");
        setEditAlumniItem(null);
      } else {
        await api.featuredAlumni.create(payload);
        showToast("success", "Added", "Featured alumni added successfully!");
        setAddAlumniOpen(false);
      }
      await loadData();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Failed to save featured alumni.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget || !deletePassword.trim()) return;
    setSubmitting(true);
    try {
      if (deleteTarget.type === "news") {
        await api.news.delete(deleteTarget.id, deletePassword);
        showToast("success", "Deleted", "Article deleted successfully.");
      } else {
        await api.featuredAlumni.delete(deleteTarget.id, deletePassword);
        showToast("success", "Deleted", "Featured alumni deleted successfully.");
      }
      setDeleteTarget(null);
      setDeletePassword("");
      await loadData();
    } catch (err) {
      showToast("error", "Deletion Failed", (err as Error).message || "Incorrect password.");
    } finally {
      setSubmitting(false);
    }
  };

  const isNewsValid = Boolean(newsTitle.trim() && newsDate && newsSummary.trim() && newsContent.trim());
  const isEditNewsDirty =
    Boolean(newsFiles[0] || newsFiles[1] || newsFiles[2]) ||
    JSON.stringify({ t: newsTitle, d: newsDate, s: newsSummary, c: newsContent }) !==
      initialEditNewsSnap.current;

  const isAlumValid = Boolean(alumName.trim() && alumStory.trim());
  const isEditAlumDirty =
    Boolean(alumFile) ||
    JSON.stringify({ n: alumName, d: alumDegree, s: alumStory }) !== initialEditAlumSnap.current;

  const prefix = isAdmin ? "/admin" : "";

  return (
    <main className="news-container">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <h1 className="banner-title">News &amp; Featured Alumni</h1>

      <div className="news-controls-wrapper">
        <div className="news-tabs-container">
          <a
            href="?view=all"
            className={`news-tab${activeView === "all" ? " active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              switchView("all");
            }}
          >
            VIEW ALL
          </a>
          <a
            href="?view=featured"
            className={`news-tab${activeView === "featured" ? " active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              switchView("featured");
            }}
          >
            FEATURED ALUMNI
          </a>
          <a
            href="?view=news"
            className={`news-tab${activeView === "news" ? " active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              switchView("news");
            }}
          >
            LATEST NEWS
          </a>
        </div>
      </div>

      <div className="global-toolbar">
        <div className="search-container">
          <i className="fas fa-search search-icon" />
          <input
            type="search"
            id="globalSearch"
            className="search-bar"
            placeholder="Search alumni or news..."
            value={searchInput}
            autoComplete="off"
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <i
            className="fas fa-times clear-search-icon"
            id="clearGlobalSearchBtn"
            style={{ display: searchInput ? "block" : "none" }}
            onClick={() => {
              setSearchInput("");
              setAppliedSearch("");
              setFPage(1);
              setNPage(1);
            }}
          />
        </div>

        {(activeView === "featured" || activeView === "all") && (
          <div className="sort-dropdown">
            <button type="button" className="dropdown-btn" id="fSortDropdownBtn">
              <span>
                <i className="fas fa-user-graduate" /> Alumni:{" "}
                <span className="current-sort-label">{ALUMNI_SORT_LABELS[alumniSort]}</span>
              </span>
              <i className="fas fa-chevron-down" />
            </button>
            <div className="dropdown-content">
              {(
                [
                  ["newest", "fa-sort-numeric-down", "Newest First"],
                  ["oldest", "fa-sort-numeric-up", "Oldest First"],
                  ["name_asc", "fa-sort-alpha-down", "Name (A-Z)"],
                  ["name_desc", "fa-sort-alpha-up", "Name (Z-A)"],
                ] as const
              ).map(([val, icon, label]) => (
                <a
                  key={val}
                  href={`#f-sort-${val}`}
                  className={alumniSort === val ? "active" : ""}
                  onClick={(e) => {
                    e.preventDefault();
                    setAlumniSort(val);
                    setFPage(1);
                  }}
                >
                  <i className={`fas ${icon}`} /> {label}
                </a>
              ))}
            </div>
          </div>
        )}

        {(activeView === "news" || activeView === "all") && (
          <div className="sort-dropdown">
            <button type="button" className="dropdown-btn" id="nSortDropdownBtn">
              <span>
                <i className="far fa-newspaper" /> News:{" "}
                <span className="current-sort-label">
                  {newsSort === "oldest" ? "Oldest First" : "Newest First"}
                </span>
              </span>
              <i className="fas fa-chevron-down" />
            </button>
            <div className="dropdown-content">
              <a
                href="#n-sort-newest"
                className={newsSort === "newest" ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  setNewsSort("newest");
                  setNPage(1);
                }}
              >
                <i className="fas fa-sort-amount-down" /> Newest First
              </a>
              <a
                href="#n-sort-oldest"
                className={newsSort === "oldest" ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  setNewsSort("oldest");
                  setNPage(1);
                }}
              >
                <i className="fas fa-sort-amount-up" /> Oldest First
              </a>
            </div>
          </div>
        )}

        {isAdmin && (
          <div className="admin-action-buttons" style={{ display: "flex", gap: "10px" }}>
            <button type="button" className="btn-admin-add" onClick={openAddNews}>
              <i className="fas fa-plus" /> ADD ARTICLE
            </button>
            <button type="button" className="btn-admin-add" onClick={openAddAlumni}>
              <i className="fas fa-user-plus" /> ADD ALUMNI
            </button>
          </div>
        )}
      </div>

      {(activeView === "all" || activeView === "featured") && (
        <div id="featured-section-wrapper">
          <div id="featured-dynamic-wrapper">
            {featuredItems.length > 0 ? (
              <>
                <div className={`featured-list${useCarousel ? " carousel-mode" : ""}`}>
                  {featuredItems.map((alumni, index) => (
                    <div
                      key={alumni.id}
                      className={`featured-banner${useCarousel && index === carouselIdx ? " active" : ""}`}
                      data-index={index}
                      onClick={() => {
                        window.location.href = `${prefix}/featured-alumni/${alumni.id}`;
                      }}
                    >
                      {isAdmin && (
                        <div
                          className="card-hover-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="action-btn-edit"
                            title="Edit Alumni"
                            onClick={() => openEditAlumni(alumni)}
                          >
                            <i className="fas fa-edit" />
                          </button>
                          <button
                            type="button"
                            className="action-btn-delete"
                            title="Delete Alumni"
                            onClick={() => {
                              setDeletePassword("");
                              setShowDeletePwd(false);
                              setDeleteTarget({
                                type: "alumni",
                                id: alumni.id,
                                label: alumni.alumniName,
                              });
                            }}
                          >
                            <i className="fas fa-trash-alt" />
                          </button>
                        </div>
                      )}
                      <div className="featured-image-wrapper">
                        <img
                          src={alumni.imageUrl || "/assets/aro_upb.jpg"}
                          alt={alumni.alumniName}
                        />
                      </div>
                      <div className="featured-content">
                        <div className="featured-label">
                          <i className="fas fa-star" /> Featured Alumni
                        </div>
                        <h2 className="featured-name">{alumni.alumniName}</h2>
                        {alumni.degreeName && (
                          <div className="featured-credentials">{alumni.degreeName}</div>
                        )}
                        <div className="featured-story">{alumni.shortStory}</div>
                        <span className="featured-btn">Read Full Story</span>
                      </div>
                    </div>
                  ))}

                  {useCarousel && (
                    <div className="carousel-controls">
                      {featuredItems.map((alumni, index) => (
                        <button
                          key={alumni.id}
                          type="button"
                          className={`carousel-dot${index === carouselIdx ? " active" : ""}`}
                          aria-label={`Go to slide ${index + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setCarouselIdx(index);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {activeView === "featured" && (
                  <PaginationBar
                    page={fPage}
                    totalPages={featuredTotalPages}
                    total={featuredTotal}
                    limit={5}
                    onPageChange={setFPage}
                  />
                )}
              </>
            ) : (
              <div className="empty-state">
                <i className="fas fa-user-graduate" />
                <h2>No featured alumni found</h2>
              </div>
            )}
          </div>
        </div>
      )}

      {(activeView === "all" || activeView === "news") && (
        <div id="news-section-wrapper">
          <div id="dynamic-content-wrapper">
            {newsItems.length > 0 ? (
              <>
                <div className="news-grid">
                  {newsItems.map((article) => (
                    <div
                      key={article.id}
                      className="news-card"
                      onClick={() => {
                        window.location.href = `${prefix}/news/${article.id}`;
                      }}
                    >
                      {isAdmin && (
                        <div
                          className="card-hover-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="action-btn-edit"
                            title="Edit Article"
                            onClick={() => openEditNews(article)}
                          >
                            <i className="fas fa-edit" />
                          </button>
                          <button
                            type="button"
                            className="action-btn-delete"
                            title="Delete Article"
                            onClick={() => {
                              setDeletePassword("");
                              setShowDeletePwd(false);
                              setDeleteTarget({
                                type: "news",
                                id: article.id,
                                label: article.title,
                              });
                            }}
                          >
                            <i className="fas fa-trash-alt" />
                          </button>
                        </div>
                      )}
                      <div className="news-card-image">
                        <img
                          src={article.imageUrl || "/assets/aro_oblation.jpg"}
                          alt={article.title}
                        />
                      </div>
                      <div className="news-card-content">
                        <div className="news-date">{formatLongDate(article.createdAt)}</div>
                        <h3 className="news-title">{article.title}</h3>
                        <div className="news-excerpt">
                          {(article.contentSummary || article.content || "").slice(0, 120)}...
                        </div>
                        <span className="read-more-btn">
                          Read More <i className="fas fa-chevron-right" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <PaginationBar
                  page={nPage}
                  totalPages={newsTotalPages}
                  total={newsTotal}
                  limit={6}
                  onPageChange={setNPage}
                />
              </>
            ) : (
              <div className="empty-state">
                <i className="far fa-newspaper" />
                <h2>No news articles found</h2>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Admin Add / Edit News Modal */}
      {isAdmin && (addNewsOpen || editNewsItem) && (
        <div
          id={editNewsItem ? "editNewsModal" : "addNewsModal"}
          className="popup-overlay active"
          onClick={() => {
            setAddNewsOpen(false);
            setEditNewsItem(null);
          }}
        >
          <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>{editNewsItem ? "Edit News Article" : "Add News Article"}</h3>
              <button
                type="button"
                className="popup-close"
                onClick={() => {
                  setAddNewsOpen(false);
                  setEditNewsItem(null);
                }}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveNews}>
              <div className="popup-body">
                <div className="popup-row">
                  <label>
                    Article Title <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={255}
                    value={newsTitle}
                    onChange={(e) => setNewsTitle(e.target.value)}
                  />
                </div>
                <div className="popup-row">
                  <label>
                    Publish Date <span className="required">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    max={getTodayDateInput()}
                    value={newsDate}
                    onChange={(e) => setNewsDate(e.target.value)}
                  />
                </div>
                <div className="popup-row">
                  <label>
                    Content Summary <span className="required">*</span>
                  </label>
                  <textarea
                    required
                    rows={3}
                    maxLength={2048}
                    value={newsSummary}
                    onChange={(e) => setNewsSummary(e.target.value)}
                  />
                </div>
                <div className="popup-row">
                  <label>
                    Main Content <span className="required">*</span>
                  </label>
                  <textarea
                    required
                    rows={5}
                    maxLength={12000}
                    value={newsContent}
                    onChange={(e) => setNewsContent(e.target.value)}
                  />
                </div>
                {([0, 1, 2] as const).map((slot) => (
                  <div className="popup-row" key={slot}>
                    <label>{slot === 0 ? "Primary Image" : `Additional Image ${slot + 1}`}</label>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        border: "1px solid var(--border-color)",
                        borderRadius: "8px",
                        padding: "10px",
                      }}
                    >
                      {newsPreviews[slot] ? (
                        <img
                          src={newsPreviews[slot]}
                          alt="Preview"
                          style={{
                            width: "60px",
                            height: "60px",
                            objectFit: "cover",
                            borderRadius: "6px",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "60px",
                            height: "60px",
                            borderRadius: "6px",
                            background: "#f0f0f0",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#aaa",
                          }}
                        >
                          <i className="fas fa-image" />
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleNewsFileChange(slot, e.target.files?.[0] || null)}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => {
                    setAddNewsOpen(false);
                    setEditNewsItem(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-apply-actions"
                  disabled={submitting || !isNewsValid || (Boolean(editNewsItem) && !isEditNewsDirty)}
                >
                  {submitting
                    ? "Saving..."
                    : editNewsItem
                      ? "Save Changes"
                      : "Publish Article"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Add / Edit Featured Alumni Modal */}
      {isAdmin && (addAlumniOpen || editAlumniItem) && (
        <div
          id={editAlumniItem ? "editAlumniModal" : "addAlumniModal"}
          className="popup-overlay active"
          onClick={() => {
            setAddAlumniOpen(false);
            setEditAlumniItem(null);
          }}
        >
          <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>{editAlumniItem ? "Edit Featured Alumni" : "Add Featured Alumni"}</h3>
              <button
                type="button"
                className="popup-close"
                onClick={() => {
                  setAddAlumniOpen(false);
                  setEditAlumniItem(null);
                }}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveAlumni}>
              <div className="popup-body">
                <div className="popup-row">
                  <label>
                    Alumni Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={255}
                    value={alumName}
                    onChange={(e) => setAlumName(e.target.value)}
                  />
                </div>
                <div className="popup-row">
                  <label>Degree / Credentials</label>
                  <input
                    type="text"
                    maxLength={255}
                    value={alumDegree}
                    onChange={(e) => setAlumDegree(e.target.value)}
                  />
                </div>
                <div className="popup-row">
                  <label>
                    Featured Story <span className="required">*</span>
                  </label>
                  <textarea
                    required
                    rows={5}
                    maxLength={12000}
                    value={alumStory}
                    onChange={(e) => setAlumStory(e.target.value)}
                  />
                </div>
                <div className="popup-row">
                  <label>Profile Photo</label>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      border: "1px solid var(--border-color)",
                      borderRadius: "8px",
                      padding: "10px",
                    }}
                  >
                    {alumPreview ? (
                      <img
                        src={alumPreview}
                        alt="Preview"
                        style={{
                          width: "60px",
                          height: "60px",
                          objectFit: "cover",
                          borderRadius: "6px",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "60px",
                          height: "60px",
                          borderRadius: "6px",
                          background: "#f0f0f0",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#aaa",
                        }}
                      >
                        <i className="fas fa-user" />
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleAlumFileChange(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => {
                    setAddAlumniOpen(false);
                    setEditAlumniItem(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-apply-actions"
                  disabled={
                    submitting || !isAlumValid || (Boolean(editAlumniItem) && !isEditAlumDirty)
                  }
                >
                  {submitting
                    ? "Saving..."
                    : editAlumniItem
                      ? "Save Changes"
                      : "Add Featured Alumni"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Delete Confirmation Modal (Password Required) */}
      {isAdmin && deleteTarget && (
        <div id="confirmModal" className="popup-overlay active">
          <div className="popup-modal" style={{ maxWidth: "460px" }}>
            <div className="popup-header">
              <h3>Confirm Deletion</h3>
              <button
                type="button"
                className="popup-close"
                onClick={() => setDeleteTarget(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleConfirmDelete}>
              <div className="popup-body">
                <p style={{ marginBottom: "14px" }}>
                  Are you sure you want to permanently delete{" "}
                  <strong>{deleteTarget.label}</strong>? This action cannot be undone.
                </p>
                <div className="popup-row">
                  <label>
                    Admin Password <span className="required">*</span>
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showDeletePwd ? "text" : "password"}
                      id="deletePassword"
                      required
                      placeholder="Enter admin password to confirm"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      style={{ paddingRight: "40px" }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowDeletePwd((s) => !s)}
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
                      <i className={`fas ${showDeletePwd ? "fa-eye-slash" : "fa-eye"}`} />
                    </button>
                  </div>
                </div>
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-apply-actions"
                  disabled={submitting || !deletePassword.trim()}
                >
                  {submitting ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
