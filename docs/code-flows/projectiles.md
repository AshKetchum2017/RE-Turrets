# Alur amunisi dan proyektil

## Registrasi konten

`scripts/main.js` memuat keempat turret khusus. Paket developer juga memuat RE: Items Turret. Skrip membuat blok dengan ID yang sesuai dengan file HJSON. HJSON mengisi stat deklaratif dan skrip mengatur perilaku serta perakitan visual. [`main.js`](../../src/scripts/main.js), [HJSON blok](../../src/content/blocks)

| Turret | Titik masuk dan registrasi |
| --- | --- |
| Inductor Serpulo dan Erekir | Skrip tiap varian memanggil `configure` pada modul Inductor bersama untuk mendaftarkan Silicon, konsumsi daya, posisi laras, recoil, dan lapisan gambar. [Serpulo](../../src/scripts/blocks/turrets/inductor-serpulo.js), [Erekir](../../src/scripts/blocks/turrets/inductor-erekir.js), [Modul Inductor](../../src/scripts/libs/re-inductor.js) |
| Vise | `registerAmmo` mendaftarkan Plastanium. Build memasang pembidik yang memperhitungkan kecepatan proyektil saat mode oli aktif dan menggambar efek sesuai suplai. [`vise.js`](../../src/scripts/blocks/turrets/vise.js) |
| Cinder | `registerAmmo` mendaftarkan Blast Compound. `range` memakai `blastRange` saat oli cukup, dan gambar memakai state suplai serta recoil. [`cinder.js`](../../src/scripts/blocks/turrets/cinder.js) |
| RE: Items Turret | `registerAllAmmo` memasang kumpulan amunisi untuk pengujian. Pemilihan target adaptif punya alur sendiri. [`re-turret.js`](../../src/scripts/blocks/turrets/re-turret.js), [Alur Adaptive AI](adaptive-targeting.md) |

## Saat proyektil dibuat dan mengenai target

1. `registerAmmo` memanggil `makeBullet` untuk merakit `BasicBulletType` dari data amunisi, konfigurasi perilaku, dan parameter laras. `prepareBehaviours` memetakan jenis perilaku ke handler. Jenis perilaku atau gaya gambar yang tidak terdaftar memicu error saat tipe proyektil dibuat. [`re-turret-ammo.js`](../../src/scripts/libs/re-turret-ammo.js)
2. `init` pada proyektil aktual memanggil `prepareShot` ketika amunisi memakai suplai. Fungsi ini membaca daya, mengonsumsi oli bila tersedia, lalu menyimpan mode tembakan pada `bullet.data.reTurret`. Umur atau kecepatan proyektil disesuaikan dari mode tersebut. Perubahan suplai sesudah peluru keluar berlaku pada tembakan berikutnya. [`re-turret-ammo.js`](../../src/scripts/libs/re-turret-ammo.js)
3. `hitEntity`, `hitTile`, dan `despawned` meneruskan kejadian ke `runBehaviours`. Handler memeriksa mode, status peluru terserap, dan state pemecahan proyektil sesuai mekanismenya. `draw` memakai handler visual terpisah dari penanganan kejadian. [`re-turret-ammo.js`](../../src/scripts/libs/re-turret-ammo.js)

## Efek dan kepemilikan state

- Silicon memakai helper efek untuk rantai listrik dan penanganan daya. Pengisian baterai yang terjadi di server dikirim ke klien lewat perubahan yang digabung per pembaruan. [`re-projectile-effects.js`](../../src/scripts/libs/re-projectile-effects.js)
- Plastanium memakai handler amunisi untuk cone fragmen dan helper proyektil untuk pantulan. Penyesuaian bidik dengan oli lewat `aimOilPlastanium` memakai kecepatan tembak dari mode oli. [`re-turret-ammo.js`](../../src/scripts/libs/re-turret-ammo.js), [`re-projectile-effects.js`](../../src/scripts/libs/re-projectile-effects.js)
- Blast Compound meneruskan dampak fragmen, jejak api, dan unit terbakar ke `re-blast-fire.js`. Modul api menyimpan tile yang menyala dan status bakar unit selama runtime. Server menerapkan damage berkala dan mengirim posisi api untuk tampilan klien. State tersebut dibersihkan saat map berganti atau game direset. [`re-blast-fire.js`](../../src/scripts/libs/re-blast-fire.js)

Saat menyentuh alur ini, periksa kondisi suplai yang terkait, dampak pada unit dan bangunan, serta hit dan penggunaan amunisi pada server dan klien jika efek memengaruhi hasil permainan. [Roadmap pengujian](../ROADMAP.md).
