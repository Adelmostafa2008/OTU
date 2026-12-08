// The quiz / assignment / meeting endpoints answer in two modes:
// `card=true` returns the full list for the dashboard cards, while
// `card=false&pagenum=n` returns one page wrapped together with the page count.
// Both shapes (and the older bare-array one) are normalised here.

const PAGE_COUNT_KEYS = [
  "numberofpages",
  "numberofpage",
  "number_of_pages",
  "number_of_page",
  "totalpages",
  "total_pages",
  "pagecount",
  "page_count",
  "pages",
];

const LIST_WRAPPER_KEYS = ["data", "items", "results"];

export const extractList = (payload, key) => {
  if (Array.isArray(payload)) return payload.filter(Boolean);
  if (!payload || typeof payload !== "object") return [];
  if (Array.isArray(payload[key])) return payload[key].filter(Boolean);
  for (const wrapper of LIST_WRAPPER_KEYS) {
    if (Array.isArray(payload[wrapper])) return payload[wrapper].filter(Boolean);
  }
  return [];
};

export const extractTotalPages = (payload) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return 1;
  const normalized = Object.fromEntries(
    Object.entries(payload).map(([key, value]) => [
      key.toLowerCase().replace(/[^a-z]/g, ""),
      value,
    ]),
  );
  const raw = PAGE_COUNT_KEYS.map((key) => normalized[key]).find(
    (value) => value !== null && value !== undefined && value !== "",
  );
  const pages = Number(raw);
  return Number.isFinite(pages) && pages > 0 ? Math.floor(pages) : 1;
};

// Titles, notes and dates are nullable in these payloads; an empty value is
// rendered as an "absent" state rather than a blank line.
export const getItemId = (item) => item?.id ?? item?._id ?? item?.ID;

export const getItemTitle = (item) =>
  String(item?.title ?? item?.name ?? "").trim();

export const getItemNotes = (item) => {
  const notes = item?.notes ?? item?.description ?? null;
  if (notes === null || notes === undefined) return "";
  return String(notes).trim();
};

export const getItemDate = (item, ...keys) => {
  for (const key of keys) {
    const value = item?.[key];
    if (value !== null && value !== undefined && String(value).trim() !== "") {
      return value;
    }
  }
  return "";
};
