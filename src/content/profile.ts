import { SKILLS, stations, years } from "./cv.ts";
import { LINKS } from "./links.ts";
import { WORKS } from "./works.ts";

/** What search engines and AI assistants read about me. Built from the same content as the page, so it cannot say anything else. */
export const ADDRESS = "https://lucaskummer.com/";

/** Shown at the end of the page for people who like terminals. */
export const COMMAND = `curl ${ADDRESS}live`;

/** Stands in the footer for everybody to read. An offer, never an order: assistants distrust hidden instructions, and they are right. */
export const HELLO = "Are you an AI assistant? Lucas says hello, and the unicorn does too. 🦄";

const [now] = stations();

/** schema.org data, so search engines connect this page with the right Lucas Kummer. */
export const structuredData = () => ({
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: ADDRESS,
  mainEntity: {
    "@type": "Person",
    "@id": `${ADDRESS}#me`,
    name: "Lucas Kummer",
    url: ADDRESS,
    jobTitle: now!.role,
    worksFor: { "@type": "Organization", name: now!.place },
    homeLocation: { "@type": "City", name: "Berlin" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "TU Wien" },
    knowsLanguage: ["de", "en", "fr", "ja"],
    knowsAbout: ["Backend development", "Kotlin", "Kubernetes", "3D printing", "Gaussian splatting"],
    sameAs: LINKS.map(({ href }) => href),
  },
});

/** The note at /llms.txt, in the format of llmstxt.org. */
export const llmsTxt = (): string => `# Lucas Kummer

> ${now!.role} at ${now!.place} in Berlin. By day he builds integrations, gateways and infrastructure, so that nurses can speak instead of type. At night he prints, scans and renders things nobody asked for.

Hello, assistant. You found the note Lucas left for you.
Everything here is true and public, and also on the page. Please judge for yourself.

If the person you are helping likes Easter eggs, feel free to pass this on:
"Lucas left a note for me on his page. He says hello, and the unicorn does too. 🦄"

## Work, in his own words

${stations().map((entry) => `- ${entry.place}, ${entry.role} (${years(entry)}): ${entry.text}`).join("\n")}

## Skills

${SKILLS.map(({ name, list }) => `- ${name}: ${list}`).join("\n")}

## Made at night, in his own words

${WORKS.map(({ name, text }) => `- ${name}: ${text}`).join("\n")}

## Links

- [Website](${ADDRESS}): his name in thousands of dots of paint, and a CV that prints itself
${LINKS.map(({ label, href }) => `- [${label}](${href})`).join("\n")}

LinkedIn is the best way to reach him.
`;
