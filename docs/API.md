# Admin API — panduan untuk aplikasi admin

Semua endpoint admin ada di `https://DOMAIN-ANDA/api/admin/...`.

## Autentikasi

Kirim API key di setiap request:

```
Authorization: Bearer <ADMIN_API_KEY>
```

(`X-API-Key: <ADMIN_API_KEY>` juga diterima.) `ADMIN_API_KEY` diset di environment server, minimal 16 karakter (disarankan 64, buat dengan `openssl rand -hex 32`).

> Simpan key di penyimpanan aman aplikasi (Android Keystore / iOS Keychain / flutter_secure_storage). Jangan tulis key langsung di kode yang di-commit.

## Format respons

Berhasil:

```json
{ "ok": true, "data": ... }
```

Gagal (status HTTP 4xx/5xx):

```json
{ "ok": false, "error": "Pesan untuk ditampilkan", "details": { "fieldErrors": { "title": ["..."] } } }
```

| Status | Arti |
|---|---|
| 400 | Data/parameter tidak valid (lihat `details`) |
| 401 | API key salah |
| 404 | Tidak ditemukan |
| 409 | Slug sudah dipakai |
| 503 | Server belum dikonfigurasi (misalnya `ADMIN_API_KEY` belum diset) |

Tanggal dikirim sebagai string ISO 8601 (UTC), contoh `"2026-12-09T16:50:24.904Z"`.

## Objek Article

```json
{
  "id": 3,
  "slug": "starfall-odyssey-rilis-12-maret-2027",
  "title": "Starfall Odyssey Rilis 12 Maret 2027",
  "excerpt": "Ringkasan 1-2 kalimat",
  "content": "Isi artikel dalam **Markdown**\n\n## Subjudul\n...",
  "category": "rilis",
  "tags": ["starfall-odyssey", "rpg", "pc"],
  "gameName": "Starfall Odyssey",
  "imageUrl": "https://...jpg",
  "imageCredit": "Starfall Odyssey / Steam",
  "sourceName": "PC Gamer",
  "sourceUrl": "https://www.pcgamer.com/...",
  "seoTitle": "...",
  "seoDescription": "...",
  "score": 8,
  "status": "pending",
  "publishedBy": null,
  "aiModel": "google/gemini-3.5-flash",
  "rejectReason": null,
  "publishedAt": null,
  "createdAt": "2026-12-09T16:50:12.000Z",
  "updatedAt": "2026-12-09T16:50:12.000Z",
  "sourceItemId": 1
}
```

- `status`: `pending` (menunggu review), `published` (tayang di website), `rejected` (ditolak), `draft` (disimpan, tidak tayang)
- `category`: `rilis`, `update`, `esports`, `mobile`, `pc`, `konsol`, `industri`, `review`
- `publishedBy`: siapa yang menerbitkan: `admin`, `auto` (terbit otomatis oleh aturan), atau `null` jika belum pernah terbit.
- `score`: penilaian AI 1–10 seberapa penting beritanya. Gunakan `sort=score` untuk menampilkan yang terpenting dulu.
- `content` berformat Markdown. Untuk pratinjau di aplikasi, pakai library Markdown (misalnya `flutter_markdown`, `Markwon` di Android).

---

## Artikel

### Daftar artikel
`GET /api/admin/articles`

| Query | Contoh | Keterangan |
|---|---|---|
| `status` | `pending` | Filter status (kosong = semua) |
| `category` | `esports` | Filter kategori |
| `q` | `elden` | Cari di judul/ringkasan |
| `sort` | `newest` / `score` | Urutan |
| `page` | `1` | Halaman |
| `limit` | `20` | Maks 100 |

Respons `data`:

```json
{ "items": [Article, ...], "page": 1, "limit": 20, "total": 42, "totalPages": 3 }
```

Antrean review: `GET /api/admin/articles?status=pending&sort=score`

### Detail artikel
`GET /api/admin/articles/:id` → `Article`

### Edit artikel
`PATCH /api/admin/articles/:id` (JSON, kirim hanya field yang diubah)

```json
{
  "title": "Judul baru",
  "excerpt": "...",
  "content": "Markdown...",
  "category": "pc",
  "tags": ["elden-ring", "dlc"],
  "imageUrl": "https://...",
  "imageCredit": "Bandai Namco",
  "seoTitle": "...",
  "seoDescription": "...",
  "slug": "url-kustom"
}
```

Jika artikel belum pernah terbit dan `title` diubah, slug (URL) otomatis mengikuti judul baru. Jika artikel sudah tayang, perubahan langsung terlihat di website.

### Publish (tayang di website)
`POST /api/admin/articles/:id/publish` → `Article` + `url`

Artikel langsung muncul di beranda, halaman kategori, tag, sitemap dan RSS.

### Tolak
`POST /api/admin/articles/:id/reject` dengan body opsional `{ "reason": "berita sudah lama" }`

### Tarik dari website
`POST /api/admin/articles/:id/unpublish` → status jadi `draft`. Bisa di-publish lagi kapan saja.

### Hapus
`DELETE /api/admin/articles/:id`

### Banyak artikel sekaligus
`POST /api/admin/articles/bulk`

```json
{ "action": "publish", "ids": [12, 15, 18] }
```

`action`: `publish` (yang sudah terbit dilewati), `reject` (boleh tambah `"reason"`), atau `delete` (permanen). Maksimal 200 ID per permintaan. Respons: `{ "action": "publish", "changed": 3, "requested": 3 }`.

### Tulis artikel manual
`POST /api/admin/articles`

```json
{
  "title": "...", "excerpt": "...", "content": "Markdown, minimal 50 karakter",
  "category": "industri", "tags": ["..."],
  "imageUrl": null, "status": "draft"
}
```

`status` bisa `draft`, `pending` atau `published`.

---

## Gambar

### Upload gambar
`POST /api/admin/upload` (multipart/form-data, field `file`, JPG/PNG/WEBP/GIF, maks 4 MB) → `{ "url": "https://..." }`

Lalu pasang ke artikel: `PATCH /api/admin/articles/:id` dengan `{ "imageUrl": "<url>" }`.

---

## Pengumpul berita AI

### Jalankan sekarang
`POST /api/admin/collect`

Bisa memakan waktu 1–3 menit. Atur timeout request di aplikasi minimal 300 detik. Respons:

```json
{ "skipped": false, "runId": 12, "fetchedItems": 85, "newItems": 23, "selectedItems": 5, "generatedArticles": 5,
  "autoPublished": 2, "articles": [{ "id": 40, "title": "...", "published": true }] }
```

Jika ada proses lain yang masih berjalan: `{ "skipped": true, "reason": "...", "runId": 11 }`.

**Mode latar belakang (disarankan untuk aplikasi HP):** `POST /api/admin/collect?background=1` langsung menjawab `202` `{ "started": true, "runId": 12 }`. Pantau progres dengan `GET /api/admin/runs?limit=5` setiap beberapa detik sampai `status` run itu bukan `running` lagi. `log` terisi secara langsung selama proses berjalan.

Run yang terputus karena server restart atau deploy ulang otomatis berubah menjadi `status: "error"` dengan pesan "Terputus".

### Riwayat proses dan log
`GET /api/admin/runs?limit=20`. Tiap run memiliki `status`, jumlah item, `generatedArticles`, `autoPublished` (berapa yang langsung terbit), `log` (array baris teks) dan `error`. Log mencatat alasan setiap artikel yang tidak terbit otomatis, misalnya `⏸ Menunggu review #41: skor 6 di bawah 8, tidak ada gambar`.

### Berita mentah yang dikumpulkan
`GET /api/admin/items?status=skipped&limit=50`. Status: `new`, `skipped` (tidak dipilih AI / kedaluwarsa), `processed` (sudah jadi artikel), `failed` (lihat `note`).

### Statistik dashboard
`GET /api/admin/stats`

```json
{ "byStatus": { "pending": 4, "published": 120, "rejected": 9, "draft": 1 }, "publishedToday": 6, "autoPublishedToday": 3, "lastRun": Run }
```

`publishedToday` dan `autoPublishedToday` dihitung sejak pukul 00.00 WIB.

---

## Terbit otomatis

Artikel dari AI bisa langsung tayang tanpa review jika memenuhi **semua** syarat. Artikel yang tidak memenuhi tetap `pending`.

### Lihat pengaturan
`GET /api/admin/settings`

```json
{
  "autoPublish": {
    "enabled": false,
    "minScore": 8,
    "requireImage": true,
    "checkImageLoads": true,
    "categories": [],
    "minWords": 200,
    "maxPerDay": 10
  }
}
```

| Field | Arti |
|---|---|
| `enabled` | Saklar utama. `false` = semua artikel menunggu review. |
| `minScore` | Skor AI minimal (1–10). |
| `requireImage` | Artikel harus punya gambar. |
| `checkImageLoads` | Server mengecek gambarnya benar-benar bisa dibuka (beberapa situs memblokir hotlink). |
| `categories` | Kategori yang boleh terbit otomatis. Kosong = semua kategori. |
| `minWords` | Panjang isi minimal (kata), 0–2000. |
| `maxPerDay` | Maksimal artikel terbit otomatis per hari (WIB). `0` = tanpa batas. |

### Ubah pengaturan
`PATCH /api/admin/settings` hanya mengubah grup dan field yang dikirim (`autoPublish` dan/atau `ads`), lalu mengembalikan keduanya:

```json
{ "autoPublish": { "enabled": true, "minScore": 7, "categories": ["rilis", "update"] } }
```

### Iklan
`GET /api/admin/settings` juga mengembalikan `ads`:

```json
{
  "ads": {
    "test": false,
    "home": "<script ...>...</script>",
    "articleMiddle": "",
    "articleEnd": "",
    "socialBar": "",
    "adsTxt": ""
  }
}
```

| Field | Arti |
|---|---|
| `test` | Mode uji: tempat iklan yang kosong menampilkan kotak contoh. |
| `home`, `articleMiddle`, `articleEnd` | Kode iklan (Adsterra Banner atau Native Banner) untuk beranda, tengah artikel, dan akhir artikel. Kosong = tanpa iklan. |
| `socialBar` | Kode satu skrip yang dimuat di semua halaman publik, seperti Social Bar. |
| `adsTxt` | Baris tambahan untuk `/ads.txt`. |

Ubah dengan `PATCH /api/admin/settings` `{ "ads": { "home": "<script ...>" } }`. Kode yang tidak dikenali ditolak dengan `400` dan pesan yang menyebut kolomnya. Website langsung memakai pengaturan baru.

### Terapkan ke antrean sekarang
`POST /api/admin/settings/apply?dryRun=1` mengecek artikel `pending` dengan aturan tersimpan tanpa menerbitkan apa pun (saklar `enabled` diabaikan di sini). Tanpa `dryRun`, artikel yang lolos langsung terbit.

```json
{
  "dryRun": true,
  "checked": 5,
  "published": [{ "id": 41, "title": "..." }],
  "waiting": [{ "id": 42, "title": "...", "reasons": ["skor 6 di bawah 8", "tidak ada gambar"] }]
}
```

---

## Sumber berita

### Daftar sumber
`GET /api/admin/sources`

### Tambah sumber
`POST /api/admin/sources`

RSS feed:
```json
{ "name": "IGN", "type": "rss", "url": "https://feeds.feedburner.com/ign/games-all" }
```
Berita resmi game di Steam (isi `url` dengan Steam app id, angka di URL toko Steam):
```json
{ "name": "Elden Ring", "type": "steam", "url": "1245620" }
```

### Ubah / matikan sumber
`PATCH /api/admin/sources/:id` contoh `{ "enabled": false }`. `lastError` menunjukkan error terakhir saat membaca sumber.

### Hapus sumber
`DELETE /api/admin/sources/:id`

---

## Notifikasi ke aplikasi admin (opsional)

Isi `ADMIN_WEBHOOK_URL` di server. Setiap kali ada artikel baru menunggu review, server mengirim:

```
POST <ADMIN_WEBHOOK_URL>
{ "event": "articles.pending", "runId": 12, "count": 3, "articles": [{ "id": 40, "title": "..." }],
  "autoPublished": [{ "id": 41, "title": "..." }] }
```

`count` dan `articles` hanya berisi artikel yang menunggu review; artikel yang terbit otomatis ada di `autoPublished`.

Gunakan untuk mengirim push notification (misalnya lewat Firebase Cloud Messaging di backend kecil atau Cloud Function).

> Server di paket gratis Render bisa sedang "tidur". Request pertama setelah tidur bisa memakan waktu sekitar 1 menit. Atur timeout aplikasi cukup panjang, atau pakai cronjob `/api/health` (lihat README).

---

## API publik (tanpa key)

Untuk aplikasi pembaca, jika nanti dibuat:

- `GET /api/articles?page=1&category=pc&tag=elden-ring` → artikel yang sudah terbit
- `GET /api/articles/:slug` → satu artikel terbit
- `GET /feed.xml` → RSS
- `GET /api/health` → cek server & database

---

## Contoh (JavaScript / React Native)

```js
const API = "https://domain-anda.com/api/admin";
const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };

// Antrean review
const res = await fetch(`${API}/articles?status=pending&sort=score`, { headers });
const { ok, data, error } = await res.json();

// Publish
await fetch(`${API}/articles/${id}/publish`, { method: "POST", headers });

// Upload gambar
const form = new FormData();
form.append("file", { uri: localUri, name: "cover.jpg", type: "image/jpeg" });
const up = await fetch(`${API}/upload`, { method: "POST", headers: { Authorization: `Bearer ${apiKey}` }, body: form });
```

## Contoh (Flutter / Dart)

```dart
final api = 'https://domain-anda.com/api/admin';
final headers = {'Authorization': 'Bearer $apiKey', 'Content-Type': 'application/json'};

final res = await http.get(Uri.parse('$api/articles?status=pending&sort=score'), headers: headers);
final body = jsonDecode(res.body);
if (body['ok'] == true) {
  final items = body['data']['items'] as List;
}

await http.post(Uri.parse('$api/articles/$id/publish'), headers: headers);
```
