export type AddressType = "Present" | "Employment";
export type MapViewLevel = "world" | "national" | "regional";
export type ExportFormat = "pdf" | "xlsx" | "xls";

export interface AnalyticsFilters {
  years?: number[];
  sex?: string[];
  gender?: string[];
  academicPath?: string[];
  employmentStatus?: string[];
  latinHonors?: string[];
  college?: string[];
  degree?: string[];
  major?: string[];
  minor?: string[];
  country?: string[];
  alumniChapter?: "Yes" | "No" | "";
  addressType?: AddressType;
}

export interface AnalyticsOptions {
  years: number[];
  sex: string[];
  gender: string[];
  academicPath: string[];
  employmentStatus: string[];
  latinHonors: string[];
  colleges: string[];
  degrees: string[];
  majors: string[];
  minors: string[];
  countries: string[];
}

export interface KpiData {
  totalGraduates: number;
  avgYearsToGraduate: number;
  employmentRate: number;
  dropoutRate: number;
}

export interface AnnualGraduatePoint {
  yearGraduated: number;
  count: number;
}

export interface CollegeStat {
  collegeName: string;
  count: number;
}

export interface DegreeStat {
  degreeName: string;
  count: number;
}

export interface DegreeTypeStat {
  degreeTypeName: string;
  count: number;
}

export interface LatinHonorStat {
  latinHonor: string;
  count: number;
}

export interface EmploymentStatusStat {
  employmentStatus: string;
  count: number;
}

export interface MapPoint {
  locationName: string;
  alumniCount: number;
}

export interface LocationAlumnus {
  alumnusId: number;
  fullName: string;
  emailAddress: string;
  contactNumber: string;
}

export interface ExportAlumniRow {
  studentId: string;
  country: string;
  mobileNumber: string;
  emailAddress: string;
  path: string | null;
  college: string | null;
  degree: string | null;
  major: string | null;
  minor: string | null;
  yearStarted: number | null;
  yearGraduated: number | null;
  employment: string | null;
}

export interface AnalyticsExportRequest {
  format: ExportFormat;
  years: number[];
  filters: AnalyticsFilters;
  kpiData: KpiData;
  charts: Record<string, string>;
  countriesStats: {
    present: MapPoint[];
    employment: MapPoint[];
  };
  collegesStats: CollegeStat[];
  degreeTypesStats: DegreeTypeStat[];
  degreesStats: DegreeStat[];
  latinHonorsStats: LatinHonorStat[];
  employmentStatusStats: EmploymentStatusStat[];
  alumniTableData: ExportAlumniRow[];
  clientTimezone: string;
}
