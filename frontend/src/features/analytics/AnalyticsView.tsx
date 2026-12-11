"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { COUNTRIES } from "@/lib/constants/countries";
import { AlumniGeoMap, type AlumniGeoMapHandle } from "@/components/maps/AlumniGeoMap";
import { EChartBox, type EChartBoxHandle } from "@/components/charts/EChartBox";
import { TomSelectField } from "@/components/ui/TomSelectField";
import {
  buildAnnualGraduatesOption,
  buildDegreeDistributionOption,
  buildDonutOption,
  buildEmploymentStatusOption,
  CHART_PALETTES,
  mapCollegesToDonut,
  mapDegreeTypesToDonut,
  mapLatinHonorsToDonut,
} from "@/lib/charts/chartPalettes";
import type {
  AddressType,
  AnalyticsFilters,
  AnalyticsOptions,
  AnnualGraduatePoint,
  CollegeStat,
  DegreeStat,
  DegreeTypeStat,
  EmploymentStatusStat,
  ExportFormat,
  KpiData,
  LatinHonorStat,
} from "@/types/analytics";

interface AnalyticsViewProps {
  isAdmin: boolean;
}

interface FilterChip {
  key: keyof AnalyticsFilters;
  label: string;
  value: string;
}

function useAnimatedNumber(target: number, durationMs = 900): number {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      prevRef.current = target;
      setDisplay(target);
      return;
    }

    const startVal = prevRef.current;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (target - startVal) * eased;
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

const EMPTY_FILTERS: AnalyticsFilters = {
  years: [],
  sex: [],
  gender: [],
  academicPath: [],
  employmentStatus: [],
  latinHonors: [],
  college: [],
  degree: [],
  major: [],
  minor: [],
  country: [],
  alumniChapter: "",
  addressType: "Present",
};

export function AnalyticsView({ isAdmin }: AnalyticsViewProps) {
  const [options, setOptions] = useState<AnalyticsOptions | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<AnalyticsFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<AnalyticsFilters>(EMPTY_FILTERS);
  const [addressType, setAddressType] = useState<AddressType>("Present");
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Dashboard data
  const [kpi, setKpi] = useState<KpiData>({
    totalGraduates: 0,
    avgYearsToGraduate: 0,
    employmentRate: 0,
    dropoutRate: 0,
  });
  const [annualData, setAnnualData] = useState<AnnualGraduatePoint[]>([]);
  const [collegesData, setCollegesData] = useState<CollegeStat[]>([]);
  const [degreesData, setDegreesData] = useState<DegreeStat[]>([]);
  const [degreeTypesData, setDegreeTypesData] = useState<DegreeTypeStat[]>([]);
  const [latinHonorsData, setLatinHonorsData] = useState<LatinHonorStat[]>([]);
  const [employmentData, setEmploymentData] = useState<EmploymentStatusStat[]>([]);

  // Export modal state (Admin only)
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("pdf");
  const [exporting, setExporting] = useState(false);
  const exportAbortRef = useRef<AbortController | null>(null);

  // Refs for chart snapshots & year dropdown outside click
  const yearMenuRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<AlumniGeoMapHandle | null>(null);
  const latinChartRef = useRef<EChartBoxHandle | null>(null);
  const degreeTypeChartRef = useRef<EChartBoxHandle | null>(null);
  const empChartRef = useRef<EChartBoxHandle | null>(null);
  const annualChartRef = useRef<EChartBoxHandle | null>(null);
  const collegeChartRef = useRef<EChartBoxHandle | null>(null);
  const degreeChartRef = useRef<EChartBoxHandle | null>(null);

  // Viewport detection
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Load filter options + parse initial URL query params
  useEffect(() => {
    let active = true;
    api.analytics.getOptions().then((opts) => {
      if (!active) return;
      setOptions(opts);
    });

    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const splitParam = (k: string) => {
        const v = sp.get(k);
        return v ? v.split(",").filter(Boolean) : [];
      };
      const yearParam = splitParam("data_year")
        .map((y) => Number.parseInt(y, 10))
        .filter((y) => !Number.isNaN(y));
      const parsed: AnalyticsFilters = {
        years: yearParam,
        sex: splitParam("filter_sex"),
        gender: splitParam("filter_gender"),
        academicPath: splitParam("filter_academic_path"),
        employmentStatus: splitParam("filter_employment_status"),
        latinHonors: splitParam("filter_latin_honor").length
          ? splitParam("filter_latin_honor")
          : splitParam("filter_latin_honors"),
        college: splitParam("filter_college"),
        degree: splitParam("filter_degree"),
        major: splitParam("filter_major"),
        minor: splitParam("filter_minor"),
        country: splitParam("filter_country"),
        alumniChapter: (sp.get("filter_alumni_chapter") as "Yes" | "No" | "") || "",
        addressType: "Present",
      };
      setDraftFilters(parsed);
      setAppliedFilters(parsed);
    }

    return () => {
      active = false;
    };
  }, []);

  // Close year dropdown on outside click
  useEffect(() => {
    if (!yearDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (yearMenuRef.current && !yearMenuRef.current.contains(e.target as Node)) {
        setYearDropdownOpen(false);
      }
    };
    document.addEventListener("click", handleOutside);
    return () => document.removeEventListener("click", handleOutside);
  }, [yearDropdownOpen]);

  // Sync URL query params
  const syncUrlParams = useCallback((f: AnalyticsFilters) => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams();
    if (f.years?.length) sp.set("data_year", f.years.join(","));
    if (f.sex?.length) sp.set("filter_sex", f.sex.join(","));
    if (f.gender?.length) sp.set("filter_gender", f.gender.join(","));
    if (f.academicPath?.length) sp.set("filter_academic_path", f.academicPath.join(","));
    if (f.employmentStatus?.length) sp.set("filter_employment_status", f.employmentStatus.join(","));
    if (f.latinHonors?.length) sp.set("filter_latin_honor", f.latinHonors.join(","));
    if (f.college?.length) sp.set("filter_college", f.college.join(","));
    if (f.degree?.length) sp.set("filter_degree", f.degree.join(","));
    if (f.major?.length) sp.set("filter_major", f.major.join(","));
    if (f.minor?.length) sp.set("filter_minor", f.minor.join(","));
    if (f.country?.length) sp.set("filter_country", f.country.join(","));
    if (f.alumniChapter) sp.set("filter_alumni_chapter", f.alumniChapter);
    const qs = sp.toString();
    const newUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState({}, "", newUrl);
  }, []);

  const effectiveFilters = useMemo<AnalyticsFilters>(
    () => ({ ...appliedFilters, addressType }),
    [appliedFilters, addressType]
  );

  // Fetch all dashboard KPIs & chart series whenever effectiveFilters change
  const loadDashboardData = useCallback(async (f: AnalyticsFilters) => {
    const [kpiRes, annualRes, collegesRes, degreesRes, degTypesRes, honorsRes, empRes] =
      await Promise.all([
        api.analytics.getKpi(f),
        api.analytics.getAnnualGraduates(f),
        api.analytics.getColleges(f),
        api.analytics.getDegrees(f, "name_asc"),
        api.analytics.getDegreeTypes(f),
        api.analytics.getLatinHonors(f),
        api.analytics.getEmploymentStatus(f),
      ]);
    setKpi(kpiRes);
    setAnnualData(annualRes);
    setCollegesData(collegesRes);
    setDegreesData(degreesRes);
    setDegreeTypesData(degTypesRes);
    setLatinHonorsData(honorsRes);
    setEmploymentData(empRes);
  }, []);

  useEffect(() => {
    loadDashboardData(effectiveFilters);
  }, [effectiveFilters, loadDashboardData]);

  // Animated KPI values
  const animTotalGrads = useAnimatedNumber(kpi.totalGraduates);
  const animAvgTime = useAnimatedNumber(kpi.avgYearsToGraduate);
  const animEmpRate = useAnimatedNumber(kpi.employmentRate);
  const animDropoutRate = useAnimatedNumber(kpi.dropoutRate);

  // Filter helpers
  const toggleArrayFilter = (
    key: "sex" | "gender" | "academicPath" | "employmentStatus",
    val: string
  ) => {
    setDraftFilters((prev) => {
      const list = prev[key] || [];
      const next = list.includes(val) ? list.filter((x) => x !== val) : [...list, val];
      const updated = { ...prev, [key]: next };
      syncUrlParams(updated);
      return updated;
    });
  };

  const toggleAlumniChapter = (val: "Yes" | "No") => {
    setDraftFilters((prev) => {
      const updated: AnalyticsFilters = {
        ...prev,
        alumniChapter: prev.alumniChapter === val ? "" : val,
      };
      syncUrlParams(updated);
      return updated;
    });
  };

  const setMultiFilter = (
    key: "country" | "latinHonors" | "college" | "degree" | "major" | "minor",
    values: string[]
  ) => {
    setDraftFilters((prev) => {
      const updated = { ...prev, [key]: values };
      syncUrlParams(updated);
      return updated;
    });
  };

  const handleApplyFilters = () => {
    setAppliedFilters(draftFilters);
    syncUrlParams(draftFilters);
  };

  const handleResetFilters = () => {
    const reset: AnalyticsFilters = { ...EMPTY_FILTERS, years: appliedFilters.years, addressType };
    setDraftFilters(reset);
    setAppliedFilters(reset);
    syncUrlParams(reset);
  };

  const handleToggleYear = (yearVal: "all-years" | number) => {
    const updateYears = (prev: AnalyticsFilters): AnalyticsFilters => {
      if (yearVal === "all-years") {
        return { ...prev, years: [] };
      }
      const list = prev.years || [];
      const next = list.includes(yearVal)
        ? list.filter((y) => y !== yearVal)
        : [...list, yearVal].sort((a, b) => b - a);
      return { ...prev, years: next };
    };
    setDraftFilters((prev) => {
      const next = updateYears(prev);
      syncUrlParams(next);
      return next;
    });
    setAppliedFilters((prev) => updateYears(prev));
  };

  // Active chips from draftFilters (excluding years)
  const activeChips = useMemo<FilterChip[]>(() => {
    const chips: FilterChip[] = [];
    const pushArr = (key: keyof AnalyticsFilters, label: string, vals?: string[]) => {
      (vals || []).forEach((v) => chips.push({ key, label, value: v }));
    };
    pushArr("sex", "Sex at Birth", draftFilters.sex);
    pushArr("gender", "Gender", draftFilters.gender);
    pushArr("academicPath", "Academic Path", draftFilters.academicPath);
    pushArr("employmentStatus", "Employment Status", draftFilters.employmentStatus);
    if (draftFilters.alumniChapter) {
      chips.push({
        key: "alumniChapter",
        label: "Alumni Chapter",
        value: draftFilters.alumniChapter,
      });
    }
    pushArr("country", "Country", draftFilters.country);
    pushArr("latinHonors", "Honors", draftFilters.latinHonors);
    pushArr("college", "College", draftFilters.college);
    pushArr("degree", "Degree", draftFilters.degree);
    pushArr("major", "Major", draftFilters.major);
    pushArr("minor", "Minor", draftFilters.minor);
    return chips;
  }, [draftFilters]);

  const removeChip = (chip: FilterChip) => {
    const mutate = (prev: AnalyticsFilters): AnalyticsFilters => {
      if (chip.key === "alumniChapter") return { ...prev, alumniChapter: "" };
      const list = (prev[chip.key] as string[] | undefined) || [];
      return { ...prev, [chip.key]: list.filter((v) => v !== chip.value) };
    };
    const nextDraft = mutate(draftFilters);
    setDraftFilters(nextDraft);
    setAppliedFilters(nextDraft);
    syncUrlParams(nextDraft);
  };

  // Year button display text
  const selectedYears = appliedFilters.years || [];
  const yearButtonLabel =
    selectedYears.length === 0
      ? "All Years"
      : selectedYears.length === 1
        ? String(selectedYears[0])
        : selectedYears.length === 2
          ? selectedYears.join(", ")
          : `${selectedYears.slice(0, 2).join(", ")} +${selectedYears.length - 2}`;

  // Memoized ECharts options
  const latinHonorsOption = useMemo(
    () => buildDonutOption(mapLatinHonorsToDonut(latinHonorsData), CHART_PALETTES.yellow, isMobile),
    [latinHonorsData, isMobile]
  );
  const degreeTypeOption = useMemo(
    () =>
      buildDonutOption(
        mapDegreeTypesToDonut(degreeTypesData),
        CHART_PALETTES.terracottaFive,
        isMobile
      ),
    [degreeTypesData, isMobile]
  );
  const empStatusOption = useMemo(
    () => buildEmploymentStatusOption(employmentData),
    [employmentData]
  );
  const annualOption = useMemo(() => buildAnnualGraduatesOption(annualData), [annualData]);
  const collegeOption = useMemo(
    () => buildDonutOption(mapCollegesToDonut(collegesData), CHART_PALETTES.upColors, isMobile),
    [collegesData, isMobile]
  );
  const degreeDistOption = useMemo(
    () => buildDegreeDistributionOption(degreesData, isMobile),
    [degreesData, isMobile]
  );

  // Admin Export Handler
  const handleConfirmExport = async () => {
    if (exporting) return;
    setExporting(true);
    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const [presentMap, empMap, alumniRows] = await Promise.all([
        api.analytics.getMapData({
          viewLevel: "world",
          addressType: "Present",
          filters: effectiveFilters,
        }),
        api.analytics.getMapData({
          viewLevel: "world",
          addressType: "Employment",
          filters: effectiveFilters,
        }),
        api.analytics.getExportAlumniRows(effectiveFilters),
      ]);

      const charts: Record<string, string> = {
        annualGrad: annualChartRef.current?.captureSnapshot() || "",
        gradPerCollege: collegeChartRef.current?.captureSnapshot() || "",
        gradPerDegree: degreeChartRef.current?.captureSnapshot() || "",
        degreeTypes: degreeTypeChartRef.current?.captureSnapshot() || "",
        employmentStatus: empChartRef.current?.captureSnapshot() || "",
        latinHonors: latinChartRef.current?.captureSnapshot() || "",
        worldMap: mapRef.current?.captureSnapshot() || "",
      };

      const { blob, filename } = await api.analytics.exportReport(
        {
          format: exportFormat,
          years: selectedYears,
          filters: effectiveFilters,
          kpiData: kpi,
          charts,
          countriesStats: { present: presentMap, employment: empMap },
          collegesStats: collegesData,
          degreeTypesStats: degreeTypesData,
          degreesStats: degreesData,
          latinHonorsStats: latinHonorsData,
          employmentStatusStats: employmentData,
          alumniTableData: alumniRows,
          clientTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Manila",
        },
        controller.signal
      );

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportOpen(false);
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        window.alert(`Export failed: ${(err as Error)?.message || "Unknown error"}`);
      }
    } finally {
      setExporting(false);
      exportAbortRef.current = null;
    }
  };

  const handleCloseExport = () => {
    exportAbortRef.current?.abort();
    setExporting(false);
    setExportOpen(false);
  };

  // Escape closes export modal
  useEffect(() => {
    if (!exportOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleCloseExport();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [exportOpen]);

  const toOpts = (arr?: string[]) => (arr || []).map((v) => ({ value: v, label: v }));

  return (
    <main>
      <section className="header-section">
        <div className="analytics-title">Analytics Dashboard</div>
      </section>

      <section className="filter-dashboard" aria-label="Dashboard filters">
        <div className="filter-topbar">
          <div className="filter-title-wrap">
            <h2 className="filter-title">Dashboard Filters</h2>
            <p id="filter-summary" className="filter-summary">
              {activeChips.length === 0
                ? "No filters selected"
                : `${activeChips.length} active filter(s)`}
            </p>
          </div>
          <div className="filter-actions">
            <button
              type="button"
              id="toggle-advanced-filters"
              className={`filter-btn filter-btn-secondary${filterPanelOpen ? " active" : ""}`}
              aria-expanded={filterPanelOpen}
              aria-controls="filter-panel"
              onClick={() => setFilterPanelOpen((o) => !o)}
            >
              <i className="fas fa-filter" />
            </button>
            <button
              type="button"
              id="reset-filters"
              className="filter-btn filter-btn-tertiary"
              onClick={handleResetFilters}
            >
              <i className="fas fa-rotate-right" style={{ marginRight: "5px" }} />
              Reset
            </button>
            <button
              type="button"
              id="apply-filters"
              className="filter-btn filter-btn-primary"
              onClick={handleApplyFilters}
            >
              Apply
            </button>
          </div>
        </div>

        <div className="filter-container" id="filter-panel" hidden={!filterPanelOpen}>
          <div className="primary-filters" id="primary-filter-grid">
            <div className="filter-select">
              <div className="filter-name">Sex at Birth</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  {(options?.sex || []).map((sex) => (
                    <label key={sex} className="checkbox-label">
                      <input
                        type="checkbox"
                        name="filter_sex"
                        value={sex}
                        checked={(draftFilters.sex || []).includes(sex)}
                        onChange={() => toggleArrayFilter("sex", sex)}
                      />
                      <span className="custom-checkbox" />
                      {sex}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="filter-select">
              <div className="filter-name">Gender</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  {(options?.gender || []).map((g) => (
                    <label key={g} className="checkbox-label">
                      <input
                        type="checkbox"
                        name="filter_gender"
                        value={g}
                        checked={(draftFilters.gender || []).includes(g)}
                        onChange={() => toggleArrayFilter("gender", g)}
                      />
                      <span className="custom-checkbox" />
                      {g}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="filter-select">
              <div className="filter-name">Academic Path</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  {(options?.academicPath || []).map((path) => (
                    <label key={path} className="checkbox-label">
                      <input
                        type="checkbox"
                        name="filter_academic_path"
                        value={path}
                        checked={(draftFilters.academicPath || []).includes(path)}
                        onChange={() => toggleArrayFilter("academicPath", path)}
                      />
                      <span className="custom-checkbox" />
                      {path}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="filter-select">
              <div className="filter-name">Employment Status</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  {(options?.employmentStatus || []).map((st) => (
                    <label key={st} className="checkbox-label">
                      <input
                        type="checkbox"
                        name="filter_employment_status"
                        value={st}
                        checked={(draftFilters.employmentStatus || []).includes(st)}
                        onChange={() => toggleArrayFilter("employmentStatus", st)}
                      />
                      <span className="custom-checkbox" />
                      {st}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="filter-select">
              <div className="filter-name">Alumni Chapter Membership</div>
              <div className="radio-wrap">
                <div className="value-wrap">
                  {(["Yes", "No"] as const).map((val) => (
                    <label key={val} className="radio-label">
                      <input
                        type="radio"
                        name="filter_alumni_chapter"
                        value={val}
                        checked={draftFilters.alumniChapter === val}
                        onClick={() => toggleAlumniChapter(val)}
                        onChange={() => {}}
                      />
                      <span className="custom-radio" />
                      <span>{val}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="advanced-filters" id="advanced-filter-grid">
            <div className="filter-select">
              <div className="filter-name">Country</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  <TomSelectField
                    name="filter_country"
                    className="searchable-select"
                    placeholder="Select Countries..."
                    multiple
                    options={toOpts(COUNTRIES)}
                    value={draftFilters.country || []}
                    onChange={(v) => setMultiFilter("country", Array.isArray(v) ? v : [])}
                  />
                </div>
              </div>
            </div>

            <div className="filter-select">
              <div className="filter-name">Honors</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  <TomSelectField
                    name="filter_latin_honor"
                    className="searchable-select"
                    placeholder="Select Honors..."
                    multiple
                    options={toOpts(options?.latinHonors)}
                    value={draftFilters.latinHonors || []}
                    onChange={(v) => setMultiFilter("latinHonors", Array.isArray(v) ? v : [])}
                  />
                </div>
              </div>
            </div>

            <div className="filter-select">
              <div className="filter-name">College</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  <TomSelectField
                    name="filter_college"
                    className="searchable-select"
                    placeholder="Select Colleges..."
                    multiple
                    options={toOpts(options?.colleges)}
                    value={draftFilters.college || []}
                    onChange={(v) => setMultiFilter("college", Array.isArray(v) ? v : [])}
                  />
                </div>
              </div>
            </div>

            <div className="filter-select">
              <div className="filter-name">Degree</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  <TomSelectField
                    name="filter_degree"
                    className="searchable-select"
                    placeholder="Select Degrees..."
                    multiple
                    options={toOpts(options?.degrees)}
                    value={draftFilters.degree || []}
                    onChange={(v) => setMultiFilter("degree", Array.isArray(v) ? v : [])}
                  />
                </div>
              </div>
            </div>

            <div className="filter-select">
              <div className="filter-name">Major</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  <TomSelectField
                    name="filter_major"
                    className="searchable-select"
                    placeholder="Select Majors..."
                    multiple
                    options={toOpts(options?.majors)}
                    value={draftFilters.major || []}
                    onChange={(v) => setMultiFilter("major", Array.isArray(v) ? v : [])}
                  />
                </div>
              </div>
            </div>

            <div className="filter-select">
              <div className="filter-name">Minor</div>
              <div className="select-wrap">
                <div className="value-wrap">
                  <TomSelectField
                    name="filter_minor"
                    className="searchable-select"
                    placeholder="Select Minors..."
                    multiple
                    options={toOpts(options?.minors)}
                    value={draftFilters.minor || []}
                    onChange={(v) => setMultiFilter("minor", Array.isArray(v) ? v : [])}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="filter-tags" id="filter-tags" aria-live="polite" hidden={activeChips.length === 0}>
          <i className="fas fa-tags filter-icon" />
          {activeChips.map((chip) => (
            <span key={`${chip.key}-${chip.value}`} className="filter-chip">
              <strong>{chip.label}:</strong> {chip.value}
              <button
                type="button"
                className="chip-remove"
                aria-label={`Remove ${chip.label} ${chip.value}`}
                onClick={() => removeChip(chip)}
              >
                &times;
              </button>
            </span>
          ))}
          {activeChips.length > 0 && (
            <button
              type="button"
              className="clear-all-chips-btn"
              onClick={handleResetFilters}
            >
              Clear All
            </button>
          )}
        </div>
      </section>

      <div className="dashboard-grid container">
        <section className="section-card overview-card">
          <div className="overview-top">
            <div className="header">Numbers at a Glance</div>
            <div className="analytics-actions">
              {isAdmin && (
                <button
                  type="button"
                  id="export-btn"
                  className="export-btn"
                  aria-label="Export dashboard data"
                  onClick={() => setExportOpen(true)}
                >
                  <i className="fas fa-file-export" /> Export
                </button>
              )}

              <div className="data-year-select" ref={yearMenuRef}>
                <div
                  className={`custom-multi-select${yearDropdownOpen ? " open" : ""}`}
                  id="custom-multi-select"
                >
                  <div
                    className="select-header"
                    onClick={() => setYearDropdownOpen((o) => !o)}
                  >
                    <i className="fa-solid fa-calendar" aria-hidden="true" />
                    <span className="select-text">{yearButtonLabel}</span>
                    <i className="fas fa-chevron-down toggle-icon" style={{ marginLeft: "auto" }} />
                  </div>
                  <div className="select-dropdown">
                    <div className="select-options">
                      <label className="select-option">
                        <input
                          type="checkbox"
                          value="all-years"
                          className="year-checkbox"
                          checked={selectedYears.length === 0}
                          onChange={() => handleToggleYear("all-years")}
                        />
                        <span className="custom-chk" />
                        All Years
                      </label>
                      {(options?.years || []).map((yr) => (
                        <label key={yr} className="select-option">
                          <input
                            type="checkbox"
                            value={String(yr)}
                            className="year-checkbox"
                            checked={selectedYears.includes(yr)}
                            onChange={() => handleToggleYear(yr)}
                          />
                          <span className="custom-chk" />
                          {yr}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="kpi-container">
            <div className="kpi-item kpi-card">
              <div className="kpi-label">Total Graduates</div>
              <div id="kpi-total-grads" className="kpi-value">
                {Math.round(animTotalGrads).toLocaleString("en-US")}
              </div>
            </div>

            <div className="kpi-item kpi-card">
              <div className="kpi-label-averageTime">Average Time to Graduate</div>
              <div id="kpi-avg-time" className="kpi-value">
                {animAvgTime.toFixed(2)} <span className="kpi-value-label">years</span>
              </div>
            </div>

            <div className="kpi-item kpi-card">
              <div className="kpi-label">Employment Rate</div>
              <div id="kpi-emp-rate" className="kpi-value">
                {animEmpRate.toFixed(2)} <span className="kpi-value-label">%</span>
              </div>
            </div>

            <div className="kpi-item kpi-card">
              <div className="kpi-label">Dropout Rate</div>
              <div id="kpi-dropout-rate" className="kpi-value">
                {animDropoutRate.toFixed(2)} <span className="kpi-value-label">%</span>
              </div>
            </div>
          </div>
        </section>

        <section className="section-card map-card">
          <div className="map-header-row">
            <div className="heatmap-header-container">
              <div className="heatmap-header">
                <i className="fas fa-globe-asia" /> Geographic Distribution of Alumni
              </div>
              <div className="heatmap-subheader">
                Click and drag to move. Scroll to zoom in/out. Double-click any empty space to reset
                view.
              </div>
            </div>
            <div className="premium-dropdown">
              <select
                id="map-view-selector"
                value={addressType}
                onChange={(e) => setAddressType(e.target.value as AddressType)}
              >
                <option value="Present">By Present Address</option>
                <option value="Employment">By Employment Address</option>
              </select>
            </div>
          </div>
          <div className="heatmap-container">
            <AlumniGeoMap
              ref={mapRef}
              isAdmin={isAdmin}
              addressType={addressType}
              filters={effectiveFilters}
              onRefreshDashboard={() => loadDashboardData(effectiveFilters)}
            />
          </div>
        </section>

        <section className="section-card latin-honors-card">
          <div className="header-latinHonors">
            <i className="fas fa-medal" /> Latin Honors Distribution
          </div>
          <div className="piechart-container piechart-latinHonors">
            <EChartBox ref={latinChartRef} id="piechart-latinHonors" option={latinHonorsOption} />
          </div>
        </section>

        <section className="section-card degree-type-card">
          <div className="header-degreeType">
            <i className="fas fa-scroll" /> Degree Type Distribution
          </div>
          <div className="piechart-container piechart-degreeType">
            <EChartBox
              ref={degreeTypeChartRef}
              id="piechart-degreeType"
              option={degreeTypeOption}
            />
          </div>
        </section>

        <section className="section-card employment-card">
          <div className="header-employmentStatus">
            <i className="fas fa-briefcase" /> Employment Status
          </div>
          <div className="piechart-container barchart-employmentStatus">
            <EChartBox ref={empChartRef} id="barchart-employmentStatus" option={empStatusOption} />
          </div>
        </section>

        <section className="section-card annual-card">
          <div className="header-annualGrads">
            <i className="fas fa-chart-line" /> Annual Number of Graduates
          </div>
          <div className="linegraph-container">
            <div className="linegraph-annualGrad">
              <EChartBox ref={annualChartRef} id="linegraph-annualGrad" option={annualOption} />
            </div>
          </div>
        </section>

        <section className="section-card college-card">
          <div className="header-gradPerCollege">
            <i className="fas fa-university" /> College Distribution
          </div>
          <div className="piechart-container piechart-gradPerCollege">
            <EChartBox ref={collegeChartRef} id="piechart-gradPerCollege" option={collegeOption} />
          </div>
        </section>

        <section className="section-card degree-distribution-card">
          <div className="header-gradPerDegree">
            <i className="fas fa-graduation-cap" /> Degree Distribution
          </div>
          <div className="bargraph-container">
            <div className="bargraph-gradPerDegree">
              <EChartBox
                ref={degreeChartRef}
                id="bargraph-gradPerDegree"
                option={degreeDistOption}
              />
            </div>
          </div>
        </section>
      </div>

      {isAdmin && (
        <div
          id="exportOverlay"
          className={`popup-overlay${exportOpen ? " active" : ""}`}
          onClick={handleCloseExport}
        >
          <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Export Analytics Data</h3>
              <button
                type="button"
                id="close-export-btn"
                className="popup-close"
                onClick={handleCloseExport}
              >
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="popup-body">
              <p>Select your preferred export format:</p>
              <div className="export-options-container">
                <label className="radio-label">
                  <input
                    type="radio"
                    name="exportFormat"
                    value="pdf"
                    checked={exportFormat === "pdf"}
                    onChange={() => setExportFormat("pdf")}
                  />
                  <span className="custom-radio" />
                  <span>PDF Document (.pdf)</span>
                </label>
                <label className="radio-label">
                  <input
                    type="radio"
                    name="exportFormat"
                    value="xlsx"
                    checked={exportFormat === "xlsx"}
                    onChange={() => setExportFormat("xlsx")}
                  />
                  <span className="custom-radio" />
                  <span>Excel Spreadsheet (.xlsx)</span>
                </label>
                <label className="radio-label">
                  <input
                    type="radio"
                    name="exportFormat"
                    value="xls"
                    checked={exportFormat === "xls"}
                    onChange={() => setExportFormat("xls")}
                  />
                  <span className="custom-radio" />
                  <span>Excel Legacy (.xls)</span>
                </label>
              </div>
            </div>
            <div className="popup-footer">
              <button
                type="button"
                id="cancel-export-btn"
                className="btn-clear-actions"
                onClick={handleCloseExport}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-apply-actions"
                id="confirm-export-btn"
                disabled={exporting}
                onClick={handleConfirmExport}
              >
                {exporting ? (
                  <>
                    <i className="fas fa-spinner fa-spin" style={{ marginRight: "6px" }} />
                    Exporting...
                  </>
                ) : (
                  "Export Now"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
