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

1. **Kumpulkan.** Setiap 3 jam, cron-job.org memanggil `/api/cron/collect`. Server membaca semua sumber aktif:
   - **RSS feed** media game: umum (IGN, GameSpot, Kotaku, Polygon, Eurogamer, GamesRadar+, VGC, The Verge, Destructoid, Siliconera, Gematsu), PC (PC Gamer, Rock Paper Shotgun, PCGamesN), konsol (PlayStation Blog, Push Square, Xbox Wire, Pure Xbox, Nintendo Life), mobile (Pocket Gamer, Pocket Tactics, GamingonPhone, Droid Gamers), esports (Dexerto, Esports Insider), industri (GamesIndustry.biz, Game Developer, PocketGamer.biz), dan media Indonesia (Jagat Play, Gamebrott, Gamedaim)
   - **Steam News**, yaitu berita dan patch notes resmi per game (CS2, Dota 2, PUBG, Apex Legends, Marvel Rivals, Monster Hunter Wilds, Black Myth: Wukong, Path of Exile 2; bisa ditambah)

   Sumber default baru otomatis ditambahkan saat deploy, tanpa mengembalikan sumber yang sudah Anda hapus. Setiap proses AI melihat maksimal 120 judul, diambil bergiliran dari tiap sumber supaya situs yang sangat aktif tidak mendominasi.

   Hanya berita dari 48 jam terakhir yang diambil, dan URL yang sudah pernah diambil dilewati.
2. **Pilih.** Satu panggilan AI (model murah) melihat semua judul baru dan memilih maksimal 5 yang paling layak. AI melewati diskon kecil, opini, guide, duplikat, dan topik yang sudah pernah dimuat.
3. **Tulis.** Untuk setiap berita terpilih, server membaca halaman sumbernya, lalu AI menulis artikel baru dengan kata-katanya sendiri: judul, ringkasan, isi (Markdown), kategori, tag, judul SEO, dan meta description.
4. **Gambar.** Jika AI mengenali nama gamenya, server mengambil gambar resmi dari Steam. Kalau tidak ada, server memakai gambar dari sumber dan mencantumkan kreditnya. Admin bisa mengganti gambar lewat upload.
5. **Review atau terbit otomatis.** Jika terbit otomatis aktif dan artikel memenuhi semua syarat (skor AI, ada gambar yang bisa dibuka, kategori, panjang, batas harian), artikel langsung tayang. Sisanya disimpan dengan status `pending` (opsional: webhook memberi tahu aplikasi admin). Admin lalu memilih publish, edit, atau tolak. Saat di-publish, artikel langsung tayang.

Semua sumber bisa ditambah atau dimatikan dari aplikasi admin (`/api/admin/sources`).

## Halaman admin (web)

Buka **`/admin`** di website Anda (misalnya `https://gameinfo-fjla.onrender.com/admin`), lalu masukkan `ADMIN_API_KEY`. Di halaman ini Anda bisa:

- **Kumpulkan berita**: menjalankan AI tanpa menunggu jadwal
- **Artikel**: antrean review (urut skor AI), edit judul/isi/tag/kategori/gambar, lalu **Terbitkan** atau **Tolak**. Tab Terbit, Draft, dan Ditolak untuk artikel lain. Artikel yang terbit otomatis diberi label **Otomatis**.
- **Log AI**: hasil setiap proses, termasuk alasan artikel yang tidak terbit otomatis
- **Sumber**: tambah, matikan, atau hapus sumber berita
- **Pengaturan**: atur **terbit otomatis**: skor AI minimal, wajib ada gambar (dan gambarnya bisa dibuka), kategori, panjang minimal, dan batas per hari. Tombol **Cek antrean** menunjukkan artikel mana yang akan terbit sebelum Anda menerbitkannya.

Tampilan menyesuaikan HP (menu di bawah) dan desktop (menu di samping).

Halaman ini memakai Admin API yang sama dengan aplikasi admin nanti. Key disimpan di browser; klik **Keluar** di perangkat bersama.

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
| `GET/PATCH /api/admin/settings` | Aturan terbit otomatis |
| `POST /api/admin/settings/apply` | Terapkan aturan ke antrean (`?dryRun=1` untuk cek saja) |
| `GET/POST/PATCH/DELETE /api/admin/sources` | Kelola sumber berita |

## Teknologi

- **Next.js 16** (App Router, Cache Components). Halaman di-cache dan langsung diperbarui saat publish.
- **AI SDK** dengan **Google Gemini** (default, ada kuota gratis). Bisa diganti ke Claude atau OpenAI lewat `AI_PROVIDER`.
- **Turso** (SQLite di cloud) lewat Drizzle ORM. Lokal memakai file `local.db` tanpa setup.
- **Cloudinary** untuk upload gambar.
- **Render** untuk hosting, **cron-job.org** untuk jadwal otomatis.

## Menjalankan di komputer sendiri

Perlu Node.js 22 atau lebih baru.

```bash
npm install
cp .env.example .env.local      # isi ADMIN_API_KEY, CRON_SECRET, GOOGLE_GENERATIVE_AI_API_KEY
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

## Deploy ke Render (gratis)

### 1. Siapkan akun dan key (semuanya gratis)

| Layanan | Yang diambil |
|---|---|
| **Google AI Studio** — aistudio.google.com/apikey | Klik **Create API key** → salin key (`GOOGLE_GENERATIVE_AI_API_KEY`) |
| **Turso** — turso.tech | Buat database (pilih lokasi Singapore) → salin **Database URL** (`libsql://...`) dan buat **token** |
| **Cloudinary** — cloudinary.com | Dashboard → salin **API environment variable** (`cloudinary://...`) |

### 2. Buat web service di Render

1. Daftar di **render.com** pakai akun GitHub.
2. Klik **New → Blueprint**, pilih repo ini. Render membaca `render.yaml` secara otomatis.
3. Isi nilai yang diminta:
   - `NEXT_PUBLIC_SITE_URL` → boleh dikosongkan. Di Render, alamat asli service (misalnya `https://gameinfo-xxxx.onrender.com`) dipakai otomatis. Isi hanya jika memakai domain sendiri, misalnya `https://gameinfo.id`.
   - `DATABASE_URL`, `DATABASE_AUTH_TOKEN` → dari Turso
   - `GOOGLE_GENERATIVE_AI_API_KEY` → dari Google AI Studio
   - `CLOUDINARY_URL` → dari Cloudinary
4. Klik **Apply**. Render menginstall, membuat tabel database, mengisi sumber berita, lalu menjalankan website (5–10 menit).
5. `ADMIN_API_KEY` dan `CRON_SECRET` dibuat otomatis. Lihat nilainya di **Service → Environment**. `ADMIN_API_KEY` dipakai di aplikasi admin.

> Link di sitemap, RSS dan pratinjau share memakai alamat itu. Setelah memasang domain sendiri, isi `NEXT_PUBLIC_SITE_URL` lalu klik **Manual Deploy**.

### 3. Jadwal otomatis di cron-job.org

Daftar di **cron-job.org**, lalu buat 2 cronjob:

| Nama | URL | Jadwal | Header |
|---|---|---|---|
| Kumpulkan berita | `https://<nama-service>.onrender.com/api/cron/collect` | Setiap 3 jam | `Authorization: Bearer <CRON_SECRET>` (di tab **Advanced → Headers**) |
| Jaga server tetap bangun | `https://<nama-service>.onrender.com/api/health` | Setiap 10 menit | (tidak perlu) |

Paket gratis Render "tidur" setelah 15 menit tanpa pengunjung, dan butuh sekitar 1 menit untuk bangun. Cronjob kedua menjaganya tetap bangun. Kuota gratis Render (750 jam per bulan) cukup untuk 1 website yang menyala terus.

Endpoint `/api/cron/collect` langsung menjawab `202` lalu menjalankan AI di latar belakang. Jadi tidak masalah walaupun cron-job.org hanya menunggu 30 detik. Hasilnya bisa dilihat di `GET /api/admin/runs`.

### 4. Cek

- Buka `https://<nama-service>.onrender.com/api/health`. Harus muncul `{"ok":true,"db":true}`.
- Jalankan AI sekali: `curl -X POST -H "Authorization: Bearer <ADMIN_API_KEY>" https://<nama-service>.onrender.com/api/admin/collect`
- Lihat antrean review: `GET /api/admin/articles?status=pending`

### Catatan paket gratis

- **Gemini gratis** punya batas request per menit dan per hari. Dengan pengaturan default (10 artikel per proses), batas itu biasanya cukup bila proses dijadwalkan tiap 3 jam. Jika dijadwalkan tiap jam, kebutuhan request jauh lebih besar dan model cadangan lebih sering dipakai. Jika muncul error kuota di `/api/admin/runs`, kecilkan `MAX_ARTICLES_PER_RUN`. Data di paket gratis Gemini dapat dipakai Google untuk melatih model. Upgrade ke paket berbayar jika itu jadi masalah.
- Batas paket gratis setiap layanan bisa berubah. Cek halaman harga masing-masing.

## Iklan dari halaman admin (Adsterra)

Buka `/admin` → **Iklan**, lalu tempel kode iklan dari Adsterra (atau jaringan serupa yang memakai kode `<script>`). Perubahan langsung tampil di website tanpa deploy ulang.

| Kolom | Letak | Format yang cocok |
|---|---|---|
| Beranda | Di bawah berita utama | Native Banner, Banner 300×250 atau 728×90 |
| Tengah artikel | Di antara paragraf artikel panjang | Native Banner atau Banner 300×250 |
| Akhir artikel | Setelah isi artikel | Native Banner atau Banner 300×250 |
| Social Bar | Mengambang, semua halaman publik | Social Bar (opsional) |

- Halaman admin membaca kodenya dan menunjukkan formatnya (misalnya "Banner 300×250"). Kode yang tidak dikenali ditolak saat disimpan.
- Setiap banner dimuat di bingkainya sendiri, jadi beberapa banner di satu halaman tidak saling bentrok. Banner yang lebih lebar dari layar HP diperkecil otomatis.
- **Mode uji** di halaman yang sama menampilkan kotak contoh di tempat iklan yang masih kosong. Matikan sebelum situs ditinjau.
- **Baris ads.txt tambahan** ditampilkan di `/ads.txt` jika jaringan iklan memintanya.
- Popunder sengaja tidak disediakan: mengganggu pembaca dan bisa merugikan peringkat di Google.

Kode dari halaman admin didahulukan. Tempat iklan yang kosong di admin memakai unit AdSense dari environment (bagian berikut), jika ada.

## Iklan (Google AdSense)

Iklan mati sampai `NEXT_PUBLIC_ADSENSE_CLIENT` diisi. Iklan hanya tampil di website publik, tidak di `/admin`.

**Mode uji.** Nyalakan di `/admin` → **Iklan**, atau isi `NEXT_PUBLIC_ADS_TEST=1` lalu deploy ulang, untuk melihat letak iklan sebelum AdSense disetujui: setiap tempat iklan yang belum punya ID unit menampilkan kotak "Tempat iklan (mode uji)" (di beranda, di tengah artikel panjang, dan di akhir artikel). Unit iklan yang sudah punya ID diminta sebagai iklan uji (`data-adtest="on"`): tidak menghasilkan uang dan klik tidak dihitung, jadi aman diklik sendiri. **Kosongkan lagi setelah disetujui**, karena selama mode uji menyala iklan tidak menghasilkan uang.

1. **Pakai domain sendiri dulu.** AdSense hanya menerima domain utama yang Anda miliki (misalnya `gameinfo.my.id`), bukan subdomain `*.onrender.com`. Beli domain, lalu di Render buka **Settings → Custom Domains** dan ikuti petunjuk DNS-nya. Isi `NEXT_PUBLIC_SITE_URL` dengan domain baru, lalu tambahkan domain itu juga di Google Search Console.
2. **Daftar** di [adsense.google.com](https://adsense.google.com), lalu tambahkan domain Anda.
3. **Pasang kode.** Di Render → Environment isi `NEXT_PUBLIC_ADSENSE_CLIENT` dengan ID penerbit (`ca-pub-...`), lalu **Manual Deploy**. Website otomatis memasang skrip AdSense, meta verifikasi, dan `/ads.txt`.
4. **Verifikasi** di AdSense, lalu tunggu review (beberapa hari sampai beberapa minggu).
5. **Setelah disetujui**, nyalakan **Iklan otomatis** di AdSense, atau buat unit iklan *Display* lalu isi ID-nya:
   - `NEXT_PUBLIC_ADSENSE_SLOT_HOME`: di beranda, di bawah berita utama
   - `NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE`: di tengah artikel panjang dan di akhir artikel
6. Di AdSense → **Privasi & pesan**, aktifkan pesan persetujuan (consent) untuk pengunjung dari Eropa/Inggris.

Agar cepat disetujui: punya cukup banyak artikel (misalnya 20–30), edit artikel AI supaya tidak terasa seperti salinan, dan pastikan halaman Tentang, Kontak (isi `NEXT_PUBLIC_CONTACT_EMAIL`) dan Privasi lengkap.

## Pengaturan penting (`.env.local`)

| Variable | Default | Keterangan |
|---|---|---|
| `AI_PROVIDER` | `google` | `google`, `anthropic` atau `openai` |
| `AI_MODEL` | `gemini-3.5-flash` | Model penulis artikel |
| `AI_TRIAGE_MODEL` | `gemini-3.5-flash-lite` | Model pemilih berita (lebih murah) |
| `ARTICLE_LANGUAGE` | `Bahasa Indonesia` | Bahasa artikel |
| `NEWS_FOCUS` | (kosong) | Fokus berita, contoh `game mobile dan esports` |
| `MAX_ARTICLES_PER_RUN` | `10` | Artikel per proses (10 × 8 kali sehari ≈ 80 artikel per hari) |
| `ADMIN_WEBHOOK_URL` | (kosong) | Dipanggil saat ada artikel baru untuk review |

## Catatan hak cipta & SEO

- AI diperintahkan menulis ulang (bukan menyalin) dan hanya memakai fakta dari sumber. Setiap artikel menampilkan link sumber aslinya.
- Gambar diutamakan dari aset promosi resmi (Steam). Gambar dari media lain diberi kredit. Ganti dengan gambar sendiri jika ragu.
- Tetap review sebelum publish. Google bisa menurunkan peringkat situs yang isinya otomatis tanpa nilai tambah, jadi tambahkan sudut pandang atau koreksi Anda sendiri jika perlu.
