# PRD — **Eventra**: Platform Event & Tiket UKM

> Tugas Besar Cloud Computing · Kelompok 4 orang · Platform: **AWS** (Learner Lab) · Desain: GradientDeck **Adora** · Versi 1.1
> Alternatif nama: *UKMeet*, *Tiketin*, *Kampusfest*

---

## 1. Ringkasan

**Eventra** adalah web app tempat **UKM/organisasi kampus** mempublikasikan event (seminar, workshop, lomba, konser), dan **mahasiswa** bisa mendaftar lalu mendapat **e-tiket QR gratis** dengan kuota terbatas. Saat hari-H, panitia melakukan **check-in** dengan memindai QR tersebut.

Aplikasi di-deploy di AWS dengan infrastruktur wajib tubes:

| Syarat tubes | Implementasi |
|---|---|
| Web Server | 2× **Amazon EC2** (Ubuntu + Node.js/Express + build React) |
| Database Server | **Amazon RDS for SQL Server** (Express Edition) |
| Load Balancer | **Application Load Balancer (ALB)** + Target Group + Health Check |
| Bisa diakses online | DNS publik ALB (`eventra-alb-xxxx.us-east-1.elb.amazonaws.com`) |

### Kenapa ide ini cocok untuk cloud?
Pendaftaran event populer biasanya menimbulkan **lonjakan traffic dalam waktu singkat** (war tiket). Cerita ini jadi alasan yang kuat untuk memakai load balancer dan lebih dari satu web server, dan bisa didemokan langsung dengan load test.

---

## 2. Tujuan & Ukuran Keberhasilan

| Tujuan | Indikator |
|---|---|
| Aplikasi online & stabil | Bisa diakses lewat DNS ALB selama demo |
| Load balancing terbukti | Badge *"Served by: web-1 / web-2"* berganti saat refresh; log ALB menunjukkan distribusi |
| High availability | Saat 1 EC2 dimatikan, web **tetap jalan** (target unhealthy dikeluarkan otomatis) |
| Data konsisten | Kuota tidak pernah *oversold* walaupun 100+ request bersamaan |
| Dokumentasi lengkap | Laporan PDF + PPT `Tubes_Kelas_Kelompok` |

**Di luar cakupan (non-goals):** pembayaran/tiket berbayar, aplikasi mobile native, chat real-time, auto scaling (opsional/bonus).

---

## 3. Pengguna & Role

| Role | Deskripsi | Hak akses utama |
|---|---|---|
| **Mahasiswa** (attendee) | Pengguna umum | Lihat event, daftar, lihat e-tiket, batalkan pendaftaran |
| **Organizer** (pengurus UKM) | Terikat ke 1 UKM | CRUD event milik UKM-nya, lihat peserta, check-in QR, export CSV |
| **Super Admin** | Pengelola platform | Verifikasi UKM, kelola user, kelola kategori, lihat statistik global |

---

## 4. User Stories & Fitur

### 4.1 Fitur Inti (MVP — wajib selesai)

| ID | Sebagai… | Saya ingin… | Prioritas |
|---|---|---|---|
| F-01 | Pengunjung | Register & login (email + password) | P0 |
| F-02 | Pengunjung | Melihat daftar event (search, filter kategori/UKM/tanggal) | P0 |
| F-03 | Pengunjung | Melihat detail event (poster, deskripsi, lokasi, sisa kuota) | P0 |
| F-04 | Mahasiswa | Mendaftar event & otomatis mendapat **e-tiket QR** | P0 |
| F-05 | Mahasiswa | Melihat "Tiket Saya" (upcoming / past) & membatalkan pendaftaran | P0 |
| F-06 | Organizer | Membuat, mengedit, menghapus, publish/unpublish event | P0 |
| F-07 | Organizer | Melihat daftar peserta + export CSV | P0 |
| F-08 | Organizer | **Check-in** peserta lewat scan QR kamera (atau input kode manual) | P0 |
| F-09 | Super Admin | Approve pendaftaran UKM baru & kelola kategori | P0 |
| F-10 | Sistem | Endpoint **`/api/health`** untuk health check ALB | P0 |
| F-11 | Sistem | Badge **"Served by: {hostname}"** di footer (demo LB) | P0 |

### 4.2 Fitur Tambahan (P1 — nilai plus)

| ID | Fitur |
|---|---|
| F-12 | **Dashboard statistik**: organizer melihat jumlah pendaftar, tingkat kehadiran, dan grafik pendaftaran per hari; admin melihat statistik global |
| F-13 | **Upload poster event ke Amazon S3** (bukan ke disk EC2, supaya kedua server membaca file yang sama) |
| F-14 | Halaman **/status** publik: instance ID, AZ, uptime, status koneksi DB (untuk demo) |
| F-15 | Waitlist otomatis kalau kuota penuh |

### 4.3 Bonus (P2 — kalau masih ada waktu)
Notifikasi email (Amazon SES / Nodemailer), Auto Scaling Group, CloudWatch dashboard, HTTPS custom domain.

---

## 5. Alur Utama

```mermaid
flowchart LR
    A["Mahasiswa buka Eventra"] --> B["Browse & filter event"]
    B --> C["Detail event"]
    C --> D{"Sudah login?"}
    D -- Belum --> E["Login / Register"] --> C
    D -- Sudah --> F{"Kuota tersedia?"}
    F -- Ya --> G["Daftar → e-tiket QR dibuat"]
    F -- Tidak --> H["Masuk waitlist (P1)"]
    G --> I["Hari-H: tunjukkan QR"]
    I --> J["Organizer scan → status Checked-in"]
```

---

## 6. Arsitektur Cloud (AWS)

```mermaid
flowchart TD
    U["Pengguna (Browser)"] -->|HTTP :80| ALB["Application Load Balancer<br/>(public subnet AZ-a & AZ-b)"]
    ALB -->|"Target Group :3000<br/>health: /api/health"| EC1["EC2 web-1 (AZ-a)<br/>Node.js + React build"]
    ALB --> EC2["EC2 web-2 (AZ-b)<br/>Node.js + React build"]
    EC1 -->|":1433"| RDS[("RDS SQL Server Express<br/>private subnet")]
    EC2 -->|":1433"| RDS
    EC1 -.-> S3[("S3 bucket<br/>poster event")]
    EC2 -.-> S3
```

### 6.1 Komponen

| Komponen | Spesifikasi |
|---|---|
| **VPC** | 1 VPC, 2 public subnet (2 AZ) untuk ALB + EC2, 2 private subnet untuk DB subnet group |
| **EC2** | 2× `t2.micro`/`t3.micro`, Ubuntu 22.04/24.04, Node.js 20 LTS, **PM2** sebagai process manager |
| **ALB** | Internet-facing, listener HTTP:80 → Target Group (port 3000), algoritma round robin |
| **Health check** | Path `/api/health`, interval 10 s, healthy threshold 2, unhealthy threshold 2 |
| **RDS** | SQL Server **Express Edition**, `db.t3.micro`, 20 GB gp2, *Public access: No* |
| **S3** | Bucket poster event (P1), akses dari EC2 memakai **LabRole/LabInstanceProfile** |

### 6.2 Security Group (prinsip *least privilege*)

| SG | Inbound |
|---|---|
| `sg-alb` | HTTP 80 dari `0.0.0.0/0` |
| `sg-web` | TCP 3000 **hanya dari `sg-alb`**; SSH 22 dari IP kelompok saja |
| `sg-db` | TCP 1433 **hanya dari `sg-web`** (untuk sementara boleh dari IP kelompok saat setup via SSMS) |

### 6.3 Keputusan desain penting
1. **Stateless auth (JWT)**: token disimpan di cookie httpOnly, jadi request boleh dilayani EC2 mana pun **tanpa sticky session**. Ini perlu dijelaskan di laporan.
2. **File upload ke S3, bukan disk lokal**: kalau disimpan di disk, poster yang di-upload ke web-1 tidak akan terlihat dari web-2.
3. **Anti-oversold**: proses daftar event dijalankan dalam **transaksi SQL** dengan `UPDLOCK, HOLDLOCK` saat mengecek kuota.
4. **React di-serve oleh Express** (`express.static('client/dist')`): satu origin, tanpa masalah CORS, dan deploy cukup satu proses per EC2.

> [!WARNING]
> **Batasan AWS Academy Learner Lab:** sesi lab berlaku sekitar 4 jam dan setelah itu EC2 otomatis berhenti (RDS juga bisa ikut berhenti). Region biasanya dibatasi ke `us-east-1`/`us-west-2`, dan kita **tidak bisa membuat IAM role sendiri** (pakai `LabRole`). Public IP EC2 juga berubah setiap kali dinyalakan ulang, **tapi DNS ALB tetap sama**. Selalu nyalakan lab ±30 menit sebelum demo.

---

## 7. Tech Stack

| Layer | Teknologi |
|---|---|
| Frontend | **React 18 + Vite**, React Router, **Tailwind CSS**, TanStack Query, `html5-qrcode` (scanner), `qrcode.react`, Recharts (grafik) |
| Backend | **Node.js 20 + Express**, `mssql` (driver SQL Server), `jsonwebtoken`, `bcrypt`, `zod` (validasi), `multer` + `@aws-sdk/client-s3` |
| Database | Amazon RDS for **SQL Server** Express |
| DevOps | GitHub (repo private), PM2, (opsional) GitHub Actions → SSH deploy |
| Testing beban | **k6** atau Apache Bench (`ab`) untuk demo LB |

---

## 8. Model Data (SQL Server)

```mermaid
erDiagram
    USERS ||--o{ REGISTRATIONS : "mendaftar"
    USERS ||--o{ ORG_MEMBERS : "menjadi pengurus"
    ORGANIZATIONS ||--o{ ORG_MEMBERS : "punya"
    ORGANIZATIONS ||--o{ EVENTS : "menyelenggarakan"
    CATEGORIES ||--o{ EVENTS : "mengelompokkan"
    EVENTS ||--o{ REGISTRATIONS : "punya"

    USERS {
        int id PK
        nvarchar name
        nvarchar email UK
        nvarchar password_hash
        nvarchar nim
        nvarchar role "student|organizer|admin"
        datetime2 created_at
    }
    ORGANIZATIONS {
        int id PK
        nvarchar name
        nvarchar slug UK
        nvarchar description
        nvarchar logo_url
        nvarchar status "pending|approved|rejected"
    }
    ORG_MEMBERS {
        int user_id FK
        int org_id FK
        nvarchar position
    }
    CATEGORIES {
        int id PK
        nvarchar name
    }
    EVENTS {
        int id PK
        int org_id FK
        int category_id FK
        nvarchar title
        nvarchar slug UK
        nvarchar description
        nvarchar poster_url
        nvarchar location
        datetime2 start_at
        datetime2 end_at
        datetime2 reg_close_at
        int quota
        int registered_count
        nvarchar status "draft|published|cancelled"
    }
    REGISTRATIONS {
        int id PK
        int event_id FK
        int user_id FK
        nvarchar ticket_code UK
        nvarchar status "registered|cancelled|waitlist"
        datetime2 checked_in_at
        datetime2 created_at
    }
```

Constraint penting: `UNIQUE(event_id, user_id)` di tabel `REGISTRATIONS` supaya satu orang tidak bisa daftar dua kali.

---

## 9. Rancangan API (REST, prefix `/api`)

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| GET | `/health` | publik | `{status, instance, db}`, dipakai ALB |
| GET | `/status` | publik | hostname, AZ, uptime (demo) |
| POST | `/auth/register` · `/auth/login` · `/auth/logout` | publik | Autentikasi |
| GET | `/auth/me` | login | Profil |
| GET | `/events?search=&category=&org=&page=` | publik | List event |
| GET | `/events/:slug` | publik | Detail event |
| POST/PUT/DELETE | `/events` · `/events/:id` | organizer | CRUD event |
| POST | `/events/:id/register` | student | Daftar (transaksi + kuota) |
| DELETE | `/events/:id/register` | student | Batal daftar |
| GET | `/me/tickets` | student | Tiket saya |
| GET | `/events/:id/participants` (`?format=csv`) | organizer | Daftar peserta |
| POST | `/checkin` `{ticket_code}` | organizer | Check-in |
| GET | `/orgs/:slug` · POST `/orgs` | publik / login | Profil UKM / ajukan UKM |
| PATCH | `/admin/orgs/:id` | admin | Approve/reject UKM |
| GET | `/stats/org` · `/stats/admin` | organizer / admin | Dashboard |
| POST | `/uploads/poster` | organizer | Upload ke S3 |

Setiap response menambahkan header **`X-Served-By: <hostname>`** untuk pembuktian load balancing.

---

## 10. Daftar Halaman (Frontend)

| Halaman | Route | Isi utama |
|---|---|---|
| Landing | `/` | Hero, event unggulan, kategori, UKM populer |
| Explore | `/events` | Grid kartu event, search, filter |
| Detail event | `/events/:slug` | Poster, info, progress bar kuota, tombol Daftar |
| Profil UKM | `/orgs/:slug` | Info UKM + event-nya |
| Login / Register | `/login`, `/register` | Form |
| Tiket Saya | `/me/tickets` | Kartu tiket + QR (modal fullscreen) |
| Dashboard Organizer | `/dashboard` | Statistik, event saya |
| Form Event | `/dashboard/events/new`, `/:id/edit` | Form + upload poster |
| Peserta | `/dashboard/events/:id/participants` | Tabel, export CSV |
| Scanner Check-in | `/dashboard/events/:id/checkin` | Kamera QR + feedback hijau/merah |
| Admin | `/admin` | Approval UKM, kategori, user, statistik |
| Status Server | `/status` | Info instance (demo LB) |

---

## 11. Panduan Desain — Template GradientDeck **"Adora"**

> *"impressionist museum behind frosted glass"*: UI putih yang rapi dan tegas, dengan aksen latar lukisan cat minyak pastel. Spesifikasi lengkapnya ada di `docs/DESIGN.md`.

### 11.1 Token

| Token | Nilai | Pemakaian di Eventra |
|---|---|---|
| Electric Violet | `#592eff` | **Satu-satunya** tombol filled (Daftar Event, Buat Event, Login), border link aktif |
| Midnight Plum | `#21164c` | Judul / heading |
| Obsidian Charcoal | `#353241` | Teks body, ikon, border default |
| Slate Smoke | `#5f5f69` | Teks sekunder, metadata (tanggal, lokasi) |
| Pearl Mist | `#e0e0db` | Border tipis kartu, input, ghost button |
| Soft Concrete | `#eeeeee` | Tombol sekunder, permukaan recessed, skeleton loading |
| Pastel (Sky `#bcf2ff`, Lime `#dfff9d`, Pink `#ffaae6`) | dekorasi | Latar painterly di belakang poster/hero frame, squiggle underline |
| Badge (Cyan `#2ed6ff`, Lime `#a2ea13`, Magenta `#f843c2`) | stroke | Badge kategori & status |
| Font display | **General Sans** 600/700 (pengganti PolySans) | Hero 68px, heading 38–58px |
| Font UI | **Plus Jakarta Sans** 400–700 | Semua teks UI; tracking **-0.02em** di semua ukuran |
| Radius | kartu 40px · product frame 64px · badge/nav 200px/40px · tombol 8px · input 12px | |
| Shadow | **tidak ada**; kedalaman dibangun dari layering putih + radius besar | |
| Layout | max-width 1200px, section gap 80px, padding kartu 32px, base unit 4px | |

### 11.2 Adaptasi komponen untuk Eventra

| Komponen Adora | Dipakai sebagai |
|---|---|
| Floating Navigation Pill | Navbar: logo Eventra (ikon spiral violet), Explore, UKM, Tiket Saya, Masuk + tombol **Daftar** (violet) |
| Hero + Squiggle Underline | "Temukan ~~event~~ kampus yang bikin kamu berkembang", dengan squiggle pink di bawah kata *event* |
| Product Showcase Frame | Di bawah hero: mockup dashboard/kartu tiket dalam frame radius 64px di atas latar painterly |
| Social Proof Logo Strip | Strip logo UKM yang terdaftar (monokrom) |
| Feature Card (40px) | Kartu event: poster rounded, badge kategori, judul, tanggal & lokasi, progress kuota, link "Lihat detail" |
| Tag Badge | Kategori: Seminar/Workshop = **cyan**, Lomba = **magenta**, Konser/Seni = lime; status "Tersedia" = lime |
| Ghost Button | Aksi sekunder: "Lihat semua event", "Export CSV", "Batalkan" |
| Input Field | Search event, form login/event; saat focus border 1.5px violet tanpa glow |
| Kartu e-tiket | Kartu putih radius 40px, QR di tengah, kode tiket ber-font mono, latar painterly tipis di bagian header tiket saja |
| Dashboard | Kartu statistik putih radius 40px, chart memakai violet + pastel |

### 11.3 Aturan yang dipegang
- Hanya **satu tombol violet filled per viewport**; violet tidak dipakai untuk warna teks atau latar besar.
- Warna pastel **hanya untuk dekorasi** (latar painterly, squiggle), tidak untuk tombol atau teks.
- Latar painterly **tidak pernah berada di belakang teks bacaan**, hanya di belakang frame/gambar.
- Teks tidak pernah `#000`; pakai `#353241` / `#21164c`.
- Navbar selalu berbentuk pill yang melayang, bukan bar selebar layar.
- Tanpa foto stok atau render 3D; ikon garis 1.5px (**Lucide**).

### 11.4 Tambahan di luar Adora (kebutuhan aplikasi)
- **Warna error/danger** `#e5484d` dan warning `#f5a524`, karena Adora tidak punya warna status negatif (dipakai untuk validasi form, "kuota penuh", dan scan QR gagal).
- **Aksesibilitas badge**: teks lime/cyan di atas putih kontrasnya rendah, jadi teks badge memakai `#353241` dengan border + dot berwarna chromatic.
- **Aset painterly**: 1 gambar tekstur cat minyak pastel (WebP, dibuat sekali, dipakai ulang), dengan fallback CSS berupa blob radial-gradient + blur.
- **Font mono** JetBrains Mono khusus untuk kode tiket.
- Mobile: radius kartu turun ke 28px dan hero ke 40px di layar < 640px, supaya tetap proporsional.

---

## 12. Kebutuhan Non-Fungsional

| Aspek | Target |
|---|---|
| Ketersediaan | Tetap melayani saat 1 dari 2 EC2 mati |
| Performa | p95 < 500 ms untuk `GET /events` pada 50 user bersamaan |
| Keamanan | Password bcrypt, JWT httpOnly cookie, query **parameterized** (anti SQL injection), DB tidak publik, secrets di `.env` (tidak di-commit) |
| Konsistensi | Tidak ada oversold (diuji dengan 200 request daftar bersamaan) |
| Responsif | Bisa dipakai di layar 360px ke atas |

---

## 13. Skenario Demo (untuk presentasi week 14/15)

1. Buka DNS ALB, tunjukkan web jalan online.
2. Refresh beberapa kali, badge berganti **web-1 ↔ web-2**.
3. Alur lengkap: organizer buat event → mahasiswa daftar → QR muncul → organizer scan QR → status checked-in.
4. **Stop EC2 web-1** di console, health check jadi *unhealthy*, web tetap bisa diakses lewat web-2.
5. Jalankan **k6** (misalnya 100 virtual user) ke endpoint daftar event, lalu tunjukkan kuota tetap akurat dan request terbagi ke kedua server (CloudWatch metrics ALB).
6. Tunjukkan data di **SSMS** yang terkoneksi ke endpoint RDS.

---

## 14. Pembagian Tugas (4 orang)

| Anggota | Tanggung jawab |
|---|---|
| A — **Cloud Engineer** | VPC, SG, EC2, ALB, RDS, S3, deployment, dokumentasi infrastruktur |
| B — **Backend** | Express API, skema DB, auth, transaksi kuota, health endpoint |
| C — **Frontend** | React UI sesuai design system, scanner QR, dashboard |
| D — **QA & Dokumentasi** | Testing, load test k6, laporan PDF, PPT, skrip demo |

---

## 15. Timeline (perkiraan)

| Minggu | Target |
|---|---|
| M1 | PRD final, pilih template desain, setup repo, skema DB, mockup |
| M2 | Backend API inti + frontend halaman publik (jalan di lokal) |
| M3 | Dashboard organizer, check-in QR, admin; setup VPC/RDS/EC2/ALB |
| M4 | Deploy ke 2 EC2 + ALB, upload S3, load test, perbaikan bug |
| M5 | Laporan, PPT, gladi demo → **Presentasi week 14/15** |

---

## 16. Keputusan & Catatan

| Topik | Keputusan |
|---|---|
| Template desain | GradientDeck **Adora** (lihat §11 dan `docs/DESIGN.md`) |
| Login | **Bebas**, email apa pun boleh (field NIM opsional) |
| Format laporan | Tidak ada format khusus dari dosen; laporan mengikuti struktur PRD ini (Pendahuluan → Arsitektur → Implementasi → Pengujian → Kesimpulan) |
| Deadline | Belum diketahui; anggap **akhir week 13** dan siap demo di week 14 |
| Lokasi project | `C:\Kulyah5\Komputasi Awan (CC)\Eventra` |

### Struktur folder project
```
Eventra/
├── docs/            PRD.md, DESIGN.md, arsitektur, screenshot laporan
├── client/          React + Vite + Tailwind (token Adora)
├── server/          Node.js + Express API (+ serve client/dist)
│   └── db/          schema.sql, seed.sql
├── infra/           catatan setup AWS, script user-data EC2, k6 load test
└── README.md
```
