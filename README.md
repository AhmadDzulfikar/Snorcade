# Koin Dua

Arcade kecil untuk berdua. Lihat `SPEC-ARCADE (1).md` untuk spec lengkapnya.

## Menjalankan

```
npm install
npx playwright install chromium webkit   # sekali saja, untuk tes
npm run dev                              # http://localhost:5173
```

| Perintah | Gunanya |
|---|---|
| `npm run dev` | server lokal |
| `npm run dev:hp` | sama, tapi bisa dibuka dari HP di WiFi yang sama |
| `npm test` | unit test |
| `npm run test:e2e` | tes dua pemain di browser |
| `npm run check` | typecheck dan semua tes |
| `npm run deploy` | build lalu deploy ke Cloudflare |

## Deploy pertama kali

1. Bikin akun gratis di Cloudflare dan verifikasi email.
2. `npx wrangler login`
3. `npm run deploy`, lalu pilih subdomain `workers.dev` kalau diminta.
