import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import QuizExamCard from "./QuizExamCard";
import OnlineMeetingCard from "./OnlineMeetingCard";
import AssignmentCard from "./AssignmentCard";
import LessonCard from "./LessonCard";
import { LessonCardSkeleton } from "./Skeleton";
import api from "./AxiosHelper";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useAuth } from "./AuthContext";
import { extractList } from "./listPagination";
import {
  guestAssignments,
  guestLessons,
  guestMeetings,
  guestQuizzes,
} from "./props";
import {
  collectLessonPreviewItems,
  getDocLabel,
  getLessonContentKind,
  getLessonDocs,
  getLessonDocxPreview,
  getLessonPreview,
  loadLessonPreview,
} from "./lessonPreview";

const HomePage = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [lessons, setLessons] = useState([]);
  const scrollContainerRef = useRef(null);
  const [showSeeMore, setShowSeeMore] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [quizzes, setQuizzes] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loadingLessons, setLoadingLessons] = useState(true);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);
  const [loadingMeetings, setLoadingMeetings] = useState(true);
  const [loadingAssignments, setLoadingAssignments] = useState(true);
  const [lessonPreviews, setLessonPreviews] = useState({});
  const previewUrlsRef = useRef([]);

  const isGuest = String(user?.role ?? "").toLowerCase() === "guest";

  // Guests never see live data: the dashboard is populated from the sample
  // content in props.js while an account with a real role uses the API.
  const dashboardLessons = isGuest ? guestLessons : lessons;
  const dashboardQuizzes = isGuest ? guestQuizzes : quizzes;
  const dashboardMeetings = isGuest ? guestMeetings : meetings;
  const dashboardAssignments = isGuest ? guestAssignments : assignments;
  const lessonsLoading = !isGuest && loadingLessons;
  const quizzesLoading = !isGuest && loadingQuizzes;
  const meetingsLoading = !isGuest && loadingMeetings;
  const assignmentsLoading = !isGuest && loadingAssignments;

  const checkScroll = () => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    setCanScrollLeft(container.scrollLeft > 0);
    setCanScrollRight(
      container.scrollLeft + container.clientWidth < container.scrollWidth - 1,
    );
  };

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
  }, [user, navigate, loading]);

  useEffect(() => {
    if (loading || !user) return;
    if (isGuest) return;
    let cancelled = false;
    const fetchLessons = async () => {
      setLoadingLessons(true);
      try {
        const userId = user?.id || user?.userId || user?._id;
        let response;
        if (userId !== undefined && userId !== null && userId !== "") {
          response = await api.get(`/Student/getlatest/${userId}`, { timeout: 15000 });
        }
        if (cancelled) return;
        const lessonData = response?.data;
        if (!lessonData || (Array.isArray(lessonData) && lessonData.length === 0)) {
          setLessons([]);
          setShowSeeMore(false);
          setLessonPreviews({});
          return;
        }
        const data = Array.isArray(lessonData) ? lessonData : lessonData ? [lessonData] : [];
        setLessons(data);
        setShowSeeMore(Array.isArray(data) && data.length >= 5);

        previewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        previewUrlsRef.current = [];
        const previewItems = collectLessonPreviewItems(data);
        setLessonPreviews(
          Object.fromEntries(previewItems.map((item) => [item.key, { status: "loading" }])),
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

        setTimeout(() => {
          if (!cancelled) checkScroll();
        }, 100);
      } catch {
        if (!cancelled) {
          setLessons([]);
          setShowSeeMore(false);
        }
      } finally {
        if (!cancelled) {
          setLoadingLessons(false);
        }
      }
    };

    fetchLessons();
    return () => {
      cancelled = true;
    };
  }, [user, loading, isGuest]);

  useEffect(() => {
    if (loading || !user) return;
    if (isGuest) return;
    let cancelled = false;
    const fetchQuizzes = async () => {
      setLoadingQuizzes(true);
      try {
        const userId = user?.id || user?.userId || user?._id;
        let res;
        if (userId !== undefined && userId !== null && userId !== "") {
          res = await api.get(`/Student/quiz/${userId}`, {
            params: { card: true },
            timeout: 15000,
          });
        }
        if (cancelled) return;
        // `card=true` asks for the full dashboard list, not a paged one.
        setQuizzes(extractList(res?.data, "quizzes"));
      } catch {
        if (!cancelled) {
          setQuizzes([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingQuizzes(false);
        }
      }
    };

    fetchQuizzes();
    return () => {
      cancelled = true;
    };
  }, [user, loading, isGuest]);

  useEffect(() => {
    if (loading || !user) return;
    if (isGuest) return;
    let cancelled = false;
    const fetchMeetings = async () => {
      setLoadingMeetings(true);
      try {
        const userId = user?.id || user?.userId || user?._id;
        let res;
        if (userId !== undefined && userId !== null && userId !== "") {
          res = await api.get(`/Student/meeting/${userId}`, {
            params: { card: true },
            timeout: 15000,
          });
        }
        if (cancelled) return;
        // `card=true` asks for the full dashboard list, not a paged one.
        setMeetings(extractList(res?.data, "meetings"));
      } catch {
        if (!cancelled) {
          setMeetings([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingMeetings(false);
        }
      }
    };

    fetchMeetings();
    return () => {
      cancelled = true;
    };
  }, [user, loading, isGuest]);

  useEffect(() => {
    if (loading || !user) return;
    if (isGuest) return;
    let cancelled = false;
    const fetchAssignments = async () => {
      setLoadingAssignments(true);
      try {
        const userId = user?.id || user?.userId || user?._id;
        let res;
        if (userId !== undefined && userId !== null && userId !== "") {
          res = await api.get(`/Student/assignment/all/${userId}`, {
            params: { card: true },
            timeout: 15000,
          });
        }
        if (cancelled) return;
        // `card=true` asks for the full dashboard list, not a paged one.
        setAssignments(extractList(res?.data, "assignments"));
      } catch {
        if (!cancelled) {
          setAssignments([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingAssignments(false);
        }
      }
    };

    fetchAssignments();
    return () => {
      cancelled = true;
    };
  }, [user, loading, isGuest]);

  const handleScroll = (direction) => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    if (direction === "left" && !canScrollLeft) return;
    if (direction === "right" && !canScrollRight) return;
    const scrollAmount = 320;
    if (direction === "left") {
      container.scrollBy({ left: -scrollAmount, behavior: "smooth" });
    } else {
      container.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
    setTimeout(() => {
      checkScroll();
    }, 300);
  };

  const handleSeeMore = () => {
    navigate("/subjects");
  };

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      previewUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    checkScroll();
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener("scroll", checkScroll);
      return () => container.removeEventListener("scroll", checkScroll);
    }
  }, [dashboardLessons]);

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">
          Your latest lessons, quizzes, assignments and meetings in one place.
        </p>
      </div>

      {isGuest && (
        <div
          className="rounded-xl border bg-white px-4 py-3"
          style={{
            borderColor: "var(--color-border-primary)",
            borderLeft: "3px solid var(--color-brand-primary-dark)",
          }}
        >
          <p className="m-0 text-sm leading-relaxed text-gray-700">
            <span className="font-semibold text-gray-900">Guest preview. </span>
            You can browse and read content, but uploading, editing and downloading
            are disabled.
          </p>
        </div>
      )}

      <section className="panel p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="section-title">Newest lesson uploads</h2>
          <span className="hidden text-xs text-gray-500 sm:inline">
            Scroll to see the latest uploads for your courses
          </span>
        </div>
        <div className="flex items-center gap-3 w-full">
          <button
            type="button"
            onClick={() => handleScroll("left")}
            className={`hidden h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border bg-white transition-colors sm:inline-flex ${canScrollLeft ? "cursor-pointer hover:bg-gray-50" : "cursor-not-allowed opacity-40"}`}
            style={{ borderColor: "var(--color-border-secondary)" }}
            aria-label="Scroll to newer lessons"
            disabled={!canScrollLeft}
          >
            <FiChevronLeft size={20} />
          </button>

          <div
            ref={scrollContainerRef}
            onScroll={checkScroll}
            className="flex-1 w-full overflow-x-auto overflow-y-hidden flex gap-4 scroll-smooth [&::-webkit-scrollbar]:hidden py-1"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {lessonsLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={`lesson-skeleton-${index}`}
                  className="h-64 w-[15.5rem] flex-shrink-0 sm:w-[18rem]"
                >
                  <LessonCardSkeleton />
                </div>
              ))
            ) : dashboardLessons.length > 0 ? (
              dashboardLessons.map((lesson, i) => {
                const previewKey = String(lesson?.id ?? lesson?._id ?? i);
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
                return (
                  <div
                    key={lesson.id || lesson._id || i}
                    className="h-64 w-[15.5rem] flex-shrink-0 cursor-pointer sm:w-[18rem]"
                    onClick={() => navigate(`/lesson/${lesson.id || lesson._id}`)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") navigate(`/lesson/${lesson.id || lesson._id}`);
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
                        preview?.sourceUrl ||
                        previewSource.url ||
                        docxSource.url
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
              })
            ) : (
              <div
                className="flex h-64 w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-4 text-center"
                style={{ borderColor: "var(--color-border-primary)" }}
              >
                <span className="text-sm font-semibold text-gray-700">No lessons yet</span>
                <span className="max-w-xs text-xs leading-relaxed text-gray-500">
                  Lessons uploaded for your year and division will appear here.
                </span>
              </div>
            )}
            {(isGuest || showSeeMore) && dashboardLessons.length >= 5 && (
              <div
                className="flex h-64 w-[15.5rem] flex-shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 text-center sm:w-[18rem]"
                style={{ borderColor: "var(--color-border-primary)" }}
              >
                <span className="text-sm font-semibold text-gray-700">
                  Looking for an older upload?
                </span>
                <button type="button" onClick={handleSeeMore} className="btn btn-secondary btn-sm">
                  Browse subjects
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleScroll("right")}
            className={`hidden h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border bg-white transition-colors sm:inline-flex ${canScrollRight ? "cursor-pointer hover:bg-gray-50" : "cursor-not-allowed opacity-40"}`}
            style={{ borderColor: "var(--color-border-secondary)" }}
            aria-label="Scroll to older lessons"
            disabled={!canScrollRight}
          >
            <FiChevronRight size={20} />
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <QuizExamCard
          quizzes={dashboardQuizzes || []}
          loading={quizzesLoading}
          truncateTitles
          readOnly={isGuest}
        />
        <AssignmentCard
          assignments={dashboardAssignments || []}
          loading={assignmentsLoading}
          truncateTitles
          readOnly={isGuest}
        />
        <OnlineMeetingCard
          meetings={dashboardMeetings || []}
          loading={meetingsLoading}
          truncateTitles
          readOnly={isGuest}
        />
      </div>
    </div>
  );
};

export default HomePage;
