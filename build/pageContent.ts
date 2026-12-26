import type { Plugin } from "vite";
import { ERAS, eraYears, type Era } from "../src/content/cv.ts";
import { SPLATS } from "../src/content/splats.ts";
import { WORKS, type Work } from "../src/content/works.ts";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (text: string): string => text.replace(/[&<>"]/g, (character) => ENTITIES[character]!);

const work = ({ name, line, link }: Work): string => {
  const title = link ? `<a href="${escape(link)}">${escape(name)}</a>` : escape(name);
  return `<li><strong>${title}</strong> ${escape(line)}</li>`;
};

const era = (entry: Era): string => `
      <section class="chapter print" id="${entry.id}">
        <div class="words">
          <h2>${escape(entry.heading)}</h2>
          <p class="role"><strong>${escape(entry.place)}</strong>, ${escape(entry.role)}, ${eraYears(entry)}</p>
          <p>${escape(entry.text)}</p>
        </div>
      </section>`;

/** Writes the typed content into index.html, so the page can be read without any script. */
export const pageContent = (): Plugin => ({
  name: "page-content",
  transformIndexHtml: {
    order: "pre",
    handler: (html) =>
      html
        .replace("<!-- works -->", WORKS.map(work).join(""))
        .replace("<!-- eras -->", ERAS.map(era).join(""))
        .replace("<!-- splats -->", SPLATS.toLocaleString("en-GB")),
  },
});
