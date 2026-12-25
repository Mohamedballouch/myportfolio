import { defineConfig } from "vite";

// Relative asset URLs support both the existing custom domain and /myportfolio/.
export default defineConfig({
  base: "./",
  publicDir: "public",
  // three.js arrives in a chunk of its own, after the page is readable
  build: { chunkSizeWarningLimit: 700 },
});
