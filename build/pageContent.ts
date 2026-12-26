import type { Plugin } from "vite";
import { type Era, type Ring, SKILLS, stations, years } from "../src/content/cv.ts";
import { LINKS, type Link } from "../src/content/links.ts";
import { SPLATS } from "../src/content/splats.ts";
import { WORKS, type Work } from "../src/content/works.ts";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (text: string): string => text.replace(/[&<>"]/g, (character) => ENTITIES[character]!);

const link = ({ label, href }: Link): string => `<a href="${escape(href)}">${escape(label)}</a>`;

const work = ({ id, name, text, aboutScene, link: more, picture }: Work): string => `
          <article id="${id}">
            <h3>${escape(name)}</h3>
            <p>${escape(text)}${aboutScene ? ` <span class="scene-only">${escape(aboutScene)}</span>` : ""}</p>
            ${more ? `<p>${link(more)}</p>` : ""}
            ${picture ? `<img src="${picture.src}" alt="${escape(picture.alt)}" width="${picture.width}" height="${picture.height}" loading="lazy" />` : ""}
          </article>`;

const station = (entry: Era | Ring): string => {
  const colour = "filament" in entry ? entry.filament.colour : entry.colour;
  return `
            <li data-station="${entry.id}" data-colour="${colour}">
              <h3><a href="#cv">${escape(entry.place)}</a></h3>
              <p class="role">${escape(entry.role)}</p>
              <p class="years">${years(entry)}</p>
              <p class="about">${escape(entry.text)}</p>
            </li>`;
};

const skill = ({ name, list }: (typeof SKILLS)[number]): string => `<div><dt>${name}</dt><dd>${escape(list)}</dd></div>`;

const PARTS: Record<string, string> = {
  links: LINKS.map(link).join(" "),
  splats: SPLATS.toLocaleString("en-GB"),
  stations: stations().map(station).join(""),
  skills: SKILLS.map(skill).join(""),
  works: WORKS.map(work).join(""),
};

/** Writes the typed content into index.html, so the page can be read without any script. */
export const pageContent = (): Plugin => ({
  name: "page-content",
  transformIndexHtml: {
    order: "pre",
    handler: (html) =>
      html.replace(/<!-- (\w+) -->/g, (_, name: string) => {
        const part = PARTS[name];
        if (part === undefined) throw new Error(`index.html asks for unknown content: ${name}`);
        return part;
      }),
  },
});
