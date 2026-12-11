import alumniFixture from "./fixtures/alumni.json";
import addressesFixture from "./fixtures/addresses.json";
import alumniAddressesFixture from "./fixtures/alumni_addresses.json";
import educationsFixture from "./fixtures/educational_attainments.json";
import employmentsFixture from "./fixtures/employments.json";
import statusesFixture from "./fixtures/alumni_employment_statuses.json";
import membershipsFixture from "./fixtures/alumni_memberships.json";
import referenceFixture from "./fixtures/reference.json";
import contentFixture from "./fixtures/content.json";

import type { AdminUser } from "@/types/auth";
import type { EducationType, AlumnusAddressType } from "@/types/alumni";
import type { FeaturedAlumnus, NewsArticle } from "@/types/news";
import type { AlbumDetail } from "@/types/gallery";

export const MOCK_ADMIN_EMAIL = "aro.upbaguio@up.edu.ph";
export const MOCK_ADMIN_PASSWORD = "AlumniRelationsOfficeUPB_admin2026";

export interface RawAlumnus {
  alumnusId: number;
  studentId: string;
  familyName: string;
  givenName: string;
  middleName: string | null;
  maidenName: string | null;
  sexId: number | null;
  genderId: number | null;
  titleId: number | null;
  academicPathId: number | null;
  countryCode: string | null;
  mobileNumber: string | null;
  emailAddress: string;
  socialMediaLink: string | null;
  createdAt: string;
}

export interface RawAddress {
  addressId: number;
  country: string;
  region: string | null;
  province: string | null;
  city: string | null;
  barangay: string | null;
  streetAddress: string | null;
}

export interface RawAlumniAddress {
  alumnusId: number;
  addressId: number;
  addressType: AlumnusAddressType;
}

export interface RawEducation {
  educationId: number;
  alumnusId: number;
  educationType: EducationType;
  universityId: number | null;
  collegeId: number | null;
  degreeId: number | null;
  majorId: number | null;
  minorId: number | null;
  yearStarted: number | null;
  yearGraduated: number | null;
  honorDistinction: string | null;
}

export interface RawEmployment {
  employmentId: number;
  alumnusId: number;
  companyName: string;
  position: string;
  yearStarted: number | null;
  addressId: number | null;
  companyEmail: string | null;
  companyMobile: string | null;
  businessWebsite: string | null;
}

export interface RawAlumniStatus {
  alumnusId: number;
  statusId: number;
}

export interface RawMembership {
  membershipId: number;
  alumnusId: number;
  chapterId: number;
  highestPosition: string | null;
  yearStarted: number | null;
  yearEnded: number | null;
}

export interface ReferenceTables {
  acadColleges: Array<{ collegeId: number; isUpb: boolean; collegeName: string }>;
  acadDegrees: Array<{
    degreeId: number;
    degreeTypeId: number | null;
    collegeId: number | null;
    isUpb: boolean;
    degreeName: string;
  }>;
  acadMajors: Array<{ majorId: number; degreeId: number | null; isUpb: boolean; majorName: string }>;
  acadMinors: Array<{ minorId: number; degreeId: number | null; isUpb: boolean; minorName: string }>;
  acadUniversities: Array<{ universityId: number; universityName: string }>;
  refAcademicPaths: Array<{ pathId: number; pathName: string }>;
  refChapters: Array<{ chapterId: number; chapterName: string }>;
  refDegreeTypes: Array<{ degreeTypeId: number; degreeTypeName: string }>;
  refEmploymentStatuses: Array<{ statusId: number; statusName: string }>;
  refGenders: Array<{ genderId: number; genderName: string }>;
  refSexes: Array<{ sexId: number; sexName: string }>;
  refTitles: Array<{ titleId: number; titleName: string }>;
}

export interface MockDbState {
  alumni: RawAlumnus[];
  addresses: RawAddress[];
  alumniAddresses: RawAlumniAddress[];
  educations: RawEducation[];
  employments: RawEmployment[];
  alumniStatuses: RawAlumniStatus[];
  memberships: RawMembership[];
  reference: ReferenceTables;
  news: NewsArticle[];
  featuredAlumni: FeaturedAlumnus[];
  albums: AlbumDetail[];
}

const STORAGE_DB_KEY = "ats_revamped_mock_db_v2";
const STORAGE_AUTH_LOCAL = "ats_revamped_admin_user_local";
const STORAGE_AUTH_SESSION = "ats_revamped_admin_user_session";

function cloneInitialState(): MockDbState {
  return {
    alumni: structuredClone(alumniFixture as RawAlumnus[]),
    addresses: structuredClone(addressesFixture as RawAddress[]),
    alumniAddresses: structuredClone(alumniAddressesFixture as RawAlumniAddress[]),
    educations: structuredClone(educationsFixture as RawEducation[]),
    employments: structuredClone(employmentsFixture as RawEmployment[]),
    alumniStatuses: structuredClone(statusesFixture as RawAlumniStatus[]),
    memberships: structuredClone(membershipsFixture as RawMembership[]),
    reference: structuredClone(referenceFixture as ReferenceTables),
    news: structuredClone((contentFixture as { news: NewsArticle[] }).news),
    featuredAlumni: structuredClone(
      (contentFixture as { featuredAlumni: FeaturedAlumnus[] }).featuredAlumni
    ),
    albums: structuredClone((contentFixture as { albums: AlbumDetail[] }).albums),
  };
}

let cachedState: MockDbState | null = null;

export function getMockDb(): MockDbState {
  if (cachedState) return cachedState;
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_DB_KEY);
      if (raw) {
        cachedState = JSON.parse(raw) as MockDbState;
        return cachedState;
      }
    } catch {
      // Ignore corrupt storage and fall back to fixture seed
    }
  }
  cachedState = cloneInitialState();
  return cachedState;
}

export function persistMockDb(): void {
  if (typeof window === "undefined" || !cachedState) return;
  try {
    window.localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(cachedState));
  } catch {
    // Storage quota exceeded (e.g. large base64 images); keep in-memory state
  }
}

export function resetMockDb(): void {
  cachedState = cloneInitialState();
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_DB_KEY);
  }
}

export function getStoredAdminUser(): AdminUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.sessionStorage.getItem(STORAGE_AUTH_SESSION) ||
      window.localStorage.getItem(STORAGE_AUTH_LOCAL);
    if (!raw) return null;
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

export function setStoredAdminUser(user: AdminUser | null, rememberMe = false): void {
  if (typeof window === "undefined") return;
  if (!user) {
    window.sessionStorage.removeItem(STORAGE_AUTH_SESSION);
    window.localStorage.removeItem(STORAGE_AUTH_LOCAL);
    return;
  }
  const serialized = JSON.stringify(user);
  window.sessionStorage.setItem(STORAGE_AUTH_SESSION, serialized);
  if (rememberMe) {
    window.localStorage.setItem(STORAGE_AUTH_LOCAL, serialized);
  } else {
    window.localStorage.removeItem(STORAGE_AUTH_LOCAL);
  }
}

export function nextId(items: Array<Record<string, unknown>>, key: string): number {
  let max = 0;
  for (const item of items) {
    const n = Number(item[key] ?? 0);
    if (n > max) max = n;
  }
  return max + 1;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function cleanOptionalText(val: string | null | undefined): string | null {
  if (val === null || val === undefined) return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.toLowerCase() === "n/a" || trimmed === "__NONE__") {
    return null;
  }
  return trimmed;
}

export function normalizeUrl(val: string | null | undefined): string | null {
  const cleaned = cleanOptionalText(val);
  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `https://${cleaned}`;
}

export function syncAlumnusAcademicPath(db: MockDbState, alumnusId: number): void {
  const edus = db.educations
    .filter((e) => e.alumnusId === alumnusId)
    .sort((a, b) => (b.yearStarted ?? 0) - (a.yearStarted ?? 0));
  if (edus.length === 0) return;

  const hasShiftee = edus.some((e) => e.educationType === "Shiftee");
  const hasTransferee = edus.some((e) => e.educationType === "Transferee");
  const hasOther = edus.some((e) => e.educationType === "Other");

  const targetName = hasShiftee
    ? "Shiftee"
    : hasTransferee
      ? "Transferee"
      : hasOther
        ? "Other"
        : "Regular";

  const path = db.reference.refAcademicPaths.find(
    (p) => p.pathName.toLowerCase() === targetName.toLowerCase()
  );
  const alum = db.alumni.find((a) => a.alumnusId === alumnusId);
  if (alum && path) {
    alum.academicPathId = path.pathId;
  }
}
