# ATS-Revamped REST API Contract

Base path: `/api/v1`  
Authentication: Cookie-based session (`JSESSIONID` or HttpOnly JWT cookie) with `credentials: 'include'`. All `/api/v1/admin/**` and destructive endpoints require `ROLE_ADMIN`.

Standard Error Payload:
```json
{
  "status": "error",
  "message": "Human-readable error description",
  "errors": { "field": "Optional field error" }
}
```

---

## 1. Authentication (`/api/v1/auth`)

| Method | Path | Auth | Request | Response (`200`) |
|---|---|---|---|---|
| `POST` | `/auth/login` | Public | `{ "email": string, "password": string, "rememberMe": boolean }` | `{ "user": { "id": number, "email": string, "role": "admin" } }` (sets HttpOnly cookie) |
| `POST` | `/auth/logout` | Admin | — | `{ "status": "success" }` (clears session & `remember_me` token) |
| `GET` | `/auth/me` | Session | — | `{ "user": { "id": number, "email": string, "role": "admin" } }` or `401` |
| `POST` | `/auth/verify-password` | Admin | `{ "password": string }` | `{ "valid": boolean }` |

---

## 2. Analytics & Geographic Map (`/api/v1/analytics`)

Common query parameters accepted by KPI, chart, and map endpoints (multi-value params repeat or comma-separate):
- `years` (`number[]`, omit or `all` for all graduation years)
- `sex`, `gender`, `academicPath`, `employmentStatus`, `latinHonors`, `college`, `degree`, `major`, `minor`, `country` (`string[]`)
- `alumniChapter` (`"Yes" | "No"`)
- `addressType` (`"Present" | "Employment"`, default `"Present"`)

| Method | Path | Auth | Query / Body | Response (`200`) |
|---|---|---|---|---|
| `GET` | `/analytics/options` | Public | — | `{ years: number[], sex: string[], gender: string[], academicPath: string[], employmentStatus: string[], latinHonors: string[], colleges: string[], degrees: string[], majors: string[], minors: string[], countries: string[] }` |
| `GET` | `/analytics/kpi` | Public | Common filters | `{ totalGraduates: number, avgYearsToGraduate: number, employmentRate: number, dropoutRate: number }` |
| `GET` | `/analytics/annual-graduates` | Public | Common filters (ignores `years`) | `Array<{ yearGraduated: number, count: number }>` |
| `GET` | `/analytics/colleges` | Public | Common filters | `Array<{ collegeName: string, count: number }>` |
| `GET` | `/analytics/degrees` | Public | Common filters + `sort=count_desc\|name_asc` | `Array<{ degreeName: string, count: number }>` |
| `GET` | `/analytics/degree-types` | Public | Common filters | `Array<{ degreeTypeName: string, count: number }>` |
| `GET` | `/analytics/latin-honors` | Public | Common filters | `Array<{ latinHonor: string, count: number }>` |
| `GET` | `/analytics/employment-status` | Public | Common filters | `Array<{ employmentStatus: string, count: number }>` |
| `GET` | `/analytics/map` | Public | Common filters + `viewLevel=world\|national\|regional` | `Array<{ locationName: string, alumniCount: number }>` |
| `GET` | `/analytics/map/alumni` | **Admin** | Common filters + `locationName`, `viewLevel`, `addressType` | `Array<{ alumnusId: number, fullName: string, emailAddress: string, contactNumber: string }>` |
| `POST` | `/analytics/export` | **Admin** | JSON `{ format: "pdf"\|"xlsx"\|"xls", years: number[], filters, kpiData, charts: Record<string, string>, clientTimezone: string }` | Binary stream (`application/pdf`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, or `application/vnd.ms-excel`) with `Content-Disposition: attachment` |

---

## 3. News & Featured Alumni (`/api/v1/news`, `/api/v1/featured-alumni`)

| Method | Path | Auth | Request | Response (`200`) |
|---|---|---|---|---|
| `GET` | `/news` | Public | `?q=&sort=newest\|oldest&page=1&limit=6` | `{ items: NewsArticle[], total: number, page: number, limit: number, totalPages: number }` |
| `GET` | `/news/{id}` | Public | — | `NewsArticle` (`id, title, contentSummary, content, imageUrl, image2, image3, createdAt`) |
| `POST` | `/news` | **Admin** | `multipart/form-data`: `title, createdAt, contentSummary, content, image?, image2?, image3?` | `NewsArticle` (`201`) |
| `PUT` | `/news/{id}` | **Admin** | `multipart/form-data`: same fields | `NewsArticle` |
| `DELETE` | `/news/{id}` | **Admin** | JSON `{ "password": string }` | `{ "status": "success", "message": string }` |
| `DELETE` | `/news/{id}/images/{slot}` | **Admin** | `slot ∈ image_url\|image_2\|image_3` | `{ "status": "success" }` |
| `GET` | `/featured-alumni` | Public | `?q=&sort=newest\|oldest\|name_asc\|name_desc&page=1&limit=5` | `{ items: FeaturedAlumnus[], total: number, page: number, limit: number, totalPages: number }` |
| `GET` | `/featured-alumni/{id}` | Public | — | `FeaturedAlumnus` (`id, alumniName, batchYear, degreeName, shortStory, imageUrl, createdAt`) |
| `POST` | `/featured-alumni` | **Admin** | `multipart/form-data`: `alumniName, degreeName?, shortStory, image?` | `FeaturedAlumnus` (`201`) |
| `PUT` | `/featured-alumni/{id}` | **Admin** | `multipart/form-data`: `alumniName, degreeName?, shortStory, image?` | `FeaturedAlumnus` |
| `DELETE` | `/featured-alumni/{id}` | **Admin** | JSON `{ "password": string }` | `{ "status": "success", "message": string }` |
| `DELETE` | `/featured-alumni/{id}/image` | **Admin** | — | `{ "status": "success" }` |

---

## 4. Gallery (`/api/v1/gallery`)

| Method | Path | Auth | Request | Response (`200`) |
|---|---|---|---|---|
| `GET` | `/gallery/albums` | Public | `?q=&year=&page=1&limit=6` | `{ items: AlbumSummary[], availableYears: number[], total: number, page: number, limit: number, totalPages: number }` |
| `GET` | `/gallery/albums/{id}` | Public | `?q=` (caption search) | `AlbumDetail` (`id, title, eventDate, coverImageUrl, photos: AlbumPhoto[]`) |
| `POST` | `/gallery/albums` | **Admin** | `multipart/form-data`: `title, eventDate, images[], captions[]` | `AlbumDetail` (`201`) |
| `PUT` | `/gallery/albums/{id}` | **Admin** | JSON `{ title, eventDate }` | `{ id, title, eventDate, formattedDate }` |
| `DELETE` | `/gallery/albums/{id}` | **Admin** | JSON `{ password, verifyOnly?: boolean }` | `{ status: "success", message: string }` |
| `POST` | `/gallery/albums/{id}/photos` | **Admin** | `multipart/form-data`: `images[], captions[]` | `{ status: "success", added: AlbumPhoto[] }` |
| `PATCH` | `/gallery/photos/{photoId}/caption` | **Admin** | JSON `{ caption: string }` | `{ status: "success", photo: AlbumPhoto }` |
| `DELETE` | `/gallery/photos/{photoId}` | **Admin** | JSON `{ password, verifyOnly?: boolean }` | `{ status: "success" }` (auto-promotes next cover photo if needed) |
| `POST` | `/gallery/photos/check-duplicate` | **Admin** | JSON `{ filename: string }` | `{ isDuplicate: boolean }` |

---

## 5. Public Survey & Reference Lookups (`/api/v1/reference`, `/api/v1/survey`)

| Method | Path | Auth | Request | Response (`200`) |
|---|---|---|---|---|
| `GET` | `/reference/survey-options` | Public | — | `{ sexOptions, genderOptions, titleOptions, upbColleges, degreeTypes, academicPaths, employmentStatuses, chapters, countries, countryDialCodes }` |
| `GET` | `/reference/upb-degrees` | Public | `?collegeId={id}` | `Array<{ degreeId: number, degreeTypeId: number\|null, collegeId: number, degreeName: string }>` |
| `GET` | `/reference/upb-specializations` | Public | `?degreeId={id}` | `{ majors: Array<{ id: number, name: string }>, minors: Array<{ id: number, name: string }> }` |
| `GET` | `/reference/autosuggest` | Public | `?type=university\|degree&q={term}&degreeTypeId={id}` | `Array<{ id: number, name: string }>` |
| `GET` | `/survey/check-student-id` | Public | `?studentId=YYYY-NNNNN` | `{ exists: boolean }` |
| `POST` | `/survey/submissions` | Public | JSON `SurveySubmissionPayload` | `{ status: "success", alumnusId: number, message: string }` (`201`) |

---

## 6. Admin Alumni Database & System Data (`/api/v1/admin`)

All endpoints require `ROLE_ADMIN`.

| Method | Path | Request | Response (`200`) |
|---|---|---|---|
| `GET` | `/admin/alumni/filter-options` | — | Dropdowns & distinct values for all 4 filter tabs + Add/Edit modals |
| `GET` | `/admin/alumni` | `?page=1&limit=6&search=&sortCol=&sortDir=&sexIds=&genderIds=&pathIds=&titleIds=&statusIds=&companies=&positions=&chapterIds=&chapterRoles=&educationTypes=&universities=&degrees=&majors=&minors=&degreeTypes=&honors=&yearStarted=&yearGraduated=&countries=&regions=&createdAt=` | `{ items: AlumnusCard[], total: number, page: number, limit: number, totalPages: number }` |
| `GET` | `/admin/alumni/{id}` | — | `AlumnusFullProfile` (`basic, addresses, statuses, education, memberships, employments`) |
| `POST` | `/admin/alumni` | JSON `AlumnusBasicInput` | `AlumnusBasic` (`201`) |
| `PUT` | `/admin/alumni/{id}` | JSON `AlumnusBasicInput` | `AlumnusBasic` |
| `DELETE` | `/admin/alumni/{id}` | JSON `{ password }` | `{ status: "success" }` |
| `POST/PUT/DELETE` | `/admin/alumni/{id}/addresses[/{addressId}]` | Address payload / `{ password }` | Updated address or `{ status: "success" }` |
| `POST/PUT/DELETE` | `/admin/alumni/{id}/statuses[/{statusId}]` | `{ statusId }` / `{ password }` | Enforces mutual exclusion (`Employed`/`Self-Employed`/`Unemployed`/`Retired`) |
| `POST/PUT/DELETE` | `/admin/alumni/{id}/educations[/{educationId}]` | Education payload / `{ password }` | Auto-creates hierarchy & syncs `alumni.academic_path_id` |
| `POST/PUT/DELETE` | `/admin/alumni/{id}/employments[/{employmentId}]` | Employment + address payload / `{ password }` | Requires `Employed`/`Self-Employed` status |
| `POST/PUT/DELETE` | `/admin/alumni/{id}/memberships[/{membershipId}]` | Membership payload / `{ password }` | Auto-creates chapter if new |
| `POST` | `/admin/alumni/import` | `multipart/form-data`: `files[]` (`.csv`, `.xlsx`, `.xls`) | `{ insertedCount, updatedCount, duplicateCount, errorCount, errors: string[] }` |
| `GET` | `/admin/system-data/{table}` | `?sort=id_desc\|id_asc\|name_asc\|name_desc` | `Array<{ id: number, name: string, parentId?: number, parentName?: string }>` |
| `GET` | `/admin/system-data/{parentTable}/options` | `parentTable ∈ acad_colleges\|acad_degrees` | `Array<{ id: number, name: string }>` |
| `POST/PUT/DELETE` | `/admin/system-data/{table}[/{id}]` | `{ name, parentId? }` / `{ password }` | Saved record or `{ status: "success" }` |
