import { llmsTxt } from "../src/content/profile.ts";
import { film, FRAMES_PER_SECOND } from "../src/terminal/film.ts";
import { facts, overview } from "../src/terminal/overview.ts";

type Env = { readonly ASSETS: { fetch(request: Request): Promise<Response> } };

/** Who is asking for the front page. Browsers and search engines always get the page itself. */
export type Guest = "browser" | "terminal" | "reader";

export const guestOf = (headers: Headers): Guest => {
  if (/^(curl|wget|httpie|xh)\b/i.test(headers.get("user-agent") ?? "")) return "terminal";
  // Assistants that can choose put Markdown in front of HTML; browsers never ask for it.
  const wishes = (headers.get("accept") ?? "").toLowerCase();
  const [markdown, html] = [wishes.indexOf("text/markdown"), wishes.indexOf("text/html")];
  return markdown >= 0 && (html < 0 || markdown < html) ? "reader" : "browser";
};

const text = (body: string | ReadableStream<Uint8Array> | null, type: string): Response =>
  new Response(body, {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "Cache-Control": "no-store",
      Vary: "Accept, User-Agent",
      "X-Content-Type-Options": "nosniff",
    },
  });

const pause = (milliseconds: number): Promise<void> => new Promise((done) => setTimeout(done, milliseconds));

const moving = (): ReadableStream<Uint8Array> => {
  const pictures = film();
  const encoder = new TextEncoder();
  return new ReadableStream({
    async pull(controller) {
      const next = pictures.next();
      if (next.done) {
        controller.enqueue(encoder.encode(`${facts()}\n`));
        return controller.close();
      }
      controller.enqueue(encoder.encode(next.value));
      await pause(1000 / FRAMES_PER_SECOND);
    },
  });
};

const front = async (request: Request, env: Env): Promise<Response> => {
  switch (guestOf(request.headers)) {
    case "terminal":
      return text(overview(), "text/plain");
    case "reader":
      return text(llmsTxt(), "text/markdown");
    case "browser": {
      const page = await env.ASSETS.fetch(request);
      const answer = new Response(page.body, page);
      answer.headers.append("Vary", "Accept, User-Agent");
      return answer;
    }
  }
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const isRead = request.method === "GET" || request.method === "HEAD";
    if (!isRead) return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    const answer = pathname === "/live" ? text(request.method === "HEAD" ? null : moving(), "text/plain") : pathname === "/" ? await front(request, env) : await env.ASSETS.fetch(request);
    return request.method === "HEAD" ? new Response(null, answer) : answer;
  },
};
