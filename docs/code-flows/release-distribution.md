# Alur build dan distribusi

## Build dari source lokal

1. `Release.ps1` membaca ID dan versi di `src/mod.hjson`. Akar setiap paket adalah isi `src/`. `Get-ReleaseProfiles` membedakan ZIP developer dan publik. Items Turret beserta kedua modul Adaptive AI masuk daftar khusus developer. `Assert-ReleaseZip` membandingkan daftar entri dan hash setiap file. Bila versi yang sama sudah memiliki ZIP dengan isi berbeda, skrip meminta versi baru. [`Release.ps1`](../../Release.ps1), [`mod.hjson`](../../src/mod.hjson)
2. Mode `-VerifyPublic` memeriksa ZIP publik yang sudah ada. Mode ini dipakai oleh `Sync-Distribution.ps1` sebelum paket dibuka. `-PrepareRelease` mengambil tip remote `distribution`, menyusun tree dari isi ZIP mentah lewat indeks Git terpisah, lalu menyiapkan commit dengan parent dari branch publik tersebut. Checkout pengembangan tetap menjadi tempat kerja source. [`Sync-Distribution.ps1`](../../Sync-Distribution.ps1)

## Publikasi dan Mod Katalog

1. Pada `-Publish`, tag baru menunjuk commit paket publik. Tag yang sudah ada diperiksa terhadap isi paket. Untuk tag lama seperti `v0.1.8`, pemeriksaan masih mengenali layout `src/`. `Assert-GitHubAsset` memeriksa nama, ukuran, dan SHA-256 aset ZIP publik. ZIP developer disimpan di `dist/` lokal. [`Release.ps1`](../../Release.ps1)
2. Setelah rilis stabil dan asetnya terverifikasi, skrip mendorong commit paket ke `origin/distribution`. Branch default ini menyediakan `mod.hjson` di root untuk impor dan pemasangan ulang dari Mod Katalog. Draft dan prarilis menyiapkan aset serta tag. Push `main` dilakukan manual. [Panduan rilis](../ROADMAP.md#impor-langsung-dari-github)
3. Jika publikasi aset sudah selesai dan push `distribution` gagal, periksa penyebabnya lalu ulangi `-Publish` pada versi yang sama selama paketnya cocok. Skrip memakai rilis dan aset yang sudah terverifikasi serta menyiapkan ulang paket berdasarkan tip branch katalog. Skrip menahan pembaruan yang akan menurunkan versi katalog. [`Release.ps1`](../../Release.ps1)
