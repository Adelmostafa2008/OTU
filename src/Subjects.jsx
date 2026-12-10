import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiAlertCircle, FiChevronDown, FiFolder, FiInbox } from "react-icons/fi";
import api from "./AxiosHelper";
import { useAuth } from "./AuthContext";
import { getGuestSubjectLessons, guestSubjects } from "./props";
import { Skeleton } from "./Skeleton";
import { getLessonTypeStyle } from "./lessonTypeStyles";
import { pickField } from "./contentUtils";

// Subject names come back exactly as stored, often in lower case, so the first
// letter is capitalised for display. The value sent back to the API is always
// the untouched name.
const capitalizeName = (name) => {
  const trimmed = String(name ?? "").trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : "";
};

const getSubjectName = (item) =>
  typeof item === "string"
    ? item
    : item?.name ?? item?.subject ?? item?.subjectName ?? "";

const getLessonType = (lesson) =>
  pickField(lesson, "type", "Type", "lessonType", "LessonType", "lesson_type", "kind");

const getLessonId = (lesson) => lesson?.id ?? lesson?._id ?? lesson?.ID;

const getLessonTitle = (lesson) =>
  String(pickField(lesson, "title", "Title") ?? "").trim();

const getLessonNotes = (lesson) => {
  const notes = pickField(lesson, "notes", "Notes", "description", "Description");
  if (notes === null || notes === undefined) return "";
  return String(notes).trim();
};

const LessonTileSkeleton = () => (
  <div
    className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3.5"
    style={{ borderColor: "var(--color-border-primary)" }}
    aria-hidden="true"
  >
    <div className="flex-1 space-y-2">
      <Skeleton className="h-3.5 w-2/5" />
      <Skeleton className="h-3 w-4/5" />
    </div>
    <Skeleton className="h-6 w-16 rounded-md flex-shrink-0" />
  </div>
);

const LessonTile = ({ lesson, onOpen }) => {
  const title = getLessonTitle(lesson);
  const notes = getLessonNotes(lesson);
  const type = getLessonType(lesson);
  const typeLabel = type == null ? "" : String(type).trim();

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen?.();
        }
      }}
      className="list-row cursor-pointer"
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span
          className="list-row-title"
          title={title || undefined}
          style={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {title || "Untitled lesson"}
        </span>
        <span
          className={`list-row-note ${notes ? "" : "italic"}`}
          title={notes || undefined}
        >
          {notes || "No notes for this lesson."}
        </span>
      </span>

      {typeLabel ? (
        <span
          className={`inline-flex items-center justify-center justify-self-start rounded-md border px-2.5 py-1 text-xs font-semibold leading-none ${getLessonTypeStyle(
            typeLabel,
          )}`}
          aria-label={`Lesson type: ${typeLabel}`}
        >
          {typeLabel}
        </span>
      ) : null}
    </div>
  );
};

const Subjects = () => {
  const navigate = useNavigate();
  const { user, isGuest } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openSubjects, setOpenSubjects] = useState({});
  const [subjectLessons, setSubjectLessons] = useState({});
  // Per-subject request counter, so a response that lands after the subject was
  // collapsed (or reopened) never overwrites the current state.
  const requestIds = useRef({});
  const userId = user?.id || user?.userId || user?._id;

  useEffect(() => {
    // Guests browse the sample data in props.js, so nothing is requested.
    if (isGuest) return;
    if (userId === undefined || userId === null || userId === "") return;

    let cancelled = false;
    const fetchSubjects = async () => {
      try {
        const res = await api.get(`/Student/subjects/${userId}`, { timeout: 15000 });
        if (cancelled) return;
        const data = res?.data;
        const list = Array.isArray(data) ? data : data ? [data] : [];
        setSubjects(
          list.map(getSubjectName).filter((name) => String(name).trim() !== ""),
        );
        setError("");
      } catch {
        if (cancelled) return;
        setSubjects([]);
        setError("Couldn't load your subjects. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSubjects();
    return () => {
      cancelled = true;
    };
  }, [userId, isGuest]);

  const fetchSubjectLessons = async (name) => {
    if (isGuest) {
      setSubjectLessons((prev) => ({
        ...prev,
        [name]: { loading: false, error: "", lessons: getGuestSubjectLessons(name) },
      }));
      return;
    }

    if (userId === undefined || userId === null || userId === "") return;

    const requestId = (requestIds.current[name] ?? 0) + 1;
    requestIds.current[name] = requestId;
    setSubjectLessons((prev) => ({
      ...prev,
      [name]: { loading: true, error: "", lessons: [] },
    }));

    try {
      // The subject is passed exactly as the subjects endpoint returned it.
      const res = await api.get(`/Student/getlatest/${userId}`, {
        params: { subject: name },
        timeout: 15000,
      });
      if (requestIds.current[name] !== requestId) return;
      const data = res?.data;
      const lessons = Array.isArray(data) ? data : data ? [data] : [];
      setSubjectLessons((prev) => ({
        ...prev,
        [name]: { loading: false, error: "", lessons },
      }));
    } catch {
      if (requestIds.current[name] !== requestId) return;
      setSubjectLessons((prev) => ({
        ...prev,
        [name]: {
          loading: false,
          error: "Couldn't load the lessons for this subject. Please try again.",
          lessons: [],
        },
      }));
    }
  };

  const toggleSubject = (name) => {
    const isOpen = Boolean(openSubjects[name]);
    setOpenSubjects((prev) => ({ ...prev, [name]: !isOpen }));

    if (isOpen) {
      // Invalidate any in-flight request for a subject being collapsed.
      requestIds.current[name] = (requestIds.current[name] ?? 0) + 1;
      return;
    }
    fetchSubjectLessons(name);
  };

  const displaySubjects = isGuest ? guestSubjects : subjects;
  const showSkeleton = !isGuest && loading && Boolean(userId);

  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <div className="page-header">
        <h1 className="page-title">Subjects</h1>
        <p className="page-subtitle">Browse your enrolled subjects and their latest lessons.</p>
      </div>

      {error && (
        <div
          className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm text-gray-700"
          style={{ borderColor: "var(--color-border-primary)" }}
        >
          <FiAlertCircle size={18} style={{ color: "var(--color-error-icon)" }} />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4 w-full">
        {showSkeleton ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div
              key={`subject-skeleton-${index}`}
              className="h-[88px] animate-pulse rounded-xl border"
              style={{ borderColor: "var(--color-border-primary)" }}
            />
          ))
        ) : displaySubjects.length > 0 ? (
          displaySubjects.map((name, index) => {
            const isOpen = Boolean(openSubjects[name]);
            const lessonState = subjectLessons[name];
            const lessons = lessonState?.lessons ?? [];
            const isLoadingLessons = Boolean(lessonState?.loading);
            const showAll = lessons.length > 4;

            return (
              <div
                key={`${name}-${index}`}
                className="w-full min-w-0 overflow-hidden rounded-xl border bg-white"
                style={{
                  borderColor: isOpen
                    ? "color-mix(in srgb, var(--color-brand-primary) 55%, var(--color-border-primary))"
                    : "var(--color-border-primary)",
                  boxShadow: isOpen ? "var(--shadow-card)" : "none",
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleSubject(name)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center gap-4 p-4 sm:p-5 text-left cursor-pointer hover:bg-gray-50/70 transition-colors"
                >
                  <span
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg sm:h-11 sm:w-11"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--color-brand-primary) 12%, transparent)",
                    }}
                  >
                    <FiFolder
                      style={{ color: "var(--color-brand-primary-dark)" }}
                      size={20}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold text-gray-900 sm:text-base">
                      {capitalizeName(name)}
                    </span>
                    <span className="mt-0.5 block text-xs text-gray-500">
                      {isOpen ? "Hide latest lessons" : "Show latest lessons"}
                    </span>
                  </span>
                  <FiChevronDown
                    size={20}
                    aria-hidden="true"
                    className={`ml-2 flex-shrink-0 text-gray-500 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : "rotate-0"
                    }`}
                  />
                </button>

                {/* Height is animated with a 0fr -> 1fr grid row so the panel
                    grows and shrinks smoothly without a hard-coded max-height. */}
                <div
                  className={`grid w-full min-w-0 transition-[grid-template-rows,opacity] duration-300 ease-out ${
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden min-h-0 w-full min-w-0">
                    <div
                      className="border-t px-4 sm:px-5 py-4 space-y-3"
                      style={{ borderColor: "var(--color-border-primary)" }}
                    >
                      {isLoadingLessons ? (
                        Array.from({ length: 3 }).map((__, skeletonIndex) => (
                          <LessonTileSkeleton key={`lesson-skeleton-${skeletonIndex}`} />
                        ))
                      ) : lessonState?.error ? (
                        <div
                          className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm text-gray-700"
                          style={{ borderColor: "var(--color-border-primary)" }}
                        >
                          <FiAlertCircle
                            size={18}
                            style={{ color: "var(--color-error-icon)" }}
                          />
                          <span>{lessonState.error}</span>
                        </div>
                      ) : lessons.length > 0 ? (
                        <>
                          {lessons.map((lesson, lessonIndex) => {
                            const lessonId = getLessonId(lesson);
                            return (
                              <LessonTile
                                key={String(
                                  lessonId ?? `${name}-lesson-${lessonIndex}`,
                                )}
                                lesson={lesson}
                                onOpen={
                                  lessonId === undefined || lessonId === null
                                    ? undefined
                                    : () => navigate(`/lesson/${lessonId}`)
                                }
                              />
                            );
                          })}
                          {showAll && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate("/all-lessons", {
                                  state: { subject: name, userId },
                                })
                              }
                              className="btn btn-quiet w-full"
                            >
                              Show all lessons
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="py-6 text-center text-sm text-gray-500">
                          No lessons uploaded for this subject yet.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div
            className="panel-flat flex flex-col items-center gap-3 px-4 py-12 text-center"
          >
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
                No subjects yet
              </p>
              <p className="m-0 mt-1 text-sm text-gray-500">
                Subjects appear here once an instructor uploads a lesson for your year and division.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Subjects;
