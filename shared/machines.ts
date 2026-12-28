/** Info mesin yang boleh diketahui lobby. Isi gamenya ditambahkan lewat MachineDefinition di Fase 3. */
export interface InfoMesin { id: string; name: string; tagline: string; animal: string }

export const MESIN: Record<string, InfoMesin> = {
  tepuk: { id: "tepuk", name: "Adu tepuk", tagline: "Tepuk perutnya secepat mungkin", animal: "katak" },
  foto: { id: "foto", name: "Photobooth", tagline: "Foto berdua walau jauh", animal: "kudanil" },
  balap: { id: "balap", name: "Balapan", tagline: "Dua lap keliling pasar malam", animal: "kura" },
};
