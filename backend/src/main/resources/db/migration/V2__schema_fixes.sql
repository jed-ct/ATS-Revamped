-- Schema fixes and performance indexes discovered while migrating from legacy PHP app.

ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS remember_token VARCHAR(128);

CREATE UNIQUE INDEX IF NOT EXISTS unique_degree_combo
    ON public.acad_degrees (degree_name, COALESCE(degree_type_id, -1), is_upb);

CREATE INDEX IF NOT EXISTS idx_edu_alumnus_year
    ON public.educational_attainments (alumnus_id, year_started DESC);

CREATE INDEX IF NOT EXISTS idx_alumni_created
    ON public.alumni (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_alumni_name
    ON public.alumni (family_name, given_name);

CREATE INDEX IF NOT EXISTS idx_emp_company
    ON public.employments (company_name);

CREATE INDEX IF NOT EXISTS idx_emp_position
    ON public.employments ("position");

CREATE INDEX IF NOT EXISTS idx_addr_country
    ON public.addresses (country);

CREATE INDEX IF NOT EXISTS idx_addr_region
    ON public.addresses (region);

CREATE INDEX IF NOT EXISTS idx_mem_position
    ON public.alumni_memberships (highest_position);
