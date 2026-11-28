import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
// The API is proxied under /api, so the browser sees one origin: no CORS policy needed in development, and the
// response's Date header is readable (the clock-skew hint on issueDate.inTheFuture uses it).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5199",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
