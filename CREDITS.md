# Mualliflar va litsenziyalar

## Mashina modellari
O'yindagi 13 ta mashina **Lokdrift Studio** uchun noldan yasalgan (Blender, `tools/blender/`, `tools/fleet/`) va GLB (meshopt) qilib eksport qilingan. Boshqa odamning modeli yo'q, haqiqiy brend nomi va logotipi yo'q. Nisbatlar shu toifadagi haqiqiy ralli mashinalarining ochiq o'lchamlaridan olingan.

| Fayl | Nomi | Uslubi |
|---|---|---|
| car.glb | Lokdrift R1 | ralli xetchbek |
| trophy.glb | Lokdrift Baja | trophy truck |
| truck.glb | Lokdrift Titan | ralli-reyd yuk mashinasi |
| wrc.glb | Lokdrift WR1 | WRC xetchbek |
| sedan.glb | Lokdrift Classic | klassik ralli sedan |
| coupe.glb | Lokdrift B87 | Group B kupe |
| rallycross.glb | Lokdrift RX | rallikross |
| raid.glb | Lokdrift Raid | Dakar pikapi |
| buggy.glb | Lokdrift Dune | Dakar bagi |
| ssv.glb | Lokdrift SSV | ochiq SSV |
| jeep.glb | Lokdrift Trail | klassik 4x4 |
| estate.glb | Lokdrift Touring | ralli universal |
| mini.glb | Lokdrift Micro | kichik klassik |

Bo'yoqdagi homiylar (TEZKOR, CHAQMOQ MOY, ZARBA SHINA, QUMBO) o'ylab topilgan.

## Teksturalar va osmon: Poly Haven, CC0 1.0 (https://polyhaven.com/license)
- Osmon: kloofendal_48d_partly_cloudy_puresky
- Yer: grass_path_3, forest_ground_04, forest_leaves_02, leafy_grass, rock_face_03
- Po'stloq: bark_brown_02, pine_bark
- Cho'l: gravelly_sand, dense_sand
- Qor: snow_02, snow_floor

## Kutubxonalar
three.js r188 (MIT), DRACO dekoderi (Apache-2.0), Basis Universal (Apache-2.0), meshoptimizer (MIT), PeerJS (MIT), Firebase JS SDK (Apache-2.0), Rubik shrifti (OFL 1.1).

## Tashqi model qo'shsang
`models/` ga GLB qo'yib `cars.json` ga yozganda, CC-BY modelning muallifini shu faylga va `cars.json` dagi `author` maydoniga ham yoz: o'yin uni garajda ko'rsatadi.

- `sounds/crash/*.mp3`: edited and layered from real recordings:
  - [Oculus Audio Pack](https://github.com/facebookincubator/Meta-open-sound), © 2015 Oculus VR, LLC, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (metal, glass, car door and trunk, scrape; changes were made).
  - "100 CC0 SFX" and "100 CC0 wood metal SFX" and Kenney packs via [free-sfx-library](https://github.com/Robj1925/free-sfx-library), CC0.
  - [Superpowers asset packs](https://github.com/sparklinlabs/superpowers-asset-packs), CC0.
- `vendor/cannon/`: [cannon-es](https://github.com/pmndrs/cannon-es) 0.20.0, MIT.
