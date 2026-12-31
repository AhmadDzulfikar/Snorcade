import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";
import { pluginRahasia } from "./scripts/plugin-rahasia.ts";

export default defineConfig({
  // Tidak ada yang disimpan, jadi state lokal juga tidak perlu ditulis ke disk.
  plugins: [cloudflare({ persistState: false, inspectorPort: process.env.KD_INSPEKTOR ? Number(process.env.KD_INSPEKTOR) : false }), pluginRahasia()],
  // Saat development, folder pribadi tidak boleh bisa dibuka dari browser.
  server: { fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/privat/**"] } },
  build: { chunkSizeWarningLimit: 1700 },
});
