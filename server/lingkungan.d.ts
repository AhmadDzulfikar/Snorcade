/** Diisi Vite saat build. Mode "uji" hanya dipakai tes browser. */
interface ImportMetaEnv { readonly MODE: string }
interface ImportMeta { readonly env: ImportMetaEnv }
