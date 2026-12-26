import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// User site served at the domain root (jeremyy.dev), so base is "/".
// Project repos served at jeremyy.dev/<repo-name> need base: "/<repo-name>/".
export default defineConfig({
  base: "/",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: ["index.html", "privacy/index.html", "terms/index.html"],
    },
  },
});
