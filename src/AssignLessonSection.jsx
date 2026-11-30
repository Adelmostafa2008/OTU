import { useEffect, useState } from "react";
import api from "./AxiosHelper";
import { normalizeLesson } from "./contentUtils.js";
import { getLessonTypeStyle } from "./lessonTypeStyles";
import {
  FiBookOpen,
  FiChevronLeft,
  FiChevronRight,
  FiLink,
  FiX,
} from "react-icons/fi";

// Shared "Assign to lesson" section used by the assignment upload tab and the
// assignment edit page, so both pages render (and behave) exactly the same.
// The assignment -> lesson link is optional: `value` is either null or the
// selected lesson object `{ lessonid, title, type, notes }`.

const PAGE_SIZE = 9;
const BORDER = "var(--color-border-primary)";
const labelClass = "block text-sm font-semibold text-gray-700 mb-2";
const typeBadgeClass =
  "inline-flex flex-shrink-0 items-center justify-center rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-none";

const asText = (value) => (value === null || value === undefined ? "" : String(value));

const normalizeKey = (key) => String(key).toLowerCase().replace(/[^a-z]/g, "");

const LIST_KEYS = ["data", "lessons", "items", "results", "result", "records", "values"];

const extractList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of Object.keys(payload)) {
    if (!LIST_KEYS.includes(normalizeKey(key))) continue;
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
};

const readNumber = (payload, keys) => {
  if (!payload || typeof payload !== "object") return null;
  for (const key of Object.keys(payload)) {
    if (!keys.includes(normalizeKey(key))) continue;
    const value = Number(payload[key]);
    if (Number.isFinite(value) && value >= 0) return Math.floor(value);
  }
  return null;
};

const PAGE_COUNT_KEYS = ["totalpages", "pagecount", "numberofpages", "totalpage", "pages"];
const TOTAL_COUNT_KEYS = ["totalcount", "totalrecords", "totalitems", "totallessons", "count"];

const getMissingLabels = (subject, year, division, faculty) =>
  [
    !asText(subject).trim() ? "subject" : null,
    !asText(year).trim() ? "year" : null,
    !asText(division).trim() ? "division" : null,
    !asText(faculty).trim() ? "faculty" : null,
  ].filter(Boolean);

const getErrorMessage = (err) => {
  const data = err?.response?.data;
  if (typeof data === "string" && data.trim()) return data.trim();
  if (typeof err?.plainMessage === "string" && err.plainMessage.trim())
    return err.plainMessage.trim();
  if (data && typeof data === "object") {
    const direct = data.message ?? data.error ?? data.msg ?? data.title ?? data.detail;
    if (typeof direct === "string" && direct.trim()) return direct.trim();
  }
  return "Failed to load lessons. Please try again.";
};

const AssignLessonSection = ({
  value = null,
  onChange,
  userId = "",
  subject = "",
  year = "",
  division = "",
  faculty = "",
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [lessons, setLessons] = useState([]);
  const [totalPages, setTotalPages] = useState(null);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selected = normalizeLesson(value);
  const missingLabels = getMissingLabels(subject, year, division, faculty);

  // Lock the page behind the window and let Escape close it.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);

    const root = document.documentElement;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const previousGutter = root.style.scrollbarGutter;

    // The app keeps a stable scrollbar gutter on <html>. A fixed overlay does
    // not cover that reserved strip, so it showed through as a bare stripe on
    // the right while the window was open. Drop the reservation for the
    // duration and reserve the same space with padding instead, which keeps
    // the page behind from shifting and lets the backdrop cover it.
    const scrollbarWidth = window.innerWidth - root.clientWidth;
    if (scrollbarWidth > 0) {
      root.style.scrollbarGutter = "auto";
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      root.style.scrollbarGutter = previousGutter;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const numericYear = Number.parseInt(asText(year).trim(), 10);
    // The window itself shows which fields are still missing, so there is
    // nothing to reset here: a previous page of lessons is never displayed.
    if (missingLabels.length > 0 || !userId || !Number.isFinite(numericYear)) return;

    let cancelled = false;

    const fetchLessons = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(
          `/Student/lessonforassignment/${encodeURIComponent(String(userId))}`,
          {
            params: {
              subject: asText(subject).trim(),
              year: numericYear,
              division: asText(division).trim(),
              faculty: asText(faculty).trim(),
              pagenum: page,
            },
            withCredentials: true,
          },
        );
        if (cancelled) return;

        const payload = response?.data;
        const list = extractList(payload);
        const declaredPages = readNumber(payload, PAGE_COUNT_KEYS);
        const declaredCount = readNumber(payload, TOTAL_COUNT_KEYS);

        let pages = declaredPages && declaredPages > 0 ? declaredPages : null;
        if (!pages && declaredCount !== null) {
          pages = Math.max(1, Math.ceil(declaredCount / PAGE_SIZE));
        }

        // Some responses ship every lesson at once instead of a single page;
        // slice those locally so the window never turns into one huge list.
        let items = list;
        if (list.length > PAGE_SIZE) {
          pages = Math.max(pages || 1, Math.ceil(list.length / PAGE_SIZE));
          items = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
        }

        setLessons(items.map(normalizeLesson).filter(Boolean));
        setTotalPages(pages);
        setHasNext(pages !== null ? page < pages : list.length >= PAGE_SIZE);
      } catch (err) {
        if (cancelled) return;
        setLessons([]);
        setTotalPages(null);
        setHasNext(false);
        setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchLessons();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, page, subject, year, division, faculty, userId]);

  const openModal = () => {
    if (disabled) return;
    setPage(1);
    setError("");
    setOpen(true);
  };

  const selectLesson = (lesson) => {
    onChange?.(lesson);
    setOpen(false);
  };

  const removeLesson = () => {
    onChange?.(null);
  };

  // Kept visible while a page loads (and on an error page) so the user can
  // always step back to a page that worked.
  const showPagination = missingLabels.length === 0 && (page > 1 || hasNext);

  return (
    <>
      <div>
        <p className={labelClass}>Assign to lesson</p>

        {selected ? (
          <div
            className="rounded-xl border bg-white px-4 py-3"
            style={{ borderColor: BORDER }}
          >
            <div className="flex items-start gap-3">
              <span
                className="mt-0.5 inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-500"
                aria-hidden="true"
              >
                <FiLink size={16} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="m-0 text-sm font-bold text-gray-900 break-words">
                    {selected.title || "Untitled lesson"}
                  </p>
                  {selected.type ? (
                    <span className={`${typeBadgeClass} ${getLessonTypeStyle(selected.type)}`}>
                      {selected.type}
                    </span>
                  ) : null}
                </div>
                {selected.notes ? (
                  <p className="m-0 mt-1 text-xs sm:text-[13px] leading-relaxed text-gray-500 break-words whitespace-pre-wrap">
                    {selected.notes}
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={removeLesson}
                disabled={disabled}
                className="flex-shrink-0 cursor-pointer self-center rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                aria-label="Remove assigned lesson"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={openModal}
              disabled={disabled}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed bg-transparent px-4 py-3.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
              style={{ borderColor: BORDER }}
            >
              <FiLink size={15} aria-hidden="true" />
              Assign to lesson
            </button>
            <p className="m-0 mt-2 text-xs text-gray-400">
              Optional — the assignment can be uploaded without a lesson.
            </p>
          </>
        )}
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-lesson-modal-title"
        >
          <div
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          <div
            className="relative z-10 flex h-[80vh] w-[80vw] max-w-none flex-col overflow-hidden rounded-2xl border bg-white"
            style={{
              borderColor: BORDER,
              boxShadow: "var(--shadow-modal)",
            }}
          >
            <div
              className="flex items-start justify-between gap-3 border-b px-4 py-4 sm:px-5"
              style={{ borderColor: BORDER }}
            >
              <div className="min-w-0">
                <h2
                  id="assign-lesson-modal-title"
                  className="m-0 text-base font-bold text-gray-900"
                >
                  Select a lesson
                </h2>
                <p className="m-0 mt-1 text-xs text-gray-500 break-words">
                  {[asText(subject).trim(), `Year ${asText(year).trim()}`, asText(division).trim()]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="inline-flex h-8 w-8 flex-shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 transition-colors hover:bg-gray-50"
              >
                <FiX size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
              {missingLabels.length > 0 ? (
                <p className="m-0 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
                  Choose the {missingLabels.join(", ")} first so we can list the matching
                  lessons.
                </p>
              ) : loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                  <span
                    className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-gray-200 border-t-gray-500"
                    aria-hidden="true"
                  />
                  Loading lessons...
                </div>
              ) : error ? (
                <p className="m-0 py-8 text-center text-sm text-red-600">{error}</p>
              ) : lessons.length === 0 ? (
                <p className="m-0 py-8 text-center text-sm text-gray-500 break-words">
                  No lessons found for the selected subject {asText(subject).trim()}, faculty{" "}
                  {asText(faculty).trim()}, year {asText(year).trim()}, division{" "}
                  {asText(division).trim()}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {lessons.map((lesson, index) => (
                    <button
                      key={`${String(lesson.lessonid)}-${index}`}
                      type="button"
                      onClick={() => selectLesson(lesson)}
                      className="flex w-full cursor-pointer items-start gap-3 rounded-xl border bg-white px-3.5 py-3 text-left transition-colors hover:bg-gray-50"
                      style={{ borderColor: BORDER }}
                    >
                      <span
                        className="mt-0.5 inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-500"
                        aria-hidden="true"
                      >
                        <FiBookOpen size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="line-clamp-2 min-w-0 text-sm font-bold text-gray-900 break-words">
                            {lesson.title || "Untitled lesson"}
                          </span>
                          {lesson.type ? (
                            <span
                              className={`${typeBadgeClass} ${getLessonTypeStyle(lesson.type)}`}
                            >
                              {lesson.type}
                            </span>
                          ) : null}
                        </span>
                        {lesson.notes ? (
                          <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-gray-500 break-words whitespace-pre-wrap">
                            {lesson.notes}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {showPagination ? (
              <div
                className="flex items-center justify-between gap-3 border-t px-4 py-3 sm:px-5"
                style={{ borderColor: BORDER }}
              >
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1 || loading}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  style={{ borderColor: BORDER }}
                >
                  <FiChevronLeft size={14} aria-hidden="true" />
                  Previous
                </button>
                <span className="text-xs font-semibold text-gray-500">
                  Page {page}
                  {totalPages ? ` of ${totalPages}` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={!hasNext || loading}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  style={{ borderColor: BORDER }}
                >
                  Next
                  <FiChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
};

export default AssignLessonSection;
