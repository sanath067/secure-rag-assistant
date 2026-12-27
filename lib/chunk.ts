import type { Role } from "./types";

export type ParsedDocument = { title: string; roles: Role[]; body: string };
export type Chunk = { heading: string; content: string };

const ROLES: readonly string[] = ["student", "admin"];

/** Reads the title and roles at the top of a document. Missing or unknown roles are an error, never a default. */
export function parseDocument(text: string): ParsedDocument {
  const match = text.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error("Document has no header block");
  const header = Object.fromEntries(
    match[1].split("\n").map((line) => {
      const colon = line.indexOf(":");
      return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
    }),
  );
  const roles = (header.roles ?? "").split(",").map((r: string) => r.trim()).filter(Boolean);
  if (!header.title) throw new Error("Document has no title");
  if (!roles.length || roles.some((r: string) => !ROLES.includes(r))) {
    throw new Error(`Document "${header.title}" has missing or unknown roles`);
  }
  return { title: header.title, roles: roles as Role[], body: match[2].trim() };
}

/** One chunk per "## " section. Sections over maxLength are split between paragraphs. */
export function chunkBody(body: string, maxLength = 800): Chunk[] {
  const chunks: Chunk[] = [];
  for (const section of body.split(/^(?=## )/m)) {
    const match = section.match(/^## (.+)\n?([\s\S]*)$/);
    const heading = match ? match[1].trim() : "Introduction";
    let current = "";
    for (const paragraph of (match ? match[2] : section).split(/\n\s*\n/)) {
      const text = paragraph.trim();
      if (!text) continue;
      if (current && current.length + text.length + 2 > maxLength) {
        chunks.push({ heading, content: current });
        current = "";
      }
      current = current ? `${current}\n\n${text}` : text;
    }
    if (current) chunks.push({ heading, content: current });
  }
  return chunks;
}
