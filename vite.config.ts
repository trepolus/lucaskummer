import { defineConfig } from "vite";
import { pageContent } from "./build/pageContent.ts";

export default defineConfig({ plugins: [pageContent()] });
