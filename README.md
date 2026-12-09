# GameInfo — Website Berita Game dengan AI

Website berita game yang isinya dikumpulkan dan ditulis oleh AI, ditinjau lewat aplikasi admin, lalu tayang otomatis setelah di-publish.

```
 Sumber berita            AI                           Admin app            Website
 (RSS, Steam)   ─►  1. kumpulkan berita baru    ─►  review, edit,   ─►  langsung tayang
                    2. pilih yang penting           klik Publish        (beranda, kategori,
                    3. tulis ulang + judul + tag                         tag, sitemap, RSS)
                    4. pasang gambar resmi
                    5. simpan: status "pending"
```

## Cara kerja pengumpulan data

1. **Kumpulkan.** Setiap 3 jam, penjadwal memanggil `/api/cron/collect`. Server membaca semua sumber aktif:
   - **RSS feed** media game (GameSpot, PC Gamer, Polygon, Eurogamer, Gematsu, Pocket Gamer, Dot Esports, PlayStation Blog, Xbox Wire)
   - **Steam News**, yaitu berita dan patch notes resmi per game (CS2, Dota 2, PUBG; bisa ditambah)

   Hanya berita dari 48 jam terakhir yang diambil, dan URL yang sudah pernah diambil dilewati.
2. **Pilih.** Satu panggilan AI (model murah) melihat semua judul baru dan memilih maksimal 5 yang paling layak. AI melewati diskon kecil, opini, guide, duplikat, dan topik yang sudah pernah dimuat.
3. **Tulis.** Untuk setiap berita terpilih, server membaca halaman sumbernya, lalu AI menulis artikel baru dengan kata-katanya sendiri: judul, ringkasan, isi (Markdown), kategori, tag, judul SEO, dan meta description.
4. **Gambar.** Jika AI mengenali nama gamenya, server mengambil gambar resmi dari Steam. Kalau tidak ada, server memakai gambar dari sumber dan mencantumkan kreditnya. Admin bisa mengganti gambar lewat upload.
5. **Review.** Artikel disimpan dengan status `pending` (opsional: webhook memberi tahu aplikasi admin). Admin lalu memilih publish, edit, atau tolak lewat API. Saat di-publish, artikel langsung tayang.

Semua sumber bisa ditambah atau dimatikan dari aplikasi admin (`/api/admin/sources`).

## Admin API

Dokumentasi lengkap untuk aplikasi admin: **[docs/API.md](docs/API.md)**

| Endpoint | Fungsi |
|---|---|
| `GET /api/admin/articles?status=pending` | Antrean review |
| `GET/PATCH/DELETE /api/admin/articles/:id` | Detail, edit, hapus |
| `POST /api/admin/articles/:id/publish` | Tayang di website |
| `POST /api/admin/articles/:id/reject` | Tolak |
| `POST /api/admin/articles/:id/unpublish` | Tarik dari website |
| `POST /api/admin/articles` | Tulis artikel manual |
| `POST /api/admin/upload` | Upload gambar |
| `POST /api/admin/collect` | Jalankan AI sekarang |
| `GET /api/admin/runs`, `/items`, `/stats` | Log, berita mentah, statistik |
| `GET/POST/PATCH/DELETE /api/admin/sources` | Kelola sumber berita |

## Teknologi

- **Next.js 16** (App Router, Cache Components). Halaman di-cache dan langsung diperbarui saat publish.
- **AI SDK + Vercel AI Gateway**: bisa pakai Claude, Gemini, GPT, dll. hanya dengan mengganti `AI_MODEL`.
- **SQLite / Turso** lewat Drizzle ORM. Lokal memakai file `local.db` tanpa setup.
- **Vercel Blob** untuk upload gambar di production.
- **Vercel Schedules** untuk menjalankan AI setiap 3 jam (`vercel.json`).

## Menjalankan di komputer sendiri

Perlu Node.js 22 atau lebih baru.

```bash
npm install
cp .env.example .env.local      # lalu isi ADMIN_API_KEY, CRON_SECRET, AI_GATEWAY_API_KEY
npm run db:setup                # buat tabel + sumber berita default
npm run dev                     # buka http://localhost:3000
```

Coba jalankan AI sekali:

```bash
npm run collect
# atau lewat API:
curl -X POST -H "Authorization: Bearer $ADMIN_API_KEY" http://localhost:3000/api/admin/collect
```

Belum punya key AI? Isi `AI_MOCK=1` di `.env.local` untuk mencoba seluruh alur dengan artikel contoh.

## Deploy ke Vercel

1. Push repo ini ke GitHub, lalu import di vercel.com.
2. **Database**: buat database Turso (Vercel Marketplace → Turso, atau turso.tech). Isi `DATABASE_URL` dan `DATABASE_AUTH_TOKEN`, lalu jalankan sekali dari komputer Anda:
   ```bash
   DATABASE_URL=libsql://... DATABASE_AUTH_TOKEN=... npm run db:setup
   ```
3. **AI**: aktifkan AI Gateway di dashboard Vercel (di Vercel autentikasinya otomatis), atau isi `AI_GATEWAY_API_KEY`.
4. **Gambar**: buat Vercel Blob store dan hubungkan ke project (`BLOB_READ_WRITE_TOKEN` terisi otomatis).
5. **Environment variables**: `ADMIN_API_KEY`, `CRON_SECRET` (buat acak dengan `openssl rand -hex 32`), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_NAME`.
6. Deploy. Jadwal `collect-news` di `vercel.json` berjalan setiap 3 jam (WIB) di production.

Hosting lain (VPS, Railway, dll.) juga bisa. Jalankan `npm run build && npm start`, lalu buat cron yang memanggil:

```
GET https://domain-anda.com/api/cron/collect
Authorization: Bearer <CRON_SECRET>
```

## Pengaturan penting (`.env.local`)

| Variable | Default | Keterangan |
|---|---|---|
| `AI_MODEL` | `anthropic/claude-sonnet-5.5` | Model penulis artikel |
| `AI_TRIAGE_MODEL` | `anthropic/claude-haiku-5.5` | Model pemilih berita (lebih murah) |
| `ARTICLE_LANGUAGE` | `Bahasa Indonesia` | Bahasa artikel |
| `NEWS_FOCUS` | (kosong) | Fokus berita, contoh `game mobile dan esports` |
| `MAX_ARTICLES_PER_RUN` | `5` | Artikel per proses (5 × 8 kali sehari ≈ 40 kandidat per hari) |
| `ADMIN_WEBHOOK_URL` | (kosong) | Dipanggil saat ada artikel baru untuk review |

## Catatan hak cipta & SEO

- AI diperintahkan menulis ulang (bukan menyalin) dan hanya memakai fakta dari sumber. Setiap artikel menampilkan link sumber aslinya.
- Gambar diutamakan dari aset promosi resmi (Steam). Gambar dari media lain diberi kredit. Ganti dengan gambar sendiri jika ragu.
- Tetap review sebelum publish. Google bisa menurunkan peringkat situs yang isinya otomatis tanpa nilai tambah, jadi tambahkan sudut pandang atau koreksi Anda sendiri jika perlu.
