/** Diisi Vite saat build. Mode "uji" hanya dipakai tes browser. */
interface ImportMetaEnv { readonly MODE: string }
interface ImportMeta { readonly env: ImportMetaEnv }
/** Dari scripts/plugin-rahasia.ts. Hasil build hanya berisi alamatnya, bukan isinya. */
declare module "virtual:rahasia" {
  const isi: { alamat: { foto: string; info: string }; dev: { foto: string | null; info: string } | null };
  export default isi;
}
