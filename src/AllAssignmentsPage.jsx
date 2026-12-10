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
      <div className="page-header">
        <h1 className="page-title">Assignments</h1>
        <p className="page-subtitle">Every assignment and its deadline.</p>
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
              <FiAlertCircle size={18} style={{ color: "var(--color-error-icon)" }} aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="btn btn-secondary w-full sm:w-auto"
            >
              Try again
            </button>
          </div>
        ) : displayAssignments.length === 0 ? (
          <div className="panel-flat flex flex-col items-center gap-3 px-5 py-12 text-center">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--color-brand-primary) 12%, transparent)",
              }}
            >
              <FiInbox size={20} style={{ color: "var(--color-brand-primary-dark)" }} aria-hidden="true" />
            </span>
            <div>
              <p className="m-0 text-[15px] font-semibold text-gray-900">
                No assignments
              </p>
              <p className="m-0 mt-1 text-sm text-gray-500">
                Assignments set for your courses will appear here.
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
                className="list-row cursor-pointer"
              >
                <span className="min-w-0">
                  <span className="list-row-title">{title}</span>
                  {notes ? (
                    <span className="list-row-note" title={notes}>
                      {notes}
                    </span>
                  ) : null}
                </span>

                <span className="list-row-meta">
                  {formatted ? (
                    <>
                      <span className="meta-chip">
                        <FiClock size={13} aria-hidden="true" />
                        {formatted.date}
                      </span>
                      {formatted.time ? <span>{formatted.time}</span> : null}
                    </>
                  ) : (
                    <span>No date</span>
                  )}
                </span>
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
