import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  // Tidak ada yang disimpan, jadi state lokal juga tidak perlu ditulis ke disk.
  plugins: [cloudflare({ persistState: false, inspectorPort: false })],
  build: { chunkSizeWarningLimit: 1700 },
});
