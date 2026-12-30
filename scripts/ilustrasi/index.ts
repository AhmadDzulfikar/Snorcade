import { cetak } from "./cetak";
import { pasarMalam } from "./pasar";
import { pestaLobby } from "./pesta";
import { pulauTempurung } from "./pulau";
import { tokoMainan } from "./toko";

/** Empat ilustrasi buatan sendiri untuk puzzle, 3000 x 2000. */
const ADEGAN: Record<string, () => string> = { "toko-mainan": tokoMainan, "pulau-tempurung": pulauTempurung, "pesta-lobby": pestaLobby, "pasar-malam": pasarMalam };
export const ilustrasi = (id: string): Promise<Buffer> => cetak(ADEGAN[id]!(), 3000, 2000);
