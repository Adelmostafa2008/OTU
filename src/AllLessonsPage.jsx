import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FiAlertCircle, FiArrowLeft, FiInbox } from "react-icons/fi";
import api from "./AxiosHelper";
import { useAuth } from "./AuthContext";
import { getGuestSubjectLessons } from "./props";
import LessonCard from "./LessonCard";
import Pagination from "./Pagination";
import { LessonCardSkeleton } from "./Skeleton";
import { pickField } from "./contentUtils";
import {
  collectLessonPreviewItems,
  getDocLabel,
  getLessonContentKind,
  getLessonDocs,
  getLessonDocxPreview,
  getLessonPreview,
  loadLessonPreview,
} from "./lessonPreview";

// Subject names are stored as typed (often lower case), so only the display
// copy is capitalised — the value sent to the API stays untouched.
const capitalizeName = (name) => {
  const trimmed = String(name ?? "").trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : "";
};

const toPageNumber = (value, fallback = 1) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.floor(parsed));
};

// `lessons` may be missing, null, an empty list, or (from older endpoints) a
// single object, so every shape is normalised to an array of lessons.
const normalizeLessons = (raw) => {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (raw && typeof raw === "object") return [raw];
  return [];
};

const getTotalPages = (payload) =>
  toPageNumber(
    pickField(
      payload,
      "numberofpages",
      "numberOfPages",
      "number_of_pages",
      "totalpages",
      "totalPages",
      "total_pages",
    ),
    1,
  );

const getLessonId = (lesson) => lesson?.id ?? lesson?._id ?? lesson?.ID;

const LessonCardSkeletonTile = () => (
  <div className="h-64" aria-hidden="true">
    <LessonCardSkeleton />
  </div>
);

const AllLessonsPage = ({ subject: subjectProp, userId: userIdProp }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isGuest } = useAuth();

  // The subject and the user are handed over by the "Show all" button in
  // Subjects. Query params keep the page working after a reload or a shared
  // link, and the signed-in user is the last resort.
  const routeState = location.state ?? {};
  // Kept exactly as the API returned it: it is the same value the lessons
  // request expects, so it is never trimmed or re-cased here. Capitalising is
  // done only for the copy shown on screen.
  const subject = String(
    subjectProp ?? routeState.subject ?? searchParams.get("subject") ?? "",
  );
  const hasSubject = subject.trim() !== "";
  const userId =
    userIdProp ??
    routeState.userId ??
    routeState.userid ??
    user?.id ??
    user?.userId ??
    user?._id;

  const [page, setPage] = useState(() =>
    toPageNumber(
      routeState.page ?? routeState.pagenum ?? searchParams.get("pagenum"),
      1,
    ),
  );
  const [lessons, setLessons] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [lessonPreviews, setLessonPreviews] = useState({});
  const previewUrlsRef = useRef([]);

  const hasUserId = userId !== undefined && userId !== null && userId !== "";
  // Guests are served from the sample lessons in props.js instead.
  const canFetch = !isGuest && hasUserId && hasSubject;

  useEffect(() => {
    if (!canFetch) return undefined;

    let cancelled = false;
    const releasePreviewUrls = () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };

    const fetchLessons = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get(`/Student/alllesson/${userId}`, {
          params: { pagenum: page, subject },
          timeout: 15000,
        });
        console.log(res.data);
        
        if (cancelled) return;

        const payload = res?.data;
        const items = normalizeLessons(pickField(payload, "lessons"));
        setLessons(items);
        setTotalPages(getTotalPages(payload));

        releasePreviewUrls();
        const previewItems = collectLessonPreviewItems(items);
        setLessonPreviews(
          Object.fromEntries(
            previewItems.map((item) => [item.key, { status: "loading" }]),
          ),
        );
        if (previewItems.length > 0) {
          Promise.all(
            previewItems.map(async (item) => [
              item.key,
              await loadLessonPreview(item.url, item.label, item.kind),
            ]),
          ).then((results) => {
            if (cancelled) {
              results.forEach(([, result]) => {
                if (result?.isObjectUrl) URL.revokeObjectURL(result.url);
              });
              return;
            }
            previewUrlsRef.current = results
              .filter(([, result]) => result?.isObjectUrl)
              .map(([, result]) => result.url);
            setLessonPreviews(Object.fromEntries(results));
          });
        }
      } catch {
        if (cancelled) return;
        releasePreviewUrls();
        setLessons([]);
        setLessonPreviews({});
        setTotalPages(1);
        setError("Couldn't load the lessons for this subject. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchLessons();

    return () => {
      cancelled = true;
    };
  }, [canFetch, userId, subject, page, reloadKey]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

  const goToPage = (nextPage) => {
    const target = toPageNumber(nextPage, 1);
    setPage((current) => (target === current ? current : target));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const showPagination = !isGuest && !loading && totalPages > 1;
  const displayLessons = isGuest ? getGuestSubjectLessons(subject) : lessons;
  const hasLessons = displayLessons.length > 0;

  return (
    <div className="max-w-6xl mx-auto w-full space-y-6">
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => navigate("/subjects")}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 cursor-pointer"
          style={{ borderColor: "var(--color-border-primary)" }}
        >
          <FiArrowLeft size={15} aria-hidden="true" />
          All subjects
        </button>

        <div className="text-left">
          <h1 className="m-0 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight break-words">
            All Lessons
          </h1>
          <p className="m-0 mt-2 text-sm sm:text-base text-gray-500 break-words">
            {hasSubject ? (
              <>
                Every lesson uploaded for{" "}
                <span
                  className="font-semibold"
                  style={{ color: "var(--color-brand-primary)" }}
                >
                  {capitalizeName(subject)}
                </span>
              </>
            ) : (
              "Every lesson uploaded for this subject"
            )}
          </p>
        </div>
      </div>

      {!hasSubject ? (
        <div
          className="bg-white border rounded-2xl px-4 py-12 text-center flex flex-col items-center gap-3"
          style={{ borderColor: "var(--color-border-primary)" }}
        >
          <span
            className="flex items-center justify-center w-12 h-12 rounded-full"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--color-brand-primary) 12%, transparent)",
            }}
          >
            <FiInbox size={22} style={{ color: "var(--color-brand-primary)" }} />
          </span>
          <div>
            <p className="m-0 text-base font-semibold text-gray-900">
              No subject selected
            </p>
            <p className="m-0 mt-1 text-sm text-gray-500">
              Open a subject from the subjects page and choose “Show all”.
            </p>
          </div>
        </div>
      ) : error ? (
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
            className="w-full sm:w-auto rounded-xl border bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-50 cursor-pointer"
            style={{ borderColor: "var(--color-border-primary)" }}
          >
            Try again
          </button>
        </div>
      ) : canFetch && loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <LessonCardSkeletonTile key={`lesson-skeleton-${index}`} />
          ))}
        </div>
      ) : hasLessons ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {displayLessons.map((lesson, index) => {
            const lessonId = getLessonId(lesson);
            // Same key collectLessonPreviewItems uses for this lesson.
            const previewKey = String(lesson?.id ?? lesson?._id ?? index);
            const previewSource = getLessonPreview(lesson);
            const docxSource = getLessonDocxPreview(lesson);
            const preview =
              lessonPreviews[previewKey] ||
              (previewSource.url || docxSource.url
                ? { status: "loading" }
                : null);
            const fallbackImage =
              typeof lesson?.image === "string" && lesson.image.trim() !== ""
                ? lesson.image
                : "";
            const docs = getLessonDocs(lesson);
            const firstDoc = docs[0] ?? null;
            const contentKind = getLessonContentKind(lesson, docs);
            const previewStatus = preview
              ? preview.status
              : fallbackImage
                ? "image"
                : "content";
            const previewKind =
              preview?.status === "docx"
                ? "file"
                : contentKind === "empty" && preview
                  ? "file"
                  : contentKind;
            const openLesson =
              lessonId === undefined || lessonId === null
                ? undefined
                : () => navigate(`/lesson/${lessonId}`);

            return (
              <div
                key={previewKey}
                className="h-64 cursor-pointer"
                role="button"
                tabIndex={0}
                onClick={openLesson}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openLesson?.();
                  }
                }}
              >
                <LessonCard
                  image={
                    preview?.status === "image" && preview.url
                      ? preview.url
                      : fallbackImage
                  }
                  title={lesson?.title}
                  subject={lesson?.subject}
                  description={lesson?.notes}
                  type={
                    lesson?.type ??
                    lesson?.Type ??
                    lesson?.lessonType ??
                    lesson?.LessonType ??
                    lesson?.lesson_type ??
                    lesson?.kind
                  }
                  previewStatus={previewStatus}
                  previewKind={previewKind}
                  previewLabel={preview?.label || getDocLabel(firstDoc)}
                  previewSource={
                    preview?.sourceUrl || previewSource.url || docxSource.url
                  }
                  previewBlob={preview?.status === "docx" ? preview.blob : null}
                  previewFileName={
                    previewSource.doc?.filename ||
                    docxSource.doc?.filename ||
                    firstDoc?.filename ||
                    ""
                  }
                  truncateTitle
                  truncateNotes
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="bg-white border rounded-2xl px-4 py-12 text-center flex flex-col items-center gap-3"
          style={{ borderColor: "var(--color-border-primary)" }}
        >
          <span
            className="flex items-center justify-center w-12 h-12 rounded-full"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--color-brand-primary) 12%, transparent)",
            }}
          >
            <FiInbox size={22} style={{ color: "var(--color-brand-primary)" }} />
          </span>
          <div>
            <p className="m-0 text-base font-semibold text-gray-900">
              No lessons to show
            </p>
            <p className="m-0 mt-1 text-sm text-gray-500">
              There are no lessons uploaded for this subject yet.
            </p>
          </div>
        </div>
      )}

      {/* Pagination is only useful once there is more than one page. */}
      {showPagination && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={goToPage}
          disabled={loading}
        />
      )}
    </div>
  );
};

export default AllLessonsPage;
