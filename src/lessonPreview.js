import axios from "axios";
import { pickField, toSavedDocs } from "./contentUtils";

// Preview files live in the same cloud storage as lesson files, so they are
// requested as blobs exactly like LessonDetailsPage does.
const previewClient = axios.create();

export const IMAGE_PREVIEW_EXTS = [
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "bmp",
  "svg",
  "avif",
  "ico",
];
export const DOCX_PREVIEW_EXTS = ["docx", "doc"];

export const getPreviewExt = (value) => {
  if (typeof value !== "string" || !value) return "";
  let pathname;
  try {
    pathname = new URL(value).pathname;
  } catch {
    pathname = value.split("?")[0].split("#")[0];
  }
  let base = pathname.split("/").pop() || "";
  try {
    base = decodeURIComponent(base);
  } catch {
    // keep the raw name when it is not valid percent-encoding
  }
  const idx = base.lastIndexOf(".");
  return idx < 0 ? "" : base.slice(idx + 1).toLowerCase();
};

// The API has shipped this field both as "previewurl" and as "preveiwurl",
// with inconsistent casing, so match the key the same way every time.
const PREVIEW_URL_KEYS = ["previewurl", "preveiwurl", "previewuri", "preveiwuri"];

const normalizeLessonKey = (key) => String(key).toLowerCase().replace(/[^a-z]/g, "");

const getLessonFieldValue = (lesson, keys) => {
  if (!lesson || typeof lesson !== "object") return undefined;
  const match = Object.keys(lesson).find((key) => keys.includes(normalizeLessonKey(key)));
  return match === undefined ? undefined : lesson[match];
};

export const pickUrlValue = (value) => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    const lower = trimmed.toLowerCase();
    if (!trimmed || lower === "null" || lower === "undefined") return "";
    return trimmed;
  }
  if (Array.isArray(value)) return pickUrlValue(value[0]);
  if (value && typeof value === "object") {
    return pickUrlValue(
      value.url ?? value.Url ?? value.URL ?? value.href ?? value.Href ?? value.path ?? value.Path,
    );
  }
  return "";
};

// Documents arrive as descriptors: [{ filename, size, content_type }].
export const getLessonDocs = (lesson) =>
  toSavedDocs(pickField(lesson, "files", "docs", "UploadFiles"));

export const getDocLabel = (doc) => {
  const name = String(doc?.filename ?? "");
  const dot = name.lastIndexOf(".");
  if (dot >= 0 && dot < name.length - 1) return name.slice(dot + 1).toLowerCase();
  const type = String(doc?.content_type ?? "");
  return type.includes("/") ? type.split("/")[1].toLowerCase() : "";
};

const isImageDoc = (doc) => {
  const type = String(doc?.content_type ?? "");
  return IMAGE_PREVIEW_EXTS.includes(getDocLabel(doc)) || type.startsWith("image/");
};

// Storage urls are sent alongside the descriptors, in the same order.
const getLessonFileUrls = (lesson) => {
  const value = getLessonFieldValue(lesson, ["filesurls", "fileurls", "filesurl"]);
  if (Array.isArray(value)) return value.map(pickUrlValue).filter(Boolean);
  const single = pickUrlValue(value);
  return single ? [single] : [];
};

// The declared tab is authoritative, but older payloads omit it, so fall back
// to the fields that are actually populated. A document lesson must not be
// advertised as text just because it has no preview image.
export const getLessonContentKind = (lesson, docs) => {
  const declared = String(
    pickField(lesson, "UploadContentType", "uploadContentType", "upload_content_type") ?? "",
  )
    .trim()
    .toLowerCase();
  if (declared === "document" || declared === "documents") return "file";
  if (declared === "link" || declared === "text") return declared;

  const link = pickUrlValue(getLessonFieldValue(lesson, ["link", "uploadlink", "lessonlink"]));
  if (link) return "link";
  if ((docs ?? getLessonDocs(lesson)).length > 0) return "file";
  const text = pickField(lesson, "text", "UploadText");
  if (text !== null && text !== undefined && String(text).trim() !== "") return "text";
  return "empty";
};

// Only preview sources that can actually render an image are worth fetching:
// every other file would be a full download for a thumbnail that never shows.
const isDocxDoc = (doc) => DOCX_PREVIEW_EXTS.includes(getDocLabel(doc));

// Word documents cannot be shown as an <img>, so they get their own source
// lookup and are rendered with docx-preview instead.
export const getLessonDocxPreview = (lesson) => {
  const declared = pickUrlValue(getLessonFieldValue(lesson, PREVIEW_URL_KEYS));
  if (declared && DOCX_PREVIEW_EXTS.includes(getPreviewExt(declared))) {
    return { url: declared, doc: null };
  }

  const docs = getLessonDocs(lesson);
  const urls = getLessonFileUrls(lesson);
  for (let index = 0; index < docs.length; index += 1) {
    if (!isDocxDoc(docs[index])) continue;
    const url = urls[index] || "";
    if (url) return { url, doc: docs[index] };
  }

  const firstUrl = urls[0] || "";
  if (firstUrl && DOCX_PREVIEW_EXTS.includes(getPreviewExt(firstUrl))) {
    return { url: firstUrl, doc: docs[0] ?? null };
  }
  return { url: "", doc: null };
};

export const getLessonPreview = (lesson) => {
  const declared = pickUrlValue(getLessonFieldValue(lesson, PREVIEW_URL_KEYS));
  if (declared) return { url: declared, doc: null };

  const docs = getLessonDocs(lesson);
  const urls = getLessonFileUrls(lesson);
  for (let index = 0; index < docs.length; index += 1) {
    if (!isImageDoc(docs[index])) continue;
    const url = urls[index] || "";
    const ext = getPreviewExt(url);
    if (url && (!ext || IMAGE_PREVIEW_EXTS.includes(ext))) {
      return { url, doc: docs[index] };
    }
  }

  const firstUrl = urls[0] || "";
  if (firstUrl && IMAGE_PREVIEW_EXTS.includes(getPreviewExt(firstUrl))) {
    return { url: firstUrl, doc: docs[0] ?? null };
  }
  return { url: "", doc: null };
};

// Returns { status: "image" | "docx" | "unavailable", url?, blob?, sourceUrl, label, isObjectUrl? }
export const loadLessonPreview = async (url, label, kind = "auto") => {
  const ext = getPreviewExt(url) || String(label ?? "").toLowerCase();
  if (kind === "docx") {
    try {
      const res = await previewClient.get(url, { responseType: "blob", timeout: 20000 });
      if (res.data instanceof Blob) {
        return {
          status: "docx",
          blob: res.data,
          sourceUrl: url,
          label: ext || "docx",
        };
      }
      return { status: "unavailable", sourceUrl: url, label: ext || "docx" };
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn(`[lesson preview] FAILED ${url}`, error);
      }
      return { status: "unavailable", sourceUrl: url, label: ext || "docx" };
    }
  }
  // A known non-image extension never needs the bytes.
  if (ext && !IMAGE_PREVIEW_EXTS.includes(ext)) {
    return { status: "unavailable", sourceUrl: url, label: ext };
  }
  if (import.meta.env.DEV) {
    console.info(`[lesson preview] GET ${url}`);
  }
  try {
    const res = await previewClient.get(url, { responseType: "blob", timeout: 20000 });
    const blob = res.data;
    const blobType = typeof blob?.type === "string" ? blob.type : "";
    const isImage = blobType.startsWith("image/") || IMAGE_PREVIEW_EXTS.includes(ext);
    if (import.meta.env.DEV) {
      console.info(`[lesson preview] ${res.status} ${blobType || "unknown type"} <- ${url}`);
    }
    if (isImage && blob instanceof Blob) {
      return {
        status: "image",
        url: URL.createObjectURL(blob),
        sourceUrl: url,
        isObjectUrl: true,
        label: ext || blobType.split("/")[1] || "",
      };
    }
    return { status: "unavailable", sourceUrl: url, label: ext || blobType.split("/")[1] || "" };
  } catch (error) {
    if (import.meta.env.DEV) {
      console.warn(`[lesson preview] FAILED ${url}`, error);
    }
    // The bucket may be readable by <img> even when the fetch is blocked
    // (CORS), so image files still get a chance to render directly.
    if (IMAGE_PREVIEW_EXTS.includes(ext)) {
      return { status: "image", url, sourceUrl: url, label: ext };
    }
    return { status: "unavailable", sourceUrl: url, label: ext };
  }
};

// A card's preview is keyed by the lesson id, so every card keeps its own
// thumbnail while the list is paginated or refreshed.
export const collectLessonPreviewItems = (lessons) =>
  (Array.isArray(lessons) ? lessons : [])
    .map((item, index) => {
      const key = String(item?.id ?? item?._id ?? index);
      const image = getLessonPreview(item);
      if (image.url) {
        return { key, url: image.url, label: getDocLabel(image.doc), kind: "image" };
      }
      const docx = getLessonDocxPreview(item);
      if (docx.url) {
        return {
          key,
          url: docx.url,
          label: getDocLabel(docx.doc) || getPreviewExt(docx.url),
          kind: "docx",
        };
      }
      return null;
    })
    .filter(Boolean);
