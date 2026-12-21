import { marked } from "marked";

/** Removes the leading "# Title" line: the title is sent separately. */
export function stripLeadingTitle(markdown: string): string {
  return markdown.replace(/^\s*#\s+[^\n]*\n+/, "").trim();
}

/** Converts Markdown to HTML. Output is NOT sanitized: receivers must sanitize before rendering. */
export function markdownToHtml(markdown: string): string {
  return marked.parse(markdown, { async: false });
}
