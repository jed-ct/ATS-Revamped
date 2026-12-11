"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { COUNTRY_DIAL_CODES } from "@/lib/constants/countries";
import { getInitials, truncateText } from "@/lib/format";
import { TomSelectField } from "@/components/ui/TomSelectField";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { ToastContainer, useToasts } from "@/components/ui/ToastContainer";
import { SystemDataModal } from "./SystemDataModal";
import { ImportSpreadsheetModal } from "./ImportSpreadsheetModal";
import { AlumnusProfileModal } from "./AlumnusProfileModal";
import type {
  AlumnusBasicInput,
  AlumnusCard,
  AlumnusFullProfile,
  DatabaseFilterOptions,
  DatabaseQueryParams,
  DatabaseSortCol,
  EducationType,
} from "@/types/alumni";

type FilterTab = "education" | "professional" | "location" | "demographics";

const SORT_OPTIONS: Array<{ value: string; col: DatabaseSortCol; dir: "ASC" | "DESC"; label: string }> = [
  { value: "created_at:DESC", col: "created_at", dir: "DESC", label: "Date Added (Newest)" },
  { value: "created_at:ASC", col: "created_at", dir: "ASC", label: "Date Added (Oldest)" },
  { value: "family_name:ASC", col: "family_name", dir: "ASC", label: "Name (A-Z)" },
  { value: "family_name:DESC", col: "family_name", dir: "DESC", label: "Name (Z-A)" },
  { value: "student_id:ASC", col: "student_id", dir: "ASC", label: "Student ID (Asc)" },
  { value: "student_id:DESC", col: "student_id", dir: "DESC", label: "Student ID (Desc)" },
  { value: "year_started:ASC", col: "year_started", dir: "ASC", label: "Year Enrolled (Asc)" },
  { value: "year_started:DESC", col: "year_started", dir: "DESC", label: "Year Enrolled (Desc)" },
  { value: "year_graduated:ASC", col: "year_graduated", dir: "ASC", label: "Year Graduated (Asc)" },
  { value: "year_graduated:DESC", col: "year_graduated", dir: "DESC", label: "Year Graduated (Desc)" },
];

const EDU_TYPE_OPTIONS: Array<{ value: EducationType; label: string }> = [
  { value: "UP_Primary", label: "UP Primary" },
  { value: "Advanced", label: "Advanced" },
  { value: "Postgraduate", label: "Postgraduate" },
  { value: "Shiftee", label: "Shiftee" },
  { value: "Transferee", label: "Transferee" },
  { value: "Other", label: "Other" },
];

function formatAlumniYears(row: AlumnusCard): string {
  if (!row.latestYearStarted) return "N/A";
  if (row.latestYearGraduated) return `${row.latestYearStarted} - ${row.latestYearGraduated}`;
  const pathLower = (row.pathName || "regular").toLowerCase();
  const eduLower = (row.latestEducationType || "").toLowerCase();
  if (pathLower.includes("shiftee") || eduLower.includes("shiftee")) {
    return `${row.latestYearStarted} - Shifted`;
  }
  if (pathLower.includes("transferee") || eduLower.includes("transferee")) {
    return `${row.latestYearStarted} - Transferred`;
  }
  if (
    pathLower.includes("other") ||
    eduLower.includes("other") ||
    eduLower.includes("advanced") ||
    eduLower.includes("postgraduate")
  ) {
    return `${row.latestYearStarted} - N/A`;
  }
  return `${row.latestYearStarted} - Present`;
}

function getPathBadgeClass(pathName?: string | null): string {
  const p = (pathName || "Regular").toLowerCase();
  if (p.includes("shiftee")) return "path-badge-shiftee";
  if (p.includes("transferee")) return "path-badge-transferee";
  if (p.includes("other")) return "path-badge-other";
  return "path-badge-regular";
}

function formatDegreeLine(row: AlumnusCard): string {
  let str = row.latestDegreeName || "No Degree Recorded";
  const specs: string[] = [];
  if (row.latestMajorName) specs.push(`Major: ${row.latestMajorName}`);
  if (row.latestMinorName) specs.push(`Minor: ${row.latestMinorName}`);
  if (specs.length > 0) str += ` (${specs.join(" | ")})`;
  return str;
}

const EMPTY_QUERY: DatabaseQueryParams = {
  page: 1,
  limit: 6,
  search: "",
  sortCol: "created_at",
  sortDir: "DESC",
  sexIds: [],
  genderIds: [],
  pathIds: [],
  titleIds: [],
  statusIds: [],
  companies: [],
  positions: [],
  chapterIds: [],
  chapterRoles: [],
  educationTypes: [],
  universities: [],
  degrees: [],
  majors: [],
  minors: [],
  degreeTypes: [],
  honors: [],
  yearStarted: null,
  yearGraduated: null,
  countries: [],
  regions: [],
};

export function DatabaseView() {
  const { toasts, showToast, dismissToast } = useToasts();

  const [filterOptions, setFilterOptions] = useState<DatabaseFilterOptions | null>(null);
  const [query, setQuery] = useState<DatabaseQueryParams>(EMPTY_QUERY);
  const [searchInput, setSearchInput] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>("education");

  const [cards, setCards] = useState<AlumnusCard[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Modals
  const [viewAlumnusId, setViewAlumnusId] = useState<number | null>(null);
  const [pendingEducationForId, setPendingEducationForId] = useState<number | null>(null);
  const [systemModalOpen, setSystemModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Add / Edit Alumnus Basic Modal
  const [basicModalMode, setBasicModalMode] = useState<"add" | "edit" | null>(null);
  const [editingAlumnusId, setEditingAlumnusId] = useState<number | null>(null);
  const [originalPathId, setOriginalPathId] = useState<number | null>(null);
  const [basicForm, setBasicForm] = useState<AlumnusBasicInput>({
    studentId: "",
    givenName: "",
    middleName: "",
    familyName: "",
    maidenName: "",
    titleName: "",
    sexId: 1,
    genderId: 1,
    academicPathId: 1,
    emailAddress: "",
    countryCode: "+63",
    mobileNumber: "",
    socialMediaLink: "",
  });

  // Delete Alumnus Modal
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadFilterOptions = useCallback(async () => {
    const opts = await api.database.getFilterOptions();
    setFilterOptions(opts);
  }, []);

  const loadAlumni = useCallback(async (q: DatabaseQueryParams) => {
    setLoading(true);
    try {
      const res = await api.database.listAlumni(q);
      setCards(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + handle ?view_id= or ?search= deep links from Admin Map modal
  useEffect(() => {
    loadFilterOptions();
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const vid = Number.parseInt(sp.get("view_id") || "", 10);
      if (!Number.isNaN(vid) && vid > 0) setViewAlumnusId(vid);
      const qSearch = sp.get("search");
      if (qSearch) {
        setSearchInput(qSearch);
        setQuery((prev) => ({ ...prev, search: qSearch, page: 1 }));
      }
    }
  }, [loadFilterOptions]);

  // Debounced live search
  useEffect(() => {
    const t = window.setTimeout(() => {
      setQuery((prev) =>
        prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 }
      );
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    loadAlumni(query);
  }, [query, loadAlumni]);

  const toggleNumFilter = (
    key: "sexIds" | "genderIds" | "pathIds" | "statusIds",
    id: number
  ) => {
    setQuery((prev) => {
      const curr = prev[key] || [];
      const next = curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id];
      return { ...prev, [key]: next, page: 1 };
    });
  };

  const toggleEduType = (val: EducationType) => {
    setQuery((prev) => {
      const curr = prev.educationTypes || [];
      const next = curr.includes(val) ? curr.filter((x) => x !== val) : [...curr, val];
      return { ...prev, educationTypes: next, page: 1 };
    });
  };

  // Active filter count (excludes search)
  const filterCount = useMemo(() => {
    let count = 0;
    const arrayFields: Array<keyof DatabaseQueryParams> = [
      "sexIds",
      "genderIds",
      "pathIds",
      "titleIds",
      "statusIds",
      "companies",
      "positions",
      "chapterIds",
      "chapterRoles",
      "educationTypes",
      "universities",
      "degrees",
      "majors",
      "minors",
      "degreeTypes",
      "honors",
      "countries",
      "regions",
    ];
    for (const k of arrayFields) {
      const v = query[k];
      if (Array.isArray(v)) count += v.length;
    }
    if (query.yearStarted) count++;
    if (query.yearGraduated) count++;
    return count;
  }, [query]);

  // Per-tab notification dots
  const tabHasActive = {
    education: Boolean(
      query.pathIds?.length ||
        query.educationTypes?.length ||
        query.universities?.length ||
        query.degrees?.length ||
        query.majors?.length ||
        query.minors?.length ||
        query.degreeTypes?.length ||
        query.honors?.length ||
        query.yearStarted ||
        query.yearGraduated
    ),
    professional: Boolean(
      query.statusIds?.length || query.companies?.length || query.positions?.length
    ),
    location: Boolean(
      query.countries?.length ||
        query.regions?.length ||
        query.chapterIds?.length ||
        query.chapterRoles?.length
    ),
    demographics: Boolean(
      query.sexIds?.length || query.genderIds?.length || query.titleIds?.length
    ),
  };

  // Build removable filter chips
  const chips = useMemo(() => {
    const out: Array<{ label: string; onRemove: () => void }> = [];
    if (query.search?.trim()) {
      out.push({
        label: `Search: ${truncateText(query.search.trim(), 30)}`,
        onRemove: () => {
          setSearchInput("");
          setQuery((prev) => ({ ...prev, search: "", page: 1 }));
        },
      });
    }
    const pushLookup = (
      prefix: string,
      ids: number[] | undefined,
      source: Array<{ id: number; name: string }> | undefined,
      key: keyof DatabaseQueryParams
    ) => {
      (ids || []).forEach((id) => {
        const name = source?.find((s) => s.id === id)?.name || String(id);
        out.push({
          label: `${prefix}: ${name}`,
          onRemove: () =>
            setQuery((prev) => ({
              ...prev,
              [key]: ((prev[key] as number[]) || []).filter((x) => x !== id),
              page: 1,
            })),
        });
      });
    };
    const pushStr = (prefix: string, vals: string[] | undefined, key: keyof DatabaseQueryParams) => {
      (vals || []).forEach((v) => {
        out.push({
          label: `${prefix}: ${v.replace("_", " ")}`,
          onRemove: () =>
            setQuery((prev) => ({
              ...prev,
              [key]: ((prev[key] as string[]) || []).filter((x) => x !== v),
              page: 1,
            })),
        });
      });
    };

    pushLookup("Academic Path", query.pathIds, filterOptions?.academicPaths, "pathIds");
    pushStr("Education Type", query.educationTypes, "educationTypes");
    pushLookup("University", query.universities, filterOptions?.universities, "universities");
    pushLookup("Degree", query.degrees, filterOptions?.degrees, "degrees");
    pushLookup("Major", query.majors, filterOptions?.majors, "majors");
    pushLookup("Minor", query.minors, filterOptions?.minors, "minors");
    pushLookup("Degree Type", query.degreeTypes, filterOptions?.degreeTypes, "degreeTypes");
    pushStr("Honors", query.honors, "honors");
    if (query.yearStarted) {
      out.push({
        label: `Enrolled: ${query.yearStarted}`,
        onRemove: () => setQuery((prev) => ({ ...prev, yearStarted: null, page: 1 })),
      });
    }
    if (query.yearGraduated) {
      out.push({
        label: `Graduated: ${query.yearGraduated}`,
        onRemove: () => setQuery((prev) => ({ ...prev, yearGraduated: null, page: 1 })),
      });
    }
    pushLookup("Status", query.statusIds, filterOptions?.employmentStatuses, "statusIds");
    pushStr("Company", query.companies, "companies");
    pushStr("Position", query.positions, "positions");
    pushStr("Country", query.countries, "countries");
    pushStr("Region", query.regions, "regions");
    pushLookup("Chapter", query.chapterIds, filterOptions?.chapters, "chapterIds");
    pushStr("Chapter Role", query.chapterRoles, "chapterRoles");
    pushLookup("Sex", query.sexIds, filterOptions?.sexes, "sexIds");
    pushLookup("Gender", query.genderIds, filterOptions?.genders, "genderIds");
    pushLookup("Title", query.titleIds, filterOptions?.titles, "titleIds");
    return out;
  }, [query, filterOptions]);

  // Add / Edit Alumni handlers
  const openAddAlumnus = () => {
    setEditingAlumnusId(null);
    setOriginalPathId(null);
    setBasicForm({
      studentId: "",
      givenName: "",
      middleName: "",
      familyName: "",
      maidenName: "",
      titleName: "",
      sexId: filterOptions?.sexes[0]?.id || 1,
      genderId: filterOptions?.genders[0]?.id || 1,
      academicPathId: filterOptions?.academicPaths[0]?.id || 1,
      emailAddress: "",
      countryCode: "+63",
      mobileNumber: "",
      socialMediaLink: "",
    });
    setBasicModalMode("add");
  };

  const openEditAlumnus = (basic: AlumnusCard | AlumnusFullProfile["basic"]) => {
    setEditingAlumnusId(basic.alumnusId);
    setOriginalPathId(basic.academicPathId);
    setBasicForm({
      studentId: basic.studentId,
      givenName: basic.givenName,
      middleName: basic.middleName || "",
      familyName: basic.familyName,
      maidenName: basic.maidenName || "",
      titleName: basic.titleName || "",
      sexId: basic.sexId || 1,
      genderId: basic.genderId || 1,
      academicPathId: basic.academicPathId || 1,
      emailAddress: basic.emailAddress,
      countryCode: basic.countryCode || "+63",
      mobileNumber: basic.mobileNumber || "",
      socialMediaLink: basic.socialMediaLink || "",
    });
    setBasicModalMode("edit");
  };

  const handleSaveBasic = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (basicModalMode === "add") {
        const created = await api.database.createAlumnus(basicForm);
        setBasicModalMode(null);
        showToast("success", "Alumnus Added", "Now add their educational attainment record.");
        await loadAlumni(query);
        // Legacy strict workflow: automatically open Education sub-modal & profile
        setViewAlumnusId(created.alumnusId);
        setPendingEducationForId(created.alumnusId);
      } else if (basicModalMode === "edit" && editingAlumnusId) {
        await api.database.updateAlumnus(editingAlumnusId, basicForm);
        const pathChanged = originalPathId !== basicForm.academicPathId;
        setBasicModalMode(null);
        showToast("success", "Updated", "Alumni basic details saved.");
        await loadAlumni(query);
        if (pathChanged) {
          setViewAlumnusId(editingAlumnusId);
          setPendingEducationForId(editingAlumnusId);
        }
      }
    } catch (err) {
      showToast("error", "Save Failed", (err as Error).message || "Could not save alumnus.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDeleteAlumnus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.database.deleteAlumnus(deleteTarget.id, deletePassword);
      if (viewAlumnusId === deleteTarget.id) setViewAlumnusId(null);
      setDeleteTarget(null);
      setDeletePassword("");
      showToast("success", "Deleted", "Alumni record deleted permanently.");
      await loadAlumni(query);
    } catch (err) {
      showToast("error", "Delete Failed", (err as Error).message || "Incorrect password.");
    } finally {
      setBusy(false);
    }
  };

  const currentSortValue = `${query.sortCol || "created_at"}:${query.sortDir || "DESC"}`;
  const toNumOpts = (arr?: Array<{ id: number; name: string }>) =>
    (arr || []).map((o) => ({ value: String(o.id), label: o.name }));
  const toStrOpts = (arr?: string[]) => (arr || []).map((s) => ({ value: s, label: s }));

  return (
    <main>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <div className="dashboard-container">
        <div className="title-section">
          <h1 className="page-title">Alumni Dashboard</h1>
        </div>

        <div className="dashboard-header">
          <div className="right-controls">
            <div className="search-container">
              <i
                className={`fas ${loading ? "fa-spinner fa-spin" : "fa-search"} search-icon`}
                style={loading ? { color: "var(--up-yellow)" } : undefined}
              />
              <input
                type="text"
                id="liveSearch"
                name="search"
                className="search-bar"
                placeholder="Search Alumni List..."
                maxLength={255}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <i
                className="fas fa-times clear-search-icon"
                id="clearSearchBtn"
                title="Clear Search"
                style={{ display: searchInput ? "block" : "none" }}
                onClick={() => {
                  setSearchInput("");
                  setQuery((prev) => ({ ...prev, search: "", page: 1 }));
                }}
              />
            </div>

            <div className="sort-container">
              <i
                className={`fas ${
                  query.sortDir === "ASC" ? "fa-sort-amount-down" : "fa-sort-amount-up"
                } sort-icon`}
              />
              <select
                className="sort-dropdown"
                title="Sort Records"
                value={currentSortValue}
                onChange={(e) => {
                  const found = SORT_OPTIONS.find((o) => o.value === e.target.value);
                  if (found) {
                    setQuery((prev) => ({
                      ...prev,
                      sortCol: found.col,
                      sortDir: found.dir,
                      page: 1,
                    }));
                  }
                }}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              id="filterBtn"
              className={`btn-filter${filterCount > 0 || filterOpen ? " active-filter" : ""}`}
              title={filterCount > 0 ? "Filters Applied" : "Filter Options"}
              onClick={() => setFilterOpen((o) => !o)}
            >
              <i className="fas fa-filter" />
              {filterCount > 0 && <span className="filter-badge">{filterCount}</span>}
            </button>

            <button
              type="button"
              id="importBtn"
              className="btn-import"
              title="Import CSV Data"
              onClick={() => setImportModalOpen(true)}
            >
              <i className="fas fa-file-import btn-icon-left" />
              Import
            </button>

            <button type="button" id="addBtn" className="btn-add" onClick={openAddAlumnus}>
              <i className="fas fa-plus btn-icon-left" />
              Add Alumni
            </button>

            <button
              type="button"
              className="btn-sys-data-actions"
              title="Manage System Data"
              onClick={() => setSystemModalOpen(true)}
            >
              <i className="fas fa-database btn-icon-left" />
              System Data
            </button>
          </div>
        </div>

        {/* Collapsible 4-Tab Filter Panel */}
        <div
          id="filterPanel"
          className="collapsible-filter-panel"
          style={{ display: filterOpen ? "block" : "none" }}
        >
          <div className="filter-panel-header">
            <h3 className="filter-panel-title">
              <i className="fas fa-filter" style={{ marginRight: "4px" }} /> Filter Options
            </h3>
            <button
              type="button"
              className="popup-close"
              id="closeFilterPanelBtn"
              onClick={() => setFilterOpen(false)}
            >
              <i className="fas fa-times" />
            </button>
          </div>

          <div className="filter-panel-body" style={{ padding: "20px" }}>
            <div className="filter-tabs-nav">
              {(
                [
                  ["education", "fa-graduation-cap", "Education"],
                  ["professional", "fa-briefcase", "Professional"],
                  ["location", "fa-map-location-dot", "Location & Chapter"],
                  ["demographics", "fa-user-tag", "Demographics"],
                ] as const
              ).map(([key, icon, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-tab-btn${activeTab === key ? " active" : ""}`}
                  onClick={() => setActiveTab(key)}
                >
                  <i className={`fa-solid ${icon}`} /> {label}
                  {tabHasActive[key] && <span className="tab-notification-dot" />}
                </button>
              ))}
            </div>

            {activeTab === "education" && (
              <div id="tab-education" className="filter-tab-pane active filter-section">
                <div className="filter-grid-5">
                  <div className="filter-field">
                    <label>Academic Path</label>
                    <div className="checkbox-group">
                      {(filterOptions?.academicPaths || []).map((p) => (
                        <label key={p.id} className="custom-checkbox">
                          <input
                            type="checkbox"
                            checked={(query.pathIds || []).includes(p.id)}
                            onChange={() => toggleNumFilter("pathIds", p.id)}
                          />
                          <span className="checkmark" /> {p.name}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-field">
                    <label>Education Type</label>
                    <div className="checkbox-group">
                      {EDU_TYPE_OPTIONS.map((et) => (
                        <label key={et.value} className="custom-checkbox">
                          <input
                            type="checkbox"
                            checked={(query.educationTypes || []).includes(et.value)}
                            onChange={() => toggleEduType(et.value)}
                          />
                          <span className="checkmark" /> {et.label}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-field">
                    <label>University</label>
                    <TomSelectField
                      multiple
                      placeholder="Select University..."
                      options={toNumOpts(filterOptions?.universities)}
                      value={(query.universities || []).map(String)}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          universities: (Array.isArray(v) ? v : []).map(Number),
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Degree / Course</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Degree..."
                      options={toNumOpts(filterOptions?.degrees)}
                      value={(query.degrees || []).map(String)}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          degrees: (Array.isArray(v) ? v : []).map(Number),
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Major</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Major..."
                      options={toNumOpts(filterOptions?.majors)}
                      value={(query.majors || []).map(String)}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          majors: (Array.isArray(v) ? v : []).map(Number),
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Minor</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Minor..."
                      options={toNumOpts(filterOptions?.minors)}
                      value={(query.minors || []).map(String)}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          minors: (Array.isArray(v) ? v : []).map(Number),
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Degree Type</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Type..."
                      options={toNumOpts(filterOptions?.degreeTypes)}
                      value={(query.degreeTypes || []).map(String)}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          degreeTypes: (Array.isArray(v) ? v : []).map(Number),
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Honors / Distinction</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Honors..."
                      options={toStrOpts(filterOptions?.honors)}
                      value={query.honors || []}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          honors: Array.isArray(v) ? v : [],
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Year Enrolled</label>
                    <input
                      type="number"
                      placeholder="YYYY"
                      className="standard-input"
                      value={query.yearStarted || ""}
                      onChange={(e) =>
                        setQuery((prev) => ({
                          ...prev,
                          yearStarted: e.target.value ? Number.parseInt(e.target.value, 10) : null,
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Year Graduated</label>
                    <input
                      type="number"
                      placeholder="YYYY"
                      className="standard-input"
                      value={query.yearGraduated || ""}
                      onChange={(e) =>
                        setQuery((prev) => ({
                          ...prev,
                          yearGraduated: e.target.value
                            ? Number.parseInt(e.target.value, 10)
                            : null,
                          page: 1,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "professional" && (
              <div id="tab-professional" className="filter-tab-pane active filter-section">
                <div className="filter-grid-3">
                  <div className="filter-field">
                    <label>Employment Status</label>
                    <div className="checkbox-group">
                      {(filterOptions?.employmentStatuses || []).map((s) => (
                        <label key={s.id} className="custom-checkbox">
                          <input
                            type="checkbox"
                            checked={(query.statusIds || []).includes(s.id)}
                            onChange={() => toggleNumFilter("statusIds", s.id)}
                          />
                          <span className="checkmark" /> {s.name}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-field">
                    <label>Company Name</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Company..."
                      options={toStrOpts(filterOptions?.companies)}
                      value={query.companies || []}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          companies: Array.isArray(v) ? v : [],
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Job Position</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Position..."
                      options={toStrOpts(filterOptions?.positions)}
                      value={query.positions || []}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          positions: Array.isArray(v) ? v : [],
                          page: 1,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "location" && (
              <div id="tab-location" className="filter-tab-pane active filter-section">
                <div className="filter-grid-4">
                  <div className="filter-field">
                    <label>Country</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Country..."
                      options={toStrOpts(filterOptions?.countries)}
                      value={query.countries || []}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          countries: Array.isArray(v) ? v : [],
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Region / Province</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Region/Province..."
                      options={toStrOpts(filterOptions?.regions)}
                      value={query.regions || []}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          regions: Array.isArray(v) ? v : [],
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Alumni Chapter</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Chapter..."
                      options={toNumOpts(filterOptions?.chapters)}
                      value={(query.chapterIds || []).map(String)}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          chapterIds: (Array.isArray(v) ? v : []).map(Number),
                          page: 1,
                        }))
                      }
                    />
                  </div>
                  <div className="filter-field">
                    <label>Chapter Role</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Role..."
                      options={toStrOpts(filterOptions?.chapterRoles)}
                      value={query.chapterRoles || []}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          chapterRoles: Array.isArray(v) ? v : [],
                          page: 1,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "demographics" && (
              <div id="tab-demographics" className="filter-tab-pane active filter-section">
                <div className="filter-grid-3">
                  <div className="filter-field">
                    <label>Sex</label>
                    <div className="checkbox-group">
                      {(filterOptions?.sexes || []).map((s) => (
                        <label key={s.id} className="custom-checkbox">
                          <input
                            type="checkbox"
                            checked={(query.sexIds || []).includes(s.id)}
                            onChange={() => toggleNumFilter("sexIds", s.id)}
                          />
                          <span className="checkmark" /> {s.name}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-field">
                    <label>Gender</label>
                    <div className="checkbox-group">
                      {(filterOptions?.genders || []).map((g) => (
                        <label key={g.id} className="custom-checkbox">
                          <input
                            type="checkbox"
                            checked={(query.genderIds || []).includes(g.id)}
                            onChange={() => toggleNumFilter("genderIds", g.id)}
                          />
                          <span className="checkmark" /> {g.name}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-field">
                    <label>Title</label>
                    <TomSelectField
                      multiple
                      placeholder="Select Title..."
                      options={toNumOpts(filterOptions?.titles)}
                      value={(query.titleIds || []).map(String)}
                      onChange={(v) =>
                        setQuery((prev) => ({
                          ...prev,
                          titleIds: (Array.isArray(v) ? v : []).map(Number),
                          page: 1,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="filter-panel-footer">
            <button
              type="button"
              className="btn-clear-actions"
              onClick={() =>
                setQuery((prev) => ({
                  ...EMPTY_QUERY,
                  search: prev.search,
                  sortCol: prev.sortCol,
                  sortDir: prev.sortDir,
                }))
              }
            >
              Clear Filters
            </button>
            <button
              type="button"
              className="btn-apply-actions"
              onClick={() => setFilterOpen(false)}
            >
              Done
            </button>
          </div>
        </div>

        {/* Active Filter Chips Bar */}
        {chips.length > 0 && (
          <div className="active-filters-container">
            <i className="fas fa-tags filter-icon" />
            {chips.map((c, idx) => (
              <a
                key={`${c.label}-${idx}`}
                href="#remove-filter"
                className="filter-chip"
                title="Remove filter"
                onClick={(e) => {
                  e.preventDefault();
                  c.onRemove();
                }}
              >
                {c.label} <i className="fas fa-times" />
              </a>
            ))}
            <a
              href="#clear-all"
              className="clear-all-filters"
              onClick={(e) => {
                e.preventDefault();
                setSearchInput("");
                setQuery(EMPTY_QUERY);
              }}
            >
              Clear All
            </a>
          </div>
        )}

        {/* Alumni Cards Grid */}
        <div className="table-card">
          <div className="card-grid">
            {cards.length > 0 ? (
              cards.map((row) => {
                const fullName = `${row.givenName} ${row.familyName}`.trim();
                const degreeStr = formatDegreeLine(row);
                const yearStr = formatAlumniYears(row);
                const phone = `${row.countryCode || ""} ${row.mobileNumber || ""}`.trim();
                const social = row.socialMediaLink
                  ? /^https?:\/\//i.test(row.socialMediaLink)
                    ? row.socialMediaLink
                    : `https://${row.socialMediaLink}`
                  : "";

                return (
                  <div
                    key={row.alumnusId}
                    className="alumni-card"
                    onClick={() => setViewAlumnusId(row.alumnusId)}
                  >
                    <div className="card-header-top">
                      <div className={`path-badge ${getPathBadgeClass(row.pathName)}`}>
                        {row.pathName || "Regular"}
                      </div>
                      <div className="card-quick-actions" onClick={(e) => e.stopPropagation()}>
                        <i
                          className="fas fa-pen"
                          title="Edit"
                          onClick={() => openEditAlumnus(row)}
                        />
                        <i
                          className="fas fa-trash"
                          title="Delete"
                          onClick={() => {
                            setDeletePassword("");
                            setDeleteTarget({ id: row.alumnusId, name: fullName });
                          }}
                        />
                      </div>
                    </div>

                    <div className="card-profile">
                      <div className="card-avatar">
                        {getInitials(row.givenName, row.familyName)}
                      </div>
                      <h4 className="card-name" title={fullName}>
                        {truncateText(fullName, 30)}
                      </h4>
                      <p className="card-title" title={degreeStr}>
                        {truncateText(degreeStr, 50)}
                      </p>
                    </div>

                    <div className="card-meta-grid">
                      <div className="meta-box">
                        <span className="meta-label">Student ID</span>
                        <span className="meta-value">{row.studentId}</span>
                      </div>
                      <div className="meta-box">
                        <span className="meta-label">Years</span>
                        <span className="meta-value">{yearStr}</span>
                      </div>
                    </div>

                    <div className="card-contact-info">
                      <div className="contact-line" title={row.emailAddress}>
                        <i className="fas fa-envelope" />{" "}
                        <a
                          href={`mailto:${row.emailAddress}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "inherit", textDecoration: "none" }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {truncateText(row.emailAddress, 27)}
                        </a>
                      </div>
                      <div className="contact-line" title={phone}>
                        <i className="fas fa-phone" /> {phone || "N/A"}
                      </div>
                      {social && (
                        <div className="contact-line" title={social}>
                          <i className="fas fa-link" />{" "}
                          <a
                            href={social}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="link-styled-bold"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {truncateText(social, 27)}
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="card-footer-actions">
                      <button
                        type="button"
                        className="btn-card-view"
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewAlumnusId(row.alumnusId);
                        }}
                      >
                        View Full Profile
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "60px 20px" }}>
                <i
                  className="fas fa-user-slash"
                  style={{ fontSize: "3rem", color: "#ccc", marginBottom: "12px" }}
                />
                <h3>
                  {query.search
                    ? `No '${truncateText(query.search, 30)}' found on the records.`
                    : filterCount > 0
                      ? "No alumni match the selected filters."
                      : "No alumni found."}
                </h3>
                <p style={{ color: "#666" }}>
                  {query.search
                    ? "Please check for typos or try a different keyword."
                    : filterCount > 0
                      ? "Try clearing some filters to broaden your search."
                      : "Try adding a new record or importing a CSV file."}
                </p>
              </div>
            )}
          </div>

          <PaginationBar
            page={query.page || 1}
            totalPages={totalPages}
            total={total}
            limit={query.limit || 6}
            onPageChange={(p) => setQuery((prev) => ({ ...prev, page: p }))}
          />
        </div>
      </div>

      {/* Add / Edit Alumnus Basic Modal */}
      {basicModalMode && (
        <div
          id={basicModalMode === "add" ? "addOverlay" : "editOverlay"}
          className="popup-overlay active"
          onClick={() => setBasicModalMode(null)}
        >
          <div className="popup-modal" style={{ maxWidth: "620px" }} onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3 className="popup-header-title">
                {basicModalMode === "add" ? "Add New Alumnus" : "Edit Alumnus Record"}
              </h3>
              <button
                type="button"
                className="popup-close"
                onClick={() => setBasicModalMode(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveBasic}>
              <div className="popup-body">
                <div className="popup-row">
                  <label>
                    Student ID <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="YYYY-NNNNN"
                    value={basicForm.studentId}
                    onChange={(e) => setBasicForm({ ...basicForm, studentId: e.target.value })}
                  />
                </div>
                <div className="popup-row">
                  <label>
                    Given Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={basicForm.givenName}
                    onChange={(e) => setBasicForm({ ...basicForm, givenName: e.target.value })}
                  />
                </div>
                <div className="popup-row">
                  <label>Middle Name</label>
                  <input
                    type="text"
                    value={basicForm.middleName || ""}
                    onChange={(e) => setBasicForm({ ...basicForm, middleName: e.target.value })}
                  />
                </div>
                <div className="popup-row">
                  <label>
                    Family Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={basicForm.familyName}
                    onChange={(e) => setBasicForm({ ...basicForm, familyName: e.target.value })}
                  />
                </div>
                <div className="popup-row">
                  <label>Maiden Name</label>
                  <input
                    type="text"
                    value={basicForm.maidenName || ""}
                    onChange={(e) => setBasicForm({ ...basicForm, maidenName: e.target.value })}
                  />
                </div>
                <div className="popup-row">
                  <label>Title / Honorific</label>
                  <input
                    type="text"
                    placeholder="Dr., Engr., Atty., etc."
                    value={basicForm.titleName || ""}
                    onChange={(e) => setBasicForm({ ...basicForm, titleName: e.target.value })}
                  />
                </div>
                <div className="popup-row">
                  <label>
                    Sex <span className="required">*</span>
                  </label>
                  <select
                    required
                    value={basicForm.sexId}
                    onChange={(e) =>
                      setBasicForm({ ...basicForm, sexId: Number.parseInt(e.target.value, 10) })
                    }
                  >
                    {(filterOptions?.sexes || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="popup-row">
                  <label>
                    Gender <span className="required">*</span>
                  </label>
                  <select
                    required
                    value={basicForm.genderId}
                    onChange={(e) =>
                      setBasicForm({ ...basicForm, genderId: Number.parseInt(e.target.value, 10) })
                    }
                  >
                    {(filterOptions?.genders || []).map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="popup-row">
                  <label>
                    Academic Path <span className="required">*</span>
                  </label>
                  <select
                    required
                    value={basicForm.academicPathId}
                    onChange={(e) =>
                      setBasicForm({
                        ...basicForm,
                        academicPathId: Number.parseInt(e.target.value, 10),
                      })
                    }
                  >
                    {(filterOptions?.academicPaths || []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                {(basicModalMode === "add" ||
                  (originalPathId !== null && originalPathId !== basicForm.academicPathId)) && (
                  <div
                    className="path-warning-box"
                    style={{
                      background: "#fff8e1",
                      border: "1px solid #ffd54f",
                      borderRadius: "6px",
                      padding: "10px 12px",
                      fontSize: "0.85rem",
                      marginBottom: "12px",
                    }}
                  >
                    <i className="fas fa-info-circle" style={{ marginRight: "6px", color: "#b43c25" }} />
                    Saving this record will automatically prompt you to add an Educational
                    Attainment entry.
                  </div>
                )}
                <div className="popup-row">
                  <label>
                    Email Address <span className="required">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={basicForm.emailAddress}
                    onChange={(e) => setBasicForm({ ...basicForm, emailAddress: e.target.value })}
                  />
                </div>
                <div className="popup-row">
                  <label>
                    Mobile Number <span className="required">*</span>
                  </label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <select
                      style={{ width: "120px" }}
                      value={basicForm.countryCode}
                      onChange={(e) => setBasicForm({ ...basicForm, countryCode: e.target.value })}
                    >
                      {COUNTRY_DIAL_CODES.map((c) => (
                        <option key={`${c.code}-${c.label}`} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={basicForm.mobileNumber}
                      onChange={(e) => setBasicForm({ ...basicForm, mobileNumber: e.target.value })}
                    />
                  </div>
                </div>
                <div className="popup-row">
                  <label>Social Media Link</label>
                  <input
                    type="text"
                    placeholder="https://linkedin.com/in/..."
                    value={basicForm.socialMediaLink || ""}
                    onChange={(e) =>
                      setBasicForm({ ...basicForm, socialMediaLink: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setBasicModalMode(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-apply-actions" disabled={busy}>
                  {busy
                    ? "Saving..."
                    : basicModalMode === "add"
                      ? "Save & Continue"
                      : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Alumnus Confirmation Modal */}
      {deleteTarget && (
        <div id="deleteOverlay" className="popup-overlay active" style={{ zIndex: 10020 }}>
          <div className="popup-modal" style={{ maxWidth: "450px" }}>
            <div className="popup-header">
              <h3 className="popup-header-title">Confirm Deletion</h3>
              <button
                type="button"
                className="popup-close"
                onClick={() => setDeleteTarget(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleConfirmDeleteAlumnus}>
              <div className="popup-body">
                <p style={{ marginBottom: "12px" }}>
                  Are you sure you want to permanently delete{" "}
                  <strong>{deleteTarget.name}</strong> and all associated relational records?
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
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-apply-actions"
                  disabled={busy || !deletePassword.trim()}
                >
                  {busy ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Profile & Sub-Record CRUD Modal */}
      <AlumnusProfileModal
        alumnusId={viewAlumnusId}
        filterOptions={filterOptions}
        pendingEducationForId={pendingEducationForId}
        onClearPendingEducation={() => setPendingEducationForId(null)}
        onClose={() => setViewAlumnusId(null)}
        onEditBasic={(prof) => openEditAlumnus(prof.basic)}
        onDeleteAlumnus={(id, name) => {
          setDeletePassword("");
          setDeleteTarget({ id, name });
        }}
        onMutated={() => {
          loadAlumni(query);
          loadFilterOptions();
        }}
        showToast={showToast}
      />

      {/* Spreadsheet Import Modal */}
      <ImportSpreadsheetModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImported={() => {
          loadAlumni(query);
          loadFilterOptions();
        }}
        showToast={showToast}
      />

      {/* System Data Manager Modal */}
      <SystemDataModal
        open={systemModalOpen}
        onClose={() => setSystemModalOpen(false)}
        onMutated={loadFilterOptions}
        showToast={showToast}
      />
    </main>
  );
}
