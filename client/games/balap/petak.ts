/** Letak satu podium di tempat kart, dalam bagian dari lebar dan tingginya. Dihitung dari kiri atas. */
export interface Petak { x: number; y: number; w: number; h: number }
/** Berdua: dua podium besar bersebelahan. */
export const PETAK_DUA: readonly Petak[] = [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }];
/** Tiga sampai enam orang: kita besar di depan, yang lain berjajar di belakang. Petaknya tidak pernah bertumpuk, jadi tiap petak bisa digambar ulang sendiri. */
export const petakRamai = (kursi: number): readonly Petak[] => [{ x: 0.2, y: 0.4, w: 0.6, h: 0.6 }, ...Array.from({ length: kursi - 1 }, (_, i) => ({ x: i / (kursi - 1), y: 0, w: 1 / (kursi - 1), h: 0.4 }))];
