# RE: Turrets — Roadmap

Alur dimulai dari mekanisme proyektil yang diuji di Items Turret. Mekanisme yang lulus uji logika, perilaku, dan performa menjadi dasar desain turret baru. Hasil pengujian dapat membawa pekerjaan kembali ke tahap yang terdampak.

## Baseline

`RE: Items Turret` versi `0.1.1` adalah blok uji mekanisme proyektil dengan kapasitas satu peluru dan 20 jenis amunisi. Efek khusus yang sudah dapat diuji adalah pantulan plastanium, rantai silicon, dan pecahan Blast Compound. Baseline multiplayer lokal memakai Mindustry `160.8`, satu server, dan dua klien Desktop. Amunisi dan kesehatan akhir target cocok pada ketiga proses. Jumlah maksimum pecahan Blast Compound yang terlihat bersamaan berbeda antarproses.

## Tahapan

| Tahap | Pekerjaan dan hasil |
| --- | --- |
| 1. Implementasi ide | Rumuskan perilaku, pemicu, target, dan input yang dibutuhkan mekanisme proyektil. Implementasikan di Items Turret dengan aset sementara dan konfigurasi yang mudah diganti. |
| 2. Uji logika dan perilaku | Uji konsumsi input, tembakan, benturan, kedaluwarsa proyektil, serta efek pada unit dan bangunan sesuai mekanisme yang dirancang. Catat hasil dan skenario yang bisa diulang. |
| 3. Uji performa | Ukur waktu frame atau tick pada beban normal dan saat banyak turret menembak. Catat build, perangkat, jumlah turret, target, dan proyektil aktif. Gunakan hasilnya untuk menilai kesiapan mekanisme sebelum desain turret baru dimulai. |
| 4. Desain visual | Setelah mekanisme lulus kedua tahap uji, pemilik proyek menyiapkan desain turret yang akan memakai amunisi dan mekanisme tersebut. Rancang sprite blok, tampilan proyektil, efek, dan palet warna sesuai peran turret baru. |
| 5. Pemisahan atau penyalinan ke blok baru | Tetapkan ID, input, target, dan spesifikasi awal blok baru. Pindahkan mekanisme ke blok tersebut atau salin penggunaannya jika mekanisme masih diperlukan di Items Turret. Uji perilaku mekanisme di blok baru sebelum balancing. Periksa dampak perubahan ID pada save, map, dan schematic bila relevan. |
| 6. Gameplay balancing | Bandingkan turret dengan blok Mindustry yang perannya sepadan. Uji biaya, konsumsi, jangkauan, laju tembak, kerusakan, dan efektivitas terhadap target yang berbeda. Ulangi skenario dengan banyak turret dan multiplayer untuk efek yang memengaruhi hasil permainan. |
| 7. Integration & Regression Testing | Uji semua blok yang masuk paket, termasuk impor ZIP, pemuatan map, konfigurasi, dan perubahan save bila relevan. Ulangi skenario yang pernah bermasalah. Jalankan RE: Turrets sendiri dan bersama Sandbox Lab, lalu cek kembali skenario multiplayer yang terdampak. |

Gunakan target dan kondisi yang sama saat membandingkan performa atau balancing. Jika efek visual final atau perpindahan ke blok baru mengubah beban, ulangi pengukuran yang terdampak. Jika logika tembak ikut berubah, ulangi uji perilakunya.

## Usulan cakupan build rilis

Build rilis berisi blok turret khusus yang sudah lulus balancing serta uji integrasi dan regresi. Items Turret tetap tersedia di source untuk mencoba mekanisme proyektil. Usulan ini bisa diterapkan ketika blok turret khusus pertama siap masuk rilis. Paket prototipe `0.1.1` saat ini memuat Items Turret sebagai satu-satunya blok.

## Uji Blast Compound saat balancing

- Ulangi skenario dengan satu server dan dua klien. Sertakan benturan pada unit, benturan pada bangunan, dan habisnya umur proyektil.
- Catat per tembakan jumlah pecahan yang dibuat, jumlah maksimum pecahan aktif bersamaan, hit per target, serta perubahan kesehatan dan kematian yang terlihat pada tiap proses. Bandingkan hasil selama tembakan dan setelah sinkronisasi.
- Gunakan hasil server sebagai acuan kerusakan dan kematian. Prioritaskan perbaikan apabila pengukuran menemukan hit atau kematian sementara pada klien yang dikoreksi server. Jika perbedaan terbatas pada tampilan pecahan, catat dampaknya pada keterbacaan pertempuran.

## Langkah awal

Sempurnakan Silicon, Plastanium, dan Blast Compound secara berurutan di Items Turret. Setiap amunisi diuji perilaku dan performanya sebelum pindah ke amunisi berikutnya. Hasil kedua uji menjadi dasar desain turret khusus.

### Draf penyempurnaan tiga amunisi

**Silicon.** Chain Lightning hanya aktif jika turret mendapat daya saat menembak. Tembakan langsung ke blok musuh memakai 10% damage normal. Jika turret mendapat daya dan target mengonsumsi listrik, periksa keadaan daya target sebelum benturan menambahkan efek. Target yang sudah tersuplai menerima damage overcharge terpisah sebesar 120% damage awal Chain. Target yang belum tersuplai mendapat 0,5–3 unit energi secara acak sebagai baseline balancing. Cara injeksi untuk target tanpa penyimpanan daya masih perlu diputuskan. Mulai dari pengurangan damage blok dan syarat Chain, lalu uji pengisian dan overcharge sebagai langkah terpisah.

Tahap pertama Silicon tersedia di source. Uji runtime Mindustry `160.8` mengonfirmasi 18 damage langsung pada unit dan 1,8 damage pada tembok copper, dengan atau tanpa daya. Perubahan daya setelah tembakan dilepas tidak mengubah status Chain. Dalam uji loopback dengan dua klien Desktop, Chain dari turret berdaya mengenai unit tambahan, sementara tembakan dari turret tanpa daya hanya mengenai target utama. Kesehatan akhir cocok pada server dan kedua klien.

**Plastanium.** Damage ke blok musuh berkurang 80%. Kombinasi daya dan minyak mempertahankan pantulan yang sudah ada. Dengan minyak saja, proyektil melaju 20% lebih cepat. Dengan daya saja, proyektil pecah menjadi 5–8 fragmen dalam cone ke depan dengan 10–25% damage dasar per fragmen. Tanpa suplai, proyektil tetap memakai perilaku dasarnya. Usulan untuk prototipe adalah mempertahankan jangkauan pada mode minyak saja dan memicu pecahan sekali pada benturan pertama atau saat umur proyektil habis.

**Blast Compound.** Damage proyektil ke blok musuh berkurang 60%. Dengan minyak, jangkauan naik 30% dan ledakan meninggalkan api di titik ledakan serta jalur pecahan selama maksimal tiga detik. Api memberi total DoT sekitar 6–12 damage per detik pada unit dan bangunan. Usulan untuk prototipe adalah menambah jarak target yang bisa ditembak turret sekaligus jarak tempuh proyektil. Uji performa mencakup banyak pecahan yang melewati tile yang sama.

**Suplai.** Usulan untuk prototipe adalah memilih perilaku saat tembakan dilepas dan memakai satu unit minyak per tembakan yang memakai efek minyak, mengikuti biaya pantulan Plastanium yang sudah ada.
