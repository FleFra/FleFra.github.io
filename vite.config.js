import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const root = fileURLToPath(new URL(".", import.meta.url));
const htmlPages = readdirSync(root).filter((file) => file.endsWith(".html"));
const input = Object.fromEntries(
    htmlPages.map((file) => [file.slice(0, -5), resolve(root, file)])
);

export default defineConfig({
    base: "/",
    plugins: [react()],
    resolve: {
        alias: { "@": resolve(root, "src") }
    },
    build: {
        rollupOptions: { input }
    }
});
