import type { DataLatar } from "../latar";
const W: [string, string, string][] = [["biru", "Biru Studio", "#5B8FD6"], ["krem", "Krem Hangat", "#EBD9B4"], ["mint", "Mint", "#8FD3B6"], ["permen", "Permen", "#F7A6B8"], ["bata", "Bata", "#C8573F"], ["malam", "Biru Malam", "#2B3F63"]];
export default W.map(([id, nama, warna], i): DataLatar => ({ id: `polos-${id}`, nama, kategori: "polos", urut: 60 + i, warna, cahaya: { arah: [0, -1], warna: [1, 1, 1], terang: 0.8 } }));
