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
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight">
            Dashboard
          </h1>
          <p className="m-0 mt-2 text-sm sm:text-base text-gray-500">
            Your overview at a glance.
          </p>
        </div>
      </div>

      {isGuest && (
        <div
          className="rounded-xl border bg-white px-4 py-3 sm:px-5 sm:py-4"
          style={{
            borderColor: "var(--color-border-primary)",
            borderLeft: "4px solid #91b141",
          }}
        >
          <p className="m-0 text-sm sm:text-base font-medium text-gray-700">
            As a guest user you are only authorized to read and preveiw pages , you can't perform any other action
          </p>
        </div>
      )}

      <section
        className="bg-white border rounded-2xl p-4 sm:p-6"
        style={{ borderColor: "var(--color-border-primary)", boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 m-0">
            Newest Lesson Uploads
          </h2>
        </div>
        <div className="flex items-center gap-3 w-full">
          <button
            onClick={() => handleScroll("left")}
            className={`hidden sm:inline-flex flex-shrink-0 p-2.5 rounded-full border bg-white transition-all ${canScrollLeft ? "hover:bg-gray-50 cursor-pointer" : "opacity-40 cursor-not-allowed"}`}
            style={{ borderColor: "var(--color-border-primary)" }}
            aria-label="Previous lessons"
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
                  className="flex-shrink-0 w-[280px] sm:w-[300px] md:w-[320px] h-64"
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
                    className="flex-shrink-0 w-[280px] sm:w-[300px] md:w-[320px] h-64 cursor-pointer"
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
                className="w-full h-64 flex items-center justify-center bg-gray-50 border rounded-2xl text-gray-500 text-sm"
                style={{ borderColor: "var(--color-border-primary)" }}
              >
                No lessons available
              </div>
            )}
            {(isGuest || showSeeMore) && dashboardLessons.length >= 5 && (
              <div
                className="flex-shrink-0 w-[280px] sm:w-[300px] md:w-[320px] h-64 flex items-center justify-center bg-gray-50 border rounded-2xl"
                style={{ borderColor: "var(--color-border-primary)" }}
              >
                <button
                  onClick={handleSeeMore}
                  className="px-6 py-3 bg-white border rounded-xl text-gray-900 font-semibold hover:bg-gray-50 transition-colors"
                  style={{ borderColor: "var(--color-border-primary)" }}
                >
                  See more
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => handleScroll("right")}
            className={`hidden sm:inline-flex flex-shrink-0 p-2.5 rounded-full border bg-white transition-all ${canScrollRight ? "hover:bg-gray-50 cursor-pointer" : "opacity-40 cursor-not-allowed"}`}
            style={{ borderColor: "var(--color-border-primary)" }}
            aria-label="Next lessons"
            disabled={!canScrollRight}
          >
            <FiChevronRight size={20} />
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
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
