# Audit 100 Kemampuan Scanner STOCKMASTER PRO

> Dokumen ini memformalkan target 10 kelompok × 10 kemampuan yang telah disetujui. Redaksi di bawah adalah pemecahan operasional untuk audit (bukan klaim bahwa seluruhnya telah lulus). Status implementasi diperiksa dari kode GitHub dan Edge Function pada 27 Desember 2026. Tes otomatis, pemeriksaan server, dan uji perangkat fisik dibedakan.

## Aturan penilaian
- **Tersedia**: implementasi terlihat pada kode atau server.
- **Parsial**: tersedia hanya pada Admin atau HP, atau ada batasan yang disebutkan.
- **Belum tersedia**: fungsi belum ditemukan pada permukaan yang dimaksud.
- **Uji fisik**: perlu diuji pada perangkat nyata; tidak dapat disahkan hanya dari tes unit.
- Kolom "Bukti" adalah titik pemeriksaan kode; belum tentu berarti tes otomatis khusus sudah ada.

## Rekap awal implementasi
- Total kriteria: **100**.
- Permukaan Admin, HP, dan Server dinilai terpisah.
- Status kelulusan otomatis belum dihitung pada dokumen ini; angka tes proyek bukan jumlah kemampuan.
- Tidak ada perubahan data SO, Snapshot, katalog, atau saldo stok dalam audit ini.

## Daftar kriteria
| No. | Kelompok | Kemampuan yang diaudit | Permukaan | Bukti kode / titik pemeriksaan | Catatan audit |
|---:|---|---|---|---|---|
| 1 | Sesi dan akses | Memilih sesi SO aktif di Scanner Admin | ADMIN | `scannerActiveSO` | Kode aktif dan pemilihan sesi diuji pada fungsi utama. |
| 2 | Sesi dan akses | Membatasi pilihan hanya pada SO yang belum selesai | ADMIN | `scannerActiveSO` | Filter !done dan !del tersedia. |
| 3 | Sesi dan akses | Membuat kode akses HP dari Admin | ADMIN+HP | `scannerAdminCreateCode; action=create` | Kode dibuat melalui Edge Function. |
| 4 | Sesi dan akses | Kode akses memiliki masa berlaku 12 jam | ADMIN+HP | `expires_at` | Ditetapkan saat pembuatan kode. |
| 5 | Sesi dan akses | Kode akses disimpan sebagai hash, bukan teks asli | SERVER | `SHA-256 code_hash` | Diverifikasi pada implementasi Edge Function. |
| 6 | Sesi dan akses | Admin dapat melihat daftar kode yang pernah dibuat | ADMIN | `scannerAdminListCodes; action=list` | Maksimal 50 entri. |
| 7 | Sesi dan akses | Admin dapat mencabut kode akses | ADMIN | `scannerAdminRevoke; action=revoke` | Tombol Cabut memanggil aksi revoke. |
| 8 | Sesi dan akses | Kode akses terikat pada satu sesi SO | SERVER | `scanner_access.so_id` | Server mengambil SO dari kode. |
| 9 | Sesi dan akses | Kode ditolak jika sesi SO selesai atau dihapus | SERVER | `so.data.done; so.data.del` | Validasi dilakukan saat open/save. |
| 10 | Sesi dan akses | Akses Admin untuk pengelolaan kode memerlukan role admin | SERVER | `profiles.role` | Diperiksa pada create/list/revoke. |
| 11 | Barcode dan QR | Membaca barcode barang dari alat scanner fisik | ADMIN+HP | `scannerHandleCode; scanUnit` | Input barcode/Enter tersedia. |
| 12 | Barcode dan QR | Membaca barcode barang dari kamera | ADMIN+HP | `scannerStartCamera; startCamera` | BarcodeDetector dan ZXing fallback. |
| 13 | Barcode dan QR | Membaca barcode dari foto/file | ADMIN+HP | `scannerReadBarcodeFile; readBarcodePhoto` | Admin dan HP membaca barcode dari foto; pada HP hasil diarahkan ke mode barang atau lokasi yang sedang aktif. |
| 14 | Barcode dan QR | Membaca barcode lokasi/rak | ADMIN+HP | `scannerHandleCode('location'); scanLocationCode` | Admin dan HP dapat memilih lokasi dari kamera, alat scanner, atau foto QR tanpa menambah jumlah barang. |
| 15 | Barcode dan QR | Mendukung beberapa barcode/alias untuk barang | ADMIN+HP | `itemBarcodes; barcodes` | Pencarian barcode menggunakan daftar alias. |
| 16 | Barcode dan QR | Mencari barang dari SKU atau kode internal | ADMIN+HP | `scannerCandidates; scanUnit` | SKU/kode dipakai dalam pencocokan. |
| 17 | Barcode dan QR | Mencegah kamera menghitung barcode yang sama terus-menerus | HP | `cameraLocked; handleCameraMiss` | Diuji pada tes perilaku HP. |
| 18 | Barcode dan QR | Menyediakan mode tambah satu unit per scan | ADMIN+HP | `scannerPlus.plus; scanUnit` | Mode +1 Admin dan scanUnit HP. |
| 19 | Barcode dan QR | Membuat dan mencetak label QR lokasi | ADMIN | `scannerPrintQR` | Menggunakan QR SVG writer. |
| 20 | Barcode dan QR | Menyambungkan barcode tak dikenal ke barang yang benar | ADMIN | `scannerLinkCode` | Perlu persetujuan Admin. |
| 21 | Kamera dan pemindaian visual | Membuka kamera belakang pada Admin | ADMIN | `scannerStartCamera` | Menggunakan getUserMedia. |
| 22 | Kamera dan pemindaian visual | Membuka kamera belakang pada HP petugas | HP | `startCamera` | Menggunakan facingMode environment. |
| 23 | Kamera dan pemindaian visual | Mematikan kamera dan melepas stream saat selesai | ADMIN+HP | `scannerStopCamera; stopCamera` | Track kamera dihentikan. |
| 24 | Kamera dan pemindaian visual | Memakai BarcodeDetector bila browser mendukung | ADMIN+HP | `BarcodeDetector` | Fallback disediakan. |
| 25 | Kamera dan pemindaian visual | Memakai ZXing sebagai fallback pembacaan barcode | ADMIN+HP | `ZXing` | Library dimuat saat dibutuhkan. |
| 26 | Kamera dan pemindaian visual | Memproses foto barcode yang dipilih pengguna | ADMIN+HP | `scannerReadBarcodeFile; readBarcodePhoto` | Admin dan HP dapat membaca barcode dari foto; hasil masuk ke alur identifikasi barang biasa. |
| 27 | Kamera dan pemindaian visual | Membaca teks label melalui OCR sebagai petunjuk | ADMIN+HP | `scannerReadOCR; readLabelOCR` | OCR memakai TextDetector bila tersedia; hasil hanya mengisi kata kunci pencarian dan wajib dicocokkan manual, tidak menambah hitungan. |
| 28 | Kamera dan pemindaian visual | Melampirkan foto bukti pada entri Scanner | ADMIN+HP | `scannerAttachPhoto; action photo; scannerAdminLoadPhotos` | Admin menyimpan foto lokal; HP mengunggah ke bucket privat dan Admin dapat meminta signed URL 15 menit lintas perangkat. |
| 29 | Kamera dan pemindaian visual | Memeriksa kualitas foto sebelum disimpan | ADMIN | `assessPhotoQuality` | Pengguna dapat mengonfirmasi penyimpanan foto. |
| 30 | Kamera dan pemindaian visual | Menguji kamera nyata di berbagai perangkat HP | MANUAL | `Perangkat fisik` | Belum dapat dibuktikan oleh tes otomatis. |
| 31 | Pencarian dan identifikasi barang | Mencari berdasarkan nama barang | ADMIN+HP | `scannerCandidates; renderItems` | Pencarian tersedia. |
| 32 | Pencarian dan identifikasi barang | Mencari berdasarkan merek dan tipe | ADMIN+HP | `scannerCandidates; renderItems` | Merek dan varian masuk pencarian. |
| 33 | Pencarian dan identifikasi barang | Mencari berdasarkan SKU/kode | ADMIN+HP | `scannerCandidates; renderItems` | SKU dan kode masuk pencarian. |
| 34 | Pencarian dan identifikasi barang | Mencari berdasarkan barcode utama dan alias | ADMIN+HP | `itemBarcodes; renderItems` | Barcode alias masuk pencarian. |
| 35 | Pencarian dan identifikasi barang | Memfilter daftar barang berdasarkan supplier | HP | `#supplier; renderItems` | Filter supplier tersedia. |
| 36 | Pencarian dan identifikasi barang | Memfilter daftar barang berdasarkan kategori | HP | `#category; renderItems` | Filter kategori tersedia. |
| 37 | Pencarian dan identifikasi barang | Menampilkan nama supplier pada hasil HP | HP | `supplierName` | Diuji pada tes perilaku HP. |
| 38 | Pencarian dan identifikasi barang | Menampilkan kategori pada hasil HP | HP | `categoryName` | Diuji pada tes perilaku HP. |
| 39 | Pencarian dan identifikasi barang | Menampilkan kandidat barang yang cocok sebelum dipilih | ADMIN | `scannerCandidates` | Daftar kandidat maksimal 12. |
| 40 | Pencarian dan identifikasi barang | Mencatat barang temuan yang belum terdaftar di katalog | ADMIN+HP+SERVER | `scannerMarkAdditional; additional; scanner_upsert_entry` | HP dapat mencatat barang temuan langsung ke sesi SO tanpa membuat katalog. |
| 41 | Lokasi, rak, dan sekat | Memilih lokasi aktif dari daftar lokasi | ADMIN+HP | `scannerActiveLocations; #location` | Lokasi aktif disaring. |
| 42 | Lokasi, rak, dan sekat | Memilih lokasi dengan scan barcode/QR | ADMIN+HP | `scannerHandleCode('location'); scanLocationCode` | Admin dan HP dapat memilih lokasi melalui kode yang sama dengan label QR rak; mode lokasi HP tidak menambah hitungan barang. |
| 43 | Lokasi, rak, dan sekat | Mencatat barang yang sama pada beberapa lokasi berbeda | ADMIN+HP | `itemKey + locationId` | Data dipisah berdasarkan lokasi. |
| 44 | Lokasi, rak, dan sekat | Menyimpan jumlah per barang per lokasi | ADMIN+HP | `scannerRecord; scanner_upsert_entry` | RPC menggabungkan per lokasi. |
| 45 | Lokasi, rak, dan sekat | Menghitung total barang dari seluruh lokasi dalam satu SO | ADMIN | `scannerSyncSoLine` | Jumlah lokasi dijumlahkan. |
| 46 | Lokasi, rak, dan sekat | Menampilkan progres pemeriksaan per lokasi | ADMIN | `scannerPage locProgress` | Status dan jumlah entri ditampilkan. |
| 47 | Lokasi, rak, dan sekat | Mencegah lokasi selesai jika masih ada hitungan parsial | ADMIN | `scannerFinishLocation` | Validasi partial tersedia. |
| 48 | Lokasi, rak, dan sekat | Menyimpan dokumentasi foto lokasi | ADMIN | `scannerAttachPhoto` | Jenis dokumentasi lokasi tersedia. |
| 49 | Lokasi, rak, dan sekat | Menugaskan petugas ke rak/lokasi | ADMIN | `scannerAssign` | Penugasan tersimpan di sesi SO. |
| 50 | Lokasi, rak, dan sekat | Mencetak label QR untuk seluruh lokasi atau pilihan lokasi | ADMIN | `scannerPrintQR` | Cetak label lokasi tersedia. |
| 51 | Hitung fisik dan koreksi | Menyimpan jumlah fisik berupa bilangan bulat nol atau lebih | ADMIN+HP | `scannerSaveEntry; Edge Function save` | Validasi sisi klien dan server. |
| 52 | Hitung fisik dan koreksi | Mencatat barang tidak ditemukan dengan jumlah nol | ADMIN+HP | `scannerNotFound; qty===0` | Catatan diwajibkan. |
| 53 | Hitung fisik dan koreksi | Mewajibkan catatan saat jumlah fisik nol | ADMIN+HP | `note validation` | Diuji pada tes HP dan server. |
| 54 | Hitung fisik dan koreksi | Memperbarui jumlah saat barang/lokasi yang sama dihitung ulang | ADMIN+HP | `scanner_upsert_entry` | Upsert per itemKey/lokasi. |
| 55 | Hitung fisik dan koreksi | Mencegah hitungan ganda akibat pembacaan kamera berulang | HP | `cameraLocked` | Diuji otomatis. |
| 56 | Hitung fisik dan koreksi | Membatalkan hitungan terakhir di Admin | ADMIN | `scannerUndo` | Undo menyimpan riwayat perubahan. |
| 57 | Hitung fisik dan koreksi | Membatalkan scan barcode terakhir di HP | HP | `undoLastScan` | Diuji otomatis. |
| 58 | Hitung fisik dan koreksi | Memisahkan hitungan parsial dari hitungan selesai | ADMIN+HP | `partial` | Status parsial dikirim dan divalidasi. |
| 59 | Hitung fisik dan koreksi | Menghitung barang Service/Retur sebagai bagian dari fisik | ADMIN+HP | `serviceQty` | Jumlah service tidak ditambahkan di luar fisik. |
| 60 | Hitung fisik dan koreksi | Tidak mengubah saldo stok utama secara langsung | SERVER | `scanner_upsert_entry; records/scans` | RPC menulis ke hasil SO, bukan saldo stok. |
| 61 | Kondisi dan barang tambahan | Mencatat kondisi Normal | ADMIN+HP | `condition` | Pilihan tersedia. |
| 62 | Kondisi dan barang tambahan | Mencatat kondisi Kemasan rusak | ADMIN+HP | `condition` | Pilihan tersedia. |
| 63 | Kondisi dan barang tambahan | Mencatat kondisi Barang rusak | ADMIN+HP | `condition` | Pilihan tersedia. |
| 64 | Kondisi dan barang tambahan | Mencatat kondisi Tidak lengkap | ADMIN+HP | `condition` | Pilihan tersedia. |
| 65 | Kondisi dan barang tambahan | Mencatat kondisi Perlu pemeriksaan | ADMIN+HP | `condition` | Pilihan tersedia. |
| 66 | Kondisi dan barang tambahan | Menyimpan catatan alasan/penjelasan kondisi | ADMIN+HP | `note` | Catatan tersimpan. |
| 67 | Kondisi dan barang tambahan | Menandai barang berada di luar gudang | ADMIN+HP | `outsideWarehouse` | Pilihan tersedia. |
| 68 | Kondisi dan barang tambahan | Mencatat barang temuan tambahan tanpa mengubah katalog | ADMIN+HP+SERVER | `additional; scanner_upsert_entry` | Baris tambahan hanya dibuat pada SO aktif; katalog, Snapshot, dan saldo stok utama tidak diubah. |
| 69 | Kondisi dan barang tambahan | Membuat catatan Penanganan Barang dari temuan rusak | ADMIN | `scannerDamageNote` | Membuat catatan rusak dari SO. |
| 70 | Kondisi dan barang tambahan | Menyimpan foto bukti kondisi barang | ADMIN+HP | `scannerAttachPhoto; action photo; scannerAdminLoadPhotos` | Foto HP ditautkan ke entri/lokasi SO; Admin dapat melihat foto melalui endpoint khusus Admin dan URL sementara. |
| 71 | Pemantauan petugas | Mewajibkan nama petugas sebelum simpan dari HP | HP | `#petugas validation` | Diuji otomatis. |
| 72 | Pemantauan petugas | Menyimpan nama petugas HP secara lokal agar tidak diketik berulang | HP | `stockmaster_scanner_petugas` | localStorage tersedia. |
| 73 | Pemantauan petugas | Mencatat identitas petugas pada payload hitungan HP | HP | `device: HP Petugas` | Diuji otomatis. |
| 74 | Pemantauan petugas | Menyimpan nama petugas pada Scanner Admin | ADMIN | `scannerWho` | localStorage sm-petugas. |
| 75 | Pemantauan petugas | Menampilkan ringkasan jumlah entri per petugas | ADMIN | `scannerPage by` | Ringkasan per petugas tersedia. |
| 76 | Pemantauan petugas | Menugaskan rak kepada petugas | ADMIN | `scannerAssign` | Penugasan rak tersedia. |
| 77 | Pemantauan petugas | Menampilkan tugas rak untuk Admin dan petugas | ADMIN | `rackAssign` | Label tugas rak ditampilkan. |
| 78 | Pemantauan petugas | Mencatat perubahan hitungan melalui audit log | ADMIN+SERVER | `audit; scanner_upsert_entry` | Audit lokal dan penyimpanan server. |
| 79 | Pemantauan petugas | Mencatat nomor seri/IMEI barang | ADMIN | `scannerAddSerial` | Pemeriksaan duplikasi lintas SO. |
| 80 | Pemantauan petugas | Menyediakan checklist pemeriksaan barang bernilai tinggi | ADMIN | `scannerCheckValue` | Posisi tidak dapat selesai sebelum diperiksa. |
| 81 | Sinkronisasi, offline, dan keamanan | Menyimpan antrean hitungan saat HP offline | HP | `queuePending` | localStorage antrean tersedia. |
| 82 | Sinkronisasi, offline, dan keamanan | Menyinkronkan antrean saat koneksi kembali | HP | `syncPending; online event` | Diuji otomatis. |
| 83 | Sinkronisasi, offline, dan keamanan | Mengganti antrean nilai barang/lokasi dengan nilai terbaru, bukan menambah duplikasi | HP | `queuePending` | Diuji otomatis. |
| 84 | Sinkronisasi, offline, dan keamanan | Mempertahankan identitas petugas pada antrean offline | HP | `payload.device` | Diuji pada perubahan sebelumnya. |
| 85 | Sinkronisasi, offline, dan keamanan | Mengikat antrean lokal pada sesi SO | HP | `pendingKey` | Kunci antrean memuat SO ID. |
| 86 | Sinkronisasi, offline, dan keamanan | Menghentikan sinkronisasi bila kode/sesi tidak valid | HP+SERVER | `syncPending; Edge Function` | Kegagalan mempertahankan antrean. |
| 87 | Sinkronisasi, offline, dan keamanan | Membatasi percobaan kode gagal per IP dalam jendela waktu | SERVER | `scanner_access_attempts` | Batas 10 percobaan/15 menit. |
| 88 | Sinkronisasi, offline, dan keamanan | Menyimpan IP dalam bentuk hash untuk pencatatan percobaan | SERVER | `ip_hash SHA-256` | Alamat IP mentah tidak disimpan. |
| 89 | Sinkronisasi, offline, dan keamanan | Membatasi penyimpanan data sesuai sesi SO dan lokasi yang sah | SERVER | `validasi so/item/location` | Validasi sisi server. |
| 90 | Sinkronisasi, offline, dan keamanan | Melindungi RPC penyimpanan agar tidak dapat dipanggil anon/authenticated | SERVER | `scanner_upsert_entry grants` | Privilege diperiksa sebelumnya; perlu audit ulang. |
| 91 | Laporan, riwayat, dan ekspor | Mengekspor hasil Scanner Admin ke CSV | ADMIN | `scannerExport` | CSV dengan BOM tersedia. |
| 92 | Laporan, riwayat, dan ekspor | Menyertakan nomor SO pada ekspor | ADMIN | `scannerExport headers` | Kolom No SO tersedia. |
| 93 | Laporan, riwayat, dan ekspor | Menyertakan lokasi dan kode barang pada ekspor | ADMIN | `scannerExport headers` | Kolom lokasi/SKU tersedia. |
| 94 | Laporan, riwayat, dan ekspor | Menyertakan jumlah fisik dan Service/Retur pada ekspor | ADMIN | `scannerExport headers` | Kedua kolom tersedia. |
| 95 | Laporan, riwayat, dan ekspor | Menyertakan kondisi, status, dan catatan pada ekspor | ADMIN | `scannerExport headers` | Kolom tersedia. |
| 96 | Laporan, riwayat, dan ekspor | Menyertakan nama petugas pada ekspor | ADMIN | `scannerExport headers` | Kolom petugas tersedia. |
| 97 | Laporan, riwayat, dan ekspor | Melindungi ekspor CSV dari formula injection | ADMIN | `scannerExport prefix escaping` | Nilai berawalan = + - @ di-escape. |
| 98 | Laporan, riwayat, dan ekspor | Menampilkan ringkasan jumlah barang dan total fisik per lokasi | ADMIN | `scannerPage summary` | Ringkasan tersedia. |
| 99 | Laporan, riwayat, dan ekspor | Menampilkan hitungan Scanner per rak pada arsip SO | ADMIN | `arcDetail override` | Rincian arsip tersedia. |
| 100 | Laporan, riwayat, dan ekspor | Memastikan seluruh laporan/riwayat hanya membaca hasil Scanner tanpa mengubah stok | ADMIN+SERVER | `scannerExport; scannerSyncSoLine` | Tidak ada mutasi stok langsung. |

## Pekerjaan verifikasi lanjutan
1. Jalankan tes otomatis khusus untuk setiap kriteria yang dapat diuji tanpa perangkat.
2. Tandai secara terpisah kriteria yang hanya tersedia di Admin dan belum tersedia di HP.
3. Uji kamera, izin kamera, dan pemindaian berulang pada HP fisik.
4. Verifikasi ulang hak akses RPC, RLS, validasi sesi, dan antrean offline pada Supabase aktif.
5. Jangan menyatakan 100/100 sebelum seluruh kriteria memiliki bukti dan hasil tes yang sesuai.
