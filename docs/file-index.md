# Indeks file RE: Turrets

Indeks ini mencakup source, aset runtime, skrip rilis, dan dokumentasi proyek. `AGENTS.md`, hasil build, konsep sprite, dan arsip seni ada di area lokal yang diabaikan Git. Untuk urutan eksekusi dan kepemilikan state, lihat [indeks alur kode](code-flows/index.md).

## Script runtime

| File | Fungsi atau simbol utama | Relasi langsung |
| --- | --- | --- |
| [main.js](../src/scripts/main.js) | Entry point mod. Memuat empat turret produksi dan memeriksa keberadaan file Items Turret sebelum memuatnya. | Mindustry menjalankannya dari paket `re-turrets`. Memanggil kelima skrip di `scripts/blocks/turrets/`. |
| [inductor-serpulo.js](../src/scripts/blocks/turrets/inductor-serpulo.js) | Membuat `ItemTurret` dengan ID `inductor-serpulo` dan memilih skala, warna kumparan, serta konsumsi daya. | Dimuat `main.js`, memakai `re-inductor.configure`, dan menerima stat dari `inductor-serpulo.hjson`. |
| [inductor-erekir.js](../src/scripts/blocks/turrets/inductor-erekir.js) | Membuat varian Erekir dengan ID internal `inductor`. | Dimuat `main.js`, memakai `re-inductor.configure`, dan menerima stat dari `inductor.hjson`. ID `inductor` juga dipakai oleh bundle dan nama region sprite. |
| [vise.js](../src/scripts/blocks/turrets/vise.js) | Memasang pembidik `targetPosition` dan efek tembakan `handleBullet`. Drawer memakai `drawBase` dan `drawHead`. | Dimuat `main.js`, menerima stat dari `vise.hjson`, dan memanggil `re-turret-ammo` untuk Plastanium, pengecekan daya, serta bidikan mode oli. |
| [cinder.js](../src/scripts/blocks/turrets/cinder.js) | Mengatur `range`, kompensasi umur proyektil di `handleBullet`, dan visual oli di `draw`. | Dimuat `main.js`, menerima stat dari `cinder.hjson`, dan memakai `re-turret-ammo` untuk Blast Compound serta bonus jangkauan oli. |
| [re-turret.js](../src/scripts/blocks/turrets/re-turret.js) | Membuat blok developer. `configured` memilih mode, `updateTile` dan `observeNearby` mengambil sampel, serta `findTarget` memilih target. | Dimuat bersyarat oleh `main.js`. Menerima stat dari `re-turret.hjson`, mendaftarkan amunisi lewat `re-turret-ammo`, dan memakai kedua modul Adaptive AI. |
| [re-inductor.js](../src/scripts/libs/re-inductor.js) | `configure` memasang `ShootBarrel`, konsumen daya, drawer, dan `buildType`. `handleBullet` memilih efek di mulut laras. | Dipakai kedua skrip Inductor. Memanggil `re-turret-ammo` untuk registrasi dan reload Silicon. Drawer membaca sprite menurut ID internal setiap varian. |
| [re-turret-ammo.js](../src/scripts/libs/re-turret-ammo.js) | `registerAmmo`, `registerAllAmmo`, `makeBullet`, `prepareShot`, dan `runBehaviours` membangun serta menangani proyektil. `aimOilPlastanium`, `blastRange`, dan `siliconReloadMultiplier` menyambungkan mode amunisi ke turret. | Dipakai Inductor lewat `re-inductor`, serta langsung oleh Vise, Cinder, dan Items Turret. Memanggil `re-projectile-effects` dan `re-blast-fire`. |
| [re-projectile-effects.js](../src/scripts/libs/re-projectile-effects.js) | `chargeBatteries` menjadwalkan sinkronisasi isi baterai. `ricochet`, `bounceBullet`, dan `scatter` menangani pantulan atau pecahan proyektil. | Dipanggil `re-turret-ammo`. Memakai entity, atlas efek, dan paket jaringan Mindustry untuk mekanisme yang terkait. |
| [re-blast-fire.js](../src/scripts/libs/re-blast-fire.js) | `ignite`, `startTrail`, `trace`, `burnUnit`, dan `applyDamage` menangani api tanah, jejak proyektil, serta damage berkala. | Dipanggil `re-turret-ammo` untuk Blast Compound. Server menerapkan damage dan mengirim posisi api untuk ditampilkan klien. |
| [re-adaptive-targeting.js](../src/scripts/libs/re-adaptive-targeting.js) | `create` merakit `BehaviorProfile`, `MemoryProvider`, `ActionRegistry`, dan `AdaptiveController`. `observe` mencatat bukti dan `chooseTarget` menentukan prioritas. | `re-turret.js` memberi snapshot unit, target bawaan, dan callback kelayakan target. Controller memakai input tersebut untuk memilih target. |
| [re-adaptive-target-sync.js](../src/scripts/libs/re-adaptive-target-sync.js) | Factory sinkronisasi menyediakan `publish`, `enabled`, dan `target`. Handler mengirim perubahan dan state bagi pemain yang baru bergabung. | `re-turret.js` memasok mode serta ID target pilihan. Klien menerima paket dan memakai `findTarget` untuk menerapkan pilihan yang masih valid. |

## Manifest, konten, dan teks

| File | Fungsi utama | Relasi langsung |
| --- | --- | --- |
| [mod.hjson](../src/mod.hjson) | ID, versi, versi minimum game, dan metadata mod. | Mindustry membacanya dari root paket. `Release.ps1` membaca ID dan versi untuk menentukan nama ZIP dan tag. |
| [icon.png](../src/icon.png) | Ikon mod. | Mindustry memakai gambar di root paket bersama metadata `mod.hjson`. |
| [bundle.properties](../src/bundles/bundle.properties) | Nama dan deskripsi empat turret produksi. | Kunci `block.re-turrets-…` mengikuti ID internal blok. Teks tampil di UI konten Mindustry. |
| [inductor-serpulo.hjson](../src/content/blocks/inductor-serpulo.hjson) | Stat, material, dan riset Inductor Serpulo. | Memperbarui blok dari `inductor-serpulo.js`. |
| [inductor.hjson](../src/content/blocks/inductor.hjson) | Stat, material, dan riset Inductor Erekir. | Memperbarui blok `inductor` dari `inductor-erekir.js`. |
| [vise.hjson](../src/content/blocks/vise.hjson) | Stat, material, dan riset Vise. | Memperbarui blok dari `vise.js`. |
| [cinder.hjson](../src/content/blocks/cinder.hjson) | Stat, material, dan riset Cinder. | Memperbarui blok dari `cinder.js`. |
| [re-turret.hjson](../src/content/blocks/re-turret.hjson) | Stat dan rincian amunisi Items Turret. | Memperbarui blok dari `re-turret.js`. Profil publik mengeluarkan HJSON dan skrip ini bersama modul Adaptive AI serta sprite Items Turret. |

## Sprite turret

Drawer memuat region berdasarkan `block.name` dan sufiks aset. File dengan sufiks `-icon` adalah ikon komposit yang dikembalikan oleh `icons`. Panel lainnya dipakai untuk rencana penempatan atau gambar turret di arena. [Alur amunisi dan proyektil](code-flows/projectiles.md)

### Inductor

Kedua set dimuat oleh `re-inductor.js`. Varian Erekir berada di folder `inductor-erekir/` dengan awalan nama file `inductor` karena mengikuti ID internal blok.

| File Serpulo | File Erekir | Fungsi di drawer |
| --- | --- | --- |
| [inductor-serpulo.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo.png) | [inductor.png](../src/sprites/blocks/inductor-erekir/inductor.png) | Panel kepala yang berputar. |
| [inductor-serpulo-base.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-base.png) | [inductor-base.png](../src/sprites/blocks/inductor-erekir/inductor-base.png) | Dudukan yang tetap menghadap peta. |
| [inductor-serpulo-icon.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-icon.png) | [inductor-icon.png](../src/sprites/blocks/inductor-erekir/inductor-icon.png) | Ikon komposit dari drawer untuk menu dan pohon riset. |
| [inductor-serpulo-barrel-l.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-barrel-l.png) | [inductor-barrel-l.png](../src/sprites/blocks/inductor-erekir/inductor-barrel-l.png) | Laras kiri dengan offset recoil sisi kiri. |
| [inductor-serpulo-barrel-r.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-barrel-r.png) | [inductor-barrel-r.png](../src/sprites/blocks/inductor-erekir/inductor-barrel-r.png) | Laras kanan dengan offset recoil sisi kanan. |
| [inductor-serpulo-coil.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-coil.png) | [inductor-coil.png](../src/sprites/blocks/inductor-erekir/inductor-coil.png) | Kumparan yang warnanya mengikuti daya. |
| [inductor-serpulo-armor-l.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-armor-l.png) | [inductor-armor-l.png](../src/sprites/blocks/inductor-erekir/inductor-armor-l.png) | Panel armor kiri dengan animasi angkat saat berdaya. |
| [inductor-serpulo-armor-r.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-armor-r.png) | [inductor-armor-r.png](../src/sprites/blocks/inductor-erekir/inductor-armor-r.png) | Panel armor kanan dengan animasi angkat saat berdaya. |
| [inductor-serpulo-armor-l-glow.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-armor-l-glow.png) | [inductor-armor-l-glow.png](../src/sprites/blocks/inductor-erekir/inductor-armor-l-glow.png) | Glow armor kiri yang mengikuti daya dan pulse tembakan kiri. |
| [inductor-serpulo-armor-r-glow.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-armor-r-glow.png) | [inductor-armor-r-glow.png](../src/sprites/blocks/inductor-erekir/inductor-armor-r-glow.png) | Glow armor kanan yang mengikuti daya dan pulse tembakan kanan. |
| [inductor-serpulo-rear.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-rear.png) | [inductor-rear.png](../src/sprites/blocks/inductor-erekir/inductor-rear.png) | Panel armor belakang. |
| [inductor-serpulo-rear-glow.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-rear-glow.png) | [inductor-rear-glow.png](../src/sprites/blocks/inductor-erekir/inductor-rear-glow.png) | Glow tipis pada panel belakang saat berdaya. |
| [inductor-serpulo-power-on.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-power-on.png) | [inductor-power-on.png](../src/sprites/blocks/inductor-erekir/inductor-power-on.png) | Indikator dudukan saat daya tersedia. |
| [inductor-serpulo-power-off.png](../src/sprites/blocks/inductor-serpulo/inductor-serpulo-power-off.png) | [inductor-power-off.png](../src/sprites/blocks/inductor-erekir/inductor-power-off.png) | Indikator dudukan saat daya tidak tersedia. |

### Vise

Semua file di bawah dimuat oleh `vise.js` dari region untuk ID `vise`.

| File | Fungsi di drawer |
| --- | --- |
| [vise.png](../src/sprites/blocks/vise/vise.png) | Panel kepala dasar yang berputar. |
| [vise-base.png](../src/sprites/blocks/vise/vise-base.png) | Dudukan yang tetap menghadap peta. |
| [vise-icon.png](../src/sprites/blocks/vise/vise-icon.png) | Ikon komposit dari drawer untuk menu dan pohon riset. |
| [vise-head-armor.png](../src/sprites/blocks/vise/vise-head-armor.png) | Armor di atas panel kepala. |
| [vise-accent-l.png](../src/sprites/blocks/vise/vise-accent-l.png) | Aksen kiri yang diberi warna sesuai daya. |
| [vise-accent-r.png](../src/sprites/blocks/vise/vise-accent-r.png) | Aksen kanan yang diberi warna sesuai daya. |
| [vise-accent-glow.png](../src/sprites/blocks/vise/vise-accent-glow.png) | Lapisan glow aditif saat berdaya. |
| [vise-barrel.png](../src/sprites/blocks/vise/vise-barrel.png) | Laras yang bergeser saat recoil. |
| [vise-barrel-cover.png](../src/sprites/blocks/vise/vise-barrel-cover.png) | Penutup laras pada posisi tetap relatif kepala. |
| [vise-oil-on.png](../src/sprites/blocks/vise/vise-oil-on.png) | Indikator dudukan ketika oli cukup untuk satu tembakan. |
| [vise-oil-off.png](../src/sprites/blocks/vise/vise-oil-off.png) | Indikator dudukan ketika oli kurang dari satu tembakan. |
| [vise-power-on.png](../src/sprites/blocks/vise/vise-power-on.png) | Indikator dudukan saat daya tersedia. |
| [vise-power-off.png](../src/sprites/blocks/vise/vise-power-off.png) | Indikator dudukan saat daya tidak tersedia. |

### Cinder

Semua file di bawah dimuat oleh `cinder.js` dari region untuk ID `cinder`.

| File | Fungsi di drawer |
| --- | --- |
| [cinder.png](../src/sprites/blocks/cinder/cinder.png) | Panel kepala dasar yang berputar. |
| [cinder-base.png](../src/sprites/blocks/cinder/cinder-base.png) | Dudukan yang tetap menghadap peta. |
| [cinder-icon.png](../src/sprites/blocks/cinder/cinder-icon.png) | Ikon komposit dari drawer untuk menu dan pohon riset. |
| [cinder-front-armor.png](../src/sprites/blocks/cinder/cinder-front-armor.png) | Panel armor depan. |
| [cinder-rear-armor-l.png](../src/sprites/blocks/cinder/cinder-rear-armor-l.png) | Panel armor belakang sisi kiri. |
| [cinder-rear-armor-r.png](../src/sprites/blocks/cinder/cinder-rear-armor-r.png) | Panel armor belakang sisi kanan. |
| [cinder-barrel.png](../src/sprites/blocks/cinder/cinder-barrel.png) | Laras yang bergeser saat recoil. |
| [cinder-barrel-cover.png](../src/sprites/blocks/cinder/cinder-barrel-cover.png) | Penutup laras pada posisi tetap relatif kepala. |
| [cinder-oil-glow.png](../src/sprites/blocks/cinder/cinder-oil-glow.png) | Atlas animasi glow oli yang dipotong menjadi frame 96 × 96. |
| [cinder-oil-on.png](../src/sprites/blocks/cinder/cinder-oil-on.png) | Indikator dudukan ketika oli cukup untuk satu tembakan. |
| [cinder-oil-off.png](../src/sprites/blocks/cinder/cinder-oil-off.png) | Indikator dudukan ketika oli kurang dari satu tembakan. |

### Items Turret

| File | Fungsi dan relasi |
| --- | --- |
| [re-turret.png](../src/sprites/blocks/re-turret.png) | Region blok Items Turret yang dibuat `re-turret.js`. `Release.ps1` memasukkannya ke profil developer bersama file blok terkait. |

## Rilis dan dokumentasi

| File | Fungsi atau simbol utama | Relasi langsung |
| --- | --- | --- |
| [Release.ps1](../Release.ps1) | `Get-ReleaseProfiles` membentuk profil paket, `Assert-ReleaseZip` memeriksa isi, dan `-Publish` menerbitkan rilis stabil serta mendorong distribusi. | Membaca `src/mod.hjson` dan isi `src/`, menghasilkan ZIP di `dist/`, dan memakai `Sync-Distribution.ps1 -PrepareRelease` untuk menyiapkan commit publik. |
| [Sync-Distribution.ps1](../Sync-Distribution.ps1) | Menyusun tree Git dari paket publik untuk branch `distribution`. `-PrepareRelease` mengembalikan commit paket untuk rilis. | Memanggil `Release.ps1 -VerifyPublic`, lalu membaca ZIP publik. Hasilnya dipakai oleh `Release.ps1 -Publish` atau oleh pemanggilan manual `-Push`. |
| [.gitignore](../.gitignore) | Daftar file dan folder lokal yang diabaikan Git. | Mencakup `AGENTS.md`, hasil build, arsip, sprite yang dapat diedit, serta konsep. Filter isi ZIP didefinisikan di `Release.ps1`. |
| [README.md](../README.md) | Titik masuk instalasi dan dokumentasi. | Menautkan roadmap, referensi algoritma, indeks file, indeks alur, dan panduan rilis. |
| [ROADMAP.md](ROADMAP.md) | Tahapan, backlog, balancing, pengujian, dan perintah rilis. | Menautkan alur teknis dan referensi metode untuk menelusuri keputusan. |
| [algorithm-references.md](algorithm-references.md) | Katalog pendekatan Adaptive AI, titik implementasi, dan trade-off. | Menautkan modul yang memakainya, engine referensi, serta backlog. |
| [file-index.md](file-index.md) | Daftar file, fungsi utama, dan relasi langsung. | Terhubung dari `README.md` dan indeks alur. |
| [code-flows/index.md](code-flows/index.md) | Pemilih peta berdasarkan pekerjaan. | Menautkan ketiga alur berikut serta indeks file. |
| [code-flows/adaptive-targeting.md](code-flows/adaptive-targeting.md) | Jejak konfigurasi, pengamatan, pilihan target, dan state multiplayer. | Menautkan `re-turret.js`, dua modul Adaptive AI, dan backlog. |
| [code-flows/projectiles.md](code-flows/projectiles.md) | Jejak registrasi turret, keadaan suplai, dan efek proyektil. | Menautkan entry point turret dan pustaka amunisi, efek, serta api. |
| [code-flows/release-distribution.md](code-flows/release-distribution.md) | Jejak pembuatan ZIP, tag, aset GitHub, dan branch katalog. | Menautkan kedua skrip PowerShell dan perintah rilis di roadmap. |
