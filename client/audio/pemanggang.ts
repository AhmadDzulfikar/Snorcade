/** Worker: membuat gelombang suara di belakang layar, supaya gambar tidak tersendat. */
import { aturanSuara, type NamaSuara } from "./mix";
import { panggang } from "./olah";
import { RESEP_BALAP } from "./resep/balap";
import { RESEP_KATA } from "./resep/kata";
import { RESEP_KUBAH } from "./resep/kubah";
import { RESEP_PUZZLE } from "./resep/puzzle";
import { RESEP_UMUM } from "./resep/umum";

const semua = { ...RESEP_UMUM, ...RESEP_BALAP, ...RESEP_KATA, ...RESEP_KUBAH, ...RESEP_PUZZLE };
self.onmessage = (e: MessageEvent<NamaSuara[]>) => {
  for (const nama of e.data) {
    const a = aturanSuara(nama);
    for (let v = 0; v < (a.variasi ?? 1); v++) {
      const d = panggang(nama, semua[nama]!, v, a.loop === true);
      (self as unknown as Worker).postMessage({ nama, v, d }, [d.buffer]);
    }
  }
  (self as unknown as Worker).postMessage(null);
};
