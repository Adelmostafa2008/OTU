// Shared lesson type badge styling so every lesson view (newest uploads cards,
// expanded subject rows) renders lecture / lab identically.
export const getLessonTypeStyle = (type) => {
  const key = type == null ? "" : String(type).trim().toLowerCase();
  if (key === "lecture") {
    return "bg-blue-500/15 border-blue-500 text-blue-700";
  }
  if (key === "lab") {
    return "bg-red-500/15 border-red-500 text-red-700";
  }
  return key ? "bg-gray-500/15 border-gray-500 text-gray-700" : "";
};
