export function formatLongDate(dateInput?: string | null): string {
  if (!dateInput) return "";
  const iso = dateInput.includes("T") ? dateInput : `${dateInput}T00:00:00Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return dateInput;
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatShortDate(dateInput?: string | null): string {
  if (!dateInput) return "";
  const iso = dateInput.includes("T") ? dateInput : `${dateInput}T00:00:00Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return dateInput;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function toDateInputValue(dateInput?: string | null): string {
  if (!dateInput) return "";
  const match = dateInput.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function truncateText(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return `${str.slice(0, maxLen)}...`;
}

export function getInitials(givenName?: string | null, familyName?: string | null): string {
  const a = (givenName || "").trim().charAt(0).toUpperCase();
  const b = (familyName || "").trim().charAt(0).toUpperCase();
  return `${a}${b}` || "AL";
}
