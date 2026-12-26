# lucaskummer.com

One body of paint strokes reads LUCAS from the front and KUMMER from the side. Scroll on and the strokes fall onto a
print bed, where the CV is printed on top of them, one layer per month.

## How it is built

Strict TypeScript, Vite and three.js, no framework. The scroll position is the only input: it becomes a chapter, the
chapter becomes a `Journey` (turn, landing, layers), and the scene draws exactly that.

| Folder | What it holds |
| --- | --- |
| `src/content` | The CV and the works as typed data |
| `src/core` | Pure functions: chapters, camera framing, months, the two-word body, depth sorting |
| `src/scene` | three.js: strokes (sorted in a worker), print, stage |
| `src/ui` | Scrolling, dragging, styles |
| `build` | Writes the content into `index.html`, so the page reads well without script or WebGL |

## Commands

Needs Node 24 and npm 11 (npm 10 crashes on Vitest's peer dependencies). The browser tests use an
installed Google Chrome.

```
npm install
npm run dev
npm test            # core
npm run test:page   # the built page, desktop and phone
npm run shots       # photographs of the journey in shots/
npm run film        # a film of the journey, and the frame rate
```

Fonts: Overpass and Familjen Grotesk, both under the SIL Open Font License.
