// Terminal VS Code di Windows kadang memakai "c:" kecil. Vitest lalu memuat dirinya dua kali dan gagal.
// Jadi jalankan dari path asli dengan huruf besar-kecil yang benar.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";

const cwd = realpathSync.native(process.cwd());
const r = spawnSync(process.execPath, [`${cwd}/node_modules/vitest/vitest.mjs`, "run", ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(r.status ?? 1);
