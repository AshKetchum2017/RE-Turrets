# Alur Adaptive AI pada Items Turret

Alur ini berlaku untuk `RE: Items Turret` di paket developer. Untuk parameter, alasan pemilihan metode, dan backlog, lihat [referensi algoritma](../algorithm-references.md) dan [roadmap](../ROADMAP.md#backlog-adaptive-ai).

## Pemuatan dan konfigurasi

1. `scripts/main.js` memuat `re-turret.js` jika file blok uji tersedia di paket. Skrip membuat `ItemTurret`, mendaftarkan amunisi, dan menyiapkan `buildType` untuk state per blok. [`main.js`](../../src/scripts/main.js), [`re-turret.js`](../../src/scripts/blocks/turrets/re-turret.js)
2. Tombol **Default** dan **Adaptive** di `buildConfiguration` mengirim nilai Boolean ke `configured`. Mode Adaptive membuat controller baru pada permainan lokal atau server. Mode Default melepas controller. `configured` memublikasikan mode dan pilihan target bawaan melalui modul sinkronisasi. [`re-turret.js`](../../src/scripts/blocks/turrets/re-turret.js)

## Pengamatan dan pemilihan target

1. `updateTile` menjalankan pembaruan bawaan, lalu mengambil sampel ketika mode Adaptive aktif, jadwalnya tiba, dan turret berada dalam kontrol otomatis. Perubahan tim membuat controller baru. `observeNearby` menguji radius, tim, status hidup, fog, kompatibilitas amunisi, dan filter unit. Sampel yang lolos membawa ID unit, ID tipe, referensi target, kuadrat jarak, dan status di dalam radius dekat. [`re-turret.js`](../../src/scripts/blocks/turrets/re-turret.js)
2. `AdaptiveController.observe` meneruskan sampel ke `MemoryProvider.observe` dan menyimpan daftar kandidat terbaru. `MemoryProvider` membandingkan sampel berurutan dengan jeda maksimal dua interval profil. Posisi di luar radius disimpan untuk satu sampel. Bukti terobosan disimpan sebagai timestamp per tipe, dengan kapasitas dan masa berlaku dari `BehaviorProfile`. [`re-adaptive-targeting.js`](../../src/scripts/libs/re-adaptive-targeting.js)
3. Saat engine memanggil `findTarget`, `super$findTarget` menetapkan target bawaan. Di jalur adaptif, `chooseTarget` mencari kandidat dengan bukti cukup yang mengalahkan skor target bawaan. `ActionRegistry.preferTarget` memanggil ulang pemeriksaan kelayakan terkini. Kandidat adaptif yang sama skornya dibandingkan berdasarkan jarak pada sampel. Jika tak ada kandidat yang memenuhi syarat, `keepBaseline` mengembalikan pilihan engine. Reload, amunisi, dan pembidikan tetap melalui jalur turret. [`re-turret.js`](../../src/scripts/blocks/turrets/re-turret.js), [`re-adaptive-targeting.js`](../../src/scripts/libs/re-adaptive-targeting.js), [Mindustry 160.8 `Turret.java`](https://github.com/Anuken/Mindustry/blob/v160.8/core/src/mindustry/world/blocks/defense/turrets/Turret.java)

## State dan multiplayer

| State | Pemilik dan siklus hidup |
| --- | --- |
| Controller, kandidat, dan memori | Closure `buildType` per turret. Host atau server mengisinya. Mode Default melepas controller. Saat Adaptive diaktifkan kembali atau tim berganti, memori dimulai kosong. |
| Mode aktif dan target hasil adaptasi | `active` di `re-adaptive-target-sync.js` memakai posisi tile, identitas blok, dan tim. `onRemoved` melepas entri. `WorldLoadBeginEvent` dan `ResetEvent` membersihkan state sinkronisasi. |
| Perubahan yang dikirim | `pending` menampung perubahan terbaru per posisi. Server mengirim paket andal dalam batch sampai 128 entri pada pembaruan berikutnya. Saat pemain bergabung, `PlayerJoin` mengirim state aktif yang sudah ada. |

Paket `re-turrets-adaptive-target` membawa posisi tile, tim, ID unit pilihan, dan status mode. Penanda `-1` memakai prioritas bawaan. Klien memeriksa blok dan tim penerima, mencari unit berdasarkan ID, dan memvalidasi kelayakannya kembali sebelum menimpa target. Jika unit belum tersedia atau gugur dari filter, klien memakai target bawaan. Sinkronisasi ini membagikan keputusan server kepada klien. Pengalaman tetap dimiliki turret yang membuat pengamatan. [`re-adaptive-target-sync.js`](../../src/scripts/libs/re-adaptive-target-sync.js), [`re-turret.js`](../../src/scripts/blocks/turrets/re-turret.js)

Mode dan memori hidup di runtime. Setelah map dimuat ulang, turret mulai dari Default dan mengumpulkan pengalaman baru setelah Adaptive dipilih. Saat menguji perubahan alur, bandingkan pilihan Default dan Adaptive, pergantian kembali ke Default, serta hasil server dan klien yang bergabung belakangan. [Validasi yang sudah tercatat](../ROADMAP.md#validasi-desktop-android-dan-multiplayer).
