import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiAlertCircle, FiClock, FiInbox } from "react-icons/fi";
import api from "./AxiosHelper";
import { useAuth } from "./AuthContext";
import { ListRowSkeleton } from "./Skeleton";
import Pagination from "./Pagination";
import {
  extractList,
  extractTotalPages,
  getItemDate,
  getItemId,
  getItemNotes,
  getItemTitle,
} from "./listPagination";
import { guestAssignments } from "./props";

// The paged endpoints return 12 items per page; this also guards against a
// response that ignores `pagenum` and sends the whole list.
const PAGE_SIZE = 12;

const formatDateTime = (dateString) => {
  if (!dateString) return null;
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return { date: String(dateString), time: "" };
  return {
    date: date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    }),
    time: date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "numeric",
    }),
  };
};

const AllAssignmentsPage = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, isGuest } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const userId = user?.id || user?.userId || user?._id;
  const hasUserId = userId !== undefined && userId !== null && userId !== "";
  const canFetch = !isGuest && hasUserId;

  useEffect(() => {
    if (!canFetch) return undefined;

    let cancelled = false;

    const fetchAssignments = async () => {
      setLoading(true);
      setError("");
      try {
        // `card=false` asks for the paged list; `pagenum` picks the page.
        const res = await api.get(`/Student/assignment/all/${userId}`, {
          params: { card: false, pagenum: page },
          timeout: 15000,
        });
        if (cancelled) return;
        const payload = res?.data;
        const items = extractList(payload, "assignments");
        const pages = extractTotalPages(payload);
        setAssignments(items.slice(0, PAGE_SIZE));
        setTotalPages(pages);
        if (page > pages) setPage(pages);
      } catch {
        if (cancelled) return;
        setAssignments([]);
        setTotalPages(1);
        setError("Couldn't load your assignments. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAssignments();
    return () => {
      cancelled = true;
    };
  }, [canFetch, userId, page, reloadKey]);

  const goToPage = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const displayAssignments = isGuest ? guestAssignments : assignments;
  const showLoading = !isGuest && (authLoading || loading);
  const showPagination = !isGuest && !showLoading && totalPages > 1;

  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <div className="text-left">
        <h1 className="m-0 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight">
          Assignments
        </h1>
        <p className="m-0 mt-2 text-sm sm:text-base text-gray-500">
          All assignments and their deadlines
        </p>
      </div>

      <div className="w-full space-y-3">
        {showLoading ? (
          Array.from({ length: 6 }).map((_, index) => (
            <ListRowSkeleton key={`assignment-row-skeleton-${index}`} />
          ))
        ) : error && !isGuest ? (
          <div
            className="flex flex-col gap-3 rounded-xl border bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            style={{ borderColor: "var(--color-border-primary)" }}
          >
            <div className="flex items-center gap-3 text-sm text-gray-700">
              <FiAlertCircle size={18} style={{ color: "var(--color-brand-primary)" }} />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="w-full rounded-xl border bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-50 cursor-pointer sm:w-auto"
              style={{ borderColor: "var(--color-border-primary)" }}
            >
              Try again
            </button>
          </div>
        ) : displayAssignments.length === 0 ? (
          <div
            className="bg-white border rounded-2xl px-5 py-12 flex flex-col items-center gap-3 text-center"
            style={{ borderColor: "var(--color-border-primary)", boxShadow: "var(--shadow-card)" }}
          >
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--color-brand-primary) 12%, transparent)",
              }}
            >
              <FiInbox size={22} style={{ color: "var(--color-brand-primary)" }} />
            </span>
            <div>
              <p className="m-0 text-base font-semibold text-gray-900">
                No assignments to show
              </p>
              <p className="m-0 mt-1 text-sm text-gray-500">
                There are no assignments added yet.
              </p>
            </div>
          </div>
        ) : (
          displayAssignments.map((item, index) => {
            const id = getItemId(item) ?? `${page}-${index}`;
            const title = getItemTitle(item) || "Untitled Assignment";
            const notes = getItemNotes(item);
            const deadline = getItemDate(
              item,
              "date",
              "deadline",
              "Deadline",
              "assignmentDate",
              "createdAt",
            );
            const formatted = formatDateTime(deadline);

            return (
              <button
                key={id}
                type="button"
                onClick={() =>
                  navigate(`/assignment/${id}`, { state: { assignment: item } })
                }
                className="group w-full rounded-2xl border bg-white px-5 py-4 text-left flex items-start justify-between gap-4 transition-all hover:-translate-y-[1px] cursor-pointer"
                style={{
                  borderColor: "var(--color-border-primary)",
                  boxShadow: "var(--shadow-card)",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.borderColor =
                    "color-mix(in srgb, var(--color-brand-primary) 55%, var(--color-border-primary))";
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.borderColor =
                    "var(--color-border-primary)";
                }}
              >
                <div className="flex-1 min-w-0">
                  <span className="block text-base font-semibold text-gray-900 break-words">
                    {title}
                  </span>
                  {notes ? (
                    <p
                      className="m-0 mt-1 w-full text-sm leading-relaxed text-gray-600 break-words"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                      title={notes}
                    >
                      {notes}
                    </p>
                  ) : null}
                </div>

                {formatted ? (
                  <span className="flex-shrink-0 inline-flex flex-col items-end gap-0.5 text-xs text-gray-500 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium text-gray-600">
                      <FiClock size={13} aria-hidden="true" />
                      {formatted.date}
                    </span>
                    {formatted.time ? <span>at {formatted.time}</span> : null}
                  </span>
                ) : null}
              </button>
            );
          })
        )}

        {showPagination ? (
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={goToPage}
            disabled={loading}
            className="mt-4"
          />
        ) : null}
      </div>
    </div>
  );
};

export default AllAssignmentsPage;
