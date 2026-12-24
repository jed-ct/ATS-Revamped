# Database Schema & Migration Notes

The baseline PostgreSQL schema is preserved unchanged in `backend/db/01-init.sql` (24 tables).

## Existing Tables
- **Core Alumni:** `alumni`, `addresses`, `alumni_addresses`, `educational_attainments`, `employments`, `alumni_employment_statuses`, `alumni_memberships`
- **Academic Hierarchy:** `acad_universities`, `acad_colleges`, `acad_degrees`, `acad_majors`, `acad_minors`
- **Reference Lookups:** `ref_sex`, `ref_gender`, `ref_titles`, `ref_academic_paths`, `ref_degree_type`, `ref_employment_status`, `ref_chapters`
- **Content & Media:** `news`, `featured_alumni`, `albums`, `album_photos`, `gallery` (legacy)
- **Auth:** `users`

## Fixes Applied via Flyway (`V2__schema_fixes.sql`)
1. **`users.remember_token`**: Referenced by legacy login/logout auto-login queries but missing from `01-init.sql`. Added as `VARCHAR(128)`.
2. **`acad_degrees.unique_degree_combo`**: Referenced by `process_survey.php` (`ON CONFLICT ON CONSTRAINT unique_degree_combo`) for non-UPB degrees. Added as a unique index/constraint.
3. **Performance Indexes**: The 8 indexes previously created on every request to `apps/admin/database.php` are now managed cleanly in Flyway.
