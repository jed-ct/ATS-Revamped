"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import * as echarts from "echarts";
import * as topojson from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Feature, Polygon, MultiPolygon } from "geojson";
import { api } from "@/lib/api";
import type {
  AddressType,
  AnalyticsFilters,
  LocationAlumnus,
  MapViewLevel,
} from "@/types/analytics";

const REGION_DIRECTORY_MAP: Record<string, string> = {
  "Region I (Ilocos Region)": "r1.json",
  "Region II (Cagayan Valley)": "r2.json",
  "Region III (Central Luzon)": "r3.json",
  "Region IV-A (CALABARZON)": "r4.json",
  "Region V (Bicol Region)": "r5.json",
  "Region VI (Western Visayas)": "r6.json",
  "Region VII (Central Visayas)": "r7.json",
  "Region VIII (Eastern Visayas)": "r8.json",
  "Region IX (Zamboanga Peninsula)": "r9.json",
  "Region X (Northern Mindanao)": "r10.json",
  "Region XI (Davao Region)": "r11.json",
  "Region XII (SOCCSKSARGEN)": "r12.json",
  "National Capital Region (NCR)": "ncr.json",
  "Cordillera Administrative Region (CAR)": "car.json",
  "Region XIII (Caraga)": "r13.json",
  "MIMAROPA Region": "mimaropa.json",
  "Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)": "barmm.json",
};

const topoJsonCache = new Map<string, Topology>();

function fixAntimeridian(geoJson: FeatureCollection): FeatureCollection {
  const fixRing = (ring: number[][]) => {
    for (let i = 1; i < ring.length; i++) {
      const prevLon = ring[i - 1][0];
      const currLon = ring[i][0];
      const diff = currLon - prevLon;
      if (diff > 180) ring[i][0] -= 360;
      else if (diff < -180) ring[i][0] += 360;
    }
  };

  for (const feature of geoJson.features) {
    if (!feature.geometry) continue;
    if (feature.geometry.type === "Polygon") {
      (feature.geometry as Polygon).coordinates.forEach(fixRing);
    } else if (feature.geometry.type === "MultiPolygon") {
      (feature.geometry as MultiPolygon).coordinates.forEach((poly) => poly.forEach(fixRing));
    }
  }
  return geoJson;
}

async function fetchTopoJson(url: string): Promise<Topology> {
  const cached = topoJsonCache.get(url);
  if (cached) return cached;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch map asset: ${url}`);
  const data = (await res.json()) as Topology;
  topoJsonCache.set(url, data);
  return data;
}

export interface AlumniGeoMapHandle {
  captureSnapshot: () => string;
  refresh: () => void;
}

interface AlumniGeoMapProps {
  isAdmin: boolean;
  isHomePage?: boolean;
  addressType: AddressType;
  filters?: AnalyticsFilters;
  onRefreshDashboard?: () => void;
}

export const AlumniGeoMap = forwardRef<AlumniGeoMapHandle, AlumniGeoMapProps>(
  function AlumniGeoMap(
    { isAdmin, isHomePage = false, addressType, filters, onRefreshDashboard },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const chartRef = useRef<echarts.ECharts | null>(null);

    const [viewLevel, setViewLevel] = useState<MapViewLevel>("world");
    const [regionState, setRegionState] = useState<{ name: string; file: string } | null>(null);
    const [reloadTick, setReloadTick] = useState(0);

    // Admin click modal state
    const [placeModalOpen, setPlaceModalOpen] = useState(false);
    const [clickedPlace, setClickedPlace] = useState("");
    const [clickedCount, setClickedCount] = useState(0);

    // Admin alumni list modal state
    const [tableModalOpen, setTableModalOpen] = useState(false);
    const [alumniRows, setAlumniRows] = useState<LocationAlumnus[]>([]);
    const [loadingAlumni, setLoadingAlumni] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [tablePage, setTablePage] = useState(1);
    const [copiedCol, setCopiedCol] = useState<number | null>(null);

    const viewLevelRef = useRef<MapViewLevel>("world");
    viewLevelRef.current = viewLevel;
    const regionStateRef = useRef(regionState);
    regionStateRef.current = regionState;
    const filtersRef = useRef(filters);
    filtersRef.current = filters;
    const addressTypeRef = useRef(addressType);
    addressTypeRef.current = addressType;
    const onRefreshRef = useRef(onRefreshDashboard);
    onRefreshRef.current = onRefreshDashboard;

    const ROWS_PER_PAGE = 5;

    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        const chart = chartRef.current;
        if (!chart) return "";
        try {
          return chart.getDataURL({
            type: "jpeg",
            pixelRatio: 1.6,
            backgroundColor: "#f4f4f4",
          });
        } catch {
          return "";
        }
      },
      refresh: () => setReloadTick((t) => t + 1),
    }));

    const renderSeqRef = useRef(0);

    const renderMap = useCallback(
      async (level: MapViewLevel, region: { name: string; file: string } | null) => {
        const chart = chartRef.current;
        if (!chart || chart.isDisposed()) return;
        const mySeq = ++renderSeqRef.current;

        const mapDir =
          level === "world"
            ? "/maps/world.json"
            : level === "national"
              ? "/maps/ph.json"
              : `/maps/ph-regions/${region?.file || "ncr.json"}`;
        const mapName =
          level === "world" ? "World" : level === "national" ? "Philippines" : region?.name || "Region";

        const isWorld = level === "world";
        const isNCR = mapDir.includes("ncr.json");

        chart.showLoading({
          text: "Loading Map...",
          color: "#9d0000",
          textColor: "#333",
          maskColor: "rgba(255, 255, 255, 0.8)",
          zlevel: 0,
        });

        try {
          const topo = await fetchTopoJson(mapDir);
          let geoJsonData: FeatureCollection;

          if (isNCR) {
            const allFeatures: Feature[] = [];
            for (const key of Object.keys(topo.objects)) {
              const part = topojson.feature(
                topo,
                topo.objects[key] as GeometryCollection
              ) as unknown as FeatureCollection;
              allFeatures.push(...part.features);
            }
            geoJsonData = { type: "FeatureCollection", features: allFeatures };
          } else if (isWorld) {
            const worldObj = (topo.objects.countries ||
              topo.objects[Object.keys(topo.objects)[0]]) as GeometryCollection;
            const fc = topojson.feature(topo, worldObj) as unknown as FeatureCollection;
            fc.features = fc.features.filter((f) => f.properties?.name !== "Antarctica");
            geoJsonData = fc;
          } else {
            const objectKey = Object.keys(topo.objects)[0];
            geoJsonData = topojson.feature(
              topo,
              topo.objects[objectKey] as GeometryCollection
            ) as unknown as FeatureCollection;
          }

          fixAntimeridian(geoJsonData);

          if (chart.isDisposed() || renderSeqRef.current !== mySeq) return;

          const alumniData = await api.analytics.getMapData({
            viewLevel: level,
            addressType: addressTypeRef.current,
            filters: filtersRef.current,
          });

          if (chart.isDisposed() || renderSeqRef.current !== mySeq) return;

          const countMap: Record<string, number> = {};
          for (const item of alumniData) {
            countMap[item.locationName] = item.alumniCount;
          }

          const correctNameProperty = isNCR ? "adm3_en" : isWorld ? "name" : "adm2_en";
          const dynamicData = geoJsonData.features.map((f) => {
            const locName = String(f.properties?.[correctNameProperty] || "Unknown");
            return {
              name: locName,
              value: countMap[locName] || 0,
            };
          });

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          echarts.registerMap(mapName, geoJsonData as any);

          const values = dynamicData.map((d) => d.value);
          const minValue = values.length ? Math.min(...values) : 0;
          const maxValue = values.length ? Math.max(...values) : 0;
          const totalAlumni = values.reduce((s, v) => s + v, 0);
          const hasData = totalAlumni > 0;

          const layout = isHomePage
            ? { layoutCenter: ["50%", "54%"], layoutSize: isWorld ? "155%" : "128%" }
            : { layoutCenter: ["50%", "54%"], layoutSize: isWorld ? "150%" : "126%" };

          const option: echarts.EChartsOption = {
            animationDurationUpdate: 800,
            animationEasingUpdate: "cubicInOut",
            title: {
              show: !hasData,
              text: "No data available for the selected filters.",
              left: "center",
              top: "center",
              textStyle: {
                color: "#6a6a6a",
                fontSize: 16,
                fontWeight: 500,
                fontFamily: "Outfit, sans-serif",
              },
            },
            toolbox: {
              show: true,
              orient: "horizontal",
              left: "right",
              top: "bottom",
              feature: {
                myGoBack: {
                  show: level !== "world",
                  title: level === "regional" ? "Back to Philippines" : "Back to World Map",
                  icon: "path://M21,11 L6.83,11 L10.41,7.41 L9,6 L3,12 L9,18 L10.41,16.59 L6.83,13 L21,13 L21,11 Z",
                  onclick: () => {
                    setPlaceModalOpen(false);
                    if (viewLevelRef.current === "regional") {
                      setViewLevel("national");
                      setRegionState(null);
                    } else if (viewLevelRef.current === "national") {
                      setViewLevel("world");
                      setRegionState(null);
                    }
                  },
                },
                myRefresh: {
                  show: true,
                  title: "Refresh Data",
                  icon: "path://M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z",
                  onclick: () => {
                    setReloadTick((t) => t + 1);
                    onRefreshRef.current?.();
                  },
                },
                myZoomOut: {
                  show: true,
                  title: "Zoom Out",
                  icon: "path://M19 13H5v-2h14v2z",
                  onclick: () => {
                    chart.dispatchAction({
                      type: "geoRoam",
                      componentType: "series",
                      seriesIndex: 0,
                      zoom: 1 / 1.5,
                      originX: chart.getWidth() / 2,
                      originY: chart.getHeight() / 2,
                    });
                  },
                },
                myZoomIn: {
                  show: true,
                  title: "Zoom In",
                  icon: "path://M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
                  onclick: () => {
                    chart.dispatchAction({
                      type: "geoRoam",
                      componentType: "series",
                      seriesIndex: 0,
                      zoom: 1.5,
                      originX: chart.getWidth() / 2,
                      originY: chart.getHeight() / 2,
                    });
                  },
                },
              },
            },
            tooltip: {
              extraCssText: "z-index: 990 !important;",
              confine: true,
              trigger: "item",
              formatter: "<strong>{b}</strong><br/>Alumni: <strong>{c}</strong>",
              textStyle: { fontSize: 12 },
              appendToBody: true,
              padding: [4, 8],
            },
            visualMap: {
              min: minValue,
              max: maxValue,
              text: ["High", "Low"],
              realtime: false,
              calculable: true,
              inRange: { color: ["#fff3ee", "#c71f24"] },
              show: isAdmin && hasData,
            },
            series: [
              {
                name: "Area Data",
                type: "map",
                map: mapName,
                ...layout,
                roam: true,
                nameProperty: correctNameProperty,
                select: { disabled: true },
                zoom: isWorld ? 2.2 : 1.6,
                universalTransition: {
                  enabled: true,
                  divideShape: "clone",
                },
                projection: {
                  project: (point: number[]) => {
                    if (!point || point.length < 2) return [0, 0];
                    const lon = point[0];
                    const lat = Math.max(-85, Math.min(85, point[1]));
                    const y =
                      Math.log(Math.tan(Math.PI / 4 + ((lat * Math.PI) / 180) / 2)) *
                      (180 / Math.PI);
                    return [lon, -y];
                  },
                  unproject: (point: number[]) => {
                    if (!point || point.length < 2) return [0, 0];
                    const x = point[0];
                    const y = -point[1];
                    const lat =
                      (2 * Math.atan(Math.exp((y * Math.PI) / 180)) - Math.PI / 2) *
                      (180 / Math.PI);
                    return [x, lat];
                  },
                },
                scaleLimit: { min: 0.8, max: 10 },
                itemStyle: {
                  borderColor: "#333",
                  borderWidth: 0.5,
                  opacity: hasData ? 1 : 0.15,
                },
                silent: !hasData,
                emphasis: {
                  label: { show: false },
                  itemStyle: { areaColor: undefined },
                },
                data: dynamicData,
              },
            ],
          };

          if (chart.isDisposed() || renderSeqRef.current !== mySeq) return;
          chart.hideLoading();
          chart.clear();
          chart.setOption(option, { replaceMerge: ["series"] });
        } catch (err) {
          if (!chart.isDisposed()) {
            chart.hideLoading();
          }
          console.error("Error loading map:", err);
        }
      },
      [isAdmin, isHomePage]
    );

    // Initialize chart once
    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const chart = echarts.init(el);
      chartRef.current = chart;

      const handleClick = (params: { name?: string; value?: unknown }) => {
        const placeName = params.name || "";
        const count = Number(params.value || 0);
        if (!placeName) return;

        if (!isAdmin) {
          // Public users can drill directly into Philippines & regions on click
          if (viewLevelRef.current === "world" && placeName === "Philippines" && count > 0) {
            setViewLevel("national");
            setRegionState(null);
          } else if (
            viewLevelRef.current === "national" &&
            REGION_DIRECTORY_MAP[placeName] &&
            count > 0
          ) {
            setViewLevel("regional");
            setRegionState({ name: placeName, file: REGION_DIRECTORY_MAP[placeName] });
          }
          return;
        }

        setClickedPlace(placeName);
        setClickedCount(count);
        setPlaceModalOpen(true);
      };

      const handleZrDblClick = (event: { target?: unknown }) => {
        if (event.target) return;
        if (viewLevelRef.current === "regional") {
          setViewLevel("national");
          setRegionState(null);
        } else if (viewLevelRef.current === "national") {
          setViewLevel("world");
          setRegionState(null);
        } else {
          setReloadTick((t) => t + 1);
        }
      };

      chart.on("click", handleClick);
      chart.getZr().on("dblclick", handleZrDblClick);

      let resizeRafId: number | null = null;
      const handleResize = () => {
        if (resizeRafId !== null) cancelAnimationFrame(resizeRafId);
        resizeRafId = requestAnimationFrame(() => {
          resizeRafId = null;
          if (chart.isDisposed()) return;
          const w = el.clientWidth;
          const h = el.clientHeight;
          if (w <= 0 || h <= 0) return;
          try {
            chart.resize({ width: w, height: h });
          } catch {
            // ECharts 6 geo projection matrix edge case during rapid viewport resize
            setReloadTick((t) => t + 1);
          }
        });
      };
      window.addEventListener("resize", handleResize);

      return () => {
        if (resizeRafId !== null) cancelAnimationFrame(resizeRafId);
        window.removeEventListener("resize", handleResize);
        if (!chart.isDisposed()) chart.dispose();
        chartRef.current = null;
      };
    }, [isAdmin]);

    // Re-render when level, addressType, filters, or refresh changes
    useEffect(() => {
      renderMap(viewLevel, regionState);
    }, [renderMap, viewLevel, regionState, addressType, filters, reloadTick]);

    const handleExpandMap = () => {
      setPlaceModalOpen(false);
      if (viewLevel === "world" && clickedPlace === "Philippines") {
        setViewLevel("national");
        setRegionState(null);
      } else if (viewLevel === "national" && REGION_DIRECTORY_MAP[clickedPlace]) {
        setViewLevel("regional");
        setRegionState({ name: clickedPlace, file: REGION_DIRECTORY_MAP[clickedPlace] });
      }
    };

    const handleViewAlumni = async () => {
      setPlaceModalOpen(false);
      setTableModalOpen(true);
      setSearchQuery("");
      setTablePage(1);
      setLoadingAlumni(true);
      try {
        const list = await api.analytics.getAlumniByLocation({
          locationName: clickedPlace,
          viewLevel,
          addressType,
          filters,
        });
        setAlumniRows(list);
      } finally {
        setLoadingAlumni(false);
      }
    };

    const filteredAlumni = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return alumniRows;
      return alumniRows.filter(
        (a) =>
          a.fullName.toLowerCase().includes(q) ||
          a.emailAddress.toLowerCase().includes(q) ||
          a.contactNumber.toLowerCase().includes(q)
      );
    }, [alumniRows, searchQuery]);

    const totalTablePages = Math.max(1, Math.ceil(filteredAlumni.length / ROWS_PER_PAGE));
    const safePage = Math.min(tablePage, totalTablePages);
    const visibleAlumni = filteredAlumni.slice(
      (safePage - 1) * ROWS_PER_PAGE,
      safePage * ROWS_PER_PAGE
    );

    const handleCopyColumn = async (colIndex: number) => {
      const text = filteredAlumni
        .map((a) => (colIndex === 0 ? a.fullName : colIndex === 1 ? a.emailAddress : a.contactNumber))
        .join("\n");
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedCol(colIndex);
      window.setTimeout(() => setCopiedCol((curr) => (curr === colIndex ? null : curr)), 2000);
    };

    const canExpand =
      clickedCount > 0 &&
      ((viewLevel === "world" && clickedPlace === "Philippines") ||
        (viewLevel === "national" && Boolean(REGION_DIRECTORY_MAP[clickedPlace])));

    return (
      <>
        <div id="world-map" ref={containerRef} />

        {isAdmin && (
          <>
            <div
              id="mapPlaceOverlay"
              className={`popup-overlay${placeModalOpen ? " active" : ""}`}
              aria-hidden={!placeModalOpen}
              onClick={() => setPlaceModalOpen(false)}
            >
              <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
                <div className="popup-header">
                  <h3 id="mapPlaceTitle">
                    {clickedPlace === "Philippines" ? "Philippines selected" : "Location selected"}
                  </h3>
                  <button
                    type="button"
                    className="popup-close"
                    onClick={() => setPlaceModalOpen(false)}
                  >
                    <i className="fas fa-times" />
                  </button>
                </div>
                <div className="popup-body">
                  <div id="mapPlaceInfo">
                    <p>
                      You clicked on <strong id="mapPlaceName">{clickedPlace}</strong>. There are{" "}
                      <strong id="mapAlumniCount">{clickedCount}</strong> alumni record(s) found in
                      this place. Choose an option below to continue.
                    </p>
                  </div>
                </div>
                <div className="popup-footer">
                  <button
                    type="button"
                    className="btn-clear-actions"
                    onClick={() => setPlaceModalOpen(false)}
                  >
                    Cancel
                  </button>
                  {clickedCount > 0 && (
                    <button
                      type="button"
                      className="btn-apply-actions"
                      id="view-alumni-btn"
                      onClick={handleViewAlumni}
                    >
                      View Alumni
                    </button>
                  )}
                  {canExpand && (
                    <button
                      type="button"
                      className="btn-apply-actions"
                      id="expand-map"
                      onClick={handleExpandMap}
                    >
                      Expand Map
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div
              id="alumniTableOverlay"
              className={`popup-overlay${tableModalOpen ? " active" : ""}`}
              aria-hidden={!tableModalOpen}
              onClick={() => setTableModalOpen(false)}
            >
              <div className="popup-modal alumni-table-modal" onClick={(e) => e.stopPropagation()}>
                <div
                  className="popup-header"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  <h3 id="alumniTableTitle" style={{ margin: 0 }}>
                    Alumni in {clickedPlace}
                  </h3>

                  <div
                    className="header-right-actions"
                    style={{ display: "flex", alignItems: "center", gap: "15px" }}
                  >
                    <div className="search-wrapper" style={{ position: "relative" }}>
                      <i
                        className="fas fa-search"
                        style={{
                          position: "absolute",
                          left: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          color: "#888",
                          fontSize: "13px",
                        }}
                      />
                      <input
                        type="text"
                        id="alumniLiveSearch"
                        className="live-search-input"
                        placeholder="Search name, email, or number..."
                        autoComplete="off"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setTablePage(1);
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      className="popup-close"
                      onClick={() => setTableModalOpen(false)}
                      style={{ position: "relative", top: 0, right: 0 }}
                    >
                      <i className="fas fa-times" />
                    </button>
                  </div>
                </div>

                <div className="popup-body">
                  <div id="alumniTableContainer">
                    <table id="alumniTable" className="alumni-table">
                      <thead>
                        <tr>
                          <th>
                            <div className="th-content">
                              <span>Full Name</span>
                              <button
                                type="button"
                                className={`copy-btn${copiedCol === 0 ? " copied" : ""}`}
                                title="Copy all names"
                                onClick={() => handleCopyColumn(0)}
                              >
                                <i className={`fas ${copiedCol === 0 ? "fa-check" : "fa-copy"}`} />
                              </button>
                            </div>
                          </th>
                          <th>
                            <div className="th-content">
                              <span>Email</span>
                              <button
                                type="button"
                                className={`copy-btn${copiedCol === 1 ? " copied" : ""}`}
                                title="Copy all emails"
                                onClick={() => handleCopyColumn(1)}
                              >
                                <i className={`fas ${copiedCol === 1 ? "fa-check" : "fa-copy"}`} />
                              </button>
                            </div>
                          </th>
                          <th>
                            <div className="th-content">
                              <span>Contact No.</span>
                              <button
                                type="button"
                                className={`copy-btn${copiedCol === 2 ? " copied" : ""}`}
                                title="Copy all contacts"
                                onClick={() => handleCopyColumn(2)}
                              >
                                <i className={`fas ${copiedCol === 2 ? "fa-check" : "fa-copy"}`} />
                              </button>
                            </div>
                          </th>
                          <th style={{ textAlign: "center" }}>
                            <div className="th-content" style={{ justifyContent: "center" }}>
                              <span>Action</span>
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody id="alumniTableBody">
                        {loadingAlumni ? (
                          <tr>
                            <td colSpan={4} style={{ textAlign: "center", padding: "24px" }}>
                              Loading alumni records...
                            </td>
                          </tr>
                        ) : visibleAlumni.length === 0 ? (
                          <tr>
                            <td colSpan={4} style={{ textAlign: "center", padding: "24px" }}>
                              No matching alumni records found.
                            </td>
                          </tr>
                        ) : (
                          visibleAlumni.map((alumnus) => (
                            <tr key={alumnus.alumnusId}>
                              <td>{alumnus.fullName}</td>
                              <td>{alumnus.emailAddress}</td>
                              <td>{alumnus.contactNumber}</td>
                              <td style={{ textAlign: "center" }}>
                                <a
                                  href={`/admin/database?view_id=${alumnus.alumnusId}`}
                                  className="btn-apply-actions"
                                  style={{
                                    padding: "6px 12px",
                                    fontSize: "0.8rem",
                                    textDecoration: "none",
                                    display: "inline-block",
                                  }}
                                >
                                  View
                                </a>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div
                  className="popup-footer"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  <div
                    className="pagination-controls"
                    id="paginationControls"
                    style={{ display: totalTablePages > 1 ? "flex" : "none" }}
                  >
                    <button
                      type="button"
                      className="page-btn"
                      id="prevPageBtn"
                      title="Previous Page"
                      disabled={safePage <= 1}
                      onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                    >
                      <i className="fas fa-chevron-left" />
                    </button>
                    <div className="page-input-wrapper">
                      <input
                        type="number"
                        id="pageInput"
                        min={1}
                        max={totalTablePages}
                        value={safePage}
                        onChange={(e) => {
                          const v = Number.parseInt(e.target.value, 10);
                          if (!Number.isNaN(v)) {
                            setTablePage(Math.min(Math.max(1, v), totalTablePages));
                          }
                        }}
                      />
                      <span id="totalPagesLabel">of {totalTablePages}</span>
                    </div>
                    <button
                      type="button"
                      className="page-btn"
                      id="nextPageBtn"
                      title="Next Page"
                      disabled={safePage >= totalTablePages}
                      onClick={() => setTablePage((p) => Math.min(totalTablePages, p + 1))}
                    >
                      <i className="fas fa-chevron-right" />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn-clear-actions"
                    onClick={() => setTableModalOpen(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </>
    );
  }
);
