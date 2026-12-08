import { useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

// Bubbles are h-9 w-9 with a gap-1.5 row; an ellipsis is narrower, so sizing
// every slot as a bubble keeps the row inside the space that is measured.
const SLOT_WIDTH = 36;
const SLOT_GAP = 6;
// "1 … current … last" is the smallest row that still makes sense.
const MIN_SLOTS = 5;
const MAX_SLOTS = 7;

const toPageNumber = (value, fallback = 1) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.floor(parsed));
};

// How many bubbles fit in the space the control actually has. The row is
// truncated to that count, so a narrow screen (or a huge page count) still
// reads "1 2 3 4 … 10" instead of wrapping or overflowing.
const getMaxSlots = (width) => {
  if (!Number.isFinite(width) || width <= 0) return MAX_SLOTS;
  const fits = Math.floor((width + SLOT_GAP) / (SLOT_WIDTH + SLOT_GAP));
  return Math.min(MAX_SLOTS, Math.max(MIN_SLOTS, fits));
};

// Numbers are shown as clickable bubbles, so only the edges and the pages
// around the current one are kept. A gap becomes an ellipsis instead of a
// hundred buttons.
const getPageItems = (page, totalPages, maxSlots) => {
  if (totalPages <= maxSlots) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  // The first and the last page plus up to two gaps are always kept; what is
  // left surrounds the current page.
  const windowSize = Math.max(1, maxSlots - 4);
  let start = page - Math.floor(windowSize / 2);
  let end = start + windowSize - 1;
  if (start < 2) {
    start = 2;
    end = start + windowSize - 1;
  }
  if (end > totalPages - 1) {
    end = totalPages - 1;
    start = end - windowSize + 1;
  }

  const items = [1];
  if (start > 3) items.push("start-gap");
  // A single hidden page reads better as itself than as an ellipsis.
  else if (start === 3) items.push(2);
  for (let pageNumber = start; pageNumber <= end; pageNumber += 1) {
    items.push(pageNumber);
  }
  if (end < totalPages - 2) items.push("end-gap");
  else if (end === totalPages - 2) items.push(totalPages - 1);
  items.push(totalPages);
  return items;
};

const Pagination = ({
  page = 1,
  totalPages = 1,
  onPageChange,
  disabled = false,
  plain = false,
  className = "",
}) => {
  const safeTotal = Math.max(1, toPageNumber(totalPages, 1));
  const safePage = Math.min(toPageNumber(page, 1), safeTotal);

  // The bubbles row is measured so the number of them follows the width the
  // control got, not just the page count.
  const slotsRef = useRef(null);
  const [rowWidth, setRowWidth] = useState(0);

  useEffect(() => {
    const node = slotsRef.current;
    if (!node) return undefined;

    const measure = (width) => {
      if (Number.isFinite(width) && width > 0) setRowWidth(width);
    };

    measure(node.getBoundingClientRect().width);
    if (typeof ResizeObserver === "undefined") return undefined;

    const observer = new ResizeObserver((entries) => {
      entries.forEach((entry) => measure(entry.contentRect.width));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [safeTotal]);

  // A single page needs no controls at all.
  if (safeTotal <= 1) return null;

  const goTo = (nextPage) => {
    if (disabled) return;
    const target = Math.min(Math.max(1, toPageNumber(nextPage, 1)), safeTotal);
    if (target !== safePage) onPageChange?.(target);
  };

  const pageButtonClass =
    "inline-flex h-9 w-9 items-center justify-center rounded-full border text-sm font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer";

  // `plain` drops the card chrome so the control can sit inside a panel footer.
  const surfaceClass = plain
    ? "flex flex-col items-center gap-3 sm:flex-row sm:justify-between"
    : "flex flex-col items-center gap-3 rounded-2xl border bg-white px-3 py-3 sm:flex-row sm:justify-between sm:px-4";

  return (
    <nav
      aria-label="Pagination"
      className={`${surfaceClass} ${className}`}
      style={
        plain
          ? undefined
          : {
              borderColor: "var(--color-border-primary)",
              boxShadow: "var(--shadow-card)",
            }
      }
    >
      <button
        type="button"
        onClick={() => goTo(safePage - 1)}
        disabled={disabled || safePage <= 1}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border bg-white px-3.5 py-2 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer sm:w-auto"
        style={{ borderColor: "var(--color-border-primary)" }}
      >
        <FiChevronLeft size={16} aria-hidden="true" />
        Previous
      </button>

      <div ref={slotsRef} className="w-full min-w-0 sm:w-auto sm:flex-1">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {getPageItems(safePage, safeTotal, getMaxSlots(rowWidth)).map((item) => {
            if (typeof item !== "number") {
              return (
                <span
                  key={item}
                  aria-hidden="true"
                  className="inline-flex h-9 w-6 items-end justify-center pb-2 text-sm font-semibold text-gray-400 select-none"
                >
                  &hellip;
                </span>
              );
            }

            const isActive = item === safePage;

            return (
              <button
                key={item}
                type="button"
                onClick={() => goTo(item)}
                disabled={disabled || isActive}
                aria-current={isActive ? "page" : undefined}
                aria-label={`Page ${item}`}
                className={pageButtonClass}
                style={
                  isActive
                    ? {
                        backgroundColor: "var(--color-brand-primary)",
                        borderColor: "var(--color-brand-primary)",
                        color: "#111827",
                        boxShadow:
                          "0 4px 14px color-mix(in srgb, var(--color-brand-primary) 45%, transparent)",
                        cursor: "default",
                      }
                    : {
                        backgroundColor: "#ffffff",
                        borderColor: "var(--color-border-primary)",
                        color: "#374151",
                      }
                }
                onMouseEnter={(event) => {
                  if (isActive) return;
                  event.currentTarget.style.borderColor =
                    "color-mix(in srgb, var(--color-brand-primary) 60%, var(--color-border-primary))";
                  event.currentTarget.style.backgroundColor =
                    "color-mix(in srgb, var(--color-brand-primary) 8%, #ffffff)";
                }}
                onMouseLeave={(event) => {
                  if (isActive) return;
                  event.currentTarget.style.borderColor =
                    "var(--color-border-primary)";
                  event.currentTarget.style.backgroundColor = "#ffffff";
                }}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => goTo(safePage + 1)}
        disabled={disabled || safePage >= safeTotal}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border bg-white px-3.5 py-2 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer sm:w-auto"
        style={{ borderColor: "var(--color-border-primary)" }}
      >
        Next
        <FiChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
};

export default Pagination;
