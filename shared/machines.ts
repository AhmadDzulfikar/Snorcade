/** Info mesin yang boleh diketahui lobby. Isi gamenya ditambahkan lewat MachineDefinition di Fase 3. */
export interface InfoMesin { id: string; name: string; tagline: string; animal: string; siap: boolean }

export const MESIN: Record<string, InfoMesin> = {
  tepuk: { id: "tepuk", name: "Adu tepuk", tagline: "Tepuk perutnya secepat mungkin", animal: "katak", siap: false },
  foto: { id: "foto", name: "Photobooth", tagline: "Foto berdua walau jauh", animal: "kudanil", siap: false },
  balap: { id: "balap", name: "Balapan", tagline: "Go-kart tiga lap di dalam tempurung", animal: "kura", siap: true },
};
