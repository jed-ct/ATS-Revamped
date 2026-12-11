import type { ApiFacade } from "../interfaces";
import type { AnalyticsFilters } from "@/types/analytics";
import type { AdminUser, AuthResponse } from "@/types/auth";
import type { AlbumDetail, AlbumListResponse, AlbumPhoto } from "@/types/gallery";
import type { FeaturedAlumnus, NewsArticle, PaginatedResponse } from "@/types/news";
import type {
  AlumnusAddressRecord,
  AlumnusBasic,
  AlumnusCard,
  AlumnusEducationRecord,
  AlumnusEmploymentRecord,
  AlumnusFullProfile,
  AlumnusMembershipRecord,
  DatabaseFilterOptions,
  ImportSummary,
  SystemDataRecord,
} from "@/types/alumni";
import type { RefOption, SurveyOptions, UpbDegreeOption, UpbSpecializationsResponse } from "@/types/survey";
import { apiFetchBlob, apiFetchJson, buildQueryString } from "../client";

function analyticsFilterParams(filters?: AnalyticsFilters) {
  if (!filters) return {};
  return {
    years: filters.years && filters.years.length > 0 ? filters.years : undefined,
    sex: filters.sex,
    gender: filters.gender,
    academicPath: filters.academicPath,
    employmentStatus: filters.employmentStatus,
    latinHonors: filters.latinHonors,
    college: filters.college,
    degree: filters.degree,
    major: filters.major,
    minor: filters.minor,
    country: filters.country,
    alumniChapter: filters.alumniChapter || undefined,
    addressType: filters.addressType,
  };
}

export const httpApi: ApiFacade = {
  auth: {
    login: (req) => apiFetchJson<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(req) }),
    logout: async () => {
      await apiFetchJson("/auth/logout", { method: "POST" });
    },
    me: async () => {
      try {
        const res = await apiFetchJson<{ user: AdminUser }>("/auth/me");
        return res.user;
      } catch {
        return null;
      }
    },
    verifyPassword: async (password) => {
      const res = await apiFetchJson<{ valid: boolean }>("/auth/verify-password", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      return res.valid;
    },
  },

  analytics: {
    getOptions: () => apiFetchJson("/analytics/options"),
    getKpi: (filters) =>
      apiFetchJson(`/analytics/kpi${buildQueryString(analyticsFilterParams(filters))}`),
    getAnnualGraduates: (filters) =>
      apiFetchJson(
        `/analytics/annual-graduates${buildQueryString(analyticsFilterParams({ ...filters, years: undefined }))}`
      ),
    getColleges: (filters) =>
      apiFetchJson(`/analytics/colleges${buildQueryString(analyticsFilterParams(filters))}`),
    getDegrees: (filters, sort = "name_asc") =>
      apiFetchJson(`/analytics/degrees${buildQueryString({ ...analyticsFilterParams(filters), sort })}`),
    getDegreeTypes: (filters) =>
      apiFetchJson(`/analytics/degree-types${buildQueryString(analyticsFilterParams(filters))}`),
    getLatinHonors: (filters) =>
      apiFetchJson(`/analytics/latin-honors${buildQueryString(analyticsFilterParams(filters))}`),
    getEmploymentStatus: (filters) =>
      apiFetchJson(`/analytics/employment-status${buildQueryString(analyticsFilterParams(filters))}`),
    getMapData: ({ viewLevel, addressType, filters }) =>
      apiFetchJson(
        `/analytics/map${buildQueryString({
          ...analyticsFilterParams(filters),
          viewLevel,
          addressType,
        })}`
      ),
    getAlumniByLocation: ({ locationName, viewLevel, addressType, filters }) =>
      apiFetchJson(
        `/analytics/map/alumni${buildQueryString({
          ...analyticsFilterParams(filters),
          locationName,
          viewLevel,
          addressType,
        })}`
      ),
    getExportAlumniRows: (filters) =>
      apiFetchJson(`/analytics/export-rows${buildQueryString(analyticsFilterParams(filters))}`),
    exportReport: (payload, signal) =>
      apiFetchBlob("/analytics/export", {
        method: "POST",
        body: JSON.stringify(payload),
        signal,
      }),
  },

  news: {
    list: (params) =>
      apiFetchJson<PaginatedResponse<NewsArticle>>(
        `/news${buildQueryString({
          q: params?.q,
          sort: params?.sort,
          page: params?.page,
          limit: params?.limit,
        })}`
      ),
    getById: async (id) => {
      try {
        return await apiFetchJson<NewsArticle>(`/news/${id}`);
      } catch {
        return null;
      }
    },
    create: (payload) => {
      const fd = new FormData();
      fd.append("title", payload.title);
      if (payload.createdAt) fd.append("createdAt", payload.createdAt);
      fd.append("contentSummary", payload.contentSummary);
      fd.append("content", payload.content);
      if (payload.image) fd.append("image", payload.image);
      if (payload.image2) fd.append("image2", payload.image2);
      if (payload.image3) fd.append("image3", payload.image3);
      return apiFetchJson<NewsArticle>("/news", { method: "POST", body: fd });
    },
    update: (id, payload) => {
      const fd = new FormData();
      fd.append("title", payload.title);
      if (payload.createdAt) fd.append("createdAt", payload.createdAt);
      fd.append("contentSummary", payload.contentSummary);
      fd.append("content", payload.content);
      if (payload.image) fd.append("image", payload.image);
      if (payload.image2) fd.append("image2", payload.image2);
      if (payload.image3) fd.append("image3", payload.image3);
      return apiFetchJson<NewsArticle>(`/news/${id}`, { method: "PUT", body: fd });
    },
    delete: async (id, password) => {
      await apiFetchJson(`/news/${id}`, { method: "DELETE", body: JSON.stringify({ password }) });
    },
    deleteImage: async (id, slot) => {
      await apiFetchJson(`/news/${id}/images/${slot}`, { method: "DELETE" });
    },
  },

  featuredAlumni: {
    list: (params) =>
      apiFetchJson<PaginatedResponse<FeaturedAlumnus>>(
        `/featured-alumni${buildQueryString({
          q: params?.q,
          sort: params?.sort,
          page: params?.page,
          limit: params?.limit,
        })}`
      ),
    getById: async (id) => {
      try {
        return await apiFetchJson<FeaturedAlumnus>(`/featured-alumni/${id}`);
      } catch {
        return null;
      }
    },
    create: (payload) => {
      const fd = new FormData();
      fd.append("alumniName", payload.alumniName);
      if (payload.degreeName) fd.append("degreeName", payload.degreeName);
      fd.append("shortStory", payload.shortStory);
      if (payload.image) fd.append("image", payload.image);
      return apiFetchJson<FeaturedAlumnus>("/featured-alumni", { method: "POST", body: fd });
    },
    update: (id, payload) => {
      const fd = new FormData();
      fd.append("alumniName", payload.alumniName);
      if (payload.degreeName) fd.append("degreeName", payload.degreeName);
      fd.append("shortStory", payload.shortStory);
      if (payload.image) fd.append("image", payload.image);
      return apiFetchJson<FeaturedAlumnus>(`/featured-alumni/${id}`, { method: "PUT", body: fd });
    },
    delete: async (id, password) => {
      await apiFetchJson(`/featured-alumni/${id}`, {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
    },
    deleteImage: async (id) => {
      await apiFetchJson(`/featured-alumni/${id}/image`, { method: "DELETE" });
    },
  },

  gallery: {
    listAlbums: (params) =>
      apiFetchJson<AlbumListResponse>(
        `/gallery/albums${buildQueryString({
          q: params?.q,
          year: params?.year === "" ? undefined : params?.year,
          page: params?.page,
          limit: params?.limit,
        })}`
      ),
    getAlbum: async (id, captionQuery) => {
      try {
        return await apiFetchJson<AlbumDetail>(
          `/gallery/albums/${id}${buildQueryString({ q: captionQuery })}`
        );
      } catch {
        return null;
      }
    },
    createAlbum: ({ title, eventDate, files }) => {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("eventDate", eventDate);
      files.forEach(({ file, caption }) => {
        fd.append("images", file);
        fd.append("captions", caption);
      });
      return apiFetchJson<AlbumDetail>("/gallery/albums", { method: "POST", body: fd });
    },
    updateAlbum: (id, payload) =>
      apiFetchJson(`/gallery/albums/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
    deleteAlbum: async (id, password, verifyOnly) => {
      await apiFetchJson(`/gallery/albums/${id}`, {
        method: "DELETE",
        body: JSON.stringify({ password, verifyOnly }),
      });
    },
    addPhotos: async (albumId, files) => {
      const fd = new FormData();
      files.forEach(({ file, caption }) => {
        fd.append("images", file);
        fd.append("captions", caption);
      });
      const res = await apiFetchJson<{ added: AlbumPhoto[] }>(`/gallery/albums/${albumId}/photos`, {
        method: "POST",
        body: fd,
      });
      return res.added;
    },
    editCaption: async (photoId, caption) => {
      const res = await apiFetchJson<{ photo: AlbumPhoto }>(`/gallery/photos/${photoId}/caption`, {
        method: "PATCH",
        body: JSON.stringify({ caption }),
      });
      return res.photo;
    },
    deletePhoto: async (photoId, password, verifyOnly) => {
      await apiFetchJson(`/gallery/photos/${photoId}`, {
        method: "DELETE",
        body: JSON.stringify({ password, verifyOnly }),
      });
    },
    checkDuplicateImage: async (filename) => {
      const res = await apiFetchJson<{ isDuplicate: boolean }>("/gallery/photos/check-duplicate", {
        method: "POST",
        body: JSON.stringify({ filename }),
      });
      return res.isDuplicate;
    },
  },

  reference: {
    getSurveyOptions: () => apiFetchJson<SurveyOptions>("/reference/survey-options"),
    getUpbDegrees: (collegeId) =>
      apiFetchJson<UpbDegreeOption[]>(`/reference/upb-degrees${buildQueryString({ collegeId })}`),
    getUpbSpecializations: (degreeId) =>
      apiFetchJson<UpbSpecializationsResponse>(
        `/reference/upb-specializations${buildQueryString({ degreeId })}`
      ),
    autosuggest: (type, query, degreeTypeId) =>
      apiFetchJson<RefOption[]>(
        `/reference/autosuggest${buildQueryString({ type, q: query, degreeTypeId })}`
      ),
  },

  survey: {
    checkStudentId: async (formattedStudentId) => {
      const res = await apiFetchJson<{ exists: boolean }>(
        `/survey/check-student-id${buildQueryString({ studentId: formattedStudentId })}`
      );
      return res.exists;
    },
    submit: (payload) =>
      apiFetchJson("/survey/submissions", { method: "POST", body: JSON.stringify(payload) }),
  },

  database: {
    getFilterOptions: () => apiFetchJson<DatabaseFilterOptions>("/admin/alumni/filter-options"),
    listAlumni: (params) =>
      apiFetchJson<PaginatedResponse<AlumnusCard>>(
        `/admin/alumni${buildQueryString({
          page: params?.page,
          limit: params?.limit,
          search: params?.search,
          sortCol: params?.sortCol,
          sortDir: params?.sortDir,
          sexIds: params?.sexIds,
          genderIds: params?.genderIds,
          pathIds: params?.pathIds,
          titleIds: params?.titleIds,
          statusIds: params?.statusIds,
          companies: params?.companies,
          positions: params?.positions,
          chapterIds: params?.chapterIds,
          chapterRoles: params?.chapterRoles,
          educationTypes: params?.educationTypes,
          universities: params?.universities,
          degrees: params?.degrees,
          majors: params?.majors,
          minors: params?.minors,
          degreeTypes: params?.degreeTypes,
          honors: params?.honors,
          yearStarted: params?.yearStarted,
          yearGraduated: params?.yearGraduated,
          countries: params?.countries,
          regions: params?.regions,
          createdAt: params?.createdAt,
        })}`
      ),
    getAlumnusProfile: async (alumnusId) => {
      try {
        return await apiFetchJson<AlumnusFullProfile>(`/admin/alumni/${alumnusId}`);
      } catch {
        return null;
      }
    },
    createAlumnus: (input) =>
      apiFetchJson<AlumnusBasic>("/admin/alumni", { method: "POST", body: JSON.stringify(input) }),
    updateAlumnus: (alumnusId, input) =>
      apiFetchJson<AlumnusBasic>(`/admin/alumni/${alumnusId}`, {
        method: "PUT",
        body: JSON.stringify(input),
      }),
    deleteAlumnus: async (alumnusId, password) => {
      await apiFetchJson(`/admin/alumni/${alumnusId}`, {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
    },
    addAddress: (alumnusId, payload) =>
      apiFetchJson<AlumnusAddressRecord>(`/admin/alumni/${alumnusId}/addresses`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    updateAddress: (alumnusId, addressId, payload) =>
      apiFetchJson<AlumnusAddressRecord>(`/admin/alumni/${alumnusId}/addresses/${addressId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    deleteAddress: async (alumnusId, addressId, password) => {
      await apiFetchJson(`/admin/alumni/${alumnusId}/addresses/${addressId}`, {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
    },
    addStatus: async (alumnusId, statusId) => {
      await apiFetchJson(`/admin/alumni/${alumnusId}/statuses`, {
        method: "POST",
        body: JSON.stringify({ statusId }),
      });
    },
    updateStatus: async (alumnusId, oldStatusId, newStatusId) => {
      await apiFetchJson(`/admin/alumni/${alumnusId}/statuses/${oldStatusId}`, {
        method: "PUT",
        body: JSON.stringify({ statusId: newStatusId }),
      });
    },
    deleteStatus: async (alumnusId, statusId, password) => {
      await apiFetchJson(`/admin/alumni/${alumnusId}/statuses/${statusId}`, {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
    },
    addEducation: (alumnusId, payload) =>
      apiFetchJson<AlumnusEducationRecord>(`/admin/alumni/${alumnusId}/educations`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    updateEducation: (alumnusId, educationId, payload) =>
      apiFetchJson<AlumnusEducationRecord>(`/admin/alumni/${alumnusId}/educations/${educationId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    deleteEducation: async (alumnusId, educationId, password) => {
      await apiFetchJson(`/admin/alumni/${alumnusId}/educations/${educationId}`, {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
    },
    addEmployment: (alumnusId, payload) =>
      apiFetchJson<AlumnusEmploymentRecord>(`/admin/alumni/${alumnusId}/employments`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    updateEmployment: (alumnusId, employmentId, payload) =>
      apiFetchJson<AlumnusEmploymentRecord>(
        `/admin/alumni/${alumnusId}/employments/${employmentId}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      ),
    deleteEmployment: async (alumnusId, employmentId, password) => {
      await apiFetchJson(`/admin/alumni/${alumnusId}/employments/${employmentId}`, {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
    },
    addMembership: (alumnusId, payload) =>
      apiFetchJson<AlumnusMembershipRecord>(`/admin/alumni/${alumnusId}/memberships`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    updateMembership: (alumnusId, membershipId, payload) =>
      apiFetchJson<AlumnusMembershipRecord>(
        `/admin/alumni/${alumnusId}/memberships/${membershipId}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      ),
    deleteMembership: async (alumnusId, membershipId, password) => {
      await apiFetchJson(`/admin/alumni/${alumnusId}/memberships/${membershipId}`, {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
    },
    importSpreadsheets: (files) => {
      const fd = new FormData();
      files.forEach((f) => fd.append("files", f));
      return apiFetchJson<ImportSummary>("/admin/alumni/import", { method: "POST", body: fd });
    },
    listSystemData: (table, sort = "id_desc") =>
      apiFetchJson<SystemDataRecord[]>(`/admin/system-data/${table}${buildQueryString({ sort })}`),
    getSystemParentOptions: (parentTable) =>
      apiFetchJson<RefOption[]>(`/admin/system-data/${parentTable}/options`),
    createSystemRecord: (table, payload) =>
      apiFetchJson<SystemDataRecord>(`/admin/system-data/${table}`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    updateSystemRecord: (table, id, payload) =>
      apiFetchJson<SystemDataRecord>(`/admin/system-data/${table}/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    deleteSystemRecord: async (table, id, password) => {
      await apiFetchJson(`/admin/system-data/${table}/${id}`, {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
    },
  },
};
