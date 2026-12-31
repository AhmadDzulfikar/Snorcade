/** Info mesin yang boleh diketahui lobby. Isi gamenya ditambahkan lewat MachineDefinition di Fase 3. */
export interface InfoMesin { id: string; name: string; tagline: string; animal: string; siap: boolean; /** Paling banyak berapa orang sekaligus. */ kapasitas: number }

export const MESIN: Record<string, InfoMesin> = {
  kata: { id: "kata", name: "Adu Kata", tagline: "Susun huruf jadi kata Inggris", animal: "katak", siap: true, kapasitas: 2 },
  foto: { id: "foto", name: "Photobooth", tagline: "Foto bareng walau jauh", animal: "kudanil", siap: true, kapasitas: 4 },
  balap: { id: "balap", name: "Balapan", tagline: "Go-kart tiga lap di dalam tempurung", animal: "kura", siap: true, kapasitas: 6 },
  puzzle: { id: "puzzle", name: "Puzzle", tagline: "Susun bareng sampai jadi", animal: "gajah", siap: true, kapasitas: 6 },
};
