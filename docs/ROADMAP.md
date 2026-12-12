# RE: Turrets — Roadmap

Alur dimulai dari mekanisme proyektil yang diuji di Items Turret. Mekanisme yang lulus uji logika, perilaku, dan performa menjadi dasar desain turret baru. Hasil pengujian dapat membawa pekerjaan kembali ke tahap yang terdampak.

Untuk navigasi teknis, lihat [indeks alur kode](code-flows/index.md) dan [referensi algoritma](algorithm-references.md).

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

## Prototipe Adaptive AI

Di source developer, pilih **Default** atau **Adaptive** dari panel konfigurasi `RE: Items Turret`. Turret mulai dalam mode Default. Mengganti mode atau memuat ulang map mereset pengalaman. Mode Adaptive memengaruhi prioritas target otomatis dengan amunisi, damage, dan reload yang sama.

Turret mencatat terobosan ketika unit musuh yang bisa diamati berpindah dari luar ke dalam radius 55% jangkauan dasar turret. Kandidat adaptif membutuhkan minimal dua bukti untuk tipenya dan harus mengalahkan skor target bawaan. Pengalaman kedaluwarsa setelah 600 tick. Memori dibatasi pada 16 tipe dan empat terobosan per tipe. Satu pengamatan dilakukan sekitar tiap 23 tick, dengan jadwal awal yang tersebar menurut posisi turret. Pencarian berhenti setelah mengunjungi 48 unit, termasuk unit yang tersaring, sehingga sebagian musuh di arena padat bisa terlewat. [Alur Adaptive AI](code-flows/adaptive-targeting.md)

Uji headless Mindustry `160.8` memakai Copper, satu Dagger dekat turret, dan dua Flare yang masuk ke radius dalam secara bertahap. Target tetap Dagger setelah terobosan pertama, beralih ke Flare setelah terobosan kedua, dan kembali ke Dagger ketika bukti kedaluwarsa. Turret bisa belajar lagi, kembali ke prioritas bawaan saat mode Default dipilih, dan mulai dengan memori kosong saat Adaptive diaktifkan kembali. Source yang difilter dengan profil publik berhasil dimuat tanpa blok Items Turret atau modul Adaptive AI.

Sampel headless awal memakai 32 Items Turret dan 96 unit selama 480 pembaruan setelah pemanasan. Waktu tambahan untuk pengamatan dan evaluasi target tercatat 1,68 ms pada p95 dan 5,44 ms pada pembaruan terlama. Batas 48 kunjungan tercapai. Pengukuran mencakup operasi AI yang diinstrumentasi.

### Validasi Desktop, Android, dan multiplayer

- **Desktop dan Android 15.** Uji otomatis pada klien grafis Mindustry `160.8` menekan tombol Adaptive dan Default melalui panel konfigurasi. Pada kedua platform, target tetap Dagger setelah satu terobosan, berganti ke Flare setelah dua terobosan, lalu kembali ke Dagger saat Default dipilih.
- **Multiplayer lokal.** Uji awal menemukan bahwa server beralih ke Flare sementara kedua klien tetap mengarah ke Dagger. Server sekarang mengirim perubahan mode dan pilihan target adaptif, dan klien menggunakannya untuk pembidikan. Uji ulang satu server dan dua klien Desktop mencocokkan ID target, rotasi, amunisi, dan HP tiga unit pada lima titik pengamatan, termasuk setelah pasokan amunisi dihentikan dan proyektil selesai. Pada uji terpisah, klien ketiga yang bergabung saat Adaptive aktif langsung menerima mode dan target yang sesuai. Selisih sementara 20 HP saat tembakan berjalan hilang pada sampel berikutnya.
- **Frame time Desktop.** Uji 32 turret dan 96 unit tanpa tembakan pada 1.920 × 1.009 piksel memakai urutan Default, Adaptive, Default dengan 240 frame terukur per tahap. Median sekitar 16,7 ms pada ketiga tahap. P95 tercatat 17,19 ms, 17,77 ms, dan 17,15 ms. Uji ini mengukur skenario pengamatan yang sama saat mode diganti. Pengukuran frame time Android masih tertunda.

### Backlog Adaptive AI

Enam pekerjaan berikut ditunda. Ambang, bobot, dan format penyimpanan dibahas saat masing-masing pekerjaan diambil.

**Bukti pendekatan dan ancaman terhadap pertahanan.** Unit cepat yang sering masuk radius memberi bukti kuat bahwa ia mudah mendekat. Unit lain bisa memberi damage lebih besar sambil tetap di luar radius dekat. Untuk pemilihan target berikutnya, simpan kedua sinyal secara terpisah. Uji unit cepat berdamage rendah melawan penyerang jarak jauh berdamage tinggi dalam jangkauan turret, dengan posisi dan pola serangan yang teramati. Pertimbangkan damage yang bisa diatribusikan, frekuensinya, dan jendela pengamatan agar beberapa insiden kecil dan satu serangan besar bisa dibandingkan.

| Pekerjaan | Batas saat ini dan hal yang perlu diuji |
| --- | --- |
| Terobosan berulang dari unit yang sama | Keluar-masuk radius bisa memberi beberapa bukti pada satu unit. Uji deduplikasi per unit selama jendela tertentu agar satu unit yang berputar dan beberapa unit yang benar-benar menembus menghasilkan bukti yang bisa dibedakan. |
| Bias sampel pada arena padat | Batas 48 kunjungan bergantung pada urutan traversal. Unit yang gugur dari filter memakai jatah yang sama. Pertimbangkan jatah kandidat dan batas total kunjungan terpisah, serta cara memberi giliran sektor pengamatan. Bandingkan cakupan sampel dan biaya per tick. |
| Jarak saat skor sama | Pemecah seri memakai jarak dari snapshot terakhir. Evaluasi jarak aktual kandidat yang masih valid saat seri, termasuk skenario dua target yang bertukar posisi di antara sampel. |
| Bobot bukti dan prioritas ancaman | Setiap terobosan bernilai satu. Ukur kontribusi damage dari kejadian yang bisa diamati dan diatribusikan. Kecepatan dapat memberi petunjuk waktu untuk bereaksi, sementara damage memberi petunjuk dampak terhadap pertahanan. |
| Berbagi pengalaman antarturret | Tiap turret belajar sendiri. Uji berbagi bukti dengan asal dan umur yang jelas di antara turret yang berhak menerimanya. Batasi frekuensi dan periksa apakah bukti yang sama diteruskan berulang kali. |
| Persistensi mode dan pengalaman | Setelah map dimuat ulang, mode mulai dari Default dan memori dimulai kosong. Bahas penyimpanan mode dan pengalaman sebagai dua keputusan. Jika pengalaman disimpan, uji kompatibilitas save lama, perubahan tipe unit, dan kedaluwarsa bukti setelah load. |

## Baseline balancing prototipe

Pengukuran headless Mindustry `160.8` mengambil 18 tembakan per kondisi dengan amunisi terisi ulang setiap siklus. Angka damage per tembakan hanya mencakup hit langsung.

| Turret | Kondisi | Tembakan/detik | Damage unit | Damage bangunan |
| --- | --- | ---: | ---: | ---: |
| Inductor | Silicon tanpa daya | 2,39 | 18 | 1,8 |
| Inductor | Silicon dengan daya | 3,36 | 18 | 1,8 |
| Vise | Plastanium tanpa suplai atau dengan daya saja | 2,00 | 42 | 8,4 |
| Cinder | Blast Compound tanpa atau dengan oli | 2,00 | 35 | 14 |

Items Turret mencatat laju Silicon yang sama dengan Inductor. Tembakan Copper tetap sekitar 2,00 per detik dengan dan tanpa daya. Untuk membandingkan efektivitas di arena, ukur terpisah dampak Chain Lightning, overcharge, kerucut dan pantulan Plastanium, serta fragmen dan api Cinder.

## Balancing ekonomi 0.1.6

Ketiga turret diposisikan sebagai pertahanan jarak dekat Serpulo. Uji arena headless Mindustry `160.8` membandingkan ZIP developer `0.1.5` dan source `0.1.6`. Tiap turret menembak otomatis selama 10 detik dengan suplai yang dicatat. Target berada sekitar tujuh tile dari turret. Uji memakai dua percobaan per kondisi untuk unit darat tunggal, kelompok lima unit darat, unit terbang, dan tembok. Damage dihitung sesudah proyektil dan efek api selesai. Uji overcharge tambahan memakai satu Illuminator berdaya.

| Turret | Bahan konstruksi | Tembakan per item | Pemakaian item per 10 detik, sebelum → sesudah |
| --- | --- | ---: | ---: |
| Inductor | 70 Copper, 55 Lead, 45 Silicon, 25 Titanium | 2 | 33 → 16,5 dengan daya |
| Vise | 75 Copper, 60 Graphite, 45 Titanium, 20 Plastanium | 3 | 20 → 6,7 |
| Cinder | 50 Copper, 35 Graphite, 30 Titanium, 20 Plastanium | 3 | 20 → 6,7 |

Pemakaian item dihitung sebagai jumlah tembakan yang dilepas dibagi tembakan per item. Sisa amunisi yang masih termuat belum dihitung sebagai pemakaian. Kapasitas tiap blok khusus setara isi satu item. Items Turret memakai satu tembakan per item untuk uji pergantian amunisi. Vise dan Cinder memakai satu unit oli per tembakan di mode yang membutuhkannya.

- **Inductor.** Pada `0.1.6`, Inductor berdaya memberi sekitar 2.351 damage total pada kelompok dan 594 pada satu unit. Salvo Silicon memberi 2.783 pada kedua kondisi dengan sekitar 24,2 Silicon. Inductor memberi sekitar 59 pada tembok biasa dan 772 pada Illuminator berdaya dalam uji overcharge.
- **Vise.** Dalam formasi menyebar, daya dan oli meningkatkan damage total dari 840 menjadi 1.890. Dalam formasi rapat, pierce Vise memberi sekitar 1.890 dan Fuse Titanium sekitar 7.260. Uji awal gerak menyamping menghasilkan 504 damage tanpa suplai dan 420 dengan oli saja. Ini menjadi dasar uji lanjutan bidikan Plastanium.
- **Cinder.** Oli menaikkan damage terhadap kelompok dari sekitar 1.553 ke 2.315 dengan 20 unit oli. Swarmer Blast Compound memberi sekitar 8.675 pada formasi yang sama dan memakai setara 13,6 Blast Compound. Efek fragmentasi dan api membuat hasil bervariasi antarpercobaan.

Uji ini memverifikasi biaya dan konsumsi amunisi di headless. Hasil gelombang bergerak dicatat pada uji lanjutan.

## Balancing Serpulo dan Erekir

Inductor Serpulo diposisikan di antara Arc dan Lancer. Inductor Erekir masuk setelah Diffuse dan memakai material Erekir. Jangkauannya di antara Diffuse dan Breach. Vise mengisi jarak antara Fuse dan Salvo dengan penetrasi dan pilihan mode suplai. Cinder mengendalikan area dengan api dan jangkauan beroli yang lebih pendek daripada Swarmer.

| Turret | Planet | Jangkauan (unit) | HP | Reload (tick) | Rotasi (°/tick) | Daya opsional (unit/detik) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Inductor Serpulo | Serpulo | 120 | 1.000 | 34 | 8 | 75 |
| Inductor Erekir | Erekir | 160 | 1.710 | 40 | 3 | 108 |
| Vise | Serpulo | 136 | 1.620 | 36 | 6 | 72 |
| Cinder | Serpulo | 144 / 187,2 dengan oli | 1.530 | 42 | 5 | 0 |

| Turret | Biaya build | Prasyarat riset | Biaya riset |
| --- | --- | --- | --- |
| Inductor Serpulo | 65 Copper, 60 Lead, 45 Silicon, 35 Graphite | Arc, Silicon Smelter, Graphite Press | 650 Copper, 600 Lead, 450 Silicon, 350 Graphite |
| Inductor Erekir | 165 Beryllium, 150 Silicon, 130 Graphite, 35 Tungsten | Diffuse | 3.800 Beryllium, 3.400 Silicon, 2.800 Graphite, 720 Tungsten |
| Vise | 135 Copper, 110 Graphite, 80 Titanium, 45 Plastanium | Salvo, Plastanium Compressor | 3.600 Copper, 2.800 Graphite, 2.200 Titanium, 1.100 Plastanium |
| Cinder | 115 Copper, 70 Lead, 85 Graphite, 65 Titanium, 45 Silicon | Swarmer, Blast Mixer | 2.800 Copper, 1.700 Lead, 2.300 Graphite, 1.700 Titanium, 1.250 Silicon |

Campaign memakai pohon riset planet masing-masing. Map pengujian dengan lingkungan **Any** dapat memuat keempat turret. Inductor masih memuat dua tembakan per Silicon. Vise dan Cinder memuat tiga tembakan per item amunisi dan mengonsumsi satu unit oli untuk setiap tembakan yang memakai oli.

Di Mindustry `160.8` PC, uji menu dan penempatan memeriksa Serpulo, Erekir, dan map **Any**. Menu Campaign diperiksa saat turret terkunci dan setelah riset dibuka. Uji headless mencatat 80 hit langsung dalam 80 tembakan otomatis pada target diam dua unit sebelum batas jangkauan di sepuluh kombinasi turret dan suplai. DPS hit langsung ke unit sekitar 38 tanpa daya dan 53 dengan daya untuk Inductor Serpulo, 32 dan 45 untuk Inductor Erekir, 70 untuk Vise, serta 50 untuk Cinder. Save dari ZIP developer `0.1.5` dan integrasi save serta skematik dengan Sandbox Lab juga lulus.

## Bidikan Plastanium dengan oli

Prediksi posisi target pada Vise dan Items Turret menggunakan kecepatan proyektil setelah bonus 20% ketika hanya oli yang tersedia. Pengukuran headless Mindustry `160.8` membandingkan source sebelum dan sesudah koreksi pada 128 kondisi per versi. Setiap kombinasi turret, suplai, dan lintasan diuji empat kali selama delapan detik, masing-masing dua kali memakai pembidik otomatis dan dua kali memakai kontrol logika `shootp`.

| Lintasan Vise dengan oli saja | Hit sebelum | Hit sesudah |
| --- | ---: | ---: |
| Diam | 64/64 | 64/64 |
| Menyamping, jarak dekat | 58/64 | 58/64 |
| Menyamping, jarak lebih jauh | 46/62 | 46/62 |
| Diagonal | 43/61 | 47/62 |

Items Turret meningkat dari 39/61 menjadi 44/62 hit di lintasan diagonal. Pada lintasan menyamping yang lebih jauh, hasilnya turun dari 46/62 menjadi 44/62. Manfaat koreksi bergantung pada lintasan.

Uji loopback `160.8` dengan satu server dan dua klien Desktop memakai Vise dan Cinder dengan oli. Setiap turret menembakkan tiga proyektil dari satu item. Kecepatan Plastanium sebesar 6,24 unit per tick, sisa amunisi dan oli, serta kesehatan akhir tiga unit cocok di ketiga proses. Puncak fragmen Cinder aktif yang teramati adalah 4 di server, 4 di klien pertama, dan 3 di klien kedua.

## Cakupan build

- Jalankan perintah dari root workspace Mindustry untuk membuat paket developer dan publik dalam satu langkah.

  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File "RE-Turrets/Release.ps1"
  ```

- Paket developer memuat keempat turret khusus dan Items Turret. File `dist/RE-Turrets-dev-v<versi>.zip` disimpan lokal.
- Paket publik memuat keempat turret khusus. Opsi `-Publish` menyiapkan commit dari ZIP publik, membuat tag baru dari commit itu, dan mengunggah ZIP publik. Setelah aset rilis stabil terverifikasi, skrip mendorong commit paket yang sama ke `distribution`.
- Tambahkan `-WhatIf` untuk memeriksa nama kedua ZIP dan target publikasi jika `-Publish` ikut dipakai.

### Impor langsung dari GitHub

Jalankan perintah berikut dari root workspace Mindustry untuk merilis dan memperbarui paket Mod Katalog.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "RE-Turrets/Release.ps1" -Publish
```

Perintah rilis mengambil source dari checkout lokal. Gunakan `git switch main` untuk mengembangkan mod, lalu push perubahan `main` secara manual. `distribution` berisi isi ZIP publik di root, termasuk `mod.hjson`, `scripts/`, `content/`, `sprites/`, dan `bundles/`. Draft dan prarilis menyiapkan aset dan tag tersendiri. Katalog mengambil paket rilis stabil.

Saat menyiapkan impor GitHub pertama kali, gunakan perintah berikut untuk menjadikan `distribution` sebagai branch default. Untuk memperbarui branch secara terpisah dari publikasi rilis, gunakan `Sync-Distribution.ps1 -Push`.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "RE-Turrets/Sync-Distribution.ps1" -Push -SetDefault
```

## Uji Blast Compound saat balancing

- Ulangi skenario dengan satu server dan dua klien. Sertakan benturan pada unit, benturan pada bangunan, dan habisnya umur proyektil.
- Catat per tembakan jumlah pecahan yang dibuat, jumlah maksimum pecahan aktif bersamaan, hit per target, serta perubahan kesehatan dan kematian yang terlihat pada tiap proses. Bandingkan hasil selama tembakan dan setelah sinkronisasi.
- Gunakan hasil server sebagai acuan kerusakan dan kematian. Prioritaskan perbaikan apabila pengukuran menemukan hit atau kematian sementara pada klien yang dikoreksi server. Jika perbedaan terbatas pada tampilan pecahan, catat dampaknya pada keterbacaan pertempuran.

### Hasil loopback Cinder 0.1.6

Satu server dan dua klien Desktop di Mindustry `160.8` menguji benturan pada Copper Wall, kedaluwarsa di samping tembok dan unit terbang, serta benturan langsung pada unit. Skenario tembok dan kedaluwarsa diuji dengan serta tanpa oli. Prosesor logika mengarahkan tiga tembakan server per skenario. Tembakan uji kedaluwarsa melewati target di sisi jalur.

Uji sebelum koreksi menemukan hit fragmen yang berbeda di tiap proses. HP unit di klien sempat turun lebih jauh akibat damage fragmen lokal. Cinder dan Blast Compound di Items Turret kini memakai hasil server untuk damage proyektil utama dan fragmen pada unit. Klien tetap menampilkan benturan dan pecahan.

Dalam dua pengulangan setelah koreksi, kedua klien mencatat nol event damage proyektil lokal pada unit uji. Kesehatan akhir tembok dan unit, kematian unit yang terkena efek kedaluwarsa berminyak, serta sisa amunisi dan oli cocok pada ketiga proses. Hasil berikut berasal dari pengulangan pertama. Urutan angkanya server, klien pertama, lalu klien kedua.

| Skenario | Pecahan yang dibuat per ledakan | Puncak pecahan aktif teramati | HP akhir target |
| --- | --- | --- | --- |
| Tembok, kering | 11, 9, 9 / 10, 10, 7, 7 / 7, 9, 10 | 11 / 10 / 10 | Tembok 278 |
| Tembok, oli | 11, 7, 7 / 11, 9, 7, 7 / 10, 8, 11 | 11 / 11 / 11 | Tembok 230,28 |
| Kedaluwarsa, kering | 9, 11, 8 / 7, 10, 11 / 8, 9, 11 | 7 / 9 / 9 | Tembok 308,30 dan 307,12. Flare 5,76 |
| Kedaluwarsa, oli | 11, 7, 7 / 8, 9, 7 / 7, 9, 11 | 7 / 8 / 10 | Tembok 259,29 dan 273,99. Flare mati |
| Unit, oli | 10, 8, 8 / 7, 7, 11, 9 / 8, 9, 8 | 3 / 3 / 3 | Fortress 280,88 |

Pada kedaluwarsa berminyak, hit fragmen pada dua tembok tercatat 6 dan 2 di server, 3 dan 2 di klien pertama, serta 4 dan 2 di klien kedua. Pada benturan langsung ke tembok, server mencatat tiga hit proyektil utama dan klien pertama sempat menampilkan empat hit lokal. Perbedaan ini masih terlihat di simulasi klien. Pasca-sinkronisasi, tembok dan unit mengikuti hasil server.

## Uji gelombang bergerak

Uji headless Mindustry `160.8` memasang dua turret sejenis berjarak 10 tile pada tiap jalur. Setiap kondisi memakai dua gelombang berisi 20 unit dengan HP dan armor bawaan. Formasi kolom berisi 16 Dagger dan 4 Flare per gelombang. Formasi menyebar berisi 11 Dagger, 4 Mace, dan 5 Flare. Unit mengikuti lintasan yang ditetapkan untuk uji dan turret memilih target otomatis. Unit dihitung lolos saat melewati garis 72 unit dunia di belakang turret dalam keadaan hidup.

| Turret | Suplai | Unit dihentikan, kolom | Unit dihentikan, menyebar |
| --- | --- | ---: | ---: |
| Inductor | Tanpa daya | 2/40 | 2/40 |
| Inductor | Daya | 9/40 | 8/40 |
| Vise | Tanpa suplai | 10/40 | 5/40 |
| Vise | Oli | 12/40 | 5/40 |
| Vise | Daya | 8/40 | 8/40 |
| Vise | Daya dan oli | 10/40 | 5/40 |
| Cinder | Tanpa oli | 6/40 | 4/40 |
| Cinder | Oli | 9/40 | 7/40 |

Oli Vise meningkatkan hasil pada kolom, sementara daya saja paling efektif bagi Vise dalam formasi menyebar. Pada formasi menyebar, Vise dengan daya dan oli menyisakan total 5.674 HP pada unit yang lolos. Vise tanpa suplai menyisakan 6.144 HP. Daya meningkatkan hasil Inductor pada kedua formasi. Oli Cinder meningkatkan hasil pada kedua formasi dengan konsumsi 36 unit oli pada kolom dan 40 pada formasi menyebar.

### Waktu tick saat banyak turret menembak

Uji headless Mindustry `160.8` pada Ryzen 7 5700G mengukur satu pembaruan simulasi lengkap. Pada uji awal, 48 turret campuran mencapai p95 11,76 ms dan satu tick melebihi anggaran 16,67 ms dalam 420 sampel. Pada 96 turret, 28 dari 420 tick melewati anggaran pada setiap pengulangan. Lonjakan bertepatan dengan pulsa api tanah yang terjadi setiap 15 tick.

Pengukuran terpisah menunjukkan bahwa pulsa lama mencari unit di setiap tile yang terbakar. Sekarang setiap unit darat diperiksa sekali per pulsa berdasarkan tile tempatnya berada. Damage ke bangunan dan kedaluwarsa api tetap diproses per tile.

| Beban aktif | Puncak tile terbakar | p95 tick sebelum → sesudah | Tick di atas 16,67 ms sebelum → sesudah |
| --- | ---: | ---: | ---: |
| 96 campuran, 144 target | 4.819 | 24,61 → 6,86 ms | 20/300 → 0/300 |
| 96 Cinder dengan oli, 144 target | 4.734 | 24,46 → 6,68 ms | 20/300 → 0/300 |
| 8 Cinder dengan oli, 12 target dan 400 unit jauh | 452 | 3,04 → 1,67 ms | 0/300 → 0/300 |

Jumlah tembakan dan puncak proyektil aktif cocok pada setiap pasangan pengukuran. Pada 96 Cinder, median waktu pulsa api turun dari 23,27 ke 5,17 ms. Jejak HP delapan unit dan dua bangunan cocok di seluruh 285 tick uji regresi, termasuk api dari beberapa tim, perpindahan antar-tile, unit terbang, dan bonus bakar 50%. Ulang uji 32 jalur gelombang menghasilkan jumlah tembakan, unit yang lolos, dan HP akhir yang sama. Pengukuran ini mencakup simulasi headless. Rendering klien dan lalu lintas jaringan berada di luar pengukuran.

## Integrasi source 0.1.6

- **Save mandiri.** Di Mindustry `160.8` headless, ZIP developer `0.1.5` membuat save dengan satu tembakan tersimpan di tiap turret. Source `0.1.6` membaca kembali amunisi lama sebagai satu tembakan dan menerapkan kapasitas 2/3/3 saat item baru dimasukkan ke Inductor, Vise, dan Cinder. Save dari source terkini mempertahankan amunisi parsial, oli, sudut turret, dan progres reload. Cinder berhasil menembakkan Blast Compound mode oli setelah save dimuat ulang.
- **Desktop bersama Sandbox Lab.** Source RE: Sandbox Lab `2.0.0` memberi daya, oli, dan tiga jenis amunisi ke RE: Turrets `0.1.6`. Inductor menembak dari dua laras secara bergantian, Vise mencapai 6,24 unit per tick, dan Cinder mengaktifkan efek api. Panel Unit Spawner menambah enam Dagger musuh dalam dua pembaruan, empat lalu dua. Pembersihan menghapus enam unit uji dan mempertahankan satu Dagger dari luar spawner.
- **Schematic dan map kustom.** Schematic gabungan 11 blok berhasil ditulis, dibaca, dan ditempatkan ulang di Desktop. Map kustom dari hasil penempatan berhasil dimuat. Ketiga konfigurasi sumber item dan kedua konfigurasi sumber oli ikut terbaca. Sprite turret dan blok Lab yang diuji termuat di atlas Desktop.
- **Regresi multiplayer Cinder.** Setelah optimasi pulsa api, ulang uji satu server dan dua klien memeriksa lima skenario dari balancing. Ketiga proses mencatat tiga tembakan per skenario. HP akhir, kematian unit pada kedaluwarsa berminyak, serta sisa amunisi dan oli cocok. Kedua klien mencatat nol event damage Cinder lokal pada unit uji.

ZIP `0.1.5` dipakai sebagai sumber save lama dalam uji ini. Hasil impor profil `0.1.6` dicatat pada regresi final.

## Regresi final sebelum build

- **Mindustry `160.8` PC.** Keempat turret lulus regresi ikon menu, panel, recoil, efek suplai, dan perpindahan kondisi oli atau daya. Menu Serpulo, Erekir, dan **Any** tampil sesuai planet. Menu Campaign mengikuti status riset. Di headless, 80 tembakan otomatis mengenai target dua unit sebelum batas jangkauan di sepuluh kombinasi suplai. Uji Cinder juga mencakup fragmen, api tanah pada unit darat, dan damage bakar ketika unit meninggalkan area api.
- **Save dan integrasi.** Save dari ZIP developer `0.1.5` tetap memuat amunisi parsial. Kedua profil `0.1.6` berhasil diimpor dari ZIP uji sementara dan dimainkan bersama Sandbox Lab `2.0.0`. Lab memberi daya, oli, Silicon, Plastanium, dan Blast Compound. Uji Unit Spawner, save, serta skematik gabungan lulus.
- **Multiplayer lokal.** Satu server dan dua klien Desktop memakai profil publik. Server melepaskan 13 tembakan dari lima turret, termasuk Cinder dengan dan tanpa oli. Sisa amunisi, sisa oli, dan HP lima Fortress cocok di ketiga proses. Kedua klien mencatat nol event damage Cinder lokal.
- **Pemisahan paket.** Profil developer memuat 70 entri termasuk Items Turret dengan 20 jenis amunisi. Profil publik memuat 67 entri dan registrinya hanya berisi empat turret khusus. Dry run `-Publish -WhatIf` memilih ZIP publik.
- **Verifikasi build resmi.** Kedua ZIP `0.1.6` di `dist/` cocok dengan source dan profil masing-masing. Keduanya lulus impor, pengujian suplai, Unit Spawner, save, dan skematik bersama Sandbox Lab di Mindustry `160.8` PC. Pengguna mengonfirmasi mod berjalan normal di Android.

## Keterbacaan ikon dan efek

Pengujian Android pada build `0.1.6` menemukan bahwa efek sulit terlihat saat zoom out dan ikon turret tampak kecil di pohon riset. Padding transparan pada keempat ikon dipangkas sehingga gambar mengisi sekitar 98% sisi terpanjangnya. Proporsi sprite dipertahankan.

Source meningkatkan kontras dan ukuran petir Inductor, jejak proyektil, percikan oli dan efek pecahan Vise, serta ledakan dan api tanah Cinder. Renderer Desktop Mindustry `160.8` membandingkan efek pada 0,75 dan 2 piksel per unit dunia. Pada zoom jauh, petir, efek kerucut, pantulan, ledakan, dan api tanah menampilkan lebih banyak piksel terang dalam sampel uji. Regresi jangkauan dan suplai menghasilkan 80 hit dari 80 tembakan, dan 22 skenario hit langsung Cinder cocok dengan baseline.

Gerak recoil diperbesar dan laras kembali lebih perlahan. Pada 0,75 piksel per unit dunia, ujung laras mundur 2–3 piksel dalam lima kondisi yang direkam, dibanding 0–1 piksel sebelumnya. Kedua Inductor memperlebar gerak armor samping saat berdaya, dan uji fase terendah serta tertinggi memperlihatkan gerakan pada kedua sisi. Glow armor Inductor, aksen berdaya Vise, dan armor Cinder beroli juga lebih terang dalam perbandingan Desktop. Regresi 80 tembakan otomatis lulus kembali.

ZIP resmi `0.1.7` lulus impor di Mindustry `160.8` PC bersama Sandbox Lab, termasuk suplai, Unit Spawner, save, dan skematik. Paket developer memuat 71 file dan paket publik memuat 68 file. Pengujian Android untuk `0.1.7` masih tertunda.

## Langkah awal

Sempurnakan Silicon, Plastanium, dan Blast Compound secara berurutan di Items Turret. Setiap amunisi diuji perilaku dan performanya sebelum pindah ke amunisi berikutnya. Hasil kedua uji menjadi dasar desain turret khusus.

### Inductor Erekir V2

Inductor Erekir adalah varian 3×3 yang memakai amunisi Silicon. Skrip `inductor-erekir.js` mempertahankan ID blok `re-turrets-inductor` dan konfigurasi proyektil untuk homing, Chain Lightning, overcharge, dan injeksi daya.

[Sprite Erekir](../src/sprites/blocks/inductor-erekir/) memakai panel dari konsep Erekir V2, dengan coil dan kilatan di laras berwarna ungu serta indikator daya kuning. Kedua varian Inductor berbagi logika gambar, recoil, dan efek daya. Inductor Erekir menyesuaikan posisi panel dan titik tembak ke ukuran 3×3. Sprite lama, ikon menu lama, dan drafnya disimpan lokal di `art/archive/sprites/`.

Di Mindustry `160.8`, uji headless Erekir memeriksa giliran laras, recoil, posisi proyektil untuk dua arah, dan bonus reload Silicon. Uji Desktop memeriksa ikon menu, panel saat turret berputar, indikator saat daya diputus, dan efek di mulut laras. Save dari ZIP developer `0.1.5` bisa dimuat dan amunisi lama tetap terbaca.

### Inductor Serpulo V2

Prototipe `re-turrets-inductor-serpulo` memakai ukuran 2×2 dan statistik Inductor 3×3 sebagai titik awal.

Inductor Serpulo menggambar base dan indikator daya pada posisi tetap. Head, coil, dua laras, dan tiga panel armor ikut berputar. Armor berada di layer teratas. Daya mencerahkan coil dan membuat kedua armor samping melayang di atas celah bercahaya. Rear Armor mendapat glow pada sisi dalam. Tembakan memundurkan laras yang aktif dan memperkuat glow di sisinya jika berdaya. Tembakan biasa memakai kilatan dan asap bawaan. Listrik pada tembakan berdaya dimulai di mulut laras dan menjalar ke belakang dengan cabang pendek ke sisi luar.

Uji headless Mindustry `160.8` memeriksa urutan laras, recoil per laras, posisi proyektil saat menghadap utara dan timur, serta mode Silicon dan bonus reload. Klien Desktop memeriksa ikon menu, sprite berlapis, pergantian indikator setelah daya diputus, dan efek di mulut laras.

### Vise V2

Vise adalah turret 3×3 khusus Plastanium. Oli saja menambah kecepatan, daya saja mengaktifkan pecahan berbentuk kerucut, dan keduanya mengaktifkan pantulan pada unit musuh.

[Sprite Vise V2](../src/sprites/blocks/vise/) memakai indikator oli dan daya yang tetap pada base. Head berputar dengan urutan gambar dari atas ke bawah yaitu Barrel Cover, Barrel, Accent kiri dan kanan, Head Armor, lalu Head Base. Kedua Accent punya glow hijau saat berdaya dan meredup saat daya putus. Laras bergerak 2,75 unit saat memakai oli saja dan 4,125 unit dalam tiga mode lainnya. Dua lubang pada Head Base memercikkan oli ketika turret menembak di mode oli saja. Sprite dan ikon lama disimpan lokal di `art/archive/sprites/`.

Uji Desktop Mindustry `160.8` memeriksa ikon menu, indikator dan Accent untuk empat mode suplai, serta recoil dan percikan dari kedua lubang saat turret menghadap utara dan timur. Uji headless memeriksa perilaku proyektil dan konsumsi oli. Dalam 40 perbandingan terhadap Vise lama pada 60 tick per detik, semua hit lama terjaga. Vise V2 juga mengenai Dagger pada jarak 85 unit tanpa suplai dan 79 unit dengan oli saja. Uji integrasi Desktop dengan Sandbox Lab mencakup save dan skematik.

### Cinder V2

Cinder adalah turret 3×3 khusus Blast Compound. Oli menambah jangkauan bidik sebesar 30%, menyalakan api di area ledakan dan jalur fragmen, serta membakar unit yang terkena tembakan.

[Sprite Cinder V2](../src/sprites/blocks/cinder/) menggambar Barrel Cover, Barrel, Front Armor dan Rear Armor kiri dan kanan, lalu Head Base dari atas ke bawah. Indikator oli tetap pada Turret Base. Laras bergerak mundur sekitar 3,44 unit saat menembak. Saat tersedia cukup oli untuk satu tembakan, glow jingga bergerak di tepi dan ventilasi Front Armor serta di sudut atas dalam kedua Rear Armor. Animasi memakai satu atlas berisi 12 bingkai berukuran 96×96. Sprite dan draf lama disimpan lokal di `art/archive/sprites/`.

Uji Desktop Mindustry `160.8` memeriksa ikon, animasi glow pada kedua arah, indikator saat oli habis, dan recoil. Mulut laras diselaraskan dengan sprite V2 dan durasi proyektil disesuaikan untuk mempertahankan jarak nominal dari pusat blok. Pada uji headless 60 tick per detik, 22 skenario hit langsung dan dua skenario pecah tanpa target cocok dengan Cinder lama. Uji juga memeriksa fragmen, konsumsi oli, api tanah pada unit darat, dan damage bakar setelah unit keluar dari area api. Save lama dan skematik bersama Sandbox Lab berhasil dimuat.

### Draf penyempurnaan tiga amunisi

**Silicon.** Daya menambah laju tembak Silicon sebesar 40% di Inductor dan Items Turret. Bonus dihitung selama pengisian ulang dengan ambang suplai yang sama seperti Chain Lightning. Chain Lightning aktif jika turret mendapat daya saat menembak. Tembakan langsung ke blok musuh memakai 10% damage normal. Jika turret mendapat daya dan target memiliki konsumsi listrik, target yang saat itu memiliki daya menerima damage overcharge terpisah sebesar 120% damage awal Chain. Target tanpa daya menerima 0,5–3 unit energi secara acak ke baterai yang terhubung, sesuai kapasitas jaringan yang tersisa. Untuk prototipe ini, jaringan tanpa baterai hanya menerima damage langsung.

Tahap pertama Silicon tersedia di source. Uji runtime Mindustry `160.8` mengonfirmasi 18 damage langsung pada unit dan 1,8 damage pada tembok copper, dengan atau tanpa daya. Perubahan daya setelah tembakan dilepas tidak mengubah status Chain. Dalam uji loopback dengan dua klien Desktop, Chain dari turret berdaya mengenai unit tambahan, sementara tembakan dari turret tanpa daya hanya mengenai target utama. Kesehatan akhir cocok pada server dan kedua klien.

ZIP developer `0.1.2` lulus uji benturan Silicon di Mindustry `160.8`. Pada Mender musuh dengan suplai, 1,8 damage langsung ditambah 21,6 damage overcharge. Pada jaringan musuh tanpa suplai, injeksi menambah 0,5–3 unit pada baterai dan menghormati kapasitas tersisa. Uji turut memeriksa jaringan tanpa baterai, tembakan dari turret tanpa daya, benturan tidak langsung, peluru yang diserap, dan blok kawan.

Uji multiplayer ZIP `0.1.2` menemukan kesehatan blok tersinkron, sementara kedua klien tetap membaca isi baterai nol setelah server mengisinya. Source `0.1.3` mengirim nilai baterai dari server dan menggabungkan hit pada jaringan yang sama dalam satu pembaruan. Uji Mindustry `160.8` dengan dua klien Desktop mengonfirmasi kesehatan dan isi baterai cocok untuk satu hit dan untuk empat hit dalam satu pembaruan pada jaringan 132 baterai. Kedua klien menerima dua paket yang mencakup 128 dan 4 baterai.

Pengukuran headless Mindustry `160.8` pada Ryzen 7 5700G membandingkan implementasi tahap pertama (`26bfa8d`) dengan source `0.1.3`. Setiap skenario memakai 128 sampel per versi setelah pemanasan JVM. Waktu mencakup pembuatan proyektil dan penanganan benturan dalam satu kelompok. Rendering, waktu tick penuh, dan biaya jaringan berada di luar pengukuran ini.

| Skenario | Tahap pertama median / p95 (ms) | Source `0.1.3` median / p95 (ms) |
| --- | ---: | ---: |
| 16 benturan overcharge | 0,049 / 0,127 | 0,067 / 0,144 |
| 256 benturan overcharge | 0,709 / 1,291 | 1,007 / 1,192 |
| 16 benturan injeksi, 132 baterai | 0,046 / 0,128 | 0,071 / 0,180 |
| 256 benturan injeksi, 132 baterai | 0,702 / 1,384 | 1,077 / 1,484 |

**Plastanium.** Source `0.1.4` mengurangi damage peluru utama dan fragmennya ke blok musuh sebesar 80%. Kombinasi daya dan minyak mempertahankan hingga dua pantulan. Dengan minyak saja, proyektil melaju 20% lebih cepat pada jangkauan yang sama. Dengan daya saja, proyektil pecah sekali dalam cone 60° ke depan pada benturan pertama atau saat umur proyektil habis. Cone menghasilkan 5–8 fragmen dengan 10–25% damage dasar per fragmen. Tanpa suplai, proyektil memakai perilaku dasarnya. Mode dipilih saat menembak dan mode yang memakai minyak mengonsumsi satu unit minyak per tembakan.

Uji native Mindustry `160.8` memeriksa keempat kombinasi suplai, 8,4 damage langsung pada tembok copper, penghentian peluru utama pada benturan, arah dan damage fragmen, serta penyerapan proyektil. Uji regresi mencakup pantulan Plastanium, Silicon, dan pecahan Blast Compound yang sudah ada.

Uji loopback dengan dua klien Desktop mengonfirmasi mode, kecepatan proyektil, konsumsi amunisi, dua pantulan, dan kesehatan akhir target cocok pada ketiga proses. Pada mode cone, server dan satu klien melihat maksimum delapan fragmen aktif bersamaan, sementara klien lain melihat enam. Catat jumlah fragmen yang dibuat dan hit per target pada uji balancing berikutnya.

Benchmark headless pada Ryzen 7 5700G memakai 96 sampel per skenario setelah pemanasan. Pada 128 tembakan tanpa efek tambahan, waktu pembuatan dan kedaluwarsa proyektil mencapai median 0,527 ms dan p95 0,964 ms. Pada 128 tembakan mode cone, median 1,894 ms dan p95 2,835 ms dengan 790–865 fragmen aktif bersamaan. Pengukuran mencakup pembuatan proyektil dan pecahan saat kedaluwarsa. Biaya tabrakan fragmen, rendering, dan tick penuh berada di luar pengukuran ini.

**Blast Compound.** Source `0.1.5` mengurangi damage proyektil utama dan fragmen ke bangunan musuh sebesar 60%. Satu unit minyak menaikkan jangkauan target dan jarak tempuh proyektil dari 96 ke 124,8 unit dunia. Dalam mode minyak, ledakan dan jalur fragmen meninggalkan api hingga tiga detik sejak penyalaan terakhir pada tiap tile. Api di tanah memberi DoT 6–12 damage per detik pada unit darat dan bangunan musuh.

Hit peluru berminyak atau fragmennya juga membuat unit musuh terbakar hingga tiga detik. DoT ini mengikuti unit saat keluar dari tile api. Selama unit darat yang terbakar berada di api musuh, DoT yang menempel naik 50%. Unit terbang dapat terbakar karena hit. Mereka melewati api tanah tanpa terkena DoT ground atau bonus 50%. Api yang bertumpuk memakai damage ground tertinggi per target.

Uji native Mindustry `160.8` mengonfirmasi tembakan berminyak dapat mengenai target di jarak 112 unit dunia, sedangkan tembakan biasa tetap siap di turret. Tembakan biasa memberi 14 damage ke tembok copper. Pada uji dengan 8 DPS, unit terbakar menerima 24 damage selama tiga detik di luar api dan 36 damage ketika berada di api selama durasi yang sama. Uji juga memeriksa unit terbang, blok kawan, peluru yang diserap, api pada jalur fragmen, dan berhentinya damage setelah durasi habis.

Pada uji loopback Mindustry `160.8` dengan dua klien Desktop, kedua klien menerima 62 posisi api dari server. Kesehatan akhir enam unit dan satu tembok sama pada ketiga proses. Pengamatan jumlah fragmen yang dibuat dan hit pada tiap proses tetap masuk tahap balancing.

Benchmark headless pada Ryzen 7 5700G memakai 128 sampel per skenario. Pulsa DoT dengan 32 tile aktif mencatat median 0,175 ms dan p95 0,228 ms. Dengan 512 tile dan 128 unit terdampak, median 2,629 ms dan p95 3,480 ms. Pengujian 1.024 penyalaan pada 64 tile mencatat median 0,931 ms dan p95 1,091 ms. Pengukuran mencakup pulsa damage atau penyalaan. Rendering, tick penuh, dan jaringan berada di luar pengukuran ini.

**Suplai.** Usulan untuk prototipe adalah memilih perilaku saat tembakan dilepas dan memakai satu unit minyak per tembakan yang memakai efek minyak, mengikuti biaya pantulan Plastanium yang sudah ada.
