export type SortDirection = "asc" | "desc";

export function parsePageParam(value?: string, fallback = 1) {
  const parsed = Number.parseInt(value ?? "", 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }

  return parsed;
}

export function parseSortDirection(value?: string, fallback: SortDirection = "desc"): SortDirection {
  return value === "asc" || value === "desc" ? value : fallback;
}

export function buildPageCount(totalCount: number, pageSize: number) {
  return Math.max(1, Math.ceil(totalCount / pageSize));
}
