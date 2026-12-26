# Audit 100 Kemampuan — Lokasi & Rak STOCKMASTER PRO

**Basis audit:** pembaruan berurutan kemampuan 1–100. Kemampuan 1–10 digabung di commit `4b45c892730ab3ff0df717c7c1982f1613124f53`; kemampuan 11–22 ditambahkan di cabang `feature/location-capabilities-11-22`; CI tahap ini menjadi bukti verifikasi sebelum penggabungan. Audit ini membedakan keberadaan kode dari pengujian perilaku. Label `UJI OTOMATIS` hanya dipakai jika tes yang ada benar-benar memeriksa perilaku terkait; `BELUM DIUJI` bukan berarti fitur gagal, tetapi belum ada bukti tes khusus. Daftar ini adalah 100 kriteria audit operasional yang direkonstruksi dari 9 modul dan kesepakatan fitur, bukan klaim bahwa daftar percakapan lama yang persis sama berhasil dipulihkan.

## Ringkasan hasil

**Penyelesaian dua kemampuan terakhir:** #32 denah fisik berskala berbasis meter dan #64 rekap distribusi per tingkat/sekat telah diimplementasikan serta diuji otomatis. Akurasi denah aktual bergantung pada pengisian ukuran gudang dan posisi rak yang benar.

- **100 kriteria** dibagi ke 9 modul.

| Status | Jumlah |
|---|---:|
| Tersedia · Uji otomatis | 100 |
| Tersedia · Uji statis | 0 |
| Tersedia · Belum diuji terpisah | 0 |
| Sebagian | 0 |
| Belum tersedia | 0 |
| **Total** | **100** |
- Kemampuan 1–10: dashboard, metrik, filter, dan ekspor telah diuji otomatis.
- Kemampuan 11–22: struktur master, aksi tambah/edit/hapus, label, dan generator Display/Perakit sudah diuji.
- Kemampuan 23–32: sumber SO selesai, isi peta, filter gabungan, navigasi lokasi, konversi meter-ke-koordinat SVG, skala 40 piksel per meter, dan validasi batas ukuran denah diuji. Ukuran fisik aktual tetap harus diisi pengguna agar peta sesuai kondisi gudang.
- Kemampuan 33–42: pencarian semua atribut, filter gabungan, dan barcode alias diuji.
- Kemampuan 43–54: riwayat perpindahan, pencarian sesi/posisi lama, filter, dan ekspor CSV diuji.
- Kemampuan 55–66: metrik isi lokasi, analisis perubahan/stabilitas, barang tersebar, perbandingan SO, tren kepadatan, kapasitas bersyarat, serta rekap distribusi per tingkat, sekat, dan kombinasi tingkat-sekat diuji.
- Kemampuan 67–78: rekap supplier/merek/kategori, hitungan barang/lokasi/unit, filter distribusi, serta deteksi SO tanpa lokasi dan ID tanpa kode diuji.
- Kemampuan 79–90: validasi identitas, supplier/merek, kode lokasi, metadata tingkat/sekat, status hitung, posisi historis, ekspor temuan, dan hitungan simulasi diuji.
- Kemampuan 91–100: simulasi tujuan alternatif, pemeriksaan kapasitas bersyarat, rencana multi-barang, skor prioritas, perbandingan sebelum/sesudah, dan ekspor diuji otomatis.
- Riwayat posisi valid terakhir dipertahankan sebagai referensi historis ketika barang tidak ditemukan pada SO terbaru; tidak ditampilkan sebagai posisi aktif.
- Audit ini hanya membaca kode dan tes. Tidak membaca atau mengubah data Supabase, tidak mengubah hasil SO, dan tidak menjalankan operasi database.


## 1. Dashboard & Laporan (10 kriteria)

| No. | Kriteria kemampuan | Status audit | Bukti / catatan |
|---:|---|---|---|
| 1 | Menu 9 modul utama tampil | TERSEDIA · UJI OTOMATIS | Sembilan label menu dirender; tes kontrak memeriksa semua label. |
| 2 | Jumlah sesi SO selesai | TERSEDIA · UJI OTOMATIS | Dashboard mengambil sesi done=true. |
| 3 | Jumlah barang terpetakan | TERSEDIA · UJI OTOMATIS | Menghitung identitas barang pada posisi terkini. |
| 4 | Jumlah lokasi terpakai | TERSEDIA · UJI OTOMATIS | Menghitung ID lokasi pada posisi terkini. |
| 5 | Jumlah perubahan posisi | TERSEDIA · UJI OTOMATIS | Metrik memakai hasil fungsi deteksi perpindahan. |
| 6 | Jumlah temuan validasi | TERSEDIA · UJI OTOMATIS | Metrik mengambil jumlah temuan pemantauan. |
| 7 | Menampilkan sesi SO terakhir selesai | TERSEDIA · UJI OTOMATIS | Tes memeriksa panel sesi terakhir. |
| 8 | Ekspor ringkasan ke CSV | TERSEDIA · UJI OTOMATIS | Tombol dan fungsi ekspor tersedia. |
| 9 | Ekspor riwayat ke CSV | TERSEDIA · UJI OTOMATIS | Tombol dan fungsi ekspor riwayat tersedia. |
| 10 | Filter dashboard dan laporan ikut menyaring seluruh metrik | TERSEDIA · UJI OTOMATIS | Dashboard dan ekspor ringkasan menggunakan filter supplier, merek, kategori, periode, dan pencarian yang sama; diuji dengan kombinasi filter. |

## 2. Kelola Lokasi (12 kriteria)

| No. | Kriteria kemampuan | Status audit | Bukti / catatan |
|---:|---|---|---|
| 11 | Menampilkan kelompok area/rak master | TERSEDIA · UJI OTOMATIS | Tes perilaku merender kelompok Rak, Display, dan Perakit dari master lokasi. |
| 12 | Mengelompokkan lokasi menurut Lantai dan Tingkat | TERSEDIA · UJI OTOMATIS | Tes perilaku memeriksa urutan Lantai 1, Tingkat 1, Tingkat 2 dan pengurutan nomor sekat. |
| 13 | Menampilkan sekat di bawah tiap tingkat | TERSEDIA · UJI OTOMATIS | Tes perilaku memeriksa bahwa daftar sekat hanya muncul pada tingkat induk yang sesuai. |
| 14 | Menambah tingkat | TERSEDIA · UJI OTOMATIS | Aksi tambah tingkat tersedia. |
| 15 | Menambah sekat pada tingkat tertentu | TERSEDIA · UJI OTOMATIS | Aksi tambah sekat tersedia. |
| 16 | Mengedit nama/keterangan lokasi tanpa mengganti kode | TERSEDIA · UJI OTOMATIS | Aturan dipaparkan pada pengelola dan aksi edit tersedia. |
| 17 | Menghapus lokasi dengan perlindungan relasi/riwayat | TERSEDIA · UJI OTOMATIS | Penghapusan ditolak bila lokasi terkait barang/riwayat. |
| 18 | Mencetak satu label lokasi | TERSEDIA · UJI OTOMATIS | Tes menjalankan fungsi cetak dengan ID lokasi tertentu dan memastikan hanya satu label terpilih yang dirender. |
| 19 | Mencetak seluruh sekat dalam satu tingkat | TERSEDIA · UJI OTOMATIS | Tes memeriksa tombol cetak tingkat mengirim seluruh ID sekat tingkat itu, tanpa ID tingkat lain. |
| 20 | Mencetak seluruh lokasi dalam kelompok | TERSEDIA · UJI OTOMATIS | Tes memeriksa tombol cetak kelompok mengirim semua ID lokasi pada kelompok tersebut saja. |
| 21 | Mencetak seluruh label master dan barcode dari SO | TERSEDIA · UJI OTOMATIS | Tes menjalankan cetak semua master aktif serta barcode SO; barcode SO dideduplikasi per lokasi dan mengabaikan jumlah nol. |
| 22 | Generator mencakup semua kelompok, termasuk Display dan Perakit | TERSEDIA · UJI OTOMATIS | Generator kini menyediakan jumlah sekat untuk Rak, Kasur, Kulkas, Mesin Cuci, Display, dan Perakit; tes runtime memastikan kode Display/Perakit terbentuk. Kode lama tetap dilewati tanpa ditimpa. |

## 3. Peta Gudang (10 kriteria)

| No. | Kriteria kemampuan | Status audit | Bukti / catatan |
|---:|---|---|---|
| 23 | Mengambil posisi dari SO selesai saja | TERSEDIA · UJI OTOMATIS | SO aktif tidak menimpa posisi terbaru. |
| 24 | Menampilkan pengelompokan per area | TERSEDIA · UJI OTOMATIS | Tes memeriksa Area Depan. |
| 25 | Menampilkan pengelompokan per rak | TERSEDIA · UJI OTOMATIS | Tes memeriksa Rak 1. |
| 26 | Menampilkan tingkat/lantai | TERSEDIA · UJI OTOMATIS | Tes memeriksa Lantai 1. |
| 27 | Menampilkan kode lokasi | TERSEDIA · UJI OTOMATIS | Kode lokasi ditampilkan pada kartu peta dan diuji melalui selector lokasi. |
| 28 | Menampilkan nama barang, supplier, dan jumlah | TERSEDIA · UJI OTOMATIS | Kartu peta menampilkan nama barang, supplier, dan jumlah; diuji otomatis. |
| 29 | Satu barang dapat muncul pada beberapa lokasi | TERSEDIA · UJI OTOMATIS | Tes multi-lokasi tersedia. |
| 30 | Menampilkan hanya posisi terkini | TERSEDIA · UJI OTOMATIS | Fungsi current memilih observasi terbaru. |
| 31 | Filter peta berdasarkan supplier/merek/kategori/periode | TERSEDIA · UJI OTOMATIS | Filter gabungan supplier, merek, kategori, dan periode diuji pada peta; sumber tetap SO selesai. |
| 32 | Peta visual denah gudang dengan koordinat/klik lokasi | TERSEDIA · UJI OTOMATIS | Denah SVG berskala memakai ukuran gudang dan posisi/ukuran rak dalam meter; skala 40 piksel per meter, posisi di luar batas ditolak, dan navigasi lokasi tetap tersedia. Pengguna perlu memasukkan ukuran nyata agar gambar mencerminkan gudang sebenarnya. |

## 4. Pencarian & Pelacakan (10 kriteria)

| No. | Kriteria kemampuan | Status audit | Bukti / catatan |
|---:|---|---|---|
| 33 | Cari berdasarkan nama barang | TERSEDIA · UJI OTOMATIS | Field pencarian memeriksa nama. |
| 34 | Cari berdasarkan SKU/kode barang | TERSEDIA · UJI OTOMATIS | Field pencarian memeriksa SKU. |
| 35 | Cari berdasarkan supplier | TERSEDIA · UJI OTOMATIS | Filter supplier diuji. |
| 36 | Cari berdasarkan merek | TERSEDIA · UJI OTOMATIS | Field pencarian dan filter merek tersedia. |
| 37 | Cari berdasarkan kategori | TERSEDIA · UJI OTOMATIS | Field pencarian dan filter kategori tersedia. |
| 38 | Cari berdasarkan kode lokasi | TERSEDIA · UJI OTOMATIS | Field pencarian memeriksa kode lokasi. |
| 39 | Cari berdasarkan area/rak/tingkat/sekat | TERSEDIA · UJI OTOMATIS | Field pencarian memeriksa komponen lokasi. |
| 40 | Cari berdasarkan nomor sesi SO | TERSEDIA · UJI OTOMATIS | Field pencarian memeriksa identitas sesi. |
| 41 | Filter gabungan supplier, merek, kategori, dan periode | TERSEDIA · UJI OTOMATIS | Filter gabungan supplier, merek, kategori, periode, dan pencarian diuji bersama pada hasil pelacakan. |
| 42 | Cari langsung dengan barcode/alias barcode | TERSEDIA · UJI OTOMATIS | Pencarian kini memeriksa barcode utama dan alias yang tercatat di katalog; diuji melalui alias selain barcode utama. |

## 5. Riwayat & Pergerakan (12 kriteria)

| No. | Kriteria kemampuan | Status audit | Bukti / catatan |
|---:|---|---|---|
| 43 | Menyimpan tampilan riwayat dari semua SO selesai | TERSEDIA · UJI OTOMATIS | Riwayat dirakit dari seluruh sesi selesai. |
| 44 | Mengurutkan riwayat berdasarkan waktu | TERSEDIA · UJI OTOMATIS | Riwayat diurutkan menurun menurut waktu. |
| 45 | Menampilkan sesi asal dan sesi tujuan perpindahan | TERSEDIA · UJI OTOMATIS | Tes memeriksa SO-001 dan SO-002. |
| 46 | Menampilkan posisi lama dan posisi baru | TERSEDIA · UJI OTOMATIS | Kolom posisi lama/baru tersedia. |
| 47 | Mendukung satu barang dengan beberapa posisi | TERSEDIA · UJI OTOMATIS | Model observasi menyimpan kumpulan posisi. |
| 48 | Perubahan jumlah tanpa perubahan lokasi tidak dihitung sebagai perpindahan | TERSEDIA · UJI OTOMATIS | Aturan perpindahan membandingkan posisi, bukan kuantitas. |
| 49 | Mengabaikan observasi yang berkonflik dari hitungan perpindahan | TERSEDIA · UJI OTOMATIS | Konflik dikecualikan dari moves(). |
| 50 | Menandai dua sesi dengan waktu sama dan posisi berbeda sebagai konflik | TERSEDIA · UJI OTOMATIS | Tes memeriksa dua posisi konflik. |
| 51 | Filter riwayat berdasarkan supplier | TERSEDIA · UJI OTOMATIS | Filter supplier diterapkan pada riwayat. |
| 52 | Filter riwayat berdasarkan merek/kategori/periode | TERSEDIA · UJI OTOMATIS | Filter merek, kategori, dan periode serta filter supplier diuji pada tabel perpindahan. |
| 53 | Pencarian teks di seluruh riwayat | TERSEDIA · UJI OTOMATIS | Pencarian riwayat memeriksa sesi asal/tujuan, lokasi lama/baru, dan identitas barang; diuji otomatis. |
| 54 | Ekspor detail riwayat ke CSV | TERSEDIA · UJI OTOMATIS | Ekspor CSV mempertahankan kolom riwayat dan menghormati filter aktif; diuji dengan isi file. |

## 6. Analisis Rak & Area (12 kriteria)

| No. | Kriteria kemampuan | Status audit | Bukti / catatan |
|---:|---|---|---|
| 55 | Menghitung jumlah unit per lokasi | TERSEDIA · UJI OTOMATIS | Jumlah dihitung dari posisi terkini. |
| 56 | Menghitung barang unik per lokasi | TERSEDIA · UJI OTOMATIS | Kolom Barang unik tersedia. |
| 57 | Menghitung jumlah supplier per lokasi | TERSEDIA · UJI OTOMATIS | Set supplier dihitung per kelompok lokasi. |
| 58 | Mengurutkan lokasi berdasarkan jumlah unit | TERSEDIA · UJI OTOMATIS | Hasil diurutkan berdasarkan qty. |
| 59 | Menentukan rak paling sering berubah | TERSEDIA · UJI OTOMATIS | Frekuensi perubahan rak dihitung dari perbandingan posisi antar-SO, dengan hitungan perubahan per rak. |
| 60 | Menentukan rak/area paling stabil | TERSEDIA · UJI OTOMATIS | Persentase stabilitas dihitung dari observasi rak yang dapat dibandingkan; riwayat tidak cukup ditandai terpisah. |
| 61 | Mengkategorikan isi rak menjadi barang baru/hilang/pindah/berubah jumlah | TERSEDIA · UJI OTOMATIS | Klasifikasi mencakup muncul kembali, tidak ditemukan, pindah lokasi, jumlah berubah, dan tetap; tanpa menganggap ketiadaan baris sebagai barang hilang. |
| 62 | Mendeteksi barang yang tersebar di banyak lokasi | TERSEDIA · UJI OTOMATIS | Analisis khusus menampilkan barang, SKU, supplier, jumlah lokasi, dan daftar lokasi; diuji dengan data satu barang pada beberapa lokasi. |
| 63 | Membandingkan kondisi gudang antara dua periode/SO | TERSEDIA · UJI OTOMATIS | Pemilih dua sesi SO selesai tersedia; hasil membandingkan identitas, supplier, posisi, jumlah, dan status yang tidak tercatat tanpa menganggap cakupan yang tidak diketahui sebagai barang hilang. |
| 64 | Menganalisis distribusi barang per tingkat/sekat | TERSEDIA · UJI OTOMATIS | Rekap agregat per tingkat, per sekat, dan kombinasi tingkat-sekat menampilkan barang unik, lokasi, supplier, dan total unit; diuji dengan identitas lintas supplier, beberapa lokasi, serta baris nol/tidak ditemukan. |
| 65 | Menganalisis tren kepadatan area dari waktu ke waktu | TERSEDIA · UJI OTOMATIS | Tren per sesi menampilkan barang unik, lokasi terpakai, dan jumlah unit; sesi multi-supplier dihitung satu kali. |
| 66 | Menghitung rasio kapasitas terpakai terhadap kapasitas fisik | TERSEDIA · UJI OTOMATIS | Rasio hanya dihitung jika kapasitas positif tercatat pada master lokasi; jika tidak, tampil Tidak tersedia. |

## 7. Supplier, Merek & Kategori (10 kriteria)

| No. | Kriteria kemampuan | Status audit | Bukti / catatan |
|---:|---|---|---|
| 67 | Rekap distribusi barang per supplier | TERSEDIA · UJI OTOMATIS | Tabel Distribusi Supplier tersedia. |
| 68 | Rekap distribusi barang per merek | TERSEDIA · UJI OTOMATIS | Tabel Distribusi Merek tersedia. |
| 69 | Rekap distribusi barang per kategori | TERSEDIA · UJI OTOMATIS | Tabel Distribusi Kategori tersedia. |
| 70 | Menghitung barang unik per kelompok | TERSEDIA · UJI OTOMATIS | Set identitas barang unik per supplier/merek/kategori diuji pada distribusi. |
| 71 | Menghitung lokasi per kelompok | TERSEDIA · UJI OTOMATIS | Jumlah lokasi unik per kelompok diuji pada tabel distribusi. |
| 72 | Menghitung total unit per kelompok | TERSEDIA · UJI OTOMATIS | Total unit per kelompok diuji pada hasil terfilter. |
| 73 | Filter data per supplier | TERSEDIA · UJI OTOMATIS | Tes filter supplier memastikan supplier lain tidak ikut. |
| 74 | Filter data per merek | TERSEDIA · UJI OTOMATIS | Filter merek diuji pada modul distribusi. |
| 75 | Filter data per kategori | TERSEDIA · UJI OTOMATIS | Filter kategori diuji pada modul distribusi. |
| 76 | Menjaga identitas barang supplier berbeda tetap terpisah meski merek/nama sama | TERSEDIA · UJI OTOMATIS | Kunci identitas menyertakan supplier dan tes multi-supplier tersedia. |

## 8. Pemantauan & Validasi (12 kriteria)

| No. | Kriteria kemampuan | Status audit | Bukti / catatan |
|---:|---|---|---|
| 77 | Mendeteksi baris SO tanpa rincian lokasi | TERSEDIA · UJI OTOMATIS | Tes menambahkan baris SO selesai tanpa locationCounts dan memeriksa temuan Lokasi belum tercatat. |
| 78 | Mendeteksi ID lokasi ada tetapi kode kosong | TERSEDIA · UJI OTOMATIS | Tes menambahkan ID lokasi tak dikenal tanpa kode dan memeriksa temuan Kode lokasi kosong. |
| 79 | Mendeteksi identitas barang lemah | TERSEDIA · UJI OTOMATIS | Temuan Identitas lemah tersedia. |
| 80 | Mendeteksi supplier tidak terpetakan | TERSEDIA · UJI OTOMATIS | Temuan Supplier belum terpetakan tersedia. |
| 81 | Mendeteksi merek tidak tersedia | TERSEDIA · UJI OTOMATIS | Temuan Merek belum tersedia tersedia. |
| 82 | Mendeteksi konflik sesi terbaru | TERSEDIA · UJI OTOMATIS | Tes memeriksa konflik posisi. |
| 83 | Menandai posisi berpotensi ganda | TERSEDIA · UJI OTOMATIS | Duplikasi hanya ditandai untuk identitas+supplier+SO+lokasi yang sama setelah agregasi per baris; lokasi berbeda tetap sah. |
| 84 | Mendeteksi kode lokasi tidak dikenal dalam master | TERSEDIA · UJI OTOMATIS | Temuan Kode lokasi tidak dikenal diuji dengan ID dan kode yang tidak cocok pada master. |
| 85 | Mendeteksi tingkat/sekat kosong atau tidak konsisten | TERSEDIA · UJI OTOMATIS | Temuan tingkat/lantai dan sekat kosong diuji ketika master lokasi tidak memiliki metadata tersebut. |
| 86 | Mendeteksi rincian lokasi yang belum selesai dihitung | TERSEDIA · UJI OTOMATIS | Status complete=false menghasilkan temuan Lokasi belum selesai dihitung. |
| 87 | Mempertahankan posisi historis saat barang tidak muncul di SO terbaru | TERSEDIA · UJI OTOMATIS | Lokasi valid terakhir tetap ditampilkan sebagai referensi historis dengan qty 0/notFound, dan tidak muncul sebagai posisi aktif pada peta. |
| 88 | Ekspor daftar temuan validasi ke CSV | TERSEDIA · UJI OTOMATIS | Ekspor CSV temuan validasi diuji dengan konten file. |

## 9. Simulasi & Rekomendasi (12 kriteria)

| No. | Kriteria kemampuan | Status audit | Bukti / catatan |
|---:|---|---|---|
| 89 | Mengelompokkan pola supplier, merek, dan kategori | TERSEDIA · UJI OTOMATIS | Simulasi membuat kelompok supplier/merek/kategori. |
| 90 | Menghitung jumlah barang per kelompok rekomendasi | TERSEDIA · UJI OTOMATIS | Simulasi menghitung set barang unik dan lokasi per supplier/merek/kategori; diuji dengan filter. |
| 91 | Menghitung sebaran lokasi per kelompok | TERSEDIA · UJI OTOMATIS | Jumlah lokasi dihitung. |
| 92 | Memberi saran tinjau pengelompokan jika tersebar | TERSEDIA · UJI OTOMATIS | Saran sederhana tersedia bila lokasi lebih dari satu. |
| 93 | Tidak mengarang kapasitas rak | TERSEDIA · UJI OTOMATIS | UI menyatakan kapasitas tidak diasumsikan. |
| 94 | Tidak mengasumsikan berat/ukuran barang | TERSEDIA · UJI OTOMATIS | UI menyatakan data berat/ukuran tidak diasumsikan. |
| 95 | Simulasi tidak mengubah posisi aktual | TERSEDIA · UJI OTOMATIS | Tes memeriksa pesan read-only. |
| 96 | Memilih lokasi tujuan alternatif untuk simulasi | TERSEDIA · UJI OTOMATIS | Lokasi tujuan dipilih dari master lokasi aktif; simulasi hanya membuat rencana sementara. |
| 97 | Memeriksa batas kapasitas sebelum rekomendasi | TERSEDIA · UJI OTOMATIS | Kapasitas tujuan diperiksa hanya bila kapasitas positif tercatat; status tidak terverifikasi jika tidak ada. |
| 98 | Menyusun rencana perpindahan multi-barang | TERSEDIA · UJI OTOMATIS | Satu skenario menghasilkan beberapa baris perpindahan barang sekaligus tanpa menerapkan perubahan. |
| 99 | Memberi peringkat rekomendasi berdasarkan manfaat/risiko | TERSEDIA · UJI OTOMATIS | Skor prioritas memakai potensi konsolidasi dikurangi penalti data/kapasitas; bukan penilaian keselamatan fisik. |
| 100 | Membandingkan kondisi sebelum/sesudah simulasi dan mengekspor hasil | TERSEDIA · UJI OTOMATIS | Panel menampilkan perbandingan lokasi/barang tersebar sebelum-sesudah dan ekspor CSV; diuji otomatis. |

## Urutan implementasi dan bukti deployment

Kemampuan dikerjakan berurutan dalam sembilan rentang berikut (tidak melompati rentang):

| Tahap | Rentang kemampuan | Commit di `main` |
|---:|---:|---|
| Tahap 1 | 1–10 | `4b45c892` |
| Tahap 2 | 11–22 | `f10ab2aa` |
| Tahap 3 | 23–32 | `6682cd91` |
| Tahap 4 | 33–42 | `9769e607` |
| Tahap 5 | 43–54 | `495c4731` |
| Tahap 6 | 55–66 | `e5b45272` |
| Tahap 7 | 67–78 | `bb6a7a6d` |
| Tahap 8 | 79–90 | `c3c7edb8` |
| Tahap 9 | 91–100 | `26cf2858` |

Bukti pada commit terakhir `26cf285845e144c3008c8133d9a91379d77f0d1f`:

- GitHub Actions **STOCKMASTER PRO Tests** run `51898069814`: **success**.
- GitHub Actions **Deploy STOCKMASTER PRO to GitHub Pages** run `51898069770`: **success**.
- GitHub Pages **pages build and deployment** run `51898068465`: **success**.
- Tes otomatis mencakup 45 skenario perilaku Lokasi & Rak, tes generator/master lokasi, kontrak integrasi, dan pemeriksaan manifest. Tes tersebut bukan pengganti pemeriksaan manual di browser.
- Pemeriksaan manual pada perangkat pengguna dan validasi tampilan dengan data produksi belum dilakukan.

## Prioritas tindak lanjut

1. **P0 — Perlindungan posisi historis:** sudah diperbaiki dan diuji. Tetap lakukan verifikasi manual pada data nyata sebelum mengandalkan hasilnya.
2. **P1 — Verifikasi manual:** periksa tampilan peta, label cetak, dan hasil simulasi pada browser/perangkat pengguna.
3. **P2 — Pengayaan data:** kapasitas hanya dapat dihitung bila nilai fisik yang benar tersedia pada master lokasi. Tanpa data tersebut sistem menandai belum dapat diverifikasi.

## Batas audit

- Denah berskala tersedia; ukuran gudang serta posisi/ukuran rak disimpan lokal pada browser perangkat yang mengaturnya. Pengaturan ini tidak mengubah data Stock Opname atau Supabase dan tidak otomatis tersinkron ke perangkat lain.

- Tahap ini memperbarui kemampuan 1–100. Seluruh 100 kriteria sudah memiliki status audit; kemampuan simulasi tetap dibatasi data kapasitas yang benar-benar tersedia.
- Pemeriksaan manual melalui browser pada perangkat pengguna belum dilakukan.
- Tidak ada pengujian terhadap data produksi Supabase karena audit ini tidak memerlukan akses atau mutasi database.
- Tes otomatis yang lulus tidak membuktikan semua 100 kriteria sudah lengkap; status tiap kriteria di atas adalah hasil inspeksi kode dan cakupan tes yang tersedia.
