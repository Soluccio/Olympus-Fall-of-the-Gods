import { readdirSync, readFileSync } from "node:fs";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
// Keep the single-file build playable from disk and under any Pages subpath.
const art = path.join(__dirname, "public/assets");
const images = Object.fromEntries(
  readdirSync(art, { recursive: true, encoding: "utf8" })
    .filter(file => /\.(png|svg)$/.test(file))
    .map(file => {
      const mime = file.endsWith(".svg") ? "image/svg+xml" : "image/png";
      return [file.split(path.sep).join("/"), `data:${mime};base64,${readFileSync(path.join(art, file)).toString("base64")}`];
    }),
);

export default defineConfig({
  define: { __OLYMPUS_ART__: JSON.stringify(images) },
  plugins: [react(), tailwindcss(), viteSingleFile()],
  server: {
    host: "0.0.0.0",
    allowedHosts: [".e2b.app"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
