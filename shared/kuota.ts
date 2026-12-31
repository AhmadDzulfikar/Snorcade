/** Kuota gratis Cloudflare dihitung ulang pukul 00.00 UTC, sama dengan jam 7 pagi WIB. */
export const TEKS_KUOTA = "Kuota hari ini habis, balik lagi jam 7 pagi ya";
/** Pesan galat Cloudflare saat jatah harian Durable Objects atau Workers habis. */
export const kuotaHabis = (galat: unknown) => /exceeded (?:its )?(?:allowed|daily|free)|free tier|error (?:code: )?1027|\b1027\b/i.test(galat instanceof Error ? galat.message : String(galat));
