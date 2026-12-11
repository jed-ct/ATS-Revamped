import type {
  AddressType,
  AnalyticsExportRequest,
  AnalyticsFilters,
  AnalyticsOptions,
  AnnualGraduatePoint,
  CollegeStat,
  DegreeStat,
  DegreeTypeStat,
  EmploymentStatusStat,
  ExportAlumniRow,
  KpiData,
  LatinHonorStat,
  LocationAlumnus,
  MapPoint,
  MapViewLevel,
} from "@/types/analytics";
import type { MockDbState, RawAddress, RawAlumnus, RawEducation } from "./store";

interface EnrichedGraduateRow {
  alumnus: RawAlumnus;
  edu: RawEducation;
  sexName: string | null;
  genderName: string | null;
  pathName: string | null;
  collegeName: string | null;
  collegeIsUpb: boolean;
  degreeName: string | null;
  degreeIsUpb: boolean;
  degreeTypeName: string | null;
  majorName: string | null;
  minorName: string | null;
  statusIds: number[];
  statusNames: string[];
  hasChapter: boolean;
  presentAddress: RawAddress | null;
  employmentAddress: RawAddress | null;
}

function buildEnrichedUpPrimaryGraduates(db: MockDbState): EnrichedGraduateRow[] {
  const alumniMap = new Map(db.alumni.map((a) => [a.alumnusId, a]));
  const sexMap = new Map(db.reference.refSexes.map((s) => [s.sexId, s.sexName]));
  const genderMap = new Map(db.reference.refGenders.map((g) => [g.genderId, g.genderName]));
  const pathMap = new Map(db.reference.refAcademicPaths.map((p) => [p.pathId, p.pathName]));
  const collegeMap = new Map(db.reference.acadColleges.map((c) => [c.collegeId, c]));
  const degreeMap = new Map(db.reference.acadDegrees.map((d) => [d.degreeId, d]));
  const degreeTypeMap = new Map(
    db.reference.refDegreeTypes.map((dt) => [dt.degreeTypeId, dt.degreeTypeName])
  );
  const majorMap = new Map(db.reference.acadMajors.map((m) => [m.majorId, m.majorName]));
  const minorMap = new Map(db.reference.acadMinors.map((m) => [m.minorId, m.minorName]));
  const statusNameMap = new Map(
    db.reference.refEmploymentStatuses.map((s) => [s.statusId, s.statusName])
  );
  const addressMap = new Map(db.addresses.map((a) => [a.addressId, a]));

  const statusesByAlumnus = new Map<number, number[]>();
  for (const row of db.alumniStatuses) {
    const list = statusesByAlumnus.get(row.alumnusId) || [];
    list.push(row.statusId);
    statusesByAlumnus.set(row.alumnusId, list);
  }

  const chapterSet = new Set(db.memberships.map((m) => m.alumnusId));

  const presentAddrByAlumnus = new Map<number, RawAddress>();
  const empAddrByAlumnus = new Map<number, RawAddress>();
  for (const link of db.alumniAddresses) {
    const addr = addressMap.get(link.addressId);
    if (!addr) continue;
    if (link.addressType === "Present" && !presentAddrByAlumnus.has(link.alumnusId)) {
      presentAddrByAlumnus.set(link.alumnusId, addr);
    } else if (link.addressType === "Employment" && !empAddrByAlumnus.has(link.alumnusId)) {
      empAddrByAlumnus.set(link.alumnusId, addr);
    }
  }

  const rows: EnrichedGraduateRow[] = [];
  for (const edu of db.educations) {
    if (edu.educationType !== "UP_Primary" || edu.yearGraduated === null) continue;
    const alumnus = alumniMap.get(edu.alumnusId);
    if (!alumnus) continue;

    const college = edu.collegeId ? collegeMap.get(edu.collegeId) : undefined;
    const degree = edu.degreeId ? degreeMap.get(edu.degreeId) : undefined;
    const statusIds = statusesByAlumnus.get(alumnus.alumnusId) || [];

    rows.push({
      alumnus,
      edu,
      sexName: alumnus.sexId ? sexMap.get(alumnus.sexId) || null : null,
      genderName: alumnus.genderId ? genderMap.get(alumnus.genderId) || null : null,
      pathName: alumnus.academicPathId ? pathMap.get(alumnus.academicPathId) || null : null,
      collegeName: college?.collegeName || null,
      collegeIsUpb: Boolean(college?.isUpb),
      degreeName: degree?.degreeName || null,
      degreeIsUpb: Boolean(degree?.isUpb),
      degreeTypeName:
        degree?.degreeTypeId != null ? degreeTypeMap.get(degree.degreeTypeId) || null : null,
      majorName: edu.majorId ? majorMap.get(edu.majorId) || null : null,
      minorName: edu.minorId ? minorMap.get(edu.minorId) || null : null,
      statusIds,
      statusNames: statusIds
        .map((id) => statusNameMap.get(id))
        .filter((n): n is string => Boolean(n)),
      hasChapter: chapterSet.has(alumnus.alumnusId),
      presentAddress: presentAddrByAlumnus.get(alumnus.alumnusId) || null,
      employmentAddress: empAddrByAlumnus.get(alumnus.alumnusId) || null,
    });
  }
  return rows;
}

function matchesFilters(
  row: EnrichedGraduateRow,
  filters: AnalyticsFilters,
  options: { ignoreYears?: boolean; ignoreCountry?: boolean } = {}
): boolean {
  if (!options.ignoreYears && filters.years && filters.years.length > 0) {
    if (row.edu.yearGraduated === null || !filters.years.includes(row.edu.yearGraduated)) {
      return false;
    }
  }
  if (filters.sex && filters.sex.length > 0) {
    if (!row.sexName || !filters.sex.includes(row.sexName)) return false;
  }
  if (filters.gender && filters.gender.length > 0) {
    if (!row.genderName || !filters.gender.includes(row.genderName)) return false;
  }
  if (filters.academicPath && filters.academicPath.length > 0) {
    if (!row.pathName || !filters.academicPath.includes(row.pathName)) return false;
  }
  if (filters.employmentStatus && filters.employmentStatus.length > 0) {
    if (!row.statusNames.some((name) => filters.employmentStatus!.includes(name))) return false;
  }
  if (filters.latinHonors && filters.latinHonors.length > 0) {
    if (!row.edu.honorDistinction || !filters.latinHonors.includes(row.edu.honorDistinction)) {
      return false;
    }
  }
  if (filters.college && filters.college.length > 0) {
    if (!row.collegeName || !filters.college.includes(row.collegeName)) return false;
  }
  if (filters.degree && filters.degree.length > 0) {
    if (!row.degreeName || !filters.degree.includes(row.degreeName)) return false;
  }
  if (filters.major && filters.major.length > 0) {
    if (!row.majorName || !filters.major.includes(row.majorName)) return false;
  }
  if (filters.minor && filters.minor.length > 0) {
    if (!row.minorName || !filters.minor.includes(row.minorName)) return false;
  }
  if (filters.alumniChapter === "Yes" && !row.hasChapter) return false;
  if (filters.alumniChapter === "No" && row.hasChapter) return false;

  if (!options.ignoreCountry && filters.country && filters.country.length > 0) {
    const addrType = filters.addressType || "Present";
    const addr = addrType === "Employment" ? row.employmentAddress : row.presentAddress;
    if (!addr || !filters.country.includes(addr.country)) return false;
  }

  return true;
}

export function computeAnalyticsOptions(db: MockDbState): AnalyticsOptions {
  const yearsSet = new Set<number>();
  const honorsSet = new Set<string>();
  for (const edu of db.educations) {
    if (edu.educationType === "UP_Primary" && edu.yearGraduated !== null) {
      yearsSet.add(edu.yearGraduated);
    }
    if (edu.honorDistinction && edu.honorDistinction.trim()) {
      honorsSet.add(edu.honorDistinction.trim());
    }
  }
  const countriesSet = new Set<string>();
  for (const a of db.addresses) {
    if (a.country && a.country.trim()) countriesSet.add(a.country.trim());
  }

  return {
    years: Array.from(yearsSet).sort((a, b) => b - a),
    sex: db.reference.refSexes.map((s) => s.sexName),
    gender: db.reference.refGenders.map((g) => g.genderName),
    academicPath: db.reference.refAcademicPaths.map((p) => p.pathName),
    employmentStatus: db.reference.refEmploymentStatuses.map((s) => s.statusName),
    latinHonors: Array.from(honorsSet).sort((a, b) => a.localeCompare(b)),
    colleges: db.reference.acadColleges
      .filter((c) => c.isUpb)
      .map((c) => c.collegeName)
      .sort((a, b) => a.localeCompare(b)),
    degrees: Array.from(
      new Set(db.reference.acadDegrees.filter((d) => d.isUpb).map((d) => d.degreeName))
    ).sort((a, b) => a.localeCompare(b)),
    majors: Array.from(
      new Set(db.reference.acadMajors.filter((m) => m.isUpb).map((m) => m.majorName))
    ).sort((a, b) => a.localeCompare(b)),
    minors: Array.from(
      new Set(db.reference.acadMinors.filter((m) => m.isUpb).map((m) => m.minorName))
    ).sort((a, b) => a.localeCompare(b)),
    countries: Array.from(countriesSet).sort((a, b) => a.localeCompare(b)),
  };
}

export function computeKpi(db: MockDbState, filters: AnalyticsFilters): KpiData {
  const rows = buildEnrichedUpPrimaryGraduates(db).filter((r) => matchesFilters(r, filters));
  const distinctIds = new Set<number>();
  const employedIds = new Set<number>();
  const dropoutIds = new Set<number>();
  let totalDuration = 0;
  let durationCount = 0;

  for (const r of rows) {
    distinctIds.add(r.alumnus.alumnusId);
    if (r.statusIds.includes(1) || r.statusIds.includes(2)) {
      employedIds.add(r.alumnus.alumnusId);
    }
    if (r.pathName && ["Shiftee", "Transferee", "Other"].includes(r.pathName)) {
      dropoutIds.add(r.alumnus.alumnusId);
    }
    if (r.edu.yearStarted !== null && r.edu.yearGraduated !== null) {
      totalDuration += r.edu.yearGraduated - r.edu.yearStarted;
      durationCount += 1;
    }
  }

  const totalGraduates = distinctIds.size;
  return {
    totalGraduates,
    avgYearsToGraduate:
      durationCount > 0 ? Number((totalDuration / durationCount).toFixed(2)) : 0,
    employmentRate:
      totalGraduates > 0 ? Number(((employedIds.size / totalGraduates) * 100).toFixed(2)) : 0,
    dropoutRate:
      totalGraduates > 0 ? Number(((dropoutIds.size / totalGraduates) * 100).toFixed(2)) : 0,
  };
}

export function computeAnnualGraduates(
  db: MockDbState,
  filters: AnalyticsFilters
): AnnualGraduatePoint[] {
  const rows = buildEnrichedUpPrimaryGraduates(db).filter((r) =>
    matchesFilters(r, filters, { ignoreYears: true })
  );
  const byYear = new Map<number, Set<number>>();
  for (const r of rows) {
    if (r.edu.yearGraduated === null) continue;
    const set = byYear.get(r.edu.yearGraduated) || new Set<number>();
    set.add(r.alumnus.alumnusId);
    byYear.set(r.edu.yearGraduated, set);
  }
  return Array.from(byYear.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([yearGraduated, set]) => ({ yearGraduated, count: set.size }));
}

export function computeColleges(db: MockDbState, filters: AnalyticsFilters): CollegeStat[] {
  const rows = buildEnrichedUpPrimaryGraduates(db).filter(
    (r) => r.collegeIsUpb && r.collegeName && matchesFilters(r, filters)
  );
  const map = new Map<string, Set<number>>();
  for (const r of rows) {
    const key = r.collegeName!;
    const set = map.get(key) || new Set<number>();
    set.add(r.alumnus.alumnusId);
    map.set(key, set);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([collegeName, set]) => ({ collegeName, count: set.size }));
}

export function computeDegrees(
  db: MockDbState,
  filters: AnalyticsFilters,
  sort: "count_desc" | "name_asc" = "name_asc"
): DegreeStat[] {
  const rows = buildEnrichedUpPrimaryGraduates(db).filter(
    (r) => r.degreeIsUpb && r.degreeName && matchesFilters(r, filters)
  );
  const map = new Map<string, Set<number>>();
  for (const r of rows) {
    const key = r.degreeName!;
    const set = map.get(key) || new Set<number>();
    set.add(r.alumnus.alumnusId);
    map.set(key, set);
  }
  const list = Array.from(map.entries()).map(([degreeName, set]) => ({
    degreeName,
    count: set.size,
  }));
  if (sort === "count_desc") {
    return list.sort((a, b) => b.count - a.count || a.degreeName.localeCompare(b.degreeName));
  }
  return list.sort((a, b) => a.degreeName.localeCompare(b.degreeName));
}

export function computeDegreeTypes(db: MockDbState, filters: AnalyticsFilters): DegreeTypeStat[] {
  const rows = buildEnrichedUpPrimaryGraduates(db).filter(
    (r) => r.degreeTypeName && matchesFilters(r, filters)
  );
  const map = new Map<string, Set<number>>();
  for (const r of rows) {
    const key = r.degreeTypeName!;
    const set = map.get(key) || new Set<number>();
    set.add(r.alumnus.alumnusId);
    map.set(key, set);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([degreeTypeName, set]) => ({ degreeTypeName, count: set.size }));
}

export function computeLatinHonors(db: MockDbState, filters: AnalyticsFilters): LatinHonorStat[] {
  const rows = buildEnrichedUpPrimaryGraduates(db).filter(
    (r) => r.edu.honorDistinction && matchesFilters(r, filters)
  );
  const map = new Map<string, Set<number>>();
  for (const r of rows) {
    const key = r.edu.honorDistinction!;
    const set = map.get(key) || new Set<number>();
    set.add(r.alumnus.alumnusId);
    map.set(key, set);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([latinHonor, set]) => ({ latinHonor, count: set.size }));
}

export function computeEmploymentStatus(
  db: MockDbState,
  filters: AnalyticsFilters
): EmploymentStatusStat[] {
  const rows = buildEnrichedUpPrimaryGraduates(db).filter((r) => matchesFilters(r, filters));
  const map = new Map<string, Set<number>>();
  for (const r of rows) {
    for (const status of r.statusNames) {
      const set = map.get(status) || new Set<number>();
      set.add(r.alumnus.alumnusId);
      map.set(status, set);
    }
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([employmentStatus, set]) => ({ employmentStatus, count: set.size }));
}

function getLocationName(addr: RawAddress | null, viewLevel: MapViewLevel): string {
  if (!addr) return "Unknown";
  if (viewLevel === "world") return addr.country || "Unknown";
  if (viewLevel === "national") return addr.region || "Unknown";
  return (addr.province && addr.province.trim()) || (addr.city && addr.city.trim()) || "Unknown";
}

export function computeMapData(
  db: MockDbState,
  params: { viewLevel: MapViewLevel; addressType: AddressType; filters?: AnalyticsFilters }
): MapPoint[] {
  const filters: AnalyticsFilters = {
    ...(params.filters || {}),
    addressType: params.addressType,
  };
  const rows = buildEnrichedUpPrimaryGraduates(db).filter((r) => matchesFilters(r, filters));
  const counts = new Map<string, Set<number>>();

  for (const r of rows) {
    const addr = params.addressType === "Employment" ? r.employmentAddress : r.presentAddress;
    if (!addr) continue;
    if (params.viewLevel !== "world" && addr.country !== "Philippines") continue;
    const loc = getLocationName(addr, params.viewLevel);
    const set = counts.get(loc) || new Set<number>();
    set.add(r.alumnus.alumnusId);
    counts.set(loc, set);
  }

  return Array.from(counts.entries())
    .map(([locationName, set]) => ({ locationName, alumniCount: set.size }))
    .sort((a, b) => b.alumniCount - a.alumniCount);
}

export function computeAlumniByLocation(
  db: MockDbState,
  params: {
    locationName: string;
    viewLevel: MapViewLevel;
    addressType: AddressType;
    filters?: AnalyticsFilters;
  }
): LocationAlumnus[] {
  const filters: AnalyticsFilters = {
    ...(params.filters || {}),
    addressType: params.addressType,
  };
  const rows = buildEnrichedUpPrimaryGraduates(db).filter((r) =>
    matchesFilters(r, filters, { ignoreCountry: true })
  );
  const seen = new Set<number>();
  const result: LocationAlumnus[] = [];

  for (const r of rows) {
    if (seen.has(r.alumnus.alumnusId)) continue;
    const addr = params.addressType === "Employment" ? r.employmentAddress : r.presentAddress;
    if (!addr) continue;
    const loc = getLocationName(addr, params.viewLevel);
    if (loc.toLowerCase() !== params.locationName.toLowerCase()) continue;

    seen.add(r.alumnus.alumnusId);
    const fullName = [r.alumnus.givenName, r.alumnus.middleName, r.alumnus.familyName]
      .filter(Boolean)
      .join(" ");
    result.push({
      alumnusId: r.alumnus.alumnusId,
      fullName,
      emailAddress: r.alumnus.emailAddress,
      contactNumber: `${r.alumnus.countryCode || ""}${r.alumnus.mobileNumber || ""}`,
    });
  }

  return result.sort((a, b) => a.fullName.localeCompare(b.fullName));
}

export function computeExportAlumniRows(
  db: MockDbState,
  filters: AnalyticsFilters
): ExportAlumniRow[] {
  const rows = buildEnrichedUpPrimaryGraduates(db).filter((r) => matchesFilters(r, filters));
  return rows
    .map((r) => ({
      studentId: r.alumnus.studentId,
      country: r.alumnus.countryCode || "",
      mobileNumber: r.alumnus.mobileNumber || "",
      emailAddress: r.alumnus.emailAddress,
      path: r.pathName,
      college: r.collegeName,
      degree: r.degreeName,
      major: r.majorName,
      minor: r.minorName,
      yearStarted: r.edu.yearStarted,
      yearGraduated: r.edu.yearGraduated,
      employment: r.statusNames.join(", ") || null,
    }))
    .sort(
      (a, b) =>
        (b.yearGraduated ?? 0) - (a.yearGraduated ?? 0) ||
        a.studentId.localeCompare(b.studentId)
    );
}

/**
 * Generates a downloadable mock export file in browser mock mode while preserving the
 * exact request contract sent to Spring Boot's POST /api/v1/analytics/export endpoint.
 */
export function buildMockExportBlob(payload: AnalyticsExportRequest): {
  blob: Blob;
  filename: string;
} {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    "-",
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");

  if (payload.format === "pdf") {
    // Minimal valid single-page PDF so client validation & PDF viewers open it cleanly in mock mode
    const lines = [
      "UP Baguio Alumni Relations Office - Analytics Export (Mock Preview)",
      `Generated: ${now.toISOString()} (${payload.clientTimezone})`,
      `Years: ${payload.years.length ? payload.years.join(", ") : "All Years"}`,
      `Total Graduates: ${payload.kpiData.totalGraduates}`,
      `Average Time to Graduate: ${payload.kpiData.avgYearsToGraduate.toFixed(2)} years`,
      `Employment Rate: ${payload.kpiData.employmentRate.toFixed(2)}%`,
      `Dropout Rate: ${payload.kpiData.dropoutRate.toFixed(2)}%`,
      `Alumni Rows Included: ${payload.alumniTableData.length}`,
      "Connect Spring Boot backend (NEXT_PUBLIC_DATA_SOURCE=api) for full multi-page PDF with chart snapshots.",
    ];
    const escaped = lines
      .map((l, i) => `BT /F1 11 Tf 40 ${740 - i * 20} Td (${l.replace(/[()\\]/g, "\\$&")}) Tj ET`)
      .join("\n");
    const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${escaped.length} >> stream
${escaped}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000000 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
${295 + escaped.length}
%%EOF`;
    return {
      blob: new Blob([pdf], { type: "application/pdf" }),
      filename: `analytics-export-${stamp}.pdf`,
    };
  }

  // Tabular SpreadsheetML XML opens directly in Excel for both .xls and .xlsx in mock mode
  const csvRows = [
    ["Metric", "Value"],
    ["Total Graduates", String(payload.kpiData.totalGraduates)],
    ["Average Time to Graduate", `${payload.kpiData.avgYearsToGraduate.toFixed(2)} years`],
    ["Employment Rate", `${payload.kpiData.employmentRate.toFixed(2)}%`],
    ["Dropout Rate", `${payload.kpiData.dropoutRate.toFixed(2)}%`],
    [],
    [
      "Student ID",
      "Country",
      "Mobile",
      "Email",
      "Path",
      "College",
      "Degree",
      "Major",
      "Minor",
      "Y.Start",
      "Y.Grad",
      "Employment",
    ],
    ...payload.alumniTableData.map((r) => [
      r.studentId,
      r.country,
      r.mobileNumber,
      r.emailAddress,
      r.path || "",
      r.college || "",
      r.degree || "",
      r.major || "",
      r.minor || "",
      r.yearStarted != null ? String(r.yearStarted) : "",
      r.yearGraduated != null ? String(r.yearGraduated) : "",
      r.employment || "",
    ]),
  ];
  const csvContent = csvRows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");

  const mime =
    payload.format === "xlsx"
      ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      : "application/vnd.ms-excel";

  return {
    blob: new Blob([csvContent], { type: mime }),
    filename: `analytics-export-${stamp}.${payload.format}`,
  };
}
