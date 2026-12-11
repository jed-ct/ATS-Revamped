import type { RefOption } from "./survey";

export type EducationType =
  | "UP_Primary"
  | "Advanced"
  | "Postgraduate"
  | "Shiftee"
  | "Transferee"
  | "Other";

export type AlumnusAddressType = "Present" | "Permanent" | "Employment";

export type SystemDataTable =
  | "ref_titles"
  | "ref_chapters"
  | "acad_universities"
  | "acad_colleges"
  | "acad_degrees"
  | "acad_majors"
  | "acad_minors";

export interface AlumnusBasic {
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
  titleName: string | null;
  sexName: string | null;
  genderName: string | null;
  pathName: string | null;
}

export interface AlumnusCard extends AlumnusBasic {
  latestDegreeName: string | null;
  latestMajorName: string | null;
  latestMinorName: string | null;
  latestYearStarted: number | null;
  latestYearGraduated: number | null;
  latestEducationType: EducationType | null;
}

export interface AlumnusAddressRecord {
  addressType: AlumnusAddressType;
  addressId: number;
  country: string;
  region: string | null;
  province: string | null;
  city: string | null;
  barangay: string | null;
  streetAddress: string | null;
}

export interface AlumnusEducationRecord {
  educationId: number;
  educationType: EducationType;
  universityId: number | null;
  collegeId: number | null;
  degreeId: number | null;
  majorId: number | null;
  minorId: number | null;
  universityName: string | null;
  collegeName: string | null;
  degreeName: string | null;
  majorName: string | null;
  minorName: string | null;
  yearStarted: number | null;
  yearGraduated: number | null;
  honorDistinction: string | null;
}

export interface AlumnusEmploymentRecord {
  employmentId: number;
  addressId: number | null;
  companyName: string;
  position: string;
  yearStarted: number | null;
  companyEmail: string | null;
  companyMobile: string | null;
  businessWebsite: string | null;
  country: string | null;
  region: string | null;
  province: string | null;
  city: string | null;
  barangay: string | null;
  streetAddress: string | null;
}

export interface AlumnusMembershipRecord {
  membershipId: number;
  chapterId: number;
  chapterName: string;
  highestPosition: string | null;
  yearStarted: number | null;
  yearEnded: number | null;
}

export interface AlumnusFullProfile {
  basic: AlumnusBasic;
  addresses: AlumnusAddressRecord[];
  statuses: Array<{ statusId: number; statusName: string }>;
  education: AlumnusEducationRecord[];
  memberships: AlumnusMembershipRecord[];
  employments: AlumnusEmploymentRecord[];
}

export interface DatabaseFilterOptions {
  sexes: RefOption[];
  genders: RefOption[];
  academicPaths: RefOption[];
  titles: RefOption[];
  employmentStatuses: RefOption[];
  chapters: RefOption[];
  universities: RefOption[];
  colleges: Array<{ id: number; name: string; isUpb: boolean }>;
  degrees: Array<{ id: number; name: string; collegeId: number | null; isUpb: boolean }>;
  majors: Array<{ id: number; name: string; degreeId: number | null; isUpb: boolean }>;
  minors: Array<{ id: number; name: string; degreeId: number | null; isUpb: boolean }>;
  degreeTypes: RefOption[];
  companies: string[];
  positions: string[];
  honors: string[];
  countries: string[];
  regions: string[];
  chapterRoles: string[];
}

export type DatabaseSortCol =
  | "created_at"
  | "student_id"
  | "family_name"
  | "given_name"
  | "year_started"
  | "year_graduated";

export interface DatabaseQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortCol?: DatabaseSortCol;
  sortDir?: "ASC" | "DESC";
  sexIds?: number[];
  genderIds?: number[];
  pathIds?: number[];
  titleIds?: number[];
  statusIds?: number[];
  companies?: string[];
  positions?: string[];
  chapterIds?: number[];
  chapterRoles?: string[];
  educationTypes?: EducationType[];
  universities?: number[];
  degrees?: number[];
  majors?: number[];
  minors?: number[];
  degreeTypes?: number[];
  honors?: string[];
  yearStarted?: number | null;
  yearGraduated?: number | null;
  countries?: string[];
  regions?: string[];
  createdAt?: string | null;
}

export interface AlumnusBasicInput {
  studentId: string;
  givenName: string;
  middleName?: string | null;
  familyName: string;
  maidenName?: string | null;
  titleName?: string | null;
  sexId: number;
  genderId: number;
  academicPathId: number;
  emailAddress: string;
  countryCode: string;
  mobileNumber: string;
  socialMediaLink?: string | null;
}

export interface SystemDataRecord {
  id: number;
  name: string;
  parentId?: number | null;
  parentName?: string | null;
}

export interface ImportSummary {
  insertedCount: number;
  updatedCount: number;
  duplicateCount: number;
  errorCount: number;
  errors: string[];
}
