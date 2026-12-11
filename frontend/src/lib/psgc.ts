export interface PsgcEntry {
  code: string;
  name: string;
}

export const NCR_REGION_CODE = "130000000";
const PSGC_BASE = "https://psgc.gitlab.io/api";

const cache = new Map<string, PsgcEntry[]>();

async function fetchPsgcList(endpoint: string): Promise<PsgcEntry[]> {
  const cached = cache.get(endpoint);
  if (cached) return cached;
  try {
    const res = await fetch(`${PSGC_BASE}${endpoint}`);
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{ code: string; name: string }>;
    const sorted = data
      .map((item) => ({ code: item.code, name: item.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
    cache.set(endpoint, sorted);
    return sorted;
  } catch {
    return [];
  }
}

export function fetchRegions(): Promise<PsgcEntry[]> {
  return fetchPsgcList("/regions.json");
}

export function fetchProvinces(regionCode: string): Promise<PsgcEntry[]> {
  if (!regionCode || regionCode === NCR_REGION_CODE) return Promise.resolve([]);
  return fetchPsgcList(`/regions/${regionCode}/provinces.json`);
}

export function fetchCitiesForRegion(regionCode: string): Promise<PsgcEntry[]> {
  if (!regionCode) return Promise.resolve([]);
  return fetchPsgcList(`/regions/${regionCode}/cities-municipalities.json`);
}

export function fetchCitiesForProvince(provinceCode: string): Promise<PsgcEntry[]> {
  if (!provinceCode) return Promise.resolve([]);
  return fetchPsgcList(`/provinces/${provinceCode}/cities-municipalities.json`);
}

export function fetchBarangays(cityCode: string): Promise<PsgcEntry[]> {
  if (!cityCode) return Promise.resolve([]);
  return fetchPsgcList(`/cities-municipalities/${cityCode}/barangays.json`);
}
