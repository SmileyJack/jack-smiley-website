import {onObjectFinalized} from "firebase-functions/v2/storage";
import {initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {PDFParse} from "pdf-parse";
import * as logger from "firebase-functions/logger";

initializeApp();

const ESSAYS_PREFIX = "essays/";

/**
 * Converts a filename into a URL-safe slug.
 * @param {string} name - The raw filename (without extension).
 * @return {string} A lowercase, hyphen-separated slug.
 */
function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Converts a hyphenated slug into a human-readable title.
 * @param {string} slug - The slug to convert.
 * @return {string} A title-cased string with spaces.
 */
function titleCase(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Escapes HTML special characters in plain text.
 * @param {string} text - The raw text to escape.
 * @return {string} HTML-safe text.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Converts plain text into paragraph-wrapped, HTML-escaped markup.
 * @param {string} text - The raw extracted PDF text.
 * @return {string} HTML markup built from the text's paragraphs.
 */
function textToHtml(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("\n");
}

export const onEssayPdfUploaded = onObjectFinalized(
  {memory: "512MiB", timeoutSeconds: 120},
  async (event) => {
    const filePath = event.data.name;
    const contentType = event.data.contentType ?? "";

    const isPdfPath = filePath.toLowerCase().endsWith(".pdf");
    if (!filePath.startsWith(ESSAYS_PREFIX) || !isPdfPath) {
      return;
    }
    if (contentType && !contentType.includes("pdf")) {
      return;
    }

    const bucket = getStorage().bucket(event.data.bucket);
    const [buffer] = await bucket.file(filePath).download();

    const parser = new PDFParse({data: buffer});
    const {text} = await parser.getText();
    await parser.destroy();

    const fileName = filePath
      .slice(ESSAYS_PREFIX.length)
      .replace(/\.pdf$/i, "");
    const id = slugify(fileName);

    const customMetadata = event.data.metadata ?? {};
    const title = customMetadata.title ?? titleCase(id);
    const date =
      customMetadata.date ??
      new Date(event.data.timeCreated ?? Date.now()).toISOString().slice(0, 10);
    const description =
      customMetadata.description ??
      text.trim().replace(/\s+/g, " ").slice(0, 200);

    await getFirestore()
      .collection("posts")
      .doc(id)
      .set({
        title,
        date,
        description,
        content: textToHtml(text),
      });

    logger.info(`Published post "${id}" from ${filePath}`);
  },
);
