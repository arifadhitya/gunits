# AGENTS.md — `gunits` Universal Unit Library (`<g-units>`)

Dokumen ini adalah pedoman wajib bagi *coding agent* dan developer saat mengembangkan, memelihara, atau mengintegrasikan library **`gunits`** ke dalam proyek **Laravel + Inertia (React)** maupun modul lainnya.

---

## 1. Prinsip Arsitektur & Ruang Lingkup

- **Bebas Ketergantungan Database:** `gunits` **TIDAK** menggunakan tabel database (`calibration_ms_units`) ataupun endpoint API untuk mengambil daftar satuan.
- **Identitas `unit_id` Kanonik:** Pengenal satuan wajib menggunakan string `code` permanen berhuruf kapital (misal `"MILLILITER"`, `"MG_PER_L"`, `"CELSIUS"`, `"KELVIN"`). Dilarang menggunakan ID integer *auto-increment* atau membandingkan simbol *lowercase* secara langsung karena berisiko bentrok (misal `K` Kelvin vs `k` pada `kPa`).
- **Satu Sumber Kebenaran (`units.json`):** Kamus inti dan seluruh `aliases` disimpan terpusat di `src/data/units.json`. Kesetaraan satuan (`isEquivalent`) **wajib** diturunkan dari properti `aliases` pada kamus tersebut—dilarang melakukan *hardcode* grup kesetaraan di dalam kode layanan atau komponen.
- **Ekstensi Modular:** Satuan khusus domain tertentu yang tidak bersifat umum didaftarkan secara *runtime* melalui `registerUnits()`, dan setiap input dapat membatasi pilihannya lewat atribut `gunit-categories`.
- **Cakupan Rilis v1:** Rilis v1 berfokus pada penandaan (*tagging*), resolusi `unit_id`, dan validasi kesetaraan (`isEquivalent`). Fungsi konversi matematis (`convert()`) berada di fase lanjutan (v2) dan tidak boleh dipaksa masuk ke logika komponen UI `<g-units>`.

---

## 2. Kontrak Elemen Kustom `<g-units>`

Implementasi antarmuka wajib menggunakan Web Component standar **`<g-units>`** (bukan `contenteditable` mentah) agar *framework-agnostic* dan bebas dari bug kursor maupun *copy-paste* HTML.

### 2.1 Varian Atribut Mode

| Atribut | Output Data | Tampilan Visual |
| :--- | :--- | :--- |
| `gunits-text` | Teks biasa / token (bukan JSON) | Polos (tanpa *badge*) |
| `gunits-text-badge` | Teks biasa / token (bukan JSON) | Memakai *highlight badge* |
| `gunits-json` | Objek / array JSON terstruktur | Polos (tanpa *badge*) |
| `gunits-json-badge` | Objek / array JSON terstruktur | Memakai *highlight badge* |

### 2.2 Aturan Multiplisitas

- **Bawaan (`gunits-multi`):** Secara *default*, seluruh varian mengizinkan banyak pasangan angka dan satuan dalam satu input. Pada mode `json`, keluarannya berbentuk array objek `[{ raw, value, unit_id, symbol }, ...]`.
- **Opsional (`gunits-single`):** Membatasi maksimal **1 satuan aktif**. Begitu 1 satuan terpilih, pemicu `@` **wajib dinonaktifkan** sehingga `@` kedua diperlakukan sebagai teks biasa (tanpa popup dan tanpa error merah). Pada mode `json`, keluarannya berbentuk objek tunggal `{ raw, value, unit_id, symbol }` atau `null` jika dihapus.

---

## 3. Aturan Interaksi, Tipografi, dan *Atomic Token* (Wajib Dipatuhi)

1. **Wajib Angka di Depan `@`:**
   - Pemicu `@` **hanya aktif** apabila didahului angka yang sah (bilangan bulat, negatif di awal input atau setelah spasi, dan desimal `.` atau `,`).
   - Dilarang memicu `@` di depan angka atau di belakang huruf/teks tanpa angka (misal `"sebesar @ml"` atau `lab@domain.com`).
   - Pemisah desimal koma (`,`) wajib dinormalisasi menjadi titik (`.`) pada properti numerik `value`.
2. **Tanpa Parsing Rentang Otomatis:**
   - Tanda `-` yang menempel langsung di belakang digit (misal `20-25 @c`) tidak boleh dianggap sebagai angka negatif kedua. Penulisan rentang dilakukan terpisah pada mode `gunits-multi` (misal `20 @c - 25 @c`).
3. **Sorotan & Saran Teratas:**
   - Mengetik angka + `@` (spasi opsional, misal `10 @m` atau `90@deg`) menyorot pasangan `[10 @m]` dan memunculkan saran `[10 m]`, `[10 mL]`, `[10 mm]`.
   - Menekan `Enter` atau `Tab` langsung memilih item paling atas.
   - Satuan SI standar diberi spasi pemisah (`10 mL`), sedangkan simbol dengan `attachDirect: true` (`°`, `%`, `′`, `″`) menempel langsung di belakang angka (`90°`).
4. **Aturan Tampilan *Badge* & Font Fisika:**
   - **Dilarang keras** menampilkan string `unit_id` (seperti `MILLILITER` atau `MG_PER_L`) di dalam *badge*. *Badge* hanya menampilkan angka dan simbol resminya (`10 mL`, `25 °C`, `100 µS/cm`, `90°`).
   - Simbol satuan pada *badge* dan daftar saran wajib dirender dengan font fisika/matematika serif (`"STIX Two Text", "Cambria Math", "Georgia", serif`).
5. **Immutable Atomic Token & Sinkronisasi *Real-Time*:**
   - Pasangan `[angka + satuan]` yang sudah dipilih bersifat *immutable* (tidak dapat diedit sebagian angkanya maupun dipotong per huruf satuannya).
   - Menekan `Backspace` dari belakang token wajib menghapus **seluruh token sekaligus** (baik pada mode `-badge` maupun mode polos via pelacakan *token range*).
   - Penghapusan token wajib langsung menghapus objek `{ raw, value, unit_id, symbol }` terkait dari output JSON secara *real-time* (atau mengembalikan nilai `gunits-single` ke `null`).

---

## 4. Konvensi Integrasi Laravel + Inertia (React)

- **Instalasi Paket:** `gunits` di-install ke proyek Laravel via `npm install git+...` dan di-build otomatis melalui skrip `prepare`.
- **Binding `useForm` Inertia:** Di komponen React, wajib menggunakan *wrapper* `GUnits` dari `gunits/react` agar *custom event* `gunits-change` tersambung bersih ke `setData()` milik `@inertiajs/react`.
- **Validasi Backend Laravel:** Validasi `unit_id` pada `FormRequest` Laravel membaca daftar `code` dari `units.json` yang sama sehingga tidak ada duplikasi daftar satuan antara frontend dan backend.
- **Aturan Penempatan Kolom:**
  - Kolom angka terukur tunggal (`measured_temperature`, `tekanan`, `resolution`) → `gunits-json-badge` + `gunits-single`.
  - Kolom string dengan potensi banyak satuan (`range_capacity`) → `gunits-text-badge` (default `multi`).
  - Sel tabel titik ukur & kolom identitas teks bebas → tetap menggunakan `<input>` standar tanpa `<g-units>`.
