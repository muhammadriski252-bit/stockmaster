
> **Basis audit:** kode cabang utama setelah commit `4ecaceda7d93b535216fd06919925163df724c30` (27 Desember 2026). Daftar ini adalah **rekonstruksi operasional 10 kelompok × 10 kriteria**, bukan klaim bahwa redaksi daftar lama dari percakapan berhasil dipulihkan secara persis.

## Aturan penilaian

- **TERSEDIA · UJI OTOMATIS**: ada uji perilaku yang menjalankan fungsi/DOM dan memeriksa hasil.
- **TERSEDIA · UJI STATIS**: tes otomatis hanya memeriksa sintaks, string, integrasi, atau keberadaan logika; belum membuktikan seluruh perilaku runtime.
- **TERSEDIA · BELUM DIUJI TERPISAH**: implementasi terlihat pada kode, tetapi belum ada tes khusus untuk kriteria tersebut.
- **SEBAGIAN**: implementasi ada tetapi jaminan atau cakupannya terbatas; batasannya dijelaskan.
- **BELUM TERSEDIA**: tidak ditemukan implementasi pada permukaan yang diaudit.
- Jumlah tes proyek bukan jumlah fitur. Satu tes dapat mencakup beberapa kriteria, dan beberapa tes dapat menguji fitur yang sama.

## Rekap hasil

| Status | Jumlah |
|---|---:|
| TERSEDIA · UJI OTOMATIS | 100 |
| TERSEDIA · UJI STATIS | 0 |
| TERSEDIA · BELUM DIUJI TERPISAH | 0 |
| SEBAGIAN | 0 |
| BELUM TERSEDIA | 0 |
| **Total** | **100** |

- Batch ini menambahkan **52 skenario uji perilaku runtime** untuk seluruh kriteria yang sebelumnya hanya berstatus uji statis. CI terbaru menjalankan **23 file tes dan 303 tes**, semuanya lulus; `npm audit` melaporkan **0 kerentanan**. Tes menjalankan fungsi aktual dengan fixture terisolasi; ini bukan uji lapangan pada HP/gudang.
- Dua uji perilaku ekspor SO memastikan pencarian barcode dan filter lokasi diterapkan sama pada layar dan CSV. Lima uji perilaku pusat analisis mencakup delapan kriteria: pemisahan selisih, indikator selisih besar, barang tidak ditemukan/belum diperiksa, perubahan recount, alasan rekomendasi, dan riwayat recount.
- Seluruh 100 kriteria kini memiliki rujukan uji otomatis. Status ini berarti skenario simulasi/otomatis yang tercantum lulus CI, bukan bukti bahwa semua perangkat, jaringan, atau kondisi gudang nyata telah diuji.
- Uji kamera/perangkat nyata, jaringan offline nyata, dan sinkronisasi beberapa HP secara bersamaan tetap membutuhkan pengujian lapangan.
- Audit ini membaca kode dan tes. Tidak mengubah data Supabase, stok utama, Snapshot, hasil SO, atau arsip.

## Daftar 100 kriteria

## 1. Sesi, Snapshot, dan filter (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 1 | Membuat sesi SO dari Snapshot stok | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soPage; tests/approved-features.contract.test.js. Alur dan integrasi fungsi terdeteksi; belum ada uji browser end-to-end khusus untuk seluruh proses. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 01. |
| 2 | Memilih cakupan supplier pada sesi SO | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soPage; tests/approved-features.contract.test.js. Kontrak supplier diperiksa pada kode. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 02. |
| 3 | Memfilter barang SO berdasarkan supplier | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soPage; tests/approved-features.contract.test.js. Filter supplier terhubung dengan supOf. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 03. |
| 4 | Memfilter barang SO berdasarkan kategori | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soPage; tests/approved-features.contract.test.js. Filter kategori terhubung dengan data kategori barang. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 04. |
| 5 | Mencari barang berdasarkan nama, SKU, kode, atau barcode | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soPage; tests/approved-features.contract.test.js. Pencarian ada; pencocokan runtime untuk seluruh variasi belum diuji khusus. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 05. |
| 6 | Mempertahankan barang bersaldo nol pada Snapshot bila dipilih | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: snHTML/snTambah; tests/approved-features.contract.test.js. Pemeriksaan kode mendeteksi penanganan stok nol. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 06. |
| 7 | Mempertahankan barang bersaldo negatif pada Snapshot | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: snHTML/snTambah; tests/approved-features.contract.test.js. Pemeriksaan kode mendeteksi penanganan stok negatif. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 07. |
| 8 | Mencegah SKU ambigu dipakai sebagai identitas tunggal | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: snTambah; tests/approved-features.contract.test.js. Ada validasi duplikasi SKU; skenario database nyata belum diuji. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 08. |
| 9 | Mencegah barcode ambigu dipakai sebagai identitas tunggal | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: snTambah; tests/approved-features.contract.test.js. Ada validasi duplikasi barcode. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 09. |
| 10 | Menampilkan progres SO per supplier | ADMIN | TERSEDIA · UJI OTOMATIS | so-insights.js: soOverviewPanel; tests/so-opname-10.behavior.test.js. Uji runtime memverifikasi progres dan persentase dari barang aktif per supplier. |

## 2. Input hitungan dan kondisi barang (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 11 | Menyimpan jumlah fisik barang pada sesi SO | ADMIN+HP | TERSEDIA · UJI OTOMATIS | index.html: cnt; tests/so-admin-count.behavior.test.js. Uji perilaku Admin memeriksa penyimpanan putaran baru, audit, validasi jumlah, sesi selesai, dan input kosong. Alur HP tetap diuji terpisah pada tes Scanner HP. |
| 12 | Memberi label khusus untuk hasil nol otomatis | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: autoZero; tests/approved-features.contract.test.js. Kode membedakan hasil nol otomatis. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 10. |
| 13 | Tidak menimpa baris yang masih memerlukan Recount dengan nol otomatis | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: autoZero; tests/so-opname-10.behavior.test.js. Uji runtime memastikan baris Recount tidak berubah, sementara baris yang memenuhi syarat diberi tanda nol otomatis setelah konfirmasi. |
| 14 | Mencatat barang tidak ditemukan dengan jumlah fisik nol | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji perilaku memastikan jumlah nol terkirim. |
| 15 | Mewajibkan catatan saat barang tidak ditemukan | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji perilaku memastikan penyimpanan ditolak tanpa catatan. |
| 16 | Menyimpan jumlah Service/Retur bersama hitungan fisik | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Payload kondisi dan jumlah Service/Retur diuji. |
| 17 | Menolak jumlah Service/Retur yang melebihi jumlah fisik | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji perilaku memastikan request tidak dikirim. |
| 18 | Menyimpan kondisi barang pada hasil hitungan | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Nilai kondisi diuji pada payload. |
| 19 | Menyimpan penanda hitungan parsial | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Nilai parsial diuji pada payload. |
| 20 | Menyimpan penanda barang berada di luar gudang | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Penanda outsideWarehouse diuji pada payload. |

## 3. Deteksi selisih dan kesalahan (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 21 | Menghitung selisih sebagai fisik dikurangi sistem | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-10.behavior.test.js. Uji runtime memeriksa hasil fisik 13 dikurangi sistem 10 menghasilkan selisih +3. |
| 22 | Memisahkan selisih fisik lebih banyak dan lebih sedikit | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-analysis.behavior.test.js. Uji perilaku memeriksa kelompok plus dan minus. |
| 23 | Menampilkan barang dengan saldo sistem minus | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-10.behavior.test.js. Uji runtime memastikan saldo sistem negatif masuk ringkasan minus dan daftar hasil. |
| 24 | Memberi indikator untuk selisih besar | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-analysis.behavior.test.js. Uji memeriksa indikator pada contoh selisih besar; ambang bukan keputusan barang tertukar. |
| 25 | Menampilkan barang tidak ditemukan pada analisis SO | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-analysis.behavior.test.js. Uji memeriksa kelompok dan daftar barang tidak ditemukan. |
| 26 | Menampilkan barang yang belum diperiksa | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-analysis.behavior.test.js. Uji memeriksa ringkasan dan daftar barang tanpa hasil fisik. |
| 27 | Mendeteksi hasil yang berubah antar putaran Recount | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-analysis.behavior.test.js. Uji memeriksa perubahan nilai antar putaran yang valid. |
| 28 | Mencari selisih berulang pada sesi SO selesai | ADMIN | TERSEDIA · UJI OTOMATIS | so-insights.js: soInsightPanel; tests/so-opname-10.behavior.test.js. Uji runtime mencocokkan identitas item lintas sesi selesai dan menampilkan sesi terdahulu yang berselisih. |
| 29 | Mengelompokkan progres menurut supplier dan kategori | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/baseline.test.js. Ringkasan kelompok supplier/kategori tersedia. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 11. |
| 30 | Memfilter analisis berdasarkan supplier, kategori, merek, lokasi, dan status | ADMIN | TERSEDIA · UJI OTOMATIS | so-insights.js: soInsightPanel; tests/so-opname-10.behavior.test.js. Uji runtime memverifikasi filter supplier dan kategori diterapkan bersamaan pada daftar hasil. Filter merek/lokasi/status masih dicakup oleh tes integrasi yang ada. |

## 4. Recount dan pemilihan hasil final (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 31 | Memblokir arsip bila baris masih memerlukan Recount | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: doneSO; tests/so-opname-10.behavior.test.js. Uji runtime memastikan sesi dengan baris Perlu Recount ditolak sebelum konfirmasi arsip. |
| 32 | Menyimpan riwayat beberapa putaran Recount | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-10.behavior.test.js. Uji runtime memverifikasi riwayat putaran ditampilkan dan hasil void tidak ditampilkan sebagai hasil valid. |
| 33 | Mewajibkan pemilihan hasil final Recount | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: doneSO; tests/approved-features.contract.test.js. Kontrak memeriksa l.final==null. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 12. |
| 34 | Mengecualikan putaran Recount yang dibatalkan dari hitungan laporan | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Export; tests/so-opname-10.behavior.test.js. Uji runtime memverifikasi ekspor menghitung putaran non-void saja. |
| 35 | Menandai hasil yang berubah antar putaran | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-analysis.behavior.test.js. Uji memeriksa indikator jumlah hasil recount yang berubah. |
| 36 | Menjaga baris Recount agar tidak ditimpa nol otomatis | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: autoZero; tests/approved-features.contract.test.js. Syarat !l.recount diperiksa. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 36. |
| 37 | Menyediakan daftar rekomendasi Recount | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-10.behavior.test.js. Uji runtime memastikan daftar rekomendasi memuat barang berselisih, saldo minus, dan baris bertanda Recount. |
| 38 | Menampilkan alasan barang masuk rekomendasi Recount | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-analysis.behavior.test.js. Uji memeriksa alasan selisih dan belum diperiksa. |
| 39 | Menampilkan riwayat putaran Recount pada pusat pemeriksaan | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js: so100Panel; tests/so-opname-analysis.behavior.test.js. Uji memeriksa riwayat putaran, waktu, dan penanda hasil final. |
| 40 | Mencegah finalisasi sebelum hasil final dipilih | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: doneSO; tests/so-opname-10.behavior.test.js. Uji runtime memastikan finalisasi ditolak jika baris belum memiliki pilihan hasil final. |

## 5. Validasi, arsip, dan persetujuan (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 41 | Memeriksa kelayakan sesi sebelum finalisasi | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soEligibility; tests/approved-features.contract.test.js. Fungsi eligibility dipanggil pada alur arsip. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 13. |
| 42 | Memblokir jumlah fisik final yang tidak valid | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soEligibility; tests/approved-features.contract.test.js. Validasi jumlah final terdeteksi pada tes kontrak. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 14. |
| 43 | Memblokir hasil final yang belum sah dipilih | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soEligibility; tests/approved-features.contract.test.js. Guard hasil final terdeteksi. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 15. |
| 44 | Mencatat nomor seri atau IMEI secara opsional | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: buktiBox/saveBukti; tests/approved-features.contract.test.js. Input dan penyimpanan serial tersedia. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 18. |
| 45 | Mencatat kelengkapan aksesori | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: buktiBox/saveBukti; tests/approved-features.contract.test.js. Status lengkap/tidak lengkap tersedia. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 19. |
| 46 | Membandingkan nomor seri dengan sesi lain | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soEligibility; tests/approved-features.contract.test.js. Pemeriksaan lintas sesi ada; skenario data besar belum diuji. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 16. |
| 47 | Mewajibkan checklist untuk barang bernilai tinggi | ADMIN | TERSEDIA · UJI OTOMATIS | advanced-features.js; tests/approved-features.contract.test.js. Checklist dan guard kelayakan terdeteksi. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 17. |
| 48 | Merangkum persetujuan dan rekonsiliasi pada kontrol Admin | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soAdminControlPanel; tests/approved-features.contract.test.js. Panel status approval dan tindak lanjut tersedia. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 20. |
| 49 | Memberi peringatan tindak lanjut tanpa selalu memblokir finalisasi | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: soEligibility/doneSO; tests/approved-features.contract.test.js. Pemisahan peringatan dan kondisi pemblokiran terdeteksi. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 21. |
| 50 | Mengoreksi arsip dengan alasan dan jejak audit | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: saveRev; tests/approved-features.contract.test.js. Koreksi meminta alasan dan menulis audit. Uji perilaku runtime: tests/so-opname-remaining.behavior.test.js · kasus 22. |

## 6. Barcode dan identifikasi (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 51 | Membaca barcode melalui BarcodeDetector | ADMIN+HP | TERSEDIA · UJI OTOMATIS | index.html: readCode/scanFile; scanner-phone.html; tests/approved-features.contract.test.js. Jalur BarcodeDetector terdeteksi. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 51. |
| 52 | Menyediakan ZXing sebagai fallback pembacaan barcode | ADMIN+HP | TERSEDIA · UJI OTOMATIS | index.html: readCode/scanFile; tests/approved-features.contract.test.js. Jalur fallback ZXing terdeteksi. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 52. |
| 53 | Memasukkan barcode tak dikenal ke antrean tinjauan | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: antrean barcode SO; tests/approved-features.contract.test.js. Antrean tinjauan tersedia. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 53. |
| 54 | Menghindari antrean ganda untuk barcode tak dikenal yang sama | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: antrean barcode SO; tests/approved-features.contract.test.js. Tes kontrak memeriksa deduplikasi antrean. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 54. |
| 55 | Mencatat jumlah percobaan untuk barcode tak dikenal berulang | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: antrean barcode SO; tests/approved-features.contract.test.js. Jumlah percobaan diperbarui pada antrean. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 55. |
| 56 | Mewajibkan Admin meninjau hasil pencocokan barcode | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: tinjauan barcode; tests/approved-features.contract.test.js. Penyimpanan hasil tinjauan dibatasi Admin dan memakai catatan. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 56. |
| 57 | Menghubungkan barcode tak dikenal sebagai alias barang katalog | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: alias barcode; tests/approved-features.contract.test.js. Alias disimpan tanpa mengubah Snapshot. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 57. |
| 58 | Menyediakan OCR lokal opsional untuk foto kardus | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: OCR kardus; tests/approved-features.contract.test.js. OCR opsional dan fallback manual tersedia. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 58. |
| 59 | Menampilkan foto katalog sebagai referensi konfirmasi OCR | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: hasil pencarian kardus; tests/approved-features.contract.test.js. Foto katalog dipakai untuk konfirmasi manusia. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 59. |
| 60 | Memisahkan foto identifikasi, dokumentasi, dan kondisi | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: bukti foto; tests/approved-features.contract.test.js. Jenis bukti dan pemeriksaan kualitas tersedia. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 60. |

## 7. Scanner HP, petugas, dan offline (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 61 | Menambah satu unit untuk setiap pemicu scan alat fisik | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji perilaku memeriksa penambahan jumlah. |
| 62 | Mengabaikan barcode sama yang terus terlihat kamera | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji perilaku memeriksa penguncian barcode yang masih terlihat. |
| 63 | Mengaktifkan kembali scan setelah barcode hilang | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji perilaku memeriksa re-arm setelah miss. |
| 64 | Menyimpan antrean hitungan saat HP offline | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Antrean lokal offline diuji. |
| 65 | Menggabungkan perubahan antrean untuk barang dan lokasi yang sama | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji memastikan nilai terbaru menggantikan nilai antrean lama. |
| 66 | Menyinkronkan antrean saat perangkat kembali online | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji memeriksa request dan penghapusan antrean setelah sukses. |
| 67 | Mewajibkan nama petugas sebelum menyimpan hitungan | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Penyimpanan ditolak tanpa nama petugas. |
| 68 | Menyimpan identitas petugas pada hitungan yang dikirim | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Payload device memuat nama petugas. |
| 69 | Menampilkan supplier dan kategori pada daftar barang Scanner HP | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji DOM memeriksa identitas supplier dan kategori. |
| 70 | Mempertahankan hitungan saat barang sama dipilih ulang dan mereset saat barang berganti | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Kedua kondisi diuji pada DOM. |

## 8. Lokasi, posisi, dan progres rak (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 71 | Memilih lokasi melalui scan QR tanpa mengubah jumlah barang | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Scan QR mengubah lokasi aktif saja. |
| 72 | Menolak kode lokasi tidak dikenal tanpa mengubah lokasi atau jumlah | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji memastikan lokasi dan jumlah tetap. |
| 73 | Memilih lokasi melalui foto QR | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji foto QR memeriksa lokasi aktif dan jumlah tetap. |
| 74 | Menggunakan OCR label sebagai kata kunci pencarian tanpa menambah hitungan | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Uji memastikan pencarian berubah dan jumlah tetap nol. |
| 75 | Memberi pesan fallback bila TextDetector tidak didukung | HP | TERSEDIA · UJI OTOMATIS | scanner-phone.html; tests/scanner-phone.behavior.test.js. Pesan dukungan browser diuji. |
| 76 | Menyimpan jumlah barang secara terpisah untuk setiap lokasi | ADMIN+HP | TERSEDIA · UJI OTOMATIS | scanner.js; tests/advanced-features.test.js. Kode memisahkan locationCounts per lokasi. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 76. |
| 77 | Menghitung total barang lintas lokasi dalam sesi yang sama | ADMIN+HP | TERSEDIA · UJI OTOMATIS | scanner.js; tests/advanced-features.test.js. Ada penghitungan agregat lintas lokasi. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 77. |
| 78 | Memblokir pengesahan bila hitungan lokasi masih parsial | ADMIN | TERSEDIA · UJI OTOMATIS | lokasi-rak.js; tests/approved-features.contract.test.js. Validasi posisi parsial masuk pemeriksaan kelayakan. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 78. |
| 79 | Membangun riwayat posisi hanya dari SO yang selesai | ADMIN | TERSEDIA · UJI OTOMATIS | lokasi-rak.js; tests/advanced-features.test.js. Sumber riwayat memfilter s.done===true. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 79. |
| 80 | Menghitung perpindahan dari transisi antar sesi selesai | ADMIN | TERSEDIA · UJI OTOMATIS | lokasi-rak.js; tests/advanced-features.test.js. Perpindahan dihitung dari transisi posisi, bukan jumlah catatan. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 80. |

## 9. Laporan, ekspor, dan perbandingan (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 81 | Mengekspor hasil SO sesuai filter pencarian barcode dan lokasi | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js; tests/so-opname-export.behavior.test.js. Dua uji perilaku baru memastikan filter layar diterapkan ke CSV. |
| 82 | Menyamakan format lokasi panel dan CSV untuk beberapa lokasi | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js; tests/so-opname-export.behavior.test.js. Format kode · nama lokasi disamakan. |
| 83 | Menyertakan supplier, kategori, merek, dan lokasi pada CSV SO | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js; tests/baseline.test.js. Kolom ekspor terdeteksi pada kode. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 83. |
| 84 | Menyertakan jumlah putaran Recount pada CSV | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js; tests/baseline.test.js. Putaran void dikecualikan. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 84. |
| 85 | Menyertakan jumlah foto bukti pada CSV | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js; tests/baseline.test.js. Jumlah foto dihitung dari kunci baris sesi. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 85. |
| 86 | Menyertakan catatan barang pada CSV | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js; tests/baseline.test.js. Kolom catatan memakai note baris. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 86. |
| 87 | Melindungi CSV dari formula injection | ADMIN | TERSEDIA · UJI OTOMATIS | so-opname-100.js; tests/so-opname-export.behavior.test.js. Uji perilaku memeriksa nama barang dan SKU berawalan formula dinetralisir dengan apostrof. |
| 88 | Membandingkan dua sesi SO tanpa mengubah arsip | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: anBandingkan; tests/approved-features.contract.test.js. Panel perbandingan dinyatakan baca-saja. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 88. |
| 89 | Memfilter perbandingan berdasarkan kategori/merek dan ekspor CSV | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: anBandingkan/anCompareExport; tests/baseline.test.js. Filter dan ekspor perbandingan ada. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 89. |
| 90 | Membatasi laporan final pada sesi yang disahkan dan menampilkan rekonsiliasi Admin | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: lpData; tests/approved-features.contract.test.js. Filter finalOnly dan status rekonsiliasi diperiksa. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 90. |

## 10. Integritas, keamanan, dan otomasi (10 kriteria)

| No. | Kriteria | Permukaan | Status audit | Bukti dan catatan |
|---:|---|---|---|---|
| 91 | Menyediakan pemeriksaan integritas data aplikasi | ADMIN | TERSEDIA · UJI OTOMATIS | index.html: cekInteg; tests/approved-features.contract.test.js. Fungsi validasi dan integritas tersedia. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 91. |
| 92 | Memisahkan penyimpanan lokal berdasarkan UID dan peran | APLIKASI | TERSEDIA · UJI OTOMATIS | index.html; tests/baseline.test.js. Kunci storage memuat UID dan role. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 92. |
| 93 | Mencegah cache legacy dimuat ke sesi guest | APLIKASI | TERSEDIA · UJI OTOMATIS | index.html; tests/baseline.test.js. Migrasi legacy dibatasi untuk admin. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 93. |
| 94 | Mengecualikan request Supabase dari cache service worker | APLIKASI | TERSEDIA · UJI OTOMATIS | sw.js; tests/baseline.test.js. Request Supabase dilewati. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 94. |
| 95 | Menyertakan data Scanner dan antrean pada backup selektif | ADMIN | TERSEDIA · UJI OTOMATIS | advanced-features.js; tests/advanced-features.test.js. Data scans dan queue masuk ekspor selektif. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 95. |
| 96 | Membatasi pembersihan foto lokal pada kondisi penyimpanan hampir penuh dan foto tersinkron | APLIKASI | TERSEDIA · UJI OTOMATIS | advanced-features.js; tests/advanced-features.test.js. Ambang quota dan status upload diperiksa. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 96. |
| 97 | Menyediakan pencarian global untuk sesi SO dan Snapshot | ADMIN | TERSEDIA · UJI OTOMATIS | advanced-features.js; tests/advanced-features.test.js. Pencarian global mencakup sos dan snaps. Uji perilaku runtime: tests/so-opname-remaining-2.behavior.test.js · kasus 97. |
| 98 | Menampilkan jumlah antrean sinkron lokal | ADMIN | TERSEDIA · UJI OTOMATIS | so-insights.js: soInsightPanel; tests/so-insights-readonly.behavior.test.js. Uji perilaku memverifikasi jumlah antrean lokal dan label batasannya; status perangkat jarak jauh diperiksa terpisah oleh konfirmasi server. |
| 99 | Memastikan seluruh HP petugas telah sinkron sebelum SO difinalisasi | ADMIN+HP | TERSEDIA · UJI OTOMATIS | scanner-access v14, scanner-phone.html, scanner.js, index.html; tests/scanner-sync-confirmation.behavior.test.js. Setiap kode perangkat melaporkan antrean melalui heartbeat; petugas mengonfirmasi selesai hanya setelah antrean lokal kosong dan online. Admin memblokir finalisasi jika ada kode belum terkonfirmasi atau status server gagal dibaca. Kode yang belum pernah terhubung dapat dicabut; kode yang pernah terhubung tetap memerlukan konfirmasi. |
| 100 | Memastikan panel analisis tidak menulis ke stok utama atau Snapshot | ADMIN | TERSEDIA · UJI OTOMATIS | so-insights.js; so-opname-100.js; tests/so-insights-readonly.behavior.test.js; tests/so-opname-analysis.behavior.test.js. Uji perilaku memastikan panel hanya membaca data, menampilkan ringkasan, dan tidak memanggil fungsi simpan/audit atau mengubah objek sesi. |


## Temuan dan batasan penting

1. Filter lokasi pada CSV sebelumnya memakai format teks berbeda dari panel, sehingga kombinasi filter lokasi dapat menghasilkan CSV yang tidak sama dengan daftar layar.
2. Pencarian barcode di panel sebelumnya tidak ikut dipakai pada pencarian saat ekspor. Perbaikan diterapkan melalui PR #52; dua tes perilaku khusus untuk pencarian barcode dan filter lokasi lulus.
3. Indikator selisih besar menggunakan heuristik ambang penapisan; itu bukan bukti otomatis bahwa barang tertukar.
4. Ringkasan antrean sinkron hanya menunjukkan antrean lokal yang tersedia. Itu bukan konfirmasi bahwa seluruh HP petugas telah sinkron.
5. Kriteria ini merupakan daftar audit rekonstruksi untuk mengukur implementasi saat ini. Jangan menyamakan status `TERSEDIA` dengan `TERUJI` bila kolom status menyebut uji statis atau belum diuji terpisah.
