# Product Requirements Document: `gunits` — Library Satuan Universal Berbasis Elemen Kustom `<g-units>`

## 1. Latar Belakang Masalah dan Visi Library Universal Tanpa Database

Ketidakkonsistenan penulisan satuan fisika merupakan sumber kegagalan logika yang nyata pada Modul Kalibrasi LIMS. Berdasarkan audit kodebase pada dokumen spesifikasi `UnitConversionService`, penyimpanan satuan sebagai teks bebas (*free-text string*) di berbagai tabel dan struktur JSON sertifikat menyebabkan pencocokan satuan gagal saat perhitungan ketidakpastian maupun konversi nilai standar. Sebagai bukti konkret, `CalibrationReferenceStandardSeeder::seedTdsCrm` menyimpan larutan CRM TDS dengan satuan `mg/L`, sementara parameter TDS pada master parameter memakai satuan `ppm`. Akibatnya, fungsi `normalizeCertificateLabel` pada `UncertaintyForm.tsx` (baris 85, 320, dan 327) mengubah `mg/L` menjadi `mgl` dan membiarkan `ppm` tetap `ppm`, sehingga sistem menganggap keduanya tidak setara. Masalah serupa terjadi pada `CalculationStrategies.ts` yang membaca nilai bersertifikat mentah tanpa melihat satuan, serta pada `TemperatureCoefficientForm.tsx` (baris 302–303 dan 330–331) di mana kolom `"Nilai Kesetaraan TDS"` dan `"Faktor Konversi"` sudah tersedia di header tabel namun selnya masih kosong.

Alih-alih membangun tabel master baru di database (`calibration_ms_units`) beserta migrasi, *seeder*, endpoint API, dan halaman CRUD admin, rancangan ini menetapkan keputusan arsitektur untuk mengemas kamus satuan, mesin validasi, dan komponen antarmuka input ke dalam satu paket library mandiri bernama **`gunits`** yang bebas dari ketergantungan basis data. Keputusan ini dipilih sekaligus untuk menyiapkan `gunits` sebagai **library universal lintas modul dan lintas proyek** dengan empat pilar desain berikut:

* **Identitas `unit_id` Berbasis String `code` Kanonik:** Karena tidak terikat pada database tertentu, pengenal satuan (`unit_id`) dilarang menggunakan angka *auto-increment* (`1, 2, 3`). Seluruh keluaran data menggunakan string `code` permanen berhuruf kapital (misalnya `"MILLILITER"`, `"MG_PER_L"`, `"CELSIUS"`, `"KELVIN"`), sehingga data JSON bersifat portabel antar-lingkungan dan terhindar dari bentrokan simbol seperti `K` (Kelvin) dengan prefiks `k` pada `kPa`.
* **Arsitektur Ekstensi Modular (`registerUnits`):** Kamus bawaan (*core dictionary*) hanya memuat satuan fisika umum yang baku (Massa, Volume, Suhu, Tekanan, Waktu, dan sejenisnya). Modul khusus seperti Kalibrasi (yang membutuhkan *Turbidity* `NTU` atau *Optical Density* `Abs`) maupun modul lain di masa depan dapat mendaftarkan satuan domainnya sendiri saat inisialisasi melalui metode ekstensi tanpa mengotori kamus inti.
* **Filter Kategori per Komponen:** Karena kamus universal akan menampung banyak kategori, setiap elemen input dapat dibatasi hanya menampilkan satuan yang relevan melalui atribut opsional (misalnya membatasi kolom suhu hanya pada kategori `TEMPERATURE`).
* **Pemisahan Hukum Fisika dari Data Pabrikan:** Kamus statis `gunits` hanya menyimpan sifat fisika yang universal. Faktor konversi yang spesifik bergantung pada sertifikat pabrikan—seperti *conversion factor* TDS terhadap konduktivitas (`0.481` pada CRM CPAchem atau `0.496` pada CoA CRM TDS 500 ppm)—tetap disimpan pada tabel standar/sertifikat di database dan disuntikkan hanya saat perhitungan dilakukan.

---

## 2. Arsitektur Elemen Kustom `<g-units>` dan Pemisahan Lapisan

Pada pendekatan lama, menyisipkan komponen *highlight badge* ke dalam kotak input teks biasa sering memaksa penggunaan `contenteditable`, yang rentan terhadap bug posisi kursor (*caret*) meloncat, terbawanya format HTML saat pengguna melakukan *copy-paste* dari Word atau PDF, serta perbedaan perilaku tombol `Backspace` antar-peramban. Untuk mengeliminasi risiko tersebut secara struktural, `gunits` diimplementasikan sebagai **Web Component standar (`<g-units>`)** yang bersifat *framework-agnostic*.

Penggunaan elemen kustom `<g-units>` memberikan dua keuntungan utama sekaligus. Pertama, dari sisi kompatibilitas, `<g-units>` dapat langsung dipakai pada halaman HTML polos, template Laravel Blade, maupun di dalam komponen React/Inertia tanpa harus menulis ulang adapter untuk masing-masing *framework*. Kedua, dari sisi stabilitas DOM, `<g-units>` mengelola tampilan teks dan elemen *badge* secara terkontrol di dalam Shadow DOM atau struktur internalnya, sehingga perilaku pengetikan, *paste* teks polos, dan penghapusan token tetap konsisten di semua browser.

Secara internal, paket `gunits` memisahkan tanggung jawab menjadi dua lapisan dan menerapkan cakupan rilis bertahap:

* **Lapisan Inti (*Core Layer*):** Modul TypeScript/JavaScript murni tanpa ketergantungan DOM yang menyimpan kamus statis, registri ekstensi, fungsi normalisasi simbol, resolusi alias (`resolveUnit`), dan pengecekan kesetaraan (`isEquivalent`). Pada rilis v1, `gunits` difokuskan sebagai mesin **penandaan (*tagging*), resolusi, dan validasi satuan** secara *real-time*; fungsi konversi matematis (`convert`) disiapkan kontraknya pada Core Layer untuk diaktifkan pada fase integrasi kalkulasi berikutnya.
* **Lapisan Antarmuka (`<g-units>` UI Component):** Pembungkus visual yang membaca kamus dari Core Layer, menangani pemicu `@satuan` di belakang angka, merender tampilan polos maupun *badge* ilmiah, mengunci token atomik, serta memancarkan hasil teks atau JSON terstruktur secara *real-time*.

---

## 3. Kontrak Atribut, Varian Mode, dan Struktur Output

Untuk mengakomodasi kolom database bertipe teks biasa maupun kolom JSON terstruktur tanpa memaksa perubahan skema pada seluruh tabel lama, komponen `<g-units>` memisahkan konfigurasi **format keluaran data** (`text` vs `json`) dari konfigurasi **tampilan visual** (polos vs `badge`), serta menyediakan pengatur batas jumlah satuan (`multi` sebagai bawaan vs `single`).

### 3.1 Empat Varian Atribut Utama

Developer memilih perilaku setiap kolom secara *opt-in* dengan memasang salah satu dari empat atribut mode berikut pada elemen `<g-units>`, sebagaimana dirangkum pada tabel perbandingan di bawah ini.

| Atribut Mode | Format Output Data | Tampilan di Input | Peruntukan Utama |
| :--- | :--- | :--- | :--- |
| `gunits-text` | Teks biasa / token (bukan JSON) | Polos (tanpa *badge*) | Kolom teks atau catatan deskriptif yang hanya membutuhkan bantuan ketik `@` agar simbol ilmiah (`°C`, `µS/cm`, `±`) tidak salah ketik. |
| `gunits-text-badge` | Teks biasa / token (bukan JSON) | Pakai *highlight badge* | Kolom string database (misalnya `range_capacity`) yang tetap perlu menandai satuan resminya secara visual saat dibuka kembali untuk diedit. |
| `gunits-json` | Objek/array JSON terstruktur | Polos (tanpa *badge*) | Kolom angka kalibrasi yang membutuhkan keluaran JSON terstruktur tetapi tetap ingin mempertahankan tampilan input ringan tanpa kotak *badge*. |
| `gunits-json-badge` | Objek/array JSON terstruktur | Pakai *highlight badge* | Kolom nilai terukur utama (`measured_temperature`, `nilai_standar`, `tekanan`) agar pengguna langsung mendapat konfirmasi visual bahwa satuannya tervalidasi. |

### 3.2 Aturan Multiplisitas: Default `gunits-multi` vs `gunits-single`

Secara bawaan (*default*), keempat varian di atas beroperasi dalam mode **`gunits-multi`**, yang mengizinkan pengguna menyisipkan lebih dari satu pasangan angka dan satuan di dalam satu kotak input (misalnya menuliskan kondisi rentang suhu `"20 °C sampai 25 °C"`). Apabila developer ingin membatasi suatu kolom agar hanya menerima tepat satu satuan, developer cukup menambahkan atribut **`gunits-single`**.

Pada mode **`gunits-single`**, mekanisme pembatasan dibuat tanpa friksi dan tidak memunculkan pesan error merah yang memblokir tombol simpan. Begitu satu pasangan angka dan satuan telah terpilih (`selectedCount === 1`), pemicu `@` otomatis dinonaktifkan oleh komponen. Apabila pengguna mengetik karakter `@` untuk kedua kalinya saat slot sudah terisi, daftar saran tidak akan muncul, tidak ada *badge* kedua yang terbentuk, dan karakter `@` beserta huruf setelahnya diperlakukan sebagai teks biasa. Pemicu `@` akan aktif kembali secara otomatis apabila pengguna menghapus satuan pertama.

### 3.3 Bentuk Output Terstruktur pada `gunits-json` dan `gunits-json-badge`

Pada varian `gunits-text` dan `gunits-text-badge`, keluaran nilai komponen tetap berupa string utuh (atau token aman yang dirender ulang menjadi simbol resmi). Sementara itu, pada varian `gunits-json` dan `gunits-json-badge`, nilai teks utuh yang diketik pengguna tetap tersimpan pada properti nilai elemen `<g-units>`, sedangkan komponen menghasilkan struktur data JSON secara *real-time* di balik layar (melalui *event* perubahan *state* maupun *hidden input* pendamping pada form HTML tradisional) sebagai payload terstruktur pendamping atau payload utama kolom JSON.

Pada mode bawaan **`gunits-multi`**, keluaran JSON berbentuk **array** yang menampung setiap pasangan angka dan satuan yang berhasil dipilih, dengan masing-masing elemen menyimpan empat properti berikut:

```json
[
  {
    "raw": "100.52 mg/L",
    "value": 100.52,
    "unit_id": "MG_PER_L",
    "symbol": "mg/L"
  },
  {
    "raw": "200 mg/L",
    "value": 200,
    "unit_id": "MG_PER_L",
    "symbol": "mg/L"
  }
]
```

Pada mode **`gunits-single`**, keluaran JSON berbentuk **objek tunggal** (bukan array) apabila satu pasangan satuan telah terpilih, dan otomatis kembali bernilai **`null`** apabila token satuan tersebut dihapus oleh pengguna:

```json
{
  "raw": "100.52 mg/L",
  "value": 100.52,
  "unit_id": "MG_PER_L",
  "symbol": "mg/L"
}
```

---

## 4. Spesifikasi Interaksi `@satuan`, Tipografi Fisika, dan *Immutable Atomic Token*

Pengalaman mengetik pada `<g-units>` dirancang agar sama sekali tidak mengganggu penulisan kalimat atau angka biasa, sekaligus menjamin sinkronisasi mutlak antara apa yang dilihat pengguna di layar dan struktur JSON yang dihasilkan.

### 4.1 Aturan Wajib Angka di Depan dan Tanpa Rentang Otomatis

Pemicu `@` pada `<g-units>` mengikuti aturan ketat bahwa **simbol satuan selalu berada di belakang angka, dan tidak pernah di depan**. Aturan deteksi pemicunya ditetapkan sebagai berikut:

1. **Prasyarat Angka di Sebelah Kiri `@`:** Daftar saran satuan hanya akan aktif apabila sebelum karakter `@` (dengan atau tanpa satu spasi pemisah) terdapat angka yang sah—mencakup bilangan bulat (`10 @ml`), bilangan negatif (`-14,5 @psi` dengan tanda minus berada di awal input atau didahului spasi pemisah), serta bilangan desimal baik menggunakan titik (`.`) maupun koma (`,`). Apabila pengguna mengetik tanda koma sebagai pemisah desimal (seperti `10,5 @ml`), komponen secara otomatis menormalisasinya menjadi titik (`10.5`) saat membentuk properti numerik `value` pada JSON.
2. **Tanpa Pemicu pada Teks Tanpa Angka:** Mengetik `@` yang didahului huruf atau tanpa angka (misalnya `"sebesar @ml"`, alamat surel `lab@bsji.go.id`, atau mengetik `@pm` di awal kalimat) tidak akan memunculkan daftar saran maupun *highlight*. Untuk kasus kalimat pengantar yang diikuti angka seperti `"sebesar 10 @ml"`, hanya bagian `[10 @ml]` yang tersorot sehingga kata `"sebesar"` tetap aman sebagai teks biasa.
3. **Tanpa Parsing Rentang Otomatis:** Library `gunits` tidak menafsirkan tanda hubung di antara dua angka sebagai rentang otomatis (misalnya `20-25 @c`). Tanda `-` yang menempel langsung di belakang digit tidak dianggap sebagai tanda minus milik angka kedua. Untuk menuliskan rentang pada mode `gunits-multi`, pengguna mengetikkan masing-masing nilai beserta satuannya secara terpisah (misalnya `20 @c - 25 @c`).

### 4.2 Mekanisme Sorotan `[10 @m]`, Ranking Saran, dan Aturan Spasi SI

Begitu pengguna mengetik angka diikuti `@` dan potongan kata kunci (baik `10 @m` maupun menempel seperti `90@deg`), komponen langsung menyorot pasangan tersebut di dalam input sebagai **`[10 @m]`** dan memunculkan daftar saran tepat di bawah kursor dengan format pratinjau berpasangan (misalnya `[10 m]`, `[10 mL]`, `[10 mm]`).

Agar pengetikan berlangsung cepat, daftar saran diurutkan berdasarkan kecocokan persis (*exact match*) dan kecocokan awalan (*prefix match*) pada simbol maupun alias di urutan paling atas. Menekan tombol `Enter`, `Tab`, atau mengklik salah satu opsi akan langsung mengonfirmasi **item paling atas** (atau item yang disorot) dan menutup daftar saran. Saat dikonfirmasi, satuan SI standar disisipkan dengan spasi pemisah di belakang angka (`10 mL`), sedangkan simbol sudut/busur (`°`, `′`, `″`) disisipkan menempel langsung tanpa spasi (`90°`).

### 4.3 Aturan Visual Badge dan Tipografi Simbol Fisika

Desain tampilan *badge* pada varian `-text-badge` dan `-json-badge` mengikuti dua standar visual yang wajib dipenuhi:

* **Bebas `unit_id` di Antarmuka:** Di dalam *badge* satuan, sistem **dilarang keras** menampilkan kode internal `unit_id` atau teks kapital panjang seperti `MILLILITER` atau `MG_PER_L`. *Badge* hanya menampilkan angka dan simbol satuan resminya saja (contoh: `10 mL`, `25 °C`, `100 µS/cm`, `90°`). Kode `unit_id` sepenuhnya bekerja di balik layar pada output JSON.
* **Tipografi Simbol Fisika Ilmiah:** Teks simbol satuan di dalam *badge* dan daftar saran dirender menggunakan keluarga font bergaya matematika dan fisika ilmiah (seperti `STIX Two Text`, `Cambria Math`, atau `Georgia` serif ilmiah) agar karakter Yunani (`µ`, `Ω`), simbol derajat (`°`), dan superskrip pangkat terbaca jelas dan tidak tertukar dengan huruf biasa.

### 4.4 *Immutable Atomic Token* dan Sinkronisasi *Real-Time*

Salah satu risiko terbesar pada input gabungan angka dan satuan adalah ketidaksinkronan data apabila pengguna mengubah angka *setelah* satuan dipilih (misalnya mengubah `10 mL` menjadi `100 mL`, sementara JSON masih menyimpan `value: 10`). Untuk menutup celah tersebut secara permanen, `gunits` memberlakukan aturan ***immutable atomic token***:

1. **Terkunci Sebagai Satu Kesatuan:** Begitu satuan dipilih dari daftar saran, pasangan angka dan satuannya (misal `[10 mL]`) dikunci sebagai satu token atomik yang tidak dapat diedit sebagian angkanya maupun dipotong per huruf satuannya.
2. **Hapus Sekaligus (*Atomic Delete*) pada Mode Badge maupun Non-Badge:** Apabila pengguna menekan tombol `Backspace` dari belakang token untuk mengganti `10 mL` menjadi `1 mL`, seluruh token `[10 mL]` langsung terhapus dalam satu ketukan (baik pada mode `-badge` berupa elemen chip terpisah maupun pada mode polos melalui pelacakan *token range* karakter). Pengguna kemudian mengetik ulang `1 @ml` untuk membentuk token baru.
3. **Sinkronisasi JSON *Real-Time*:** Setiap kali token dihapus lewat *atomic delete*, objek `{ "raw": "10 mL", "value": 10, "unit_id": "MILLILITER", "symbol": "mL" }` yang bersangkutan **langsung terhapus dari array JSON** secara *real-time* (atau mengembalikan nilai ke `null` pada mode `gunits-single`), dan langsung terisi kembali saat token baru selesai dipilih.

---

## 5. Spesifikasi Core Layer: Kamus Statis, Resolusi, dan Roadmap Konversi

Core Layer `gunits` menjadi satu-satunya sumber kebenaran atas daftar satuan resmi, variasi penulisan, dan aturan kesetaraan di frontend maupun backend.

### 5.1 Cakupan Kamus Awal dan Normalisasi Simbol

Kamus inti awal `gunits` mencakup 16 kategori besaran yang terpakai pada Modul Kalibrasi: `MASS`, `TEMPERATURE`, `VOLUME`, `MASS_CONCENTRATION`, `CONDUCTIVITY`, `PRESSURE`, `TURBIDITY`, `WAVELENGTH`, `OPTICAL_DENSITY`, `ELECTRIC_POTENTIAL`, `ELECTRIC_RESISTANCE`, `ROTATIONAL_SPEED`, `TIME`, `HUMIDITY`, `PERCENTAGE`, dan `DIMENSIONLESS`. Setiap entri kamus memuat `code` (`unit_id` unik), `symbol` (tampilan resmi SI/ISO), `name`, `category`, `aliases`, serta penanda spasi (`attachDirect` untuk simbol sudut seperti `°`, `′`, `″`).

Untuk mencocokkan input pengguna atau data lama dengan entri kamus, fungsi `normalizeSymbol(input)` membersihkan spasi berlebih di awal/akhir, mengubah huruf ke *lowercase*, mengganti seluruh kemunculan karakter `µ` menjadi `u` secara global (`/µ/g`), dan menghapus karakter derajat `°` sebelum melakukan pencocokan terhadap `symbol`, `aliases`, atau `code`. Fungsi `isEquivalent(unitA, unitB)` mengembalikan nilai benar apabila kedua masukan terpetakan ke `code` yang identik—sehingga kesetaraan metrologi seperti `mg/L` ≡ `ppm` atau `NTU` ≡ `FNU` ≡ `FTU` ditentukan murni melalui properti `aliases` pada kamus statis tanpa *hardcode* terpisah.

### 5.2 Roadmap Mesin Konversi (Fase Lanjutan)

Sebagaimana disepakati dalam pembagian rilis, fase v1 berfokus pada stabilisasi komponen `<g-units>`, penandaan satuan, dan fungsi `isEquivalent` untuk menuntaskan bug pencocokan label. Pada fase lanjutan (v2), Core Layer akan mengaktifkan fungsi `convert(value, fromUnit, toUnit, options?)` berbasis *dispatch* `unit_id` (`code`) dengan kontrak dari spesifikasi `UnitConversionService`:

* **Konversi Intra-Besaran:** Mencakup `MASS` (`mg` ↔ `g` ↔ `kg`), `VOLUME` (`µL` ↔ `mL` ↔ `L`), `TEMPERATURE` (`°C` ↔ `K` ↔ `°F`), `TIME` (`s` ↔ `min` ↔ `h`), serta `PRESSURE` melalui satuan perantara `BAR` (`BAR`, `MILLIBAR`, `PSI`, `PASCAL`, `KILOPASCAL`, `MEGAPASCAL`, `KGF_PER_CM2`, `MMHG`).
* **Konversi Lintas-Besaran TDS ↔ EC:** Menggunakan `options.conversionFactor` yang disuntikkan dari data CoA/standar (dengan rumus $\text{EC} = \text{TDS} / \text{conversionFactor}$ dan $\text{TDS} = \text{EC} \times \text{conversionFactor}$, misalnya standar CRM `CPAchem 100 ppm` bernilai `100.52 mg/L` dengan faktor `0.481` menghasilkan `208.98 µS/cm`, dan standar `Hach 1420 µS/cm` dengan faktor `0.9732` menghasilkan `1382.00 ppm`).
* **Guard Wajib Kategori Tak Cocok:** Permintaan konversi lintas kategori yang tidak kompatibel (seperti `BAR` ke `KILOGRAM`) wajib mengembalikan `null` disertai peringatan log, dan dilarang mengembalikan nilai asal secara diam-diam.

---

## 6. Peta Penempatan pada Formulir Modul Kalibrasi dan Titik Integrasi

Penerapan `<g-units>` di Modul Kalibrasi dilakukan secara selektif agar sesuai dengan tipe kolom ERD dan tidak memperlambat pengisian tabel titik ukur oleh teknisi.

### 6.1 Matriks Penempatan pada ERD Modul Kalibrasi

Pembagian penggunaan `<g-units>`, *dropdown* kamus statis, dan input polos pada tabel-tabel utama `erd-modul-calibration.md` diatur dalam matriks berikut.

| Kelompok Antarmuka | Varian / Komponen yang Dipakai | Tabel & Kolom Target pada ERD | Pertimbangan Desain |
| :--- | :--- | :--- | :--- |
| **Input Cerdas `<g-units>` (JSON + Badge + Single)** | `<g-units gunits-json-badge gunits-single>` | `calibration_ms_calibration_standards`: `resolution`. `calibration_jobs`: `capacity`, `resolution`, `temperature`, `humidity`, `tekanan`, `standard_temperature`, `temperature_start`, `temperature_end`, `humidity_start`, `humidity_end`. `calibration_ms_job_calibration_standard`: `measured_temperature`. Field nilai tunggal pada `section_values` sertifikat standar. | Kolom-kolom ini menyimpan satu nilai terukur beserta satu satuan resmi yang membutuhkan validasi ketat dan keluaran JSON `{ raw, value, unit_id, symbol }`. |
| **Input Cerdas `<g-units>` (Text + Badge + Multi)** | `<g-units gunits-text-badge>` (default `multi`) | `calibration_ms_calibration_standards`: `range_capacity`. Kolom deskriptif atau catatan teknis yang memuat lebih dari satu besaran. | Kolom bertipe string yang membutuhkan bantuan ketik `@` untuk simbol ilmiah dan penanda *badge* untuk banyak satuan (misal rentang `-14,5 psi - 500 psi`). |
| **Dropdown Kamus Statis** | Komponen *Select / Dropdown* membaca Core Layer `gunits` | `calibration_ms_parameters`: `unit`. `calibration_ms_cmcs`: `range_unit`, `cmc_unit`. Pengaturan `certificate_template` (level section & kolom tabel). | Kolom murni memilih satu satuan tanpa angka, sehingga *dropdown* terfilter lebih cepat daripada mengetik `@`. |
| **Input Polos (Tanpa `gunits`)** | `<input>` teks/angka standar | Sel tabel titik ukur sertifikat standar dan `calibration_measurements`. Kolom identitas/metadata (`name`, `brand`, `model_type`, `serial_number`, `code`, `certificate_number`, `issuing_lab`, `traceability`, `description`, `coverage_factor_k`). | Sel tabel mewarisi satuan dari header kolom/section; kolom identitas dan email/kode bebas dari gangguan pemicu `@`. |

### 6.2 Titik Integrasi pada Kodebase Eksisting

Implementasi `gunits` menyentuh beberapa titik integrasi yang telah diidentifikasi pada spesifikasi `UnitConversionService`:

1. **`UncertaintyForm.tsx` (Baris 85, 92–106, 320, 327):** Mengganti perbandingan string mentah `normalizeCertificateLabel` dengan `gunits.isEquivalent(point.unit, expectedUnit)` agar CRM bersatuan `mg/L` terbaca cocok (*match*) terhadap parameter bersatuan `ppm`.
2. **Penyederhanaan `CalibrationJobController` & `Detail.tsx`:** Karena tidak menggunakan tabel database `calibration_ms_units`, controller dan halaman `Detail.tsx` tidak perlu mengambil maupun meneruskan daftar `units` melalui props Inertia; seluruh komponen frontend mengimpor kamus statis langsung dari paket `gunits`.
3. **`CalculationStrategies.ts` & `TemperatureCoefficientForm.tsx` (Baris 302–303, 330–331):** Disiapkan untuk membaca properti `value` dan `unit_id` dari payload `<g-units>` serta memanfaatkan fungsi konversi pada fase lanjutan untuk mengisi sel `"Nilai Kesetaraan TDS"` dan `"Faktor Konversi"`.
4. **Paritas Validasi Backend (PHP):** Menyediakan cerminan kamus statis `gunits` di sisi PHP agar endpoint penyimpanan dapat memvalidasi bahwa setiap `unit_id` yang dikirim dalam payload `gunits-json` terdaftar secara sah di kamus tanpa melakukan kueri database.

---

## 7. Mitigasi Risiko Teknis, Rencana Rilis, dan Kriteria Penerimaan

Berdasarkan analisis interaksi pengetikan ilmiah, beberapa skenario *edge case* telah diantisipasi ke dalam desain arsitektur `<g-units>` dan dijabarkan bersama rencana rilis bertahap berikut.

### 7.1 Matriks Mitigasi Risiko Teknis

Tabel di bawah ini merangkum risiko implementasi utama beserta strategi mitigasi yang wajib diterapkan pada kode library.

| Risiko Teknis | Dampak Jika Diabaikan | Mitigasi Wajib pada `gunits` |
| :--- | :--- | :--- |
| Pemisah desimal koma (`,`) gagal terbaca `parseFloat` | Angka `10,5 @ml` terpotong menjadi `value: 10` | Regex pemicu mengenali koma dan titik, lalu menormalisasi koma ke titik sebelum menyimpan `value` numerik. |
| Tanda hubung rentang (`20-25`) dianggap angka negatif | Nilai `25` terbaca sebagai `-25` | Tanda `-` hanya valid sebagai minus jika berada di awal input atau didahului spasi/pemisah; rentang diinput terpisah di mode `multi`. |
| Pengeditan angka setelah satuan dipilih membuat JSON usang | Teks layar `100 mL` sementara JSON masih `value: 10` | Token `[10 mL]` bersifat *immutable*; `Backspace` menghapus seluruh token beserta objek JSON-nya secara *real-time*. |
| Satuan terpotong pada mode non-badge (`10 mL` menjadi `10 m`) | `unit_id` tertinggal di `MILLILITER` padahal teks jadi `m` | Pelacakan *token range* karakter memicu *atomic delete* pada mode polos sehingga seluruh token terhapus sekaligus. |
| Duplikasi alias antar-kode di kamus statis | Pencarian `@` dan `isEquivalent` menjadi ambigu | Pengujian otomatis memvalidasi bahwa satu alias ternormalisasi hanya boleh dimiliki oleh tepat satu `unit_id`. |

### 7.2 Tahapan Implementasi dan Kriteria Penerimaan

Penerapan `gunits` dilaksanakan dalam tiga tahap berurutan agar perbaikan bug kritis dapat segera dirilis tanpa menunggu seluruh formulir diperbarui:

1. **Tahap 1 — Core Layer `gunits` & Perbaikan `UncertaintyForm`:** Membangun kamus statis bersama (TS & PHP), fungsi `normalizeSymbol`, `resolveUnit`, `isEquivalent`, dan mekanisme `registerUnits`, serta mengintegrasikan `isEquivalent` ke `UncertaintyForm.tsx` untuk menuntaskan kasus CRM `mg/L` vs parameter `ppm`.
2. **Tahap 2 — Web Component `<g-units>`:** Membangun elemen kustom `<g-units>` lengkap dengan 4 varian atribut (`gunits-text`, `gunits-text-badge`, `gunits-json`, `gunits-json-badge`), mode `gunits-multi` (default) & `gunits-single`, filter `gunit-categories`, aturan wajib angka di depan `@`, font simbol fisika tanpa `unit_id` di badge, serta *immutable atomic token* dengan *atomic delete* *real-time*.
3. **Tahap 3 — Pemasangan Form Kalibrasi & Aktivasi Konversi (v2):** Memasang `<g-units>` pada kolom target `calibration_ms_calibration_standards` dan `calibration_jobs`, menambahkan kolom nullable `conversion_factor` (`decimal(12,6)`) pada tabel standar, serta mengaktifkan `convert()` pada `CalculationStrategies.ts` dan `TemperatureCoefficientForm.tsx`.

Sebelum dinyatakan lolos QA, implementasi `gunits` harus memenuhi seluruh kriteria penerimaan berikut:
* **Uji Interaksi `<g-units>`:** Mengetik teks tanpa angka (`"sebesar @ml"`, `email@domain.com`) tidak memicu daftar saran; mengetik `10,5 @ml` menyorot `[10,5 @ml]` dan menghasilkan `value: 10.5` serta `unit_id: "MILLILITER"`; mengetik `90@deg` menghasilkan `90°` tanpa spasi; pada `gunits-single`, `@` kedua menjadi teks biasa; dan menekan `Backspace` di belakang `[10 mL]` menghapus seluruh token sekaligus beserta objeknya dari JSON secara *real-time*.
* **Uji Visual Badge:** Seluruh *badge* pada mode `-text-badge` dan `-json-badge` hanya menampilkan angka dan simbol ilmiah (`10 mL`, `25 °C`, `100 µS/cm`, `90°`) dengan font fisika serif, tanpa pernah menampilkan string `unit_id` seperti `MILLILITER`.
* **Uji Paritas & Regresi:** Kamus statis TypeScript dan PHP menghasilkan resolusi `unit_id` dan hasil `isEquivalent` yang identik (termasuk `mg/L` ≡ `ppm`, `µS/cm` ≡ `uS/cm`, `NTU` ≡ `FNU` ≡ `FTU`), serta kasus regresi `UncertaintyForm.tsx` dinyatakan lulus.
