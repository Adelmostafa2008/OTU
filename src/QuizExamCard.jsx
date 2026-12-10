import { useNavigate } from "react-router-dom";
import { ListRowSkeleton } from "./Skeleton";
import api from "./AxiosHelper";

const getDaysLeft = (dateString) => {
  if (!dateString) return null;
  const eventDate = new Date(dateString);
  if (isNaN(eventDate.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  eventDate.setHours(0, 0, 0, 0);
  const diffTime = eventDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return -1;
  if (diffDays === 0) return 0;
  return diffDays;
};

const formatDateDisplay = (dateString) => {
  if (!dateString) return null;
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  const options = { year: "numeric", month: "short", day: "numeric" };
  return date.toLocaleDateString(undefined, options);
};

const QuizExamCard = ({
  quizzes = [],
  loading = false,
  truncateTitles = false,
  readOnly = false,
}) => {
  const navigate = useNavigate();
  const displayItems = Array.isArray(quizzes) ? quizzes.slice(0, 5) : [];

  return (
    <article className="panel w-full overflow-hidden">
      <div
        className="flex items-center justify-between border-b px-4 py-3.5 sm:px-5"
        style={{ borderColor: "var(--color-border-primary)" }}
      >
        <h3 className="section-title">Quizzes &amp; exams</h3>
      </div>

      <div className="space-y-2 p-3 sm:p-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <ListRowSkeleton key={`quiz-skeleton-${index}`} />
          ))
        ) : displayItems.length === 0 ? (
          <p
            className="m-0 rounded-lg border border-dashed px-4 py-6 text-center text-sm text-gray-500"
            style={{ borderColor: "var(--color-border-primary)" }}
          >
            No quizzes scheduled yet.
          </p>
        ) : (
          displayItems.map((item, index) => {
            const id = item.id || item._id || index;
            const title = item.title || item.name || "Untitled Quiz";
            const date =
              item.quizdate || item.date || item.quizDate || item.QuizDate || item.createdAt || "";
            const daysLeft = getDaysLeft(date);
            const formattedDate = formatDateDisplay(date);

            if (daysLeft === -1) {
              if (!readOnly && id && id !== "0" && id !== 0) {
                api.delete(`/Quizzes/${id}`).catch(() => {});
              }
              return null;
            }

            if (id === 0 || id === "0") {
              return (
                <div
                  key={id}
                  className="rounded-lg border border-dashed px-4 py-3 text-sm text-gray-500"
                  style={{ borderColor: "var(--color-border-primary)" }}
                >
                  {title || "No quizzes scheduled yet"}
                </div>
              );
            }

            return (
              <button
                key={id}
                onClick={() => navigate(`/quiz/${id}`, { state: { quiz: item } })}
                className="list-row cursor-pointer"
              >
                <span
                  className={`list-row-title ${
                    truncateTitles ? "truncate" : "break-words"
                  }`}
                  title={truncateTitles ? title : undefined}
                >
                  {title}
                </span>
                <span className="list-row-meta">
                  <span>{formattedDate || date || "No date"}</span>
                  {daysLeft !== null ? (
                    <span
                      className="font-semibold"
                      style={{ color: "var(--color-brand-primary-dark)" }}
                    >
                      {daysLeft === 0
                        ? "Today"
                        : `${daysLeft} day${daysLeft !== 1 ? "s" : ""} left`}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })
        )}
      </div>

      {Array.isArray(quizzes) && quizzes.length > 5 ? (
        <div className="px-3 pb-3 sm:px-4 sm:pb-4">
          <button
            type="button"
            onClick={() => navigate("/quizzes")}
            className="btn btn-quiet btn-sm w-full"
          >
            Show all
          </button>
        </div>
      ) : null}
    </article>
  );
};

export default QuizExamCard;
