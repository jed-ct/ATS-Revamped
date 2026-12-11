import { ApiError } from "../client";
import type { ApiFacade } from "../interfaces";
import type {
  AlumnusAddressRecord,
  AlumnusBasic,
  AlumnusCard,
  AlumnusEducationRecord,
  AlumnusEmploymentRecord,
  AlumnusFullProfile,
  AlumnusMembershipRecord,
  DatabaseFilterOptions,
  EducationType,
  ImportSummary,
  SystemDataRecord,
  SystemDataTable,
} from "@/types/alumni";
import type { AlbumDetail, AlbumPhoto, AlbumSummary } from "@/types/gallery";
import type { FeaturedAlumnus, NewsArticle } from "@/types/news";
import {
  buildMockExportBlob,
  computeAlumniByLocation,
  computeAnnualGraduates,
  computeColleges,
  computeDegrees,
  computeDegreeTypes,
  computeEmploymentStatus,
  computeExportAlumniRows,
  computeKpi,
  computeLatinHonors,
  computeMapData,
  computeAnalyticsOptions,
} from "./analytics";
import {
  cleanOptionalText,
  fileToDataUrl,
  getMockDb,
  getStoredAdminUser,
  MOCK_ADMIN_EMAIL,
  MOCK_ADMIN_PASSWORD,
  nextId,
  normalizeUrl,
  persistMockDb,
  setStoredAdminUser,
  syncAlumnusAcademicPath,
  type MockDbState,
  type RawAlumnus,
} from "./store";

const CORE_EMPLOYMENT_STATUS_NAMES = new Set([
  "Employed",
  "Unemployed",
  "Self-Employed",
  "Retired",
]);

function assertAdminPassword(password: string): void {
  if (!password || !password.trim()) {
    throw new ApiError("Password is required to confirm deletion.", 400);
  }
  if (password !== MOCK_ADMIN_PASSWORD) {
    throw new ApiError("Incorrect password. Item was not deleted.", 403);
  }
}

function normalizeImageCore(filename: string): string {
  return filename
    .replace(/\.[^/.]+$/, "")
    .replace(/\s*\(\d+\)\s*$/, "")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();
}

function formatDateLong(dateStr: string): string {
  const parsed = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function buildAlumnusBasic(db: MockDbState, a: RawAlumnus): AlumnusBasic {
  return {
    ...a,
    titleName:
      a.titleId != null
        ? db.reference.refTitles.find((t) => t.titleId === a.titleId)?.titleName || null
        : null,
    sexName:
      a.sexId != null
        ? db.reference.refSexes.find((s) => s.sexId === a.sexId)?.sexName || null
        : null,
    genderName:
      a.genderId != null
        ? db.reference.refGenders.find((g) => g.genderId === a.genderId)?.genderName || null
        : null,
    pathName:
      a.academicPathId != null
        ? db.reference.refAcademicPaths.find((p) => p.pathId === a.academicPathId)?.pathName || null
        : null,
  };
}

function upsertUniversity(db: MockDbState, name: string): number {
  const existing = db.reference.acadUniversities.find(
    (u) => u.universityName.toLowerCase() === name.toLowerCase()
  );
  if (existing) return existing.universityId;
  const id = nextId(db.reference.acadUniversities, "universityId");
  db.reference.acadUniversities.push({ universityId: id, universityName: name });
  return id;
}

function upsertCollege(db: MockDbState, name: string, isUpb = false): number {
  const existing = db.reference.acadColleges.find(
    (c) => c.collegeName.toLowerCase() === name.toLowerCase()
  );
  if (existing) return existing.collegeId;
  const id = nextId(db.reference.acadColleges, "collegeId");
  db.reference.acadColleges.push({ collegeId: id, isUpb, collegeName: name });
  return id;
}

function upsertDegree(
  db: MockDbState,
  name: string,
  opts: { collegeId?: number | null; degreeTypeId?: number | null; isUpb?: boolean } = {}
): number {
  const existing = db.reference.acadDegrees.find(
    (d) =>
      d.degreeName.toLowerCase() === name.toLowerCase() &&
      (opts.isUpb === undefined || d.isUpb === opts.isUpb)
  );
  if (existing) return existing.degreeId;
  const id = nextId(db.reference.acadDegrees, "degreeId");
  db.reference.acadDegrees.push({
    degreeId: id,
    degreeTypeId: opts.degreeTypeId ?? null,
    collegeId: opts.collegeId ?? null,
    isUpb: Boolean(opts.isUpb),
    degreeName: name,
  });
  return id;
}

function upsertMajor(db: MockDbState, name: string, degreeId: number | null, isUpb = false): number {
  const existing = db.reference.acadMajors.find(
    (m) => m.majorName.toLowerCase() === name.toLowerCase() && m.degreeId === degreeId
  );
  if (existing) return existing.majorId;
  const id = nextId(db.reference.acadMajors, "majorId");
  db.reference.acadMajors.push({ majorId: id, degreeId, isUpb, majorName: name });
  return id;
}

function upsertMinor(db: MockDbState, name: string, degreeId: number | null, isUpb = false): number {
  const existing = db.reference.acadMinors.find(
    (m) => m.minorName.toLowerCase() === name.toLowerCase() && m.degreeId === degreeId
  );
  if (existing) return existing.minorId;
  const id = nextId(db.reference.acadMinors, "minorId");
  db.reference.acadMinors.push({ minorId: id, degreeId, isUpb, minorName: name });
  return id;
}

function upsertTitle(db: MockDbState, titleName: string | null | undefined): number | null {
  const cleaned = cleanOptionalText(titleName);
  if (!cleaned || cleaned.toLowerCase() === "not applicable") return null;
  const existing = db.reference.refTitles.find(
    (t) => t.titleName.toLowerCase() === cleaned.toLowerCase()
  );
  if (existing) return existing.titleId;
  const id = nextId(db.reference.refTitles, "titleId");
  db.reference.refTitles.push({ titleId: id, titleName: cleaned });
  return id;
}

function upsertChapter(db: MockDbState, chapterName: string): number {
  const existing = db.reference.refChapters.find(
    (c) => c.chapterName.toLowerCase() === chapterName.toLowerCase()
  );
  if (existing) return existing.chapterId;
  const id = nextId(db.reference.refChapters, "chapterId");
  db.reference.refChapters.push({ chapterId: id, chapterName });
  return id;
}

function isAlumnusEmployed(db: MockDbState, alumnusId: number): boolean {
  const ids = db.alumniStatuses.filter((s) => s.alumnusId === alumnusId).map((s) => s.statusId);
  return ids.some((id) => {
    const name = db.reference.refEmploymentStatuses.find((s) => s.statusId === id)?.statusName;
    return name === "Employed" || name === "Self-Employed";
  });
}

export const mockApi: ApiFacade = {
  auth: {
    login: async ({ email, password, rememberMe }) => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || !password) {
        throw new ApiError("Please enter both email and password.", 400);
      }
      if (normalized !== MOCK_ADMIN_EMAIL.toLowerCase() || password !== MOCK_ADMIN_PASSWORD) {
        throw new ApiError("Invalid email or password. Please try again.", 401);
      }
      const user = { id: 1, email: MOCK_ADMIN_EMAIL, role: "admin" as const };
      setStoredAdminUser(user, rememberMe);
      return { user };
    },
    logout: async () => {
      setStoredAdminUser(null);
    },
    me: async () => getStoredAdminUser(),
    verifyPassword: async (password) => password === MOCK_ADMIN_PASSWORD,
  },

  analytics: {
    getOptions: async () => computeAnalyticsOptions(getMockDb()),
    getKpi: async (filters) => computeKpi(getMockDb(), filters),
    getAnnualGraduates: async (filters) => computeAnnualGraduates(getMockDb(), filters),
    getColleges: async (filters) => computeColleges(getMockDb(), filters),
    getDegrees: async (filters, sort = "name_asc") => computeDegrees(getMockDb(), filters, sort),
    getDegreeTypes: async (filters) => computeDegreeTypes(getMockDb(), filters),
    getLatinHonors: async (filters) => computeLatinHonors(getMockDb(), filters),
    getEmploymentStatus: async (filters) => computeEmploymentStatus(getMockDb(), filters),
    getMapData: async (params) => computeMapData(getMockDb(), params),
    getAlumniByLocation: async (params) => computeAlumniByLocation(getMockDb(), params),
    getExportAlumniRows: async (filters) => computeExportAlumniRows(getMockDb(), filters),
    exportReport: async (payload, signal) => {
      if (signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      return buildMockExportBlob(payload);
    },
  },

  news: {
    list: async (params = {}) => {
      const db = getMockDb();
      const q = (params.q || "").trim().toLowerCase();
      const sort = params.sort || "newest";
      const limit = params.limit || 6;
      const page = Math.max(1, params.page || 1);

      let items = [...db.news];
      if (q) {
        items = items.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.contentSummary.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q)
        );
      }
      items.sort((a, b) => {
        const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return sort === "oldest" ? diff : -diff;
      });
      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      return {
        items: items.slice(start, start + limit),
        total,
        page: safePage,
        limit,
        totalPages,
      };
    },
    getById: async (id) => getMockDb().news.find((n) => n.id === id) || null,
    create: async (payload) => {
      const db = getMockDb();
      if (!payload.title.trim()) throw new ApiError("Title is required.", 400);
      const article: NewsArticle = {
        id: nextId(db.news as unknown as Array<Record<string, unknown>>, "id"),
        title: payload.title.trim(),
        contentSummary:
          payload.contentSummary.trim() || `${payload.content.trim().slice(0, 150)}...`,
        content: payload.content.trim(),
        imageUrl: payload.image ? await fileToDataUrl(payload.image) : "",
        image2: payload.image2 ? await fileToDataUrl(payload.image2) : "",
        image3: payload.image3 ? await fileToDataUrl(payload.image3) : "",
        createdAt: payload.createdAt
          ? new Date(`${payload.createdAt}T00:00:00`).toISOString()
          : new Date().toISOString(),
      };
      db.news.unshift(article);
      persistMockDb();
      return article;
    },
    update: async (id, payload) => {
      const db = getMockDb();
      const idx = db.news.findIndex((n) => n.id === id);
      if (idx === -1) throw new ApiError("Article not found.", 404);
      if (!payload.title.trim()) throw new ApiError("Title and valid ID are required.", 400);
      const existing = db.news[idx];
      const updated: NewsArticle = {
        ...existing,
        title: payload.title.trim(),
        contentSummary:
          payload.contentSummary.trim() || `${payload.content.trim().slice(0, 150)}...`,
        content: payload.content.trim(),
        createdAt: payload.createdAt
          ? new Date(`${payload.createdAt}T00:00:00`).toISOString()
          : existing.createdAt,
        imageUrl: payload.image ? await fileToDataUrl(payload.image) : existing.imageUrl,
        image2: payload.image2 ? await fileToDataUrl(payload.image2) : existing.image2,
        image3: payload.image3 ? await fileToDataUrl(payload.image3) : existing.image3,
      };
      db.news[idx] = updated;
      persistMockDb();
      return updated;
    },
    delete: async (id, password) => {
      assertAdminPassword(password);
      const db = getMockDb();
      db.news = db.news.filter((n) => n.id !== id);
      persistMockDb();
    },
    deleteImage: async (id, slot) => {
      const db = getMockDb();
      const article = db.news.find((n) => n.id === id);
      if (!article) throw new ApiError("Article not found.", 404);
      if (slot === "image_url") article.imageUrl = "";
      if (slot === "image_2") article.image2 = "";
      if (slot === "image_3") article.image3 = "";
      persistMockDb();
    },
  },

  featuredAlumni: {
    list: async (params = {}) => {
      const db = getMockDb();
      const q = (params.q || "").trim().toLowerCase();
      const sort = params.sort || "newest";
      const limit = params.limit || 5;
      const page = Math.max(1, params.page || 1);

      let items = [...db.featuredAlumni];
      if (q) {
        items = items.filter(
          (a) =>
            a.alumniName.toLowerCase().includes(q) ||
            a.degreeName.toLowerCase().includes(q) ||
            a.shortStory.toLowerCase().includes(q)
        );
      }
      items.sort((a, b) => {
        if (sort === "name_asc") return a.alumniName.localeCompare(b.alumniName);
        if (sort === "name_desc") return b.alumniName.localeCompare(a.alumniName);
        const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return sort === "oldest" ? diff : -diff;
      });
      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      return {
        items: items.slice(start, start + limit),
        total,
        page: safePage,
        limit,
        totalPages,
      };
    },
    getById: async (id) => getMockDb().featuredAlumni.find((a) => a.id === id) || null,
    create: async (payload) => {
      const db = getMockDb();
      const item: FeaturedAlumnus = {
        id: nextId(db.featuredAlumni as unknown as Array<Record<string, unknown>>, "id"),
        alumniName: payload.alumniName.trim() || "Unknown Alumni",
        degreeName: (payload.degreeName || "").trim(),
        shortStory: payload.shortStory.trim(),
        imageUrl: payload.image ? await fileToDataUrl(payload.image) : "",
        createdAt: new Date().toISOString(),
      };
      db.featuredAlumni.unshift(item);
      persistMockDb();
      return item;
    },
    update: async (id, payload) => {
      const db = getMockDb();
      const idx = db.featuredAlumni.findIndex((a) => a.id === id);
      if (idx === -1) throw new ApiError("Featured alumni record not found.", 404);
      const existing = db.featuredAlumni[idx];
      const updated: FeaturedAlumnus = {
        ...existing,
        alumniName: payload.alumniName.trim() || existing.alumniName,
        degreeName: (payload.degreeName || "").trim(),
        shortStory: payload.shortStory.trim(),
        imageUrl: payload.image ? await fileToDataUrl(payload.image) : existing.imageUrl,
      };
      db.featuredAlumni[idx] = updated;
      persistMockDb();
      return updated;
    },
    delete: async (id, password) => {
      assertAdminPassword(password);
      const db = getMockDb();
      db.featuredAlumni = db.featuredAlumni.filter((a) => a.id !== id);
      persistMockDb();
    },
    deleteImage: async (id) => {
      const db = getMockDb();
      const item = db.featuredAlumni.find((a) => a.id === id);
      if (!item) throw new ApiError("Featured alumni record not found.", 404);
      item.imageUrl = "";
      persistMockDb();
    },
  },

  gallery: {
    listAlbums: async (params = {}) => {
      const db = getMockDb();
      const q = (params.q || "").trim().toLowerCase();
      const year = params.year ? Number(params.year) : null;
      const limit = params.limit || 6;
      const page = Math.max(1, params.page || 1);

      const availableYears = Array.from(
        new Set(
          db.albums
            .map((a) => Number.parseInt(a.eventDate.slice(0, 4), 10))
            .filter((y) => !Number.isNaN(y))
        )
      ).sort((a, b) => b - a);

      let albums = [...db.albums];
      if (q) {
        albums = albums.filter((a) => a.title.toLowerCase().includes(q));
      }
      if (year) {
        albums = albums.filter((a) => Number.parseInt(a.eventDate.slice(0, 4), 10) === year);
      }
      albums.sort((a, b) => b.eventDate.localeCompare(a.eventDate));

      const summaries: AlbumSummary[] = albums.map((a) => ({
        id: a.id,
        title: a.title,
        eventDate: a.eventDate,
        coverImageUrl: a.coverImageUrl || a.photos[0]?.imageUrl || "",
        photoCount: a.photos.length,
        previewPhotos: a.photos.slice(0, 5).map((p) => p.imageUrl),
        createdAt: a.createdAt,
      }));

      const total = summaries.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;

      return {
        items: summaries.slice(start, start + limit),
        availableYears,
        total,
        page: safePage,
        limit,
        totalPages,
      };
    },
    getAlbum: async (id, captionQuery) => {
      const db = getMockDb();
      const album = db.albums.find((a) => a.id === id);
      if (!album) return null;
      const q = (captionQuery || "").trim().toLowerCase();
      return {
        ...album,
        photos: q
          ? album.photos.filter((p) => (p.caption || "").toLowerCase().includes(q))
          : [...album.photos],
      };
    },
    createAlbum: async ({ title, eventDate, files }) => {
      const db = getMockDb();
      const albumId = nextId(db.albums as unknown as Array<Record<string, unknown>>, "id");
      const allPhotos = db.albums.flatMap((a) => a.photos);
      let nextPhotoId = nextId(allPhotos as unknown as Array<Record<string, unknown>>, "id");

      const photos: AlbumPhoto[] = [];
      for (const item of files) {
        photos.push({
          id: nextPhotoId++,
          albumId,
          imageUrl: await fileToDataUrl(item.file),
          caption: item.caption.trim(),
          createdAt: new Date().toISOString(),
        });
      }

      const album: AlbumDetail = {
        id: albumId,
        title: title.trim() || "Untitled Album",
        eventDate: eventDate || new Date().toISOString().slice(0, 10),
        coverImageUrl: photos[0]?.imageUrl || "",
        createdAt: new Date().toISOString(),
        photos,
      };
      db.albums.unshift(album);
      persistMockDb();
      return album;
    },
    updateAlbum: async (id, { title, eventDate }) => {
      const db = getMockDb();
      const album = db.albums.find((a) => a.id === id);
      if (!album) throw new ApiError("Album not found.", 404);
      album.title = title.trim();
      album.eventDate = eventDate;
      persistMockDb();
      return {
        id: album.id,
        title: album.title,
        eventDate: album.eventDate,
        formattedDate: formatDateLong(album.eventDate),
      };
    },
    deleteAlbum: async (id, password, verifyOnly) => {
      assertAdminPassword(password);
      if (verifyOnly) return;
      const db = getMockDb();
      db.albums = db.albums.filter((a) => a.id !== id);
      persistMockDb();
    },
    addPhotos: async (albumId, files) => {
      const db = getMockDb();
      const album = db.albums.find((a) => a.id === albumId);
      if (!album) throw new ApiError("Album not found.", 404);
      const allPhotos = db.albums.flatMap((a) => a.photos);
      let nextPhotoId = nextId(allPhotos as unknown as Array<Record<string, unknown>>, "id");

      const added: AlbumPhoto[] = [];
      for (const item of files) {
        const photo: AlbumPhoto = {
          id: nextPhotoId++,
          albumId,
          imageUrl: await fileToDataUrl(item.file),
          caption: item.caption.trim(),
          createdAt: new Date().toISOString(),
        };
        album.photos.push(photo);
        added.push(photo);
      }
      if (!album.coverImageUrl && added[0]) {
        album.coverImageUrl = added[0].imageUrl;
      }
      persistMockDb();
      return added;
    },
    editCaption: async (photoId, caption) => {
      const db = getMockDb();
      for (const album of db.albums) {
        const photo = album.photos.find((p) => p.id === photoId);
        if (photo) {
          photo.caption = caption.trim();
          persistMockDb();
          return { ...photo };
        }
      }
      throw new ApiError("Photo not found.", 404);
    },
    deletePhoto: async (photoId, password, verifyOnly) => {
      assertAdminPassword(password);
      if (verifyOnly) return;
      const db = getMockDb();
      for (const album of db.albums) {
        const idx = album.photos.findIndex((p) => p.id === photoId);
        if (idx !== -1) {
          const [removed] = album.photos.splice(idx, 1);
          if (album.coverImageUrl === removed.imageUrl) {
            album.coverImageUrl = album.photos[0]?.imageUrl || "";
          }
          persistMockDb();
          return;
        }
      }
      throw new ApiError("Photo not found.", 404);
    },
    checkDuplicateImage: async (filename) => {
      const core = normalizeImageCore(filename);
      if (!core) return false;
      const db = getMockDb();
      for (const album of db.albums) {
        for (const p of album.photos) {
          const existingName = p.imageUrl.split("/").pop() || "";
          const existingCore = normalizeImageCore(existingName);
          if (existingCore && (existingCore === core || existingCore.includes(core))) {
            return true;
          }
        }
      }
      return false;
    },
  },

  reference: {
    getSurveyOptions: async () => {
      const db = getMockDb();
      return {
        sexOptions: db.reference.refSexes.map((s) => ({ id: s.sexId, name: s.sexName })),
        genderOptions: db.reference.refGenders.map((g) => ({ id: g.genderId, name: g.genderName })),
        titleOptions: db.reference.refTitles.map((t) => ({ id: t.titleId, name: t.titleName })),
        upbColleges: db.reference.acadColleges
          .filter((c) => c.isUpb)
          .map((c) => ({ id: c.collegeId, name: c.collegeName })),
        degreeTypes: db.reference.refDegreeTypes.map((d) => ({
          id: d.degreeTypeId,
          name: d.degreeTypeName,
        })),
        academicPaths: db.reference.refAcademicPaths.map((p) => ({
          id: p.pathId,
          name: p.pathName,
        })),
        employmentStatuses: db.reference.refEmploymentStatuses.map((s) => ({
          id: s.statusId,
          name: s.statusName,
        })),
        chapters: db.reference.refChapters.map((c) => ({ id: c.chapterId, name: c.chapterName })),
      };
    },
    getUpbDegrees: async (collegeId) => {
      const db = getMockDb();
      return db.reference.acadDegrees
        .filter((d) => d.isUpb && d.collegeId === collegeId)
        .map((d) => ({
          degreeId: d.degreeId,
          degreeTypeId: d.degreeTypeId,
          collegeId: d.collegeId!,
          degreeName: d.degreeName,
        }));
    },
    getUpbSpecializations: async (degreeId) => {
      const db = getMockDb();
      return {
        majors: db.reference.acadMajors
          .filter((m) => m.isUpb && m.degreeId === degreeId)
          .map((m) => ({ id: m.majorId, name: m.majorName })),
        minors: db.reference.acadMinors
          .filter((m) => m.isUpb && m.degreeId === degreeId)
          .map((m) => ({ id: m.minorId, name: m.minorName })),
      };
    },
    autosuggest: async (type, query, degreeTypeId) => {
      const q = query.trim().toLowerCase();
      if (!q) return [];
      const db = getMockDb();
      if (type === "university") {
        return db.reference.acadUniversities
          .filter((u) => u.universityName.toLowerCase().includes(q))
          .slice(0, 12)
          .map((u) => ({ id: u.universityId, name: u.universityName }));
      }
      return db.reference.acadDegrees
        .filter(
          (d) =>
            d.degreeName.toLowerCase().includes(q) &&
            (!degreeTypeId || d.degreeTypeId === degreeTypeId)
        )
        .slice(0, 12)
        .map((d) => ({ id: d.degreeId, name: d.degreeName }));
    },
  },

  survey: {
    checkStudentId: async (formattedStudentId) => {
      const db = getMockDb();
      const target = formattedStudentId.trim();
      return db.alumni.some((a) => a.studentId === target);
    },
    submit: async (payload) => {
      const db = getMockDb();
      const formattedStudentId = payload.studentId.includes("-")
        ? payload.studentId
        : payload.studentId.length === 9
          ? `${payload.studentId.slice(0, 4)}-${payload.studentId.slice(4)}`
          : payload.studentId;

      if (db.alumni.some((a) => a.studentId === formattedStudentId)) {
        throw new ApiError("This Student Number is already registered.", 409);
      }

      const alumnusId = nextId(db.alumni as unknown as Array<Record<string, unknown>>, "alumnusId");
      const titleIdNum = Number.parseInt(payload.titleId, 10);

      db.alumni.unshift({
        alumnusId,
        studentId: formattedStudentId,
        familyName: payload.familyName.trim(),
        givenName: payload.givenName.trim(),
        middleName: cleanOptionalText(payload.middleName),
        maidenName: cleanOptionalText(payload.maidenName),
        sexId: Number.parseInt(payload.sexAtBirth, 10) || null,
        genderId: Number.parseInt(payload.gender, 10) || null,
        titleId: Number.isNaN(titleIdNum) ? null : titleIdNum,
        academicPathId: Number.parseInt(payload.academicPathId, 10) || 1,
        countryCode: payload.countryCode || "+63",
        mobileNumber: payload.mobileNumber.trim(),
        emailAddress: payload.emailAddress.trim(),
        socialMediaLink: normalizeUrl(payload.socialMediaLink),
        createdAt: new Date().toISOString(),
      });

      const saveAddress = (
        type: "Present" | "Permanent" | "Employment",
        addr: typeof payload.presentAddress
      ): number | null => {
        if (!addr.country) return null;
        const addressId = nextId(
          db.addresses as unknown as Array<Record<string, unknown>>,
          "addressId"
        );
        db.addresses.push({
          addressId,
          country: addr.country,
          region: cleanOptionalText(addr.region),
          province: cleanOptionalText(addr.province),
          city: cleanOptionalText(addr.city),
          barangay: cleanOptionalText(addr.barangay),
          streetAddress: cleanOptionalText(addr.streetAddress),
        });
        db.alumniAddresses.push({ alumnusId, addressId, addressType: type });
        return addressId;
      };

      saveAddress("Present", payload.presentAddress);
      saveAddress("Permanent", payload.permanentAddress);

      // UP Primary education
      db.educations.push({
        educationId: nextId(
          db.educations as unknown as Array<Record<string, unknown>>,
          "educationId"
        ),
        alumnusId,
        educationType: "UP_Primary",
        universityId: 1,
        collegeId: Number.parseInt(payload.upbCollegeId, 10) || null,
        degreeId: Number.parseInt(payload.upbDegreeId, 10) || null,
        majorId: Number.parseInt(payload.upbMajorId, 10) || null,
        minorId: Number.parseInt(payload.upbMinorId, 10) || null,
        yearStarted: Number.parseInt(payload.upbYearStarted, 10) || null,
        yearGraduated: Number.parseInt(payload.upbYearGraduated, 10) || null,
        honorDistinction: cleanOptionalText(payload.upbHonor),
      });

      // Shiftee / Transferee
      if (payload.academicPathId === "2" && payload.shifteePreviousDegreeId) {
        db.educations.push({
          educationId: nextId(
            db.educations as unknown as Array<Record<string, unknown>>,
            "educationId"
          ),
          alumnusId,
          educationType: "Shiftee",
          universityId: 1,
          collegeId: Number.parseInt(payload.shifteePreviousCollegeId, 10) || null,
          degreeId: Number.parseInt(payload.shifteePreviousDegreeId, 10) || null,
          majorId: Number.parseInt(payload.shifteePreviousMajorId, 10) || null,
          minorId: Number.parseInt(payload.shifteePreviousMinorId, 10) || null,
          yearStarted: null,
          yearGraduated: null,
          honorDistinction: null,
        });
      } else if (payload.academicPathId === "3" && payload.transfereePreviousUniversity) {
        const univId = upsertUniversity(db, payload.transfereePreviousUniversity.trim());
        const collegeId = payload.transfereePreviousCollege.trim()
          ? upsertCollege(db, payload.transfereePreviousCollege.trim(), false)
          : null;
        const degreeId = payload.transfereePreviousDegree.trim()
          ? upsertDegree(db, payload.transfereePreviousDegree.trim(), { collegeId, isUpb: false })
          : null;
        db.educations.push({
          educationId: nextId(
            db.educations as unknown as Array<Record<string, unknown>>,
            "educationId"
          ),
          alumnusId,
          educationType: "Transferee",
          universityId: univId,
          collegeId,
          degreeId,
          majorId: null,
          minorId: null,
          yearStarted: null,
          yearGraduated: null,
          honorDistinction: null,
        });
      }

      // Advanced / Postgraduate educations
      for (const extra of payload.advancedEducations) {
        if (!extra.university.trim() || !extra.degree.trim()) continue;
        const degTypeId = Number.parseInt(extra.degreeTypeId, 10) || null;
        const univId = upsertUniversity(db, extra.university.trim());
        const degreeId = upsertDegree(db, extra.degree.trim(), {
          degreeTypeId: degTypeId,
          isUpb: false,
        });
        const eduType: EducationType =
          degTypeId && [4, 5, 6, 7].includes(degTypeId) ? "Postgraduate" : "Advanced";
        db.educations.push({
          educationId: nextId(
            db.educations as unknown as Array<Record<string, unknown>>,
            "educationId"
          ),
          alumnusId,
          educationType: eduType,
          universityId: univId,
          collegeId: null,
          degreeId,
          majorId: null,
          minorId: null,
          yearStarted: Number.parseInt(extra.yearStarted, 10) || null,
          yearGraduated: extra.currentlyTaking
            ? null
            : Number.parseInt(extra.yearGraduated, 10) || null,
          honorDistinction: null,
        });
      }

      // Employment statuses & employment record
      for (const sIdStr of payload.employmentStatusIds) {
        const statusId = Number.parseInt(sIdStr, 10);
        if (!Number.isNaN(statusId)) {
          db.alumniStatuses.push({ alumnusId, statusId });
        }
      }
      if (
        (payload.employmentStatusIds.includes("1") || payload.employmentStatusIds.includes("2")) &&
        payload.company.trim()
      ) {
        const empAddrId = saveAddress("Employment", payload.employmentAddress);
        db.employments.push({
          employmentId: nextId(
            db.employments as unknown as Array<Record<string, unknown>>,
            "employmentId"
          ),
          alumnusId,
          companyName: payload.company.trim(),
          position: payload.position.trim(),
          yearStarted: Number.parseInt(payload.employmentYearStarted, 10) || null,
          addressId: empAddrId,
          companyEmail: cleanOptionalText(payload.employmentEmailAddress),
          companyMobile: cleanOptionalText(payload.employmentMobileNumber),
          businessWebsite: normalizeUrl(payload.employmentBusinessWebsite),
        });
      }

      // Alumni Association Membership
      if (payload.isAlumniAssocMember === "Yes" && payload.chapterId) {
        db.memberships.push({
          membershipId: nextId(
            db.memberships as unknown as Array<Record<string, unknown>>,
            "membershipId"
          ),
          alumnusId,
          chapterId: Number.parseInt(payload.chapterId, 10),
          highestPosition: cleanOptionalText(payload.alumniAssocHighestPosition),
          yearStarted: Number.parseInt(payload.alumniAssocYearStarted, 10) || null,
          yearEnded: Number.parseInt(payload.alumniAssocYearEnded, 10) || null,
        });
      }

      persistMockDb();
      return {
        alumnusId,
        message: "Survey data was successfully saved to the database!",
      };
    },
  },

  database: {
    getFilterOptions: async (): Promise<DatabaseFilterOptions> => {
      const db = getMockDb();
      const uniq = (arr: Array<string | null | undefined>) =>
        Array.from(new Set(arr.filter((v): v is string => Boolean(v && v.trim())))).sort((a, b) =>
          a.localeCompare(b)
        );
      return {
        sexes: db.reference.refSexes.map((s) => ({ id: s.sexId, name: s.sexName })),
        genders: db.reference.refGenders.map((g) => ({ id: g.genderId, name: g.genderName })),
        academicPaths: db.reference.refAcademicPaths.map((p) => ({
          id: p.pathId,
          name: p.pathName,
        })),
        titles: db.reference.refTitles.map((t) => ({ id: t.titleId, name: t.titleName })),
        employmentStatuses: db.reference.refEmploymentStatuses.map((s) => ({
          id: s.statusId,
          name: s.statusName,
        })),
        chapters: db.reference.refChapters.map((c) => ({ id: c.chapterId, name: c.chapterName })),
        universities: db.reference.acadUniversities.map((u) => ({
          id: u.universityId,
          name: u.universityName,
        })),
        colleges: db.reference.acadColleges.map((c) => ({
          id: c.collegeId,
          name: c.collegeName,
          isUpb: c.isUpb,
        })),
        degrees: db.reference.acadDegrees.map((d) => ({
          id: d.degreeId,
          name: d.degreeName,
          collegeId: d.collegeId,
          isUpb: d.isUpb,
        })),
        majors: db.reference.acadMajors.map((m) => ({
          id: m.majorId,
          name: m.majorName,
          degreeId: m.degreeId,
          isUpb: m.isUpb,
        })),
        minors: db.reference.acadMinors.map((m) => ({
          id: m.minorId,
          name: m.minorName,
          degreeId: m.degreeId,
          isUpb: m.isUpb,
        })),
        degreeTypes: db.reference.refDegreeTypes.map((d) => ({
          id: d.degreeTypeId,
          name: d.degreeTypeName,
        })),
        companies: uniq(db.employments.map((e) => e.companyName)).slice(0, 300),
        positions: uniq(db.employments.map((e) => e.position)).slice(0, 300),
        honors: uniq(db.educations.map((e) => e.honorDistinction)),
        countries: uniq(db.addresses.map((a) => a.country)),
        regions: uniq(db.addresses.map((a) => a.region)),
        chapterRoles: uniq(db.memberships.map((m) => m.highestPosition)).slice(0, 200),
      };
    },

    listAlumni: async (params = {}) => {
      const db = getMockDb();
      const limit = params.limit || 6;
      const page = Math.max(1, params.page || 1);
      const sortCol = params.sortCol || "created_at";
      const sortDir = params.sortDir || "DESC";

      const degreeMap = new Map(db.reference.acadDegrees.map((d) => [d.degreeId, d]));
      const majorMap = new Map(db.reference.acadMajors.map((m) => [m.majorId, m.majorName]));
      const minorMap = new Map(db.reference.acadMinors.map((m) => [m.minorId, m.minorName]));
      const addrMap = new Map(db.addresses.map((a) => [a.addressId, a]));

      const searchTokens = (params.search || "")
        .split(/[\s,]+/)
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length >= 3);

      const filtered = db.alumni.filter((a) => {
        if (searchTokens.length > 0) {
          const hay = [
            a.studentId,
            a.familyName,
            a.givenName,
            a.middleName || "",
            a.maidenName || "",
            a.emailAddress,
            a.mobileNumber || "",
          ]
            .join(" ")
            .toLowerCase();
          if (!searchTokens.every((tok) => hay.includes(tok))) return false;
        }
        if (params.sexIds?.length && (a.sexId === null || !params.sexIds.includes(a.sexId))) {
          return false;
        }
        if (
          params.genderIds?.length &&
          (a.genderId === null || !params.genderIds.includes(a.genderId))
        ) {
          return false;
        }
        if (
          params.pathIds?.length &&
          (a.academicPathId === null || !params.pathIds.includes(a.academicPathId))
        ) {
          return false;
        }
        if (
          params.titleIds?.length &&
          (a.titleId === null || !params.titleIds.includes(a.titleId))
        ) {
          return false;
        }
        if (params.createdAt && !a.createdAt.startsWith(params.createdAt)) {
          return false;
        }

        if (params.statusIds?.length) {
          const statuses = db.alumniStatuses
            .filter((s) => s.alumnusId === a.alumnusId)
            .map((s) => s.statusId);
          if (!statuses.some((id) => params.statusIds!.includes(id))) return false;
        }

        if (params.companies?.length || params.positions?.length) {
          const emps = db.employments.filter((e) => e.alumnusId === a.alumnusId);
          if (
            params.companies?.length &&
            !emps.some((e) => params.companies!.includes(e.companyName))
          ) {
            return false;
          }
          if (
            params.positions?.length &&
            !emps.some((e) => params.positions!.includes(e.position))
          ) {
            return false;
          }
        }

        if (params.chapterIds?.length || params.chapterRoles?.length) {
          const mems = db.memberships.filter((m) => m.alumnusId === a.alumnusId);
          if (
            params.chapterIds?.length &&
            !mems.some((m) => params.chapterIds!.includes(m.chapterId))
          ) {
            return false;
          }
          if (
            params.chapterRoles?.length &&
            !mems.some((m) => m.highestPosition && params.chapterRoles!.includes(m.highestPosition))
          ) {
            return false;
          }
        }

        if (
          params.educationTypes?.length ||
          params.universities?.length ||
          params.degrees?.length ||
          params.majors?.length ||
          params.minors?.length ||
          params.degreeTypes?.length ||
          params.honors?.length ||
          params.yearStarted ||
          params.yearGraduated
        ) {
          const edus = db.educations.filter((e) => e.alumnusId === a.alumnusId);
          if (
            params.educationTypes?.length &&
            !edus.some((e) => params.educationTypes!.includes(e.educationType))
          ) {
            return false;
          }
          if (
            params.universities?.length &&
            !edus.some((e) => e.universityId && params.universities!.includes(e.universityId))
          ) {
            return false;
          }
          if (
            params.degrees?.length &&
            !edus.some((e) => e.degreeId && params.degrees!.includes(e.degreeId))
          ) {
            return false;
          }
          if (
            params.majors?.length &&
            !edus.some((e) => e.majorId && params.majors!.includes(e.majorId))
          ) {
            return false;
          }
          if (
            params.minors?.length &&
            !edus.some((e) => e.minorId && params.minors!.includes(e.minorId))
          ) {
            return false;
          }
          if (
            params.degreeTypes?.length &&
            !edus.some((e) => {
              const deg = e.degreeId ? degreeMap.get(e.degreeId) : null;
              return deg?.degreeTypeId != null && params.degreeTypes!.includes(deg.degreeTypeId);
            })
          ) {
            return false;
          }
          if (
            params.honors?.length &&
            !edus.some((e) => e.honorDistinction && params.honors!.includes(e.honorDistinction))
          ) {
            return false;
          }
          if (params.yearStarted && !edus.some((e) => e.yearStarted === params.yearStarted)) {
            return false;
          }
          if (
            params.yearGraduated &&
            !edus.some((e) => e.yearGraduated === params.yearGraduated)
          ) {
            return false;
          }
        }

        if (params.countries?.length || params.regions?.length) {
          const addrs = db.alumniAddresses
            .filter((l) => l.alumnusId === a.alumnusId)
            .map((l) => addrMap.get(l.addressId))
            .filter((ad): ad is NonNullable<typeof ad> => Boolean(ad));
          if (params.countries?.length && !addrs.some((ad) => params.countries!.includes(ad.country))) {
            return false;
          }
          if (
            params.regions?.length &&
            !addrs.some((ad) => ad.region && params.regions!.includes(ad.region))
          ) {
            return false;
          }
        }

        return true;
      });

      const cards: AlumnusCard[] = filtered.map((a) => {
        const edus = db.educations
          .filter((e) => e.alumnusId === a.alumnusId)
          .sort((x, y) => (y.yearStarted ?? -1) - (x.yearStarted ?? -1));
        const latest = edus[0] || null;
        return {
          ...buildAlumnusBasic(db, a),
          latestDegreeName: latest?.degreeId ? degreeMap.get(latest.degreeId)?.degreeName || null : null,
          latestMajorName: latest?.majorId ? majorMap.get(latest.majorId) || null : null,
          latestMinorName: latest?.minorId ? minorMap.get(latest.minorId) || null : null,
          latestYearStarted: latest?.yearStarted ?? null,
          latestYearGraduated: latest?.yearGraduated ?? null,
          latestEducationType: latest?.educationType ?? null,
        };
      });

      const dir = sortDir === "ASC" ? 1 : -1;
      cards.sort((a, b) => {
        switch (sortCol) {
          case "student_id":
            return a.studentId.localeCompare(b.studentId) * dir;
          case "family_name":
            return a.familyName.localeCompare(b.familyName) * dir;
          case "given_name":
            return a.givenName.localeCompare(b.givenName) * dir;
          case "year_started":
            return ((a.latestYearStarted ?? 0) - (b.latestYearStarted ?? 0)) * dir;
          case "year_graduated":
            return ((a.latestYearGraduated ?? 0) - (b.latestYearGraduated ?? 0)) * dir;
          case "created_at":
          default:
            return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
        }
      });

      const total = cards.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      return {
        items: cards.slice(start, start + limit),
        total,
        page: safePage,
        limit,
        totalPages,
      };
    },

    getAlumnusProfile: async (alumnusId): Promise<AlumnusFullProfile | null> => {
      const db = getMockDb();
      const alum = db.alumni.find((a) => a.alumnusId === alumnusId);
      if (!alum) return null;

      const addrMap = new Map(db.addresses.map((a) => [a.addressId, a]));
      const addresses: AlumnusAddressRecord[] = db.alumniAddresses
        .filter((l) => l.alumnusId === alumnusId)
        .map((l) => {
          const ad = addrMap.get(l.addressId);
          return ad
            ? {
                addressType: l.addressType,
                addressId: ad.addressId,
                country: ad.country,
                region: ad.region,
                province: ad.province,
                city: ad.city,
                barangay: ad.barangay,
                streetAddress: ad.streetAddress,
              }
            : null;
        })
        .filter((x): x is AlumnusAddressRecord => Boolean(x));

      const statuses = db.alumniStatuses
        .filter((s) => s.alumnusId === alumnusId)
        .map((s) => ({
          statusId: s.statusId,
          statusName:
            db.reference.refEmploymentStatuses.find((r) => r.statusId === s.statusId)?.statusName ||
            "Unknown",
        }));

      const education: AlumnusEducationRecord[] = db.educations
        .filter((e) => e.alumnusId === alumnusId)
        .sort((a, b) => (b.yearStarted ?? 0) - (a.yearStarted ?? 0))
        .map((e) => ({
          ...e,
          universityName:
            e.universityId != null
              ? db.reference.acadUniversities.find((u) => u.universityId === e.universityId)
                  ?.universityName || null
              : null,
          collegeName:
            e.collegeId != null
              ? db.reference.acadColleges.find((c) => c.collegeId === e.collegeId)?.collegeName ||
                null
              : null,
          degreeName:
            e.degreeId != null
              ? db.reference.acadDegrees.find((d) => d.degreeId === e.degreeId)?.degreeName || null
              : null,
          majorName:
            e.majorId != null
              ? db.reference.acadMajors.find((m) => m.majorId === e.majorId)?.majorName || null
              : null,
          minorName:
            e.minorId != null
              ? db.reference.acadMinors.find((m) => m.minorId === e.minorId)?.minorName || null
              : null,
        }));

      const memberships: AlumnusMembershipRecord[] = db.memberships
        .filter((m) => m.alumnusId === alumnusId)
        .map((m) => ({
          ...m,
          chapterName:
            db.reference.refChapters.find((c) => c.chapterId === m.chapterId)?.chapterName ||
            "Unknown",
        }));

      const employments: AlumnusEmploymentRecord[] = db.employments
        .filter((e) => e.alumnusId === alumnusId)
        .map((e) => {
          const ad = e.addressId ? addrMap.get(e.addressId) : null;
          return {
            ...e,
            country: ad?.country || null,
            region: ad?.region || null,
            province: ad?.province || null,
            city: ad?.city || null,
            barangay: ad?.barangay || null,
            streetAddress: ad?.streetAddress || null,
          };
        });

      return {
        basic: buildAlumnusBasic(db, alum),
        addresses,
        statuses,
        education,
        memberships,
        employments,
      };
    },

    createAlumnus: async (input) => {
      const db = getMockDb();
      const sid = input.studentId.trim();
      const email = input.emailAddress.trim();
      if (db.alumni.some((a) => a.studentId.toLowerCase() === sid.toLowerCase())) {
        throw new ApiError(`Student ID "${sid}" already exists.`, 409);
      }
      if (db.alumni.some((a) => a.emailAddress.toLowerCase() === email.toLowerCase())) {
        throw new ApiError(`Email "${email}" already exists.`, 409);
      }
      const alumnusId = nextId(db.alumni as unknown as Array<Record<string, unknown>>, "alumnusId");
      const raw: RawAlumnus = {
        alumnusId,
        studentId: sid,
        familyName: input.familyName.trim(),
        givenName: input.givenName.trim(),
        middleName: cleanOptionalText(input.middleName),
        maidenName: cleanOptionalText(input.maidenName),
        sexId: input.sexId,
        genderId: input.genderId,
        titleId: upsertTitle(db, input.titleName),
        academicPathId: input.academicPathId,
        countryCode: input.countryCode,
        mobileNumber: input.mobileNumber.trim(),
        emailAddress: email,
        socialMediaLink: normalizeUrl(input.socialMediaLink),
        createdAt: new Date().toISOString(),
      };
      db.alumni.unshift(raw);
      persistMockDb();
      return buildAlumnusBasic(db, raw);
    },

    updateAlumnus: async (alumnusId, input) => {
      const db = getMockDb();
      const alum = db.alumni.find((a) => a.alumnusId === alumnusId);
      if (!alum) throw new ApiError("Alumnus not found.", 404);
      const sid = input.studentId.trim();
      const email = input.emailAddress.trim();
      if (
        db.alumni.some(
          (a) => a.alumnusId !== alumnusId && a.studentId.toLowerCase() === sid.toLowerCase()
        )
      ) {
        throw new ApiError(`Student ID "${sid}" already exists.`, 409);
      }
      if (
        db.alumni.some(
          (a) => a.alumnusId !== alumnusId && a.emailAddress.toLowerCase() === email.toLowerCase()
        )
      ) {
        throw new ApiError(`Email "${email}" already exists.`, 409);
      }
      alum.studentId = sid;
      alum.givenName = input.givenName.trim();
      alum.middleName = cleanOptionalText(input.middleName);
      alum.familyName = input.familyName.trim();
      alum.maidenName = cleanOptionalText(input.maidenName);
      alum.titleId = upsertTitle(db, input.titleName);
      alum.sexId = input.sexId;
      alum.genderId = input.genderId;
      alum.academicPathId = input.academicPathId;
      alum.emailAddress = email;
      alum.countryCode = input.countryCode;
      alum.mobileNumber = input.mobileNumber.trim();
      alum.socialMediaLink = normalizeUrl(input.socialMediaLink);
      persistMockDb();
      return buildAlumnusBasic(db, alum);
    },

    deleteAlumnus: async (alumnusId, password) => {
      assertAdminPassword(password);
      const db = getMockDb();
      db.alumniAddresses = db.alumniAddresses.filter((l) => l.alumnusId !== alumnusId);
      db.alumniStatuses = db.alumniStatuses.filter((s) => s.alumnusId !== alumnusId);
      db.memberships = db.memberships.filter((m) => m.alumnusId !== alumnusId);
      db.educations = db.educations.filter((e) => e.alumnusId !== alumnusId);
      db.employments = db.employments.filter((e) => e.alumnusId !== alumnusId);
      db.alumni = db.alumni.filter((a) => a.alumnusId !== alumnusId);
      persistMockDb();
    },

    addAddress: async (alumnusId, payload) => {
      const db = getMockDb();
      if (payload.addressType === "Employment" && !isAlumnusEmployed(db, alumnusId)) {
        throw new ApiError(
          "An Employment address requires the alumnus to have Employed or Self-Employed status.",
          400
        );
      }
      if (
        db.alumniAddresses.some(
          (l) => l.alumnusId === alumnusId && l.addressType === payload.addressType
        )
      ) {
        throw new ApiError(`This alumnus already has a ${payload.addressType} address.`, 409);
      }
      const addressId = nextId(
        db.addresses as unknown as Array<Record<string, unknown>>,
        "addressId"
      );
      const rec = {
        addressId,
        country: payload.country,
        region: cleanOptionalText(payload.region),
        province: cleanOptionalText(payload.province),
        city: cleanOptionalText(payload.city),
        barangay: cleanOptionalText(payload.barangay),
        streetAddress: cleanOptionalText(payload.streetAddress),
      };
      db.addresses.push(rec);
      db.alumniAddresses.push({ alumnusId, addressId, addressType: payload.addressType });
      persistMockDb();
      return { addressType: payload.addressType, ...rec };
    },

    updateAddress: async (alumnusId, addressId, payload) => {
      const db = getMockDb();
      const link = db.alumniAddresses.find(
        (l) => l.alumnusId === alumnusId && l.addressId === addressId
      );
      const addr = db.addresses.find((a) => a.addressId === addressId);
      if (!link || !addr) throw new ApiError("Address record not found.", 404);
      if (link.addressType === "Employment" && payload.addressType !== "Employment") {
        throw new ApiError("Employment address type cannot be changed to Present/Permanent.", 400);
      }
      link.addressType = payload.addressType;
      addr.country = payload.country;
      addr.region = cleanOptionalText(payload.region);
      addr.province = cleanOptionalText(payload.province);
      addr.city = cleanOptionalText(payload.city);
      addr.barangay = cleanOptionalText(payload.barangay);
      addr.streetAddress = cleanOptionalText(payload.streetAddress);
      persistMockDb();
      return { addressType: link.addressType, ...addr };
    },

    deleteAddress: async (alumnusId, addressId, password) => {
      assertAdminPassword(password);
      const db = getMockDb();
      db.alumniAddresses = db.alumniAddresses.filter(
        (l) => !(l.alumnusId === alumnusId && l.addressId === addressId)
      );
      persistMockDb();
    },

    addStatus: async (alumnusId, statusId) => {
      const db = getMockDb();
      if (db.alumniStatuses.some((s) => s.alumnusId === alumnusId && s.statusId === statusId)) {
        throw new ApiError("This employment status is already assigned.", 409);
      }
      const targetName =
        db.reference.refEmploymentStatuses.find((s) => s.statusId === statusId)?.statusName || "";
      if (CORE_EMPLOYMENT_STATUS_NAMES.has(targetName)) {
        const existingNames = db.alumniStatuses
          .filter((s) => s.alumnusId === alumnusId)
          .map(
            (s) =>
              db.reference.refEmploymentStatuses.find((r) => r.statusId === s.statusId)
                ?.statusName || ""
          );
        const conflict = existingNames.find((n) => CORE_EMPLOYMENT_STATUS_NAMES.has(n));
        if (conflict) {
          throw new ApiError(
            `Status "${targetName}" conflicts with existing status "${conflict}". Remove or update it first.`,
            409
          );
        }
      }
      db.alumniStatuses.push({ alumnusId, statusId });
      persistMockDb();
    },

    updateStatus: async (alumnusId, oldStatusId, newStatusId) => {
      const db = getMockDb();
      const idx = db.alumniStatuses.findIndex(
        (s) => s.alumnusId === alumnusId && s.statusId === oldStatusId
      );
      if (idx === -1) throw new ApiError("Status record not found.", 404);
      const targetName =
        db.reference.refEmploymentStatuses.find((s) => s.statusId === newStatusId)?.statusName ||
        "";
      if (CORE_EMPLOYMENT_STATUS_NAMES.has(targetName)) {
        const conflict = db.alumniStatuses
          .filter((s) => s.alumnusId === alumnusId && s.statusId !== oldStatusId)
          .map(
            (s) =>
              db.reference.refEmploymentStatuses.find((r) => r.statusId === s.statusId)
                ?.statusName || ""
          )
          .find((n) => CORE_EMPLOYMENT_STATUS_NAMES.has(n));
        if (conflict) {
          throw new ApiError(`Status "${targetName}" conflicts with "${conflict}".`, 409);
        }
      }
      db.alumniStatuses[idx].statusId = newStatusId;
      persistMockDb();
    },

    deleteStatus: async (alumnusId, statusId, password) => {
      assertAdminPassword(password);
      const db = getMockDb();
      db.alumniStatuses = db.alumniStatuses.filter(
        (s) => !(s.alumnusId === alumnusId && s.statusId === statusId)
      );
      persistMockDb();
    },

    addEducation: async (alumnusId, payload) => {
      const db = getMockDb();
      const isUpb = payload.educationType === "UP_Primary" || payload.educationType === "Shiftee";
      const universityId = isUpb ? 1 : upsertUniversity(db, payload.universityName.trim());
      const collegeId = cleanOptionalText(payload.collegeName)
        ? upsertCollege(db, payload.collegeName!.trim(), isUpb)
        : null;
      const degreeId = upsertDegree(db, payload.degreeName.trim(), { collegeId, isUpb });
      const majorId = cleanOptionalText(payload.majorName)
        ? upsertMajor(db, payload.majorName!.trim(), degreeId, isUpb)
        : null;
      const minorId = cleanOptionalText(payload.minorName)
        ? upsertMinor(db, payload.minorName!.trim(), degreeId, isUpb)
        : null;

      const existing = db.educations.find(
        (e) => e.alumnusId === alumnusId && e.educationType === payload.educationType
      );
      let eduId: number;
      if (existing) {
        existing.universityId = universityId;
        existing.collegeId = collegeId;
        existing.degreeId = degreeId;
        existing.majorId = majorId;
        existing.minorId = minorId;
        existing.yearStarted = payload.yearStarted;
        existing.yearGraduated = payload.yearGraduated ?? null;
        existing.honorDistinction = cleanOptionalText(payload.honorDistinction);
        eduId = existing.educationId;
      } else {
        eduId = nextId(db.educations as unknown as Array<Record<string, unknown>>, "educationId");
        db.educations.push({
          educationId: eduId,
          alumnusId,
          educationType: payload.educationType,
          universityId,
          collegeId,
          degreeId,
          majorId,
          minorId,
          yearStarted: payload.yearStarted,
          yearGraduated: payload.yearGraduated ?? null,
          honorDistinction: cleanOptionalText(payload.honorDistinction),
        });
      }
      syncAlumnusAcademicPath(db, alumnusId);
      persistMockDb();
      return {
        educationId: eduId,
        educationType: payload.educationType,
        universityId,
        collegeId,
        degreeId,
        majorId,
        minorId,
        universityName:
          db.reference.acadUniversities.find((u) => u.universityId === universityId)
            ?.universityName || payload.universityName,
        collegeName: cleanOptionalText(payload.collegeName),
        degreeName: payload.degreeName.trim(),
        majorName: cleanOptionalText(payload.majorName),
        minorName: cleanOptionalText(payload.minorName),
        yearStarted: payload.yearStarted,
        yearGraduated: payload.yearGraduated ?? null,
        honorDistinction: cleanOptionalText(payload.honorDistinction),
      };
    },

    updateEducation: async (alumnusId, educationId, payload) => {
      const db = getMockDb();
      const edu = db.educations.find(
        (e) => e.alumnusId === alumnusId && e.educationId === educationId
      );
      if (!edu) throw new ApiError("Education record not found.", 404);
      const isUpb = payload.educationType === "UP_Primary" || payload.educationType === "Shiftee";
      edu.educationType = payload.educationType;
      edu.universityId = isUpb ? 1 : upsertUniversity(db, payload.universityName.trim());
      edu.collegeId = cleanOptionalText(payload.collegeName)
        ? upsertCollege(db, payload.collegeName!.trim(), isUpb)
        : null;
      edu.degreeId = upsertDegree(db, payload.degreeName.trim(), {
        collegeId: edu.collegeId,
        isUpb,
      });
      edu.majorId = cleanOptionalText(payload.majorName)
        ? upsertMajor(db, payload.majorName!.trim(), edu.degreeId, isUpb)
        : null;
      edu.minorId = cleanOptionalText(payload.minorName)
        ? upsertMinor(db, payload.minorName!.trim(), edu.degreeId, isUpb)
        : null;
      edu.yearStarted = payload.yearStarted;
      edu.yearGraduated = payload.yearGraduated ?? null;
      edu.honorDistinction = cleanOptionalText(payload.honorDistinction);
      syncAlumnusAcademicPath(db, alumnusId);
      persistMockDb();
      return {
        ...edu,
        universityName: payload.universityName.trim(),
        collegeName: cleanOptionalText(payload.collegeName),
        degreeName: payload.degreeName.trim(),
        majorName: cleanOptionalText(payload.majorName),
        minorName: cleanOptionalText(payload.minorName),
      };
    },

    deleteEducation: async (alumnusId, educationId, password) => {
      assertAdminPassword(password);
      const db = getMockDb();
      db.educations = db.educations.filter(
        (e) => !(e.alumnusId === alumnusId && e.educationId === educationId)
      );
      syncAlumnusAcademicPath(db, alumnusId);
      persistMockDb();
    },

    addEmployment: async (alumnusId, payload) => {
      const db = getMockDb();
      if (!isAlumnusEmployed(db, alumnusId)) {
        throw new ApiError(
          "Alumnus must have Employed or Self-Employed status before adding employment history.",
          400
        );
      }
      const addressId = nextId(
        db.addresses as unknown as Array<Record<string, unknown>>,
        "addressId"
      );
      db.addresses.push({
        addressId,
        country: payload.country,
        region: cleanOptionalText(payload.region),
        province: cleanOptionalText(payload.province),
        city: cleanOptionalText(payload.city),
        barangay: cleanOptionalText(payload.barangay),
        streetAddress: cleanOptionalText(payload.streetAddress),
      });
      db.alumniAddresses = db.alumniAddresses.filter(
        (l) => !(l.alumnusId === alumnusId && l.addressType === "Employment")
      );
      db.alumniAddresses.push({ alumnusId, addressId, addressType: "Employment" });

      const employmentId = nextId(
        db.employments as unknown as Array<Record<string, unknown>>,
        "employmentId"
      );
      const rec = {
        employmentId,
        alumnusId,
        addressId,
        companyName: payload.companyName.trim(),
        position: payload.position.trim(),
        yearStarted: payload.yearStarted,
        companyEmail: cleanOptionalText(payload.companyEmail),
        companyMobile: cleanOptionalText(payload.companyMobile),
        businessWebsite: normalizeUrl(payload.businessWebsite),
      };
      db.employments.push(rec);
      persistMockDb();
      return {
        ...rec,
        country: payload.country,
        region: cleanOptionalText(payload.region),
        province: cleanOptionalText(payload.province),
        city: cleanOptionalText(payload.city),
        barangay: cleanOptionalText(payload.barangay),
        streetAddress: cleanOptionalText(payload.streetAddress),
      };
    },

    updateEmployment: async (alumnusId, employmentId, payload) => {
      const db = getMockDb();
      const emp = db.employments.find(
        (e) => e.alumnusId === alumnusId && e.employmentId === employmentId
      );
      if (!emp) throw new ApiError("Employment record not found.", 404);
      emp.companyName = payload.companyName.trim();
      emp.position = payload.position.trim();
      emp.yearStarted = payload.yearStarted;
      emp.companyEmail = cleanOptionalText(payload.companyEmail);
      emp.companyMobile = cleanOptionalText(payload.companyMobile);
      emp.businessWebsite = normalizeUrl(payload.businessWebsite);

      if (emp.addressId) {
        const addr = db.addresses.find((a) => a.addressId === emp.addressId);
        if (addr) {
          addr.country = payload.country;
          addr.region = cleanOptionalText(payload.region);
          addr.province = cleanOptionalText(payload.province);
          addr.city = cleanOptionalText(payload.city);
          addr.barangay = cleanOptionalText(payload.barangay);
          addr.streetAddress = cleanOptionalText(payload.streetAddress);
        }
      }
      persistMockDb();
      return {
        ...emp,
        country: payload.country,
        region: cleanOptionalText(payload.region),
        province: cleanOptionalText(payload.province),
        city: cleanOptionalText(payload.city),
        barangay: cleanOptionalText(payload.barangay),
        streetAddress: cleanOptionalText(payload.streetAddress),
      };
    },

    deleteEmployment: async (alumnusId, employmentId, password) => {
      assertAdminPassword(password);
      const db = getMockDb();
      const emp = db.employments.find(
        (e) => e.alumnusId === alumnusId && e.employmentId === employmentId
      );
      db.employments = db.employments.filter(
        (e) => !(e.alumnusId === alumnusId && e.employmentId === employmentId)
      );
      if (emp?.addressId) {
        db.alumniAddresses = db.alumniAddresses.filter(
          (l) => !(l.alumnusId === alumnusId && l.addressType === "Employment")
        );
      }
      persistMockDb();
    },

    addMembership: async (alumnusId, payload) => {
      const db = getMockDb();
      const chapterId = upsertChapter(db, payload.chapterName.trim());
      if (db.memberships.some((m) => m.alumnusId === alumnusId && m.chapterId === chapterId)) {
        throw new ApiError("Alumnus is already a member of this chapter.", 409);
      }
      const membershipId = nextId(
        db.memberships as unknown as Array<Record<string, unknown>>,
        "membershipId"
      );
      const rec = {
        membershipId,
        alumnusId,
        chapterId,
        highestPosition: cleanOptionalText(payload.highestPosition),
        yearStarted: payload.yearStarted,
        yearEnded: payload.yearEnded ?? null,
      };
      db.memberships.push(rec);
      persistMockDb();
      return {
        ...rec,
        chapterName:
          db.reference.refChapters.find((c) => c.chapterId === chapterId)?.chapterName ||
          payload.chapterName.trim(),
      };
    },

    updateMembership: async (alumnusId, membershipId, payload) => {
      const db = getMockDb();
      const mem = db.memberships.find(
        (m) => m.alumnusId === alumnusId && m.membershipId === membershipId
      );
      if (!mem) throw new ApiError("Membership record not found.", 404);
      mem.chapterId = upsertChapter(db, payload.chapterName.trim());
      mem.highestPosition = cleanOptionalText(payload.highestPosition);
      mem.yearStarted = payload.yearStarted;
      mem.yearEnded = payload.yearEnded ?? null;
      persistMockDb();
      return {
        ...mem,
        chapterName: payload.chapterName.trim(),
      };
    },

    deleteMembership: async (alumnusId, membershipId, password) => {
      assertAdminPassword(password);
      const db = getMockDb();
      db.memberships = db.memberships.filter(
        (m) => !(m.alumnusId === alumnusId && m.membershipId === membershipId)
      );
      persistMockDb();
    },

    importSpreadsheets: async (files): Promise<ImportSummary> => {
      const db = getMockDb();
      let insertedCount = 0;
      let updatedCount = 0;
      let duplicateCount = 0;
      let errorCount = 0;
      const errors: string[] = [];

      for (const file of files) {
        if (file.name.toLowerCase().endsWith(".csv")) {
          const text = await file.text();
          const lines = text.split(/\r?\n/).filter((l) => l.trim());
          if (lines.length < 2) continue;
          const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, "").toLowerCase());
          const col = (...names: string[]) => headers.findIndex((h) => names.includes(h));
          const iSid = col("student_id", "student id");
          const iGiven = col("first_name", "given_name", "given name");
          const iFamily = col("last_name", "family_name", "family name");
          const iEmail = col("email", "email_address");
          const iMobile = col("mobile", "mobile_number");

          for (let i = 1; i < lines.length; i++) {
            const cells = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
            const sid = iSid >= 0 ? cells[iSid] : "";
            const given = iGiven >= 0 ? cells[iGiven] : "";
            const family = iFamily >= 0 ? cells[iFamily] : "";
            const email = iEmail >= 0 ? cells[iEmail] : "";
            if (!sid || !given || !family || !email) {
              errorCount++;
              errors.push(`${file.name} row ${i + 1}: Missing required fields.`);
              continue;
            }
            const existing = db.alumni.find((a) => a.studentId === sid);
            if (existing) {
              existing.givenName = given;
              existing.familyName = family;
              existing.emailAddress = email;
              if (iMobile >= 0 && cells[iMobile]) existing.mobileNumber = cells[iMobile];
              updatedCount++;
            } else {
              db.alumni.unshift({
                alumnusId: nextId(
                  db.alumni as unknown as Array<Record<string, unknown>>,
                  "alumnusId"
                ),
                studentId: sid,
                givenName: given,
                middleName: null,
                familyName: family,
                maidenName: null,
                sexId: 1,
                genderId: 1,
                titleId: null,
                academicPathId: 1,
                countryCode: "+63",
                mobileNumber: iMobile >= 0 ? cells[iMobile] || null : null,
                emailAddress: email,
                socialMediaLink: null,
                createdAt: new Date().toISOString(),
              });
              insertedCount++;
            }
          }
        } else {
          // Non-CSV (.xlsx/.xls) handled by Apache POI once Spring Boot is connected
          duplicateCount += 0;
          errors.push(
            `${file.name}: Binary Excel parsing runs on Spring Boot (CSV files import directly in mock mode).`
          );
        }
      }

      persistMockDb();
      return { insertedCount, updatedCount, duplicateCount, errorCount, errors };
    },

    listSystemData: async (table: SystemDataTable, sort = "id_desc"): Promise<SystemDataRecord[]> => {
      const db = getMockDb();
      let rows: SystemDataRecord[] = [];
      switch (table) {
        case "ref_titles":
          rows = db.reference.refTitles.map((r) => ({ id: r.titleId, name: r.titleName }));
          break;
        case "ref_chapters":
          rows = db.reference.refChapters.map((r) => ({ id: r.chapterId, name: r.chapterName }));
          break;
        case "acad_universities":
          rows = db.reference.acadUniversities.map((r) => ({
            id: r.universityId,
            name: r.universityName,
          }));
          break;
        case "acad_colleges":
          rows = db.reference.acadColleges.map((r) => ({ id: r.collegeId, name: r.collegeName }));
          break;
        case "acad_degrees":
          rows = db.reference.acadDegrees.map((r) => ({
            id: r.degreeId,
            name: r.degreeName,
            parentId: r.collegeId,
            parentName:
              db.reference.acadColleges.find((c) => c.collegeId === r.collegeId)?.collegeName ||
              null,
          }));
          break;
        case "acad_majors":
          rows = db.reference.acadMajors.map((r) => ({
            id: r.majorId,
            name: r.majorName,
            parentId: r.degreeId,
            parentName:
              db.reference.acadDegrees.find((d) => d.degreeId === r.degreeId)?.degreeName || null,
          }));
          break;
        case "acad_minors":
          rows = db.reference.acadMinors.map((r) => ({
            id: r.minorId,
            name: r.minorName,
            parentId: r.degreeId,
            parentName:
              db.reference.acadDegrees.find((d) => d.degreeId === r.degreeId)?.degreeName || null,
          }));
          break;
      }

      rows.sort((a, b) => {
        if (sort === "id_asc") return a.id - b.id;
        if (sort === "name_asc") return a.name.localeCompare(b.name);
        if (sort === "name_desc") return b.name.localeCompare(a.name);
        return b.id - a.id;
      });
      return rows;
    },

    getSystemParentOptions: async (parentTable) => {
      const db = getMockDb();
      if (parentTable === "acad_colleges") {
        return db.reference.acadColleges
          .map((c) => ({ id: c.collegeId, name: c.collegeName }))
          .sort((a, b) => a.name.localeCompare(b.name));
      }
      return db.reference.acadDegrees
        .map((d) => ({ id: d.degreeId, name: d.degreeName }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },

    createSystemRecord: async (table, { name, parentId }) => {
      const db = getMockDb();
      const trimmed = name.trim();
      if (!trimmed) throw new ApiError("Record name is required.", 400);
      const current = await mockApi.database.listSystemData(table);
      if (current.some((r) => r.name.toLowerCase() === trimmed.toLowerCase())) {
        throw new ApiError(`A record named "${trimmed}" already exists.`, 409);
      }

      let id = 0;
      switch (table) {
        case "ref_titles":
          id = nextId(db.reference.refTitles, "titleId");
          db.reference.refTitles.push({ titleId: id, titleName: trimmed });
          break;
        case "ref_chapters":
          id = nextId(db.reference.refChapters, "chapterId");
          db.reference.refChapters.push({ chapterId: id, chapterName: trimmed });
          break;
        case "acad_universities":
          id = nextId(db.reference.acadUniversities, "universityId");
          db.reference.acadUniversities.push({ universityId: id, universityName: trimmed });
          break;
        case "acad_colleges":
          id = nextId(db.reference.acadColleges, "collegeId");
          db.reference.acadColleges.push({ collegeId: id, isUpb: true, collegeName: trimmed });
          break;
        case "acad_degrees":
          id = nextId(db.reference.acadDegrees, "degreeId");
          db.reference.acadDegrees.push({
            degreeId: id,
            degreeTypeId: 3,
            collegeId: parentId ?? null,
            isUpb: Boolean(parentId),
            degreeName: trimmed,
          });
          break;
        case "acad_majors":
          id = nextId(db.reference.acadMajors, "majorId");
          db.reference.acadMajors.push({
            majorId: id,
            degreeId: parentId ?? null,
            isUpb: true,
            majorName: trimmed,
          });
          break;
        case "acad_minors":
          id = nextId(db.reference.acadMinors, "minorId");
          db.reference.acadMinors.push({
            minorId: id,
            degreeId: parentId ?? null,
            isUpb: true,
            minorName: trimmed,
          });
          break;
      }
      persistMockDb();
      return { id, name: trimmed, parentId: parentId ?? null };
    },

    updateSystemRecord: async (table, id, { name, parentId }) => {
      const db = getMockDb();
      const trimmed = name.trim();
      if (!trimmed) throw new ApiError("Record name is required.", 400);
      const current = await mockApi.database.listSystemData(table);
      if (current.some((r) => r.id !== id && r.name.toLowerCase() === trimmed.toLowerCase())) {
        throw new ApiError(`A record named "${trimmed}" already exists.`, 409);
      }

      switch (table) {
        case "ref_titles": {
          const item = db.reference.refTitles.find((r) => r.titleId === id);
          if (item) item.titleName = trimmed;
          break;
        }
        case "ref_chapters": {
          const item = db.reference.refChapters.find((r) => r.chapterId === id);
          if (item) item.chapterName = trimmed;
          break;
        }
        case "acad_universities": {
          const item = db.reference.acadUniversities.find((r) => r.universityId === id);
          if (item) item.universityName = trimmed;
          break;
        }
        case "acad_colleges": {
          const item = db.reference.acadColleges.find((r) => r.collegeId === id);
          if (item) item.collegeName = trimmed;
          break;
        }
        case "acad_degrees": {
          const item = db.reference.acadDegrees.find((r) => r.degreeId === id);
          if (item) {
            item.degreeName = trimmed;
            item.collegeId = parentId ?? null;
          }
          break;
        }
        case "acad_majors": {
          const item = db.reference.acadMajors.find((r) => r.majorId === id);
          if (item) {
            item.majorName = trimmed;
            item.degreeId = parentId ?? null;
          }
          break;
        }
        case "acad_minors": {
          const item = db.reference.acadMinors.find((r) => r.minorId === id);
          if (item) {
            item.minorName = trimmed;
            item.degreeId = parentId ?? null;
          }
          break;
        }
      }
      persistMockDb();
      return { id, name: trimmed, parentId: parentId ?? null };
    },

    deleteSystemRecord: async (table, id, password) => {
      assertAdminPassword(password);
      const db = getMockDb();
      const inUseError = () => {
        throw new ApiError("Cannot delete this record because it is in use.", 409);
      };

      switch (table) {
        case "ref_titles":
          if (db.alumni.some((a) => a.titleId === id)) inUseError();
          db.reference.refTitles = db.reference.refTitles.filter((r) => r.titleId !== id);
          break;
        case "ref_chapters":
          if (db.memberships.some((m) => m.chapterId === id)) inUseError();
          db.reference.refChapters = db.reference.refChapters.filter((r) => r.chapterId !== id);
          break;
        case "acad_universities":
          if (db.educations.some((e) => e.universityId === id)) inUseError();
          db.reference.acadUniversities = db.reference.acadUniversities.filter(
            (r) => r.universityId !== id
          );
          break;
        case "acad_colleges":
          if (
            db.educations.some((e) => e.collegeId === id) ||
            db.reference.acadDegrees.some((d) => d.collegeId === id)
          ) {
            inUseError();
          }
          db.reference.acadColleges = db.reference.acadColleges.filter((r) => r.collegeId !== id);
          break;
        case "acad_degrees":
          if (db.educations.some((e) => e.degreeId === id)) inUseError();
          db.reference.acadDegrees = db.reference.acadDegrees.filter((r) => r.degreeId !== id);
          break;
        case "acad_majors":
          if (db.educations.some((e) => e.majorId === id)) inUseError();
          db.reference.acadMajors = db.reference.acadMajors.filter((r) => r.majorId !== id);
          break;
        case "acad_minors":
          if (db.educations.some((e) => e.minorId === id)) inUseError();
          db.reference.acadMinors = db.reference.acadMinors.filter((r) => r.minorId !== id);
          break;
      }
      persistMockDb();
    },
  },
};
