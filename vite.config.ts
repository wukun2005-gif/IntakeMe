import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// `npm run dev` boots the whole prototype. Everything is simulated in-browser:
// no backend, no API keys, no real PHI. See README.md.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    port: Number(process.env.PORT ?? 5173),
    strictPort: false,
    watch: {
      ignored: [
        "**/*.docx",
        "**/*.png",
        "**/.workbuddy/**",
        "**/.workbuddy-ai/**",
        "**/*.md",
      ],
    },
  },
  preview: { host: "0.0.0.0", allowedHosts: true, port: Number(process.env.PORT ?? 4173) },
});
