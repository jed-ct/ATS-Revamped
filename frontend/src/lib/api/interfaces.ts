import type { AdminUser, AuthResponse, LoginRequest } from "@/types/auth";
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
import type {
  FeaturedAlumniMutationPayload,
  FeaturedAlumniQueryParams,
  FeaturedAlumnus,
  NewsArticle,
  NewsImageSlot,
  NewsMutationPayload,
  NewsQueryParams,
  PaginatedResponse,
} from "@/types/news";
import type { AlbumDetail, AlbumListResponse, AlbumPhoto, AlbumQueryParams } from "@/types/gallery";
import type {
  RefOption,
  SurveyOptions,
  SurveySubmissionPayload,
  UpbDegreeOption,
  UpbSpecializationsResponse,
} from "@/types/survey";
import type {
  AlumnusAddressRecord,
  AlumnusAddressType,
  AlumnusBasic,
  AlumnusBasicInput,
  AlumnusCard,
  AlumnusEducationRecord,
  AlumnusEmploymentRecord,
  AlumnusFullProfile,
  AlumnusMembershipRecord,
  DatabaseFilterOptions,
  DatabaseQueryParams,
  EducationType,
  ImportSummary,
  SystemDataRecord,
  SystemDataTable,
} from "@/types/alumni";

export interface AuthApi {
  login(req: LoginRequest): Promise<AuthResponse>;
  logout(): Promise<void>;
  me(): Promise<AdminUser | null>;
  verifyPassword(password: string): Promise<boolean>;
}

export interface AnalyticsApi {
  getOptions(): Promise<AnalyticsOptions>;
  getKpi(filters: AnalyticsFilters): Promise<KpiData>;
  getAnnualGraduates(filters: AnalyticsFilters): Promise<AnnualGraduatePoint[]>;
  getColleges(filters: AnalyticsFilters): Promise<CollegeStat[]>;
  getDegrees(filters: AnalyticsFilters, sort?: "count_desc" | "name_asc"): Promise<DegreeStat[]>;
  getDegreeTypes(filters: AnalyticsFilters): Promise<DegreeTypeStat[]>;
  getLatinHonors(filters: AnalyticsFilters): Promise<LatinHonorStat[]>;
  getEmploymentStatus(filters: AnalyticsFilters): Promise<EmploymentStatusStat[]>;
  getMapData(params: {
    viewLevel: MapViewLevel;
    addressType: AddressType;
    filters?: AnalyticsFilters;
  }): Promise<MapPoint[]>;
  getAlumniByLocation(params: {
    locationName: string;
    viewLevel: MapViewLevel;
    addressType: AddressType;
    filters?: AnalyticsFilters;
  }): Promise<LocationAlumnus[]>;
  getExportAlumniRows(filters: AnalyticsFilters): Promise<ExportAlumniRow[]>;
  exportReport(
    payload: AnalyticsExportRequest,
    signal?: AbortSignal
  ): Promise<{ blob: Blob; filename: string }>;
}

export interface NewsApi {
  list(params?: NewsQueryParams): Promise<PaginatedResponse<NewsArticle>>;
  getById(id: number): Promise<NewsArticle | null>;
  create(payload: NewsMutationPayload): Promise<NewsArticle>;
  update(id: number, payload: NewsMutationPayload): Promise<NewsArticle>;
  delete(id: number, password: string): Promise<void>;
  deleteImage(id: number, slot: NewsImageSlot): Promise<void>;
}

export interface FeaturedAlumniApi {
  list(params?: FeaturedAlumniQueryParams): Promise<PaginatedResponse<FeaturedAlumnus>>;
  getById(id: number): Promise<FeaturedAlumnus | null>;
  create(payload: FeaturedAlumniMutationPayload): Promise<FeaturedAlumnus>;
  update(id: number, payload: FeaturedAlumniMutationPayload): Promise<FeaturedAlumnus>;
  delete(id: number, password: string): Promise<void>;
  deleteImage(id: number): Promise<void>;
}

export interface GalleryApi {
  listAlbums(params?: AlbumQueryParams): Promise<AlbumListResponse>;
  getAlbum(id: number, captionQuery?: string): Promise<AlbumDetail | null>;
  createAlbum(payload: {
    title: string;
    eventDate: string;
    files: Array<{ file: File; caption: string }>;
  }): Promise<AlbumDetail>;
  updateAlbum(id: number, payload: { title: string; eventDate: string }): Promise<{
    id: number;
    title: string;
    eventDate: string;
    formattedDate: string;
  }>;
  deleteAlbum(id: number, password: string, verifyOnly?: boolean): Promise<void>;
  addPhotos(albumId: number, files: Array<{ file: File; caption: string }>): Promise<AlbumPhoto[]>;
  editCaption(photoId: number, caption: string): Promise<AlbumPhoto>;
  deletePhoto(photoId: number, password: string, verifyOnly?: boolean): Promise<void>;
  checkDuplicateImage(filename: string): Promise<boolean>;
}

export interface ReferenceApi {
  getSurveyOptions(): Promise<SurveyOptions>;
  getUpbDegrees(collegeId: number): Promise<UpbDegreeOption[]>;
  getUpbSpecializations(degreeId: number): Promise<UpbSpecializationsResponse>;
  autosuggest(
    type: "university" | "degree",
    query: string,
    degreeTypeId?: number
  ): Promise<RefOption[]>;
}

export interface SurveyApi {
  checkStudentId(formattedStudentId: string): Promise<boolean>;
  submit(payload: SurveySubmissionPayload): Promise<{ alumnusId: number; message: string }>;
}

export interface SubAddressPayload {
  addressType: AlumnusAddressType;
  country: string;
  region?: string | null;
  province?: string | null;
  city?: string | null;
  barangay?: string | null;
  streetAddress?: string | null;
}

export interface SubEducationPayload {
  educationType: EducationType;
  universityName: string;
  collegeName?: string | null;
  degreeName: string;
  majorName?: string | null;
  minorName?: string | null;
  yearStarted: number;
  yearGraduated?: number | null;
  honorDistinction?: string | null;
}

export interface SubEmploymentPayload {
  companyName: string;
  position: string;
  yearStarted: number;
  companyEmail?: string | null;
  companyMobile?: string | null;
  businessWebsite?: string | null;
  country: string;
  region?: string | null;
  province?: string | null;
  city?: string | null;
  barangay?: string | null;
  streetAddress?: string | null;
}

export interface SubMembershipPayload {
  chapterName: string;
  highestPosition: string;
  yearStarted: number;
  yearEnded?: number | null;
}

export interface DatabaseApi {
  getFilterOptions(): Promise<DatabaseFilterOptions>;
  listAlumni(params?: DatabaseQueryParams): Promise<PaginatedResponse<AlumnusCard>>;
  getAlumnusProfile(alumnusId: number): Promise<AlumnusFullProfile | null>;
  createAlumnus(input: AlumnusBasicInput): Promise<AlumnusBasic>;
  updateAlumnus(alumnusId: number, input: AlumnusBasicInput): Promise<AlumnusBasic>;
  deleteAlumnus(alumnusId: number, password: string): Promise<void>;

  addAddress(alumnusId: number, payload: SubAddressPayload): Promise<AlumnusAddressRecord>;
  updateAddress(
    alumnusId: number,
    addressId: number,
    payload: SubAddressPayload
  ): Promise<AlumnusAddressRecord>;
  deleteAddress(alumnusId: number, addressId: number, password: string): Promise<void>;

  addStatus(alumnusId: number, statusId: number): Promise<void>;
  updateStatus(alumnusId: number, oldStatusId: number, newStatusId: number): Promise<void>;
  deleteStatus(alumnusId: number, statusId: number, password: string): Promise<void>;

  addEducation(alumnusId: number, payload: SubEducationPayload): Promise<AlumnusEducationRecord>;
  updateEducation(
    alumnusId: number,
    educationId: number,
    payload: SubEducationPayload
  ): Promise<AlumnusEducationRecord>;
  deleteEducation(alumnusId: number, educationId: number, password: string): Promise<void>;

  addEmployment(alumnusId: number, payload: SubEmploymentPayload): Promise<AlumnusEmploymentRecord>;
  updateEmployment(
    alumnusId: number,
    employmentId: number,
    payload: SubEmploymentPayload
  ): Promise<AlumnusEmploymentRecord>;
  deleteEmployment(alumnusId: number, employmentId: number, password: string): Promise<void>;

  addMembership(alumnusId: number, payload: SubMembershipPayload): Promise<AlumnusMembershipRecord>;
  updateMembership(
    alumnusId: number,
    membershipId: number,
    payload: SubMembershipPayload
  ): Promise<AlumnusMembershipRecord>;
  deleteMembership(alumnusId: number, membershipId: number, password: string): Promise<void>;

  importSpreadsheets(files: File[]): Promise<ImportSummary>;

  listSystemData(
    table: SystemDataTable,
    sort?: "id_desc" | "id_asc" | "name_asc" | "name_desc"
  ): Promise<SystemDataRecord[]>;
  getSystemParentOptions(parentTable: "acad_colleges" | "acad_degrees"): Promise<RefOption[]>;
  createSystemRecord(
    table: SystemDataTable,
    payload: { name: string; parentId?: number | null }
  ): Promise<SystemDataRecord>;
  updateSystemRecord(
    table: SystemDataTable,
    id: number,
    payload: { name: string; parentId?: number | null }
  ): Promise<SystemDataRecord>;
  deleteSystemRecord(table: SystemDataTable, id: number, password: string): Promise<void>;
}

export interface ApiFacade {
  auth: AuthApi;
  analytics: AnalyticsApi;
  news: NewsApi;
  featuredAlumni: FeaturedAlumniApi;
  gallery: GalleryApi;
  reference: ReferenceApi;
  survey: SurveyApi;
  database: DatabaseApi;
}
