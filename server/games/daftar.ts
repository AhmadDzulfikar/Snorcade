import { balap } from "./balap";
import { foto } from "./foto";
import { kata } from "./kata";
import { kubah } from "./kubah";
import { puzzle } from "./puzzle";
import type { BikinGame } from "./kontrak";

/** Mesin yang sudah bisa dimainkan. Nama kuncinya sama dengan id di shared/machines.ts. */
export const GAME: Partial<Record<string, BikinGame<number>>> = { balap, foto, kata, kubah, puzzle };
