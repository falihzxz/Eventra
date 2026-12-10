# Panduan Setup AWS Academy Learner Lab — **Eventra**

> Target arsitektur sesuai `docs/PRD.md`: **1 VPC** (2 Public + 2 Private Subnet di 2 AZ) · **2× EC2 (`web-1`, `web-2`)** · **Application Load Balancer (ALB)** · **Amazon RDS for SQL Server Express** · **Amazon S3** (poster event).

> [!WARNING]
> **Catatan Region & AWS Learner Lab:**
> - Region yang dipakai sesuai modul: **`ap-southeast-2` (Asia Pacific — Sydney)** (`ap-southeast-2a` & `ap-southeast-2b`). Pastikan pojok kanan atas AWS Console sudah diset ke **Sydney (`ap-southeast-2`)** sebelum membuat VPC/RDS/EC2/S3/ALB.
> - Jika menggunakan AWS Academy Learner Lab, jangan membuat IAM Role baru — selalu gunakan **`LabInstanceProfile` / `LabRole`**.
> - Sesi lab berhenti otomatis setiap ±4 jam (EC2 & RDS ikut stop). **DNS publik ALB tetap sama**, jadi cukup nyalakan lab + Start EC2 & RDS ±30 menit sebelum demo.

---

## Langkah 1 — Buat VPC & Subnet (2 AZ)

1. Buka **VPC → Create VPC → VPC and more**.
2. Isi konfigurasi:
   - **Name tag**: `eventra`
   - **IPv4 CIDR block**: `10.0.0.0/16`
   - **Number of Availability Zones**: `2` (`ap-southeast-2a`, `ap-southeast-2b`)
   - **Number of public subnets**: `2`
   - **Number of private subnets**: `2`
   - **NAT gateways**: `None` (hemat & tidak wajib karena EC2 ada di public subnet)
   - **VPC endpoints**: `None`
3. Klik **Create VPC**.
4. Di menu **Subnets**, pilih masing-masing **Public Subnet** → **Actions → Edit subnet settings** → centang **Enable auto-assign public IPv4 address** → Save.

---

## Langkah 2 — Buat 3 Security Group (Least Privilege)

Buka **EC2 → Security Groups → Create security group** (semua di `eventra-vpc`):

| Nama SG | Inbound Rules | Sumber |
|---|---|---|
| `sg-alb` | HTTP (TCP `80`) | `0.0.0.0/0` |
| `sg-web` | Custom TCP `3000` | **`sg-alb`** |
| `sg-web` | SSH (TCP `22`) | **My IP** (IP kelompok saja) |
| `sg-db` | MS SQL (TCP `1433`) | **`sg-web`** |

> [!TIP]
> Saat ingin melihat data di SSMS dari laptop untuk screenshot laporan, tambahkan sementara rule Inbound TCP `1433` dari **My IP** di `sg-db` (atau gunakan SSH tunnel lewat `web-1` agar DB tetap 100% privat!).

---

## Langkah 3 — Buat Amazon RDS for SQL Server Express

1. Buka **RDS → Subnet groups → Create DB subnet group**:
   - Name: `eventra-db-subnets`, VPC: `eventra-vpc`
   - Pilih **2 Private Subnets** (`ap-southeast-2a` dan `ap-southeast-2b`).
2. Buka **RDS → Databases → Create database**:
   - Creation method: **Standard create**
   - Engine: **Microsoft SQL Server** → Edition: **SQL Server Express Edition**
   - Templates: **Free tier** / **Dev/Test**
   - DB instance identifier: `eventra-db`
   - Master username: `admin` · Master password: *(simpan baik-baik!)*
   - Instance class: `db.t3.micro` · Storage: `20 GiB gp2` (matikan storage autoscaling)
   - Connectivity: VPC `eventra-vpc` · DB subnet group `eventra-db-subnets` · **Public access: No** · VPC security group: **`sg-db`**
3. Klik **Create database** (±10–15 menit hingga status *Available*). Catat **Endpoint** RDS (contoh: `eventra-db.xxxx.ap-southeast-2.rds.amazonaws.com`).

---

## Langkah 4 — Buat Amazon S3 Bucket (Poster Event)

1. Buka **S3 → Create bucket**:
   - Bucket name: `eventra-posters-<nama-kelompok>` (unik global, huruf kecil)
   - Region: `ap-southeast-2`
   - Uncheck *Block all public access* (karena poster event bersifat publik untuk dibaca browser).
2. Di tab **Permissions → Bucket policy**, tempel kebijakan read-only untuk prefix `posters/*`:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadPosters",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::eventra-posters-<nama-kelompok>/posters/*"
    }
  ]
}
```

---

## Langkah 5 — Launch 2× Amazon EC2 (`web-1` & `web-2`)

Lakukan dua kali: sekali untuk **`web-1`** (di **Public Subnet AZ-a**) dan sekali untuk **`web-2`** (di **Public Subnet AZ-b**):

1. **EC2 → Launch instance**:
   - Name: `eventra-web-1` (dan `eventra-web-2`)
   - AMI: **Ubuntu Server 24.04 LTS** (atau 22.04 LTS)
   - Instance type: `t3.micro` (atau `t2.micro`)
   - Key pair: pilih/buat `eventra-key.pem`
   - Network settings: VPC `eventra-vpc`, Subnet `public-1` (untuk `web-1`) / `public-2` (untuk `web-2`), Security group: **`sg-web`**
   - **Advanced details → IAM instance profile**: pilih **`LabInstanceProfile`** (wajib agar upload S3 jalan tanpa access key!)
   - **User data**: salin isi `infra/ec2-user-data.sh` (ubah `SERVER_NAME="web-1"` atau `"web-2"`).
2. Setelah instance *Running*, SSH ke masing-masing EC2:
```bash
ssh -i eventra-key.pem ubuntu@<PUBLIC_IP_EC2>
```
3. Clone repo & konfigurasi `.env` di kedua EC2:
```bash
git clone <URL_REPO_GITHUB_ANDA> ~/Eventra
cd ~/Eventra/server
cp .env.example .env
nano .env
```
Isi `.env` dengan:
- `NODE_ENV=production`
- `SERVER_NAME=web-1` *(isi `web-2` di server kedua)*
- `DB_HOST=<ENDPOINT_RDS_ANDA>`
- `DB_USER=admin`, `DB_PASSWORD=<PASSWORD_RDS>`, `DB_NAME=eventra`
- `JWT_SECRET=<string-random-panjang>` *(harus SAMA di `web-1` dan `web-2`!)*
- `S3_BUCKET=eventra-posters-<nama-kelompok>`

4. **Khusus di `web-1` saja (sekali saja)** — buat database `eventra` di RDS lalu jalankan migrasi + seed:
```bash
# Buat DB 'eventra' jika belum ada, lalu inisialisasi tabel & data demo:
cd ~/Eventra/server
npm ci
npm run db:init
```
5. Jalankan deploy di **kedua EC2 (`web-1` dan `web-2`)**:
```bash
bash ~/Eventra/infra/deploy.sh
```
6. Verifikasi lokal di masing-masing EC2:
```bash
curl -i http://localhost:3000/api/health
```
Pastikan muncul `HTTP/1.1 200 OK` dan header `X-Served-By: web-1` (atau `web-2`).

---

## Langkah 6 — Buat Target Group & Application Load Balancer (ALB)

1. **EC2 → Target Groups → Create target group**:
   - Target type: **Instances**
   - Name: `eventra-tg`
   - Protocol / Port: **HTTP / `3000`**
   - VPC: `eventra-vpc`
   - **Health check path**: `/api/health`
   - Advanced health check settings: Healthy threshold `2`, Unhealthy threshold `2`, Timeout `5`, Interval `10`
   - Register targets: centang **`eventra-web-1`** dan **`eventra-web-2`** → **Include as pending below** → **Create target group**.
2. **EC2 → Load Balancers → Create load balancer → Application Load Balancer**:
   - Name: `eventra-alb`
   - Scheme: **Internet-facing**
   - VPC: `eventra-vpc` · Mappings: centang **kedua AZ (Public Subnet 1 & Public Subnet 2)**
   - Security groups: **`sg-alb`**
   - Listener: **HTTP :80** → Forward to **`eventra-tg`**
3. Klik **Create load balancer**. Tunggu 2–3 menit sampai status *Active* dan kedua target di `eventra-tg` berstatus **Healthy**.
4. Buka **`http://<DNS-ALB-ANDA>`** di browser!

---

## Langkah 7 — Checklist Demo Presentasi (PRD §13)

1. **Online via ALB**: Buka `http://<DNS-ALB>`, pastikan halaman Eventra tampil penuh.
2. **Bukti Load Balancing**: Klik **Refresh** beberapa kali di `/status` atau lihat badge footer → **`Served by: web-1`** ↔ **`Served by: web-2`** berganti otomatis.
3. **Alur End-to-End**: Login Organizer (`raka@ukm-tech.ac.id` / `password123`) → buat event → login Mahasiswa (`nadia@kampus.ac.id` / `password123`) → daftar → buka QR di Tiket Saya → scan/verifikasi di halaman Check-in.
4. **Demo High Availability (Failover)**: Stop `eventra-web-1` di EC2 Console → tunggu ~20 detik sampai target menjadi *Unhealthy* → refresh aplikasi → web tetap normal dilayani `web-2`!
5. **Load Test k6**: Jalankan `k6 run -e BASE_URL=http://<DNS-ALB> infra/loadtest-k6.js` untuk membuktikan distribusi LB & **0 oversold**.
6. **Restart Lab Sebelum Demo**: Nyalakan Learner Lab ±30 menit sebelum giliran presentasi, pastikan `web-1`, `web-2`, dan `eventra-db` berstatus *Running/Available*, dan jalankan `pm2 status` (PM2 startup otomatis menyalakan app saat EC2 boot).
