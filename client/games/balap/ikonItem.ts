import type { Item } from "../../../shared/balap/itemTable";
import { bentuk, C, dataUrl, garis, kotak, lin, oval } from "../../art/svg";

const S = 72;
const G: Record<Item, string> = {
  esteh: `${lin("M42 8L36 24", 6)}${lin("M42 8L36 24", 2.500, C.tomat)}${bentuk("M18 22H54L48 64H24z", "#C9772E")}<path d="M21 28H51L50 36H22z" fill="#E9A862"/>${kotak(15, 16, 42, 9, 4, C.susu)}${kotak(26, 34, 9, 9, 2, "#F6DDB8")}${kotak(37, 41, 9, 9, 2, "#F6DDB8")}`,
  sambal: `${bentuk("M36 14Q56 20 52 42Q48 62 30 64Q16 64 14 56Q34 54 34 36Q34 24 30 18z", C.tomat)}${lin("M34 15Q36 6 46 6", 6)}${lin("M34 15Q36 6 46 6", 2.500, "#3E9A63")}${lin("M44 30Q46 42 38 51", 4, "#F08A70")}`,
  tudung: `${bentuk("M10 52Q12 20 36 20T62 52z", C.kunyit)}<g opacity=".55">${lin("M22 50Q24 28 34 21M36 21V50M50 50Q48 28 38 21M14 40H58", 3)}</g>${kotak(6, 50, 60, 9, 4, C.tomat)}${oval(36, 16, 6, 6, C.tomat)}`,
  klepon: `${oval(36, 40, 24, 23, "#6FB56B")}${[[24, 30], [36, 26], [47, 32], [29, 42], [42, 44], [52, 45], [22, 48], [36, 54]].map(([x, y], i) => lin(`M${x} ${y}l${i % 2 ? 5 : -4} 3`, 3.500, C.susu)).join("")}${lin("M8 20h10M4 32h8", 4)}`,
  cilok: `${lin("M36 40L60 66", 8)}${lin("M36 40L60 66", 3.500, "#C98A4B")}${oval(33, 34, 23, 22, "#EBCB9B")}${lin("M20 26l9 4M46 26l-9 4", 4)}${oval(26, 35, 3, 4, C.tinta, false)}${oval(41, 35, 3, 4, C.tinta, false)}${lin("M27 45q6 -5 12 0", 3.500)}`,
  boba: `${bentuk("M8 48Q10 34 26 36Q36 24 48 34Q66 34 64 50Q62 62 36 62T8 48z", "#B98A62")}${[[22, 46], [36, 42], [50, 46], [30, 54], [44, 55]].map(([x, y]) => oval(x!, y!, 4.500, 4.500, "#3A2A26", false)).join("")}`,
  kerupuk: `${bentuk("M12 34Q8 16 26 14Q36 6 48 14Q64 16 60 34Q66 50 50 56Q38 66 24 58Q8 54 12 34z", "#FFF1DC")}<path d="M20 34Q22 24 36 24T52 36T36 48T20 34z" fill="none" stroke="#F59DB0" stroke-width="5"/>${[[28, 34], [40, 32], [36, 41]].map(([x, y]) => oval(x!, y!, 2.500, 2.500, "#E8C9A0", false)).join("")}`,
  awan: `${bentuk("M14 42Q4 40 8 30Q10 22 20 24Q24 10 38 14Q50 12 52 24Q66 24 64 34Q62 44 52 42z", "#8FA6B5")}${lin("M22 50l-3 9M36 50l-3 11M50 50l-3 9", 5, "#4AA8C9")}`,
  layangan: `${bentuk("M34 6L58 28L34 56L12 28z", C.kunyit)}${lin("M34 6V56M12 28H58", 3)}<path d="M34 6L58 28H34z" fill="${C.tomat}" ${garis}/>${lin("M34 56q10 4 4 10", 3.500)}`,
};
export const ikonItem = (i: Item) => dataUrl({ w: S, h: S, isi: G[i] }, 2);
export const ikonAwas = (i: "klepon" | "cilok") => ikonItem(i);
