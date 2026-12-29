# Ralli · Lokdrift Studio

Brauzerda (telefon va kompyuterda) o'ynaladigan 3D onlayn ralli. Three.js r188, qurish (build) bosqichi yo'q: papkani GitHub Pages'ga qo'ysang bo'ldi.

## 1. GitHub Pages'ga joylash

1. Repozitoriy **public** bo'lsin, fayllar `main` branchida tursin.
2. Repozitoriyda **Settings → Pages**.
3. **Source: Deploy from a branch**, **Branch: main**, papka **/ (root)** → **Save**.
4. 1-2 daqiqadan keyin o'yin `https://behruzjon1554.github.io/RALI/` manzilida ochiladi.

Telefonda ilova kabi ochish: Chrome → ⋮ → **Asosiy ekranga qo'shish**. Shunda o'yin har safar darhol to'liq ekranda ochiladi. iPhone'da Safari → Ulashish → **Add to Home Screen** (iPhone brauzeri oddiy sahifaga to'liq ekranni bermaydi).

## 2. Onlayn rejim

**Sozlamasiz (hozir yoqilgan):** telefonlar WebRTC orqali bir-biriga to'g'ridan-to'g'ri ulanadi (`src/peer.js`). Ularni PeerJS'ning bepul ommaviy serveri tanishtiradi. O'yinchilar bir-birining IP manzilini texnik jihatdan ko'rishi mumkin, shuning uchun kodni faqat tanishlarga ber. Dunyo natijalari jadvali bu usulda yo'q.

**Firebase (ixtiyoriy, bepul Spark tarif):** `src/firebase-config.js` to'ldirilsa, o'yin o'zi Firebase'ga o'tadi:

1. <https://console.firebase.google.com> → **Add project**.
2. **Build → Realtime Database → Create Database** (Yevropa serveri O'zbekistonga yaqinroq) → *locked mode*.
3. **Build → Authentication → Get started → Anonymous → Enable**. Foydalanuvchi hech narsa kiritmaydi, bu faqat himoya qoidalari uchun.
4. **Project settings → Your apps → Web (`</>`)** → chiqqan qiymatlarni `src/firebase-config.js` ga yoz.
5. **Realtime Database → Rules** → `database.rules.json` matnini qo'y → **Publish**.
6. **Authentication → Settings → Authorized domains** → `behruzjon1554.github.io` ni qo'sh.

`firebaseConfig` qiymatlari maxfiy emas, himoyani qoidalar beradi: har kim faqat o'z o'rnini, pozitsiyasini va natijasini yoza oladi, xonaga 4 kishidan ortiq kira olmaydi.

Trafik: bir poygada (4 kishi, ~5 daqiqa) taxminan 6 MB. Bepul tarifdagi 10 GB/oy bilan oyiga ~1600 ta to'liq poyga.

**Ovozli chat** WebRTC orqali to'g'ridan-to'g'ri o'yinchilar orasida ketadi. Ba'zi mobil operatorlar buni to'sadi; shunda `iceServers` ga TURN server qo'shish kerak bo'ladi.

## 3. Boshqaruv

| | Telefon | Kompyuter |
|---|---|---|
| Burilish | strelkalar / qiyshaytirish / ekrandagi rul (Sozlamalar) | ← → yoki A D |
| Gaz, tormoz | GAZ, TORMOZ | ↑ ↓ yoki W S |
| Qo'l tormozi | QO'L TORMOZ | Space |
| Kamera (kokpit, kapot, orqa) | kamera tugmasi | C |
| Yo'lga qaytarish | ↺ | R |

**Drift:** burilishda QO'L TORMOZ ni qisqa bosib, gazni qo'yib yubormang, strelkani ushlab turing. Strelka qo'yilsa mashina o'zi to'g'rilanadi.

Trassalar: o'rmon yo'li (5,7 km), tog' yo'li (4,8 km), yomg'irli yo'l (3,5 km, ho'l loy, sirpanchiqroq).

Ko'rinishni burish: ekranni surish. Gamepad ham ishlaydi.

## 4. Missiya, titul, reyting

- `src/progress.js`: missiyalar ro'yxati, titullar (vinil rasmi ham shu yerda chiziladi), reyting.
- Har missiya bitta titul ochadi. Tanlangan titul mashinaning orqasi va yonlariga vinil bo'lib yopishadi, onlaynda boshqalar ham ko'radi.
- "Eng tez o'yinchi" tituli faqat istalgan trassa reytingida birinchi turgan odamda ishlaydi (kamida 2 kishi bo'lsa).
- Reyting Firebase'siz telefonda saqlanadi va onlayn xonada do'stlar bilan almashiladi. Firebase ulansa, butun dunyo bo'yicha bo'ladi.

### Cho'l trassasi va ralli yuk mashinasi

- **Cho'l yo'li** (6,7 km; uzun to'g'rilar, yumshoq to'lqinli yo'l, cho'lda dvigatel kuchi +35%, katta mashinalarga qumda qo'shimcha kuch: 180-200 km/soat): keng yo'l, shamol yasagan qum tepalar, sakrashlar, kuchli to'q sariq chang.
- **Ralli yuk mashinasi** (Garaj → Transport): og'ir, uzun osmali, katta g'ildirakli. Qumda kam botadi, shuning uchun cho'lda ancha tez (~180 km/soat), lekin burilishda mashinadan og'irroq. Kabina ichida o'sha haydovchi, shturman va planshet, baland o'rindiq. Onlaynda do'stlar ham ko'radi.
- **Trophy truck** (Baja uslubidagi cho'l pikapi): yengil, chaqqon, juda uzun osmali, kuzovida yotiq zaxira g'ildirak. Cho'lda eng tez (~190 km/soat), oddiy yo'llarda ham kuchli. Model `tools/blender/trophy.py`, bo'yoq `tools/blender/trophy_livery.py`.
- Yuk mashinasi va cho'l fayllari faqat kerak bo'lganda yuklanadi, boshqa trassalar sekinlashmaydi.
- Model `tools/blender/truck.py` (salon `car.glb` dan olinadi), bo'yoq `tools/blender/truck_livery.py`, qum teksturalari `tools/desert_tex.py` (Poly Haven: gravelly_sand, dense_sand, CC0). Haqiqiy brend yoki logotip yo'q.

### Yangi versiya chiqarish

Har o'zgarishda `version.json` dagi `v` va `index.html` dagi `V` ni bir xil yangi qiymatga almashtir: o'yinchilarda sahifa o'zi yangilanadi.

### Profil, akkaunt, suratlar, intro

- **Suratlar** (`src/photos.js`): poyga paytida faqat lahza eslab qolinadi, marradan keyin kino burchakdan chiziladi. Telefonda (IndexedDB) oxirgi 48 tasi turadi. Sozlash: `SHOT`.
- **Akkaunt** (`src/account.js`): Firebase orqali Google, Apple, pochta, telefon. Kalitlar va yoqilgan usullar: `src/firebase-config.js`. Yutuqlar `users/<uid>/save` da, faqat egasi o'qiydi (`database.rules.json`). Kalit yo'q bo'lsa kirish tugmalari ko'rinmaydi.
- **Studiya introsi**: `index.html` dagi `#intro`, 3 soniya, teginilsa o'tkazib yuboriladi.

### Avariya va shikast (`src/crash.js`, `src/damage.js`, `src/crashsound.js`)

Avariya faqat mashina mashinaga 100 km/soatdan tez urilganda bo'ladi (`CRASH.minStriker`); daraxt, tosh, tepalik va yo'ldan chiqish faqat tirnaydi. Yaqinlashish tezligi darajani belgilaydi: 8-40 km/soat yengil (tirnalish), 40-75 o'rta (cho'kish, darz, qism uzilishi), 75+ kuchli.

- **Ag'darilish:** cannon-es (`vendor/cannon/`, MIT) qattiq jismi. Yondan urilish - uchib yumalash, 75+ oldidan/orqadan - moment bilan ag'darilish, orqa burchakdan - aylanib ketish. Sozlash: `CRASH`.
- **Shikast:** vertex deformatsiya, bamper, kapot, eshiklar uziladi va alohida jism bo'lib dumalaydi (11-14 s dan keyin yo'qoladi), oynalar sinadi. Quvvat va rul pasayadi, 105+ da dvigatel o'chadi. Sozlash: `DMG`.
- **Tuzatish:** ↺ tugmasi yoki R. Kuchli avariyada avtomatik ~2 s sekin takror; "Qayta ko'rish" 3 burchakdan (onlaynda yo'q).
- **Ovoz:** faqat fayllar, `sounds/crash/README.md` dagi nomlar bilan. Bitta zarbaga bitta ovoz (0.4 s), ko'pi bilan 10 ta qatlam.

### Muxlislar (`src/fans.js`)

Hamma trassa va cho'l uchun bitta tizim: yo'l chetidan 4-8 m da guruhlar, burilishlarda telefon bilan oluvchilar, ismli bannerlar, yo'lga chiqadigan odam, urilganda ragdoll.

- **O'yinchi uchun:** Sozlama → Tomoshabinlar: Ko'p / O'rtacha / Kam / O'chiq.
- **Kodda:** `src/fans.js` boshidagi `FAN` obyekti: zichlik, ko'rinish masofasi, yo'ldan masofa, yo'lga chiqish oralig'i, muxlis ochkolari. Kiyim ranglari: `LOOK`. Joylar: `spots()` (cho'lda `desert/life.js` → `fanSpots()`).
- **Ovoz:** olomon shovqini va chapak (`src/audio.js`: `crowdAt`, `claps`).

### Cho'l marafoni (`desert/`)

Alohida rejim, faqat menyudan kirilganda yuklanadi. `stage.js`: relyef, marshrut va qum fizikasi; `worker.js`: yer bo'laklari alohida oqimda; `world.js`: ko'rinish; `game.js`: qoidalar va HUD; `text.js`: uch tildagi matnlar.

- **Tayyor (1-qadam):** baland qumtepalar bosqichi (14,4 km), o'yinchining o'z mashinasi, xarita va start-marra chizig'i, sariq ustunli nuqtalar, qumga botish va qazib chiqish (tugma yoki E), mashinani tiklash.
- **Jonli yo'l (`life.js`):** dyunalar → qizil kanyon → qum bo'roni → quyosh botishi; 5 raqib yo'l bo'ylab taqsimlangan, muxlislar, vertolyot va uning jonli kamerasi (ekran tepasidagi oyna).
- **Keyin:** shikast, zaxira g'ildirak; marafon, lager, podium; onlayn, takrorlash va dron kamerasi.

### Realistik mashinalar, qorli trassa, tez yurishda boshqaruv

- **13 ta mashina** egri yuzali kuzov bilan: `tools/fleet/shapes.py` (shakl), `details.py` (fara, panjara, choklar), `build.py` (Blender), yuk mashinasi `tools/blender/truck.py`. Suratlar: `docs/cars/`.
- **`cars.json`**: nomi, modeli, tezligi, rangi, narxi. O'z GLB faylingni qo'shish: `models/README.md`. Litsenziyalar: `CREDITS.md`.
- **Qorli yo'l** (3,6 km): bosilgan qor, qor uyumlari, qor bosgan archazor, tashlandiq beton bino, qor yog'ishi; mashinaga poyga davomida qor yopishadi.
- **G'ildirak izlari** hamma trassada, qor va qumda chuqurroq.
- **Motor ovozlari** (`src/engine.js`): 13 ta mashinaga 13 xil motor, yozuvsiz, yonish tartibidan hisoblanadi.
- **Boshqaruv 230-250 km/soat uchun**: yon kuch tezlik bilan oshadi, o'yinchida yordamchi yo'q: mashina yo'lda ushlab turilmaydi va o'zi sekinlashmaydi (faqat raqiblarda, `ai.js`). Tormoz, burilish kuchi, rul javobi, ushlash va qattiq burilganda sekinlashish: `src/physics.js` dagi `HANDLING`.
- **Garaj**: mashinani sotib olishdan oldin bosib ko'rish mumkin; lobbida ham mashina almashtiriladi.
- **Rekordlar mavsumi**: `src/settings.js` dagi `SEASON` sonini oshirsang, hamma qurilmada rekordlar 0 dan boshlanadi. Firebase ishlatilsa, `database.rules.json` ni qayta joyla (`scores2`).
- Telefonda grafika avtomatik **O'rta**, kuchsiz telefonlarda **Past**.

### Garaj: 13 ta transport, jonli amortizatorlar, yo'lsiz hudud

- **Transportlar:** ralli mashinasi, trophy truck, ralli yuk mashinasi (bepul) va 10 ta yangi: WRC xetchbek, klassik sedan, Group B kupe, rallikross, Dakar prototip, Dakar bagi, SSV (ochiq), klassik 4x4, ralli universal, klassik mini (tangaga). Har birining o'z shakli, g'ildiragi, og'irligi, tezligi, qumda yurishi bor; garajda 3 ta ko'rsatkich (tezlik, boshqaruv, qum).
- Yangi transportlar `tools/fleet/` dan yasaladi: `fleet_cfg.py` (barcha sozlamalar), `fleet.py` (Blender), `fleet_livery.py` (bo'yoq), `gen_js.py` (`src/fleet.js`).
- **Amortizatorlar:** richag, amortizator va prujinalar har kadrda g'ildirak bilan qisiladi/cho'ziladi (Past grafikada ham, 2 ta instanced chizish). Uchishda g'ildirak pastga osiladi.
- **Yo'lsiz hudud** trassasi: tekislanmagan notekis yer, ketma-ket do'ngliklar, toshlar, 3 ta suv kechuvi (suvda sekinlashadi, sachraydi), yo'ldan 50 m gacha erkin chiqish.

### Kunlik bonus, kunlik missiyalar, garaj

- **Kunlik bonus:** har kuni birinchi kirishda 7 kunlik zanjirdan sovg'a: 50, 75, 100 (x2 tanga kuni), 150, 200 (yangi rang), 300, 500 (x2 va "Sodiq haydovchi" vinili). Bir kun o'tkazib yuborilsa, zanjir 1-kundan boshlanadi.
- **Kunlik missiyalar:** har kuni sana bo'yicha 3 ta yangi vazifa chiqadi (drift, sakrash, tezlik, marra, g'alaba, toza haydash, aniq trassa). Har biri tanga beradi, uchalasi bajarilsa yana +150. 15 ta kunlik missiya "Har kunlik qahramon" titulini ochadi.
- **Tanga** marra (20), g'alaba (+30), rekord (+25) va toza haydash (+15) uchun ham beriladi. x2 kuni ikki baravar.
- **Garaj:** 11 ta rang (oq marvarid, qora, kumush, pushti maxsus) va do'kondagi vinil titullar (Olov, Yo'lbars, Yo'l shohi). Tanlangan rang onlayn poygada do'stlarga ham ko'rinadi.
- Hammasi telefonda (localStorage) saqlanadi; sana telefon soatidan olinadi.

## 4.1. Grafika rejimlari

| | Past | O'rta | Kuchli |
|---|---|---|---|
| Aniqlik (qisqa tomon) | 600-1080, telefon kuchiga qarab | 1080 gacha | telefon 1080, kompyuter 1440 gacha |
| Soya | mashina soyasi jonli, daraxtlarniki bake | 2 kaskad | 2 kaskad, kattaroq |
| Yo'l chuqurchalari (parallax), ko'lmak | yo'q | bor | aniqroq |
| Bloom, god rays, motion blur | yo'q | bor | aniqroq |
| SSAO, issiq havo | yo'q | yo'q | bor |
| Jonli orqa ko'zgu | yo'q | yo'q | kompyuterda |

FPS tushsa o'yin avval o't/daraxt masofasini, keyin aniqlikni kamaytiradi. FPS ko'rsatkichi: Sozlamalar.

## 5. Fayllar

- `src/track.js` trassalar (segmentlar ro'yxati: `S` to'g'ri, `L`/`R` burilish), `src/physics.js` fizika, `src/ai.js` raqiblar
- `src/world.js` dunyo, `src/materials.js` shaderlar, `src/post.js` post-effektlar
- `src/net.js` Firebase, `src/voice.js` ovozli chat, `src/firebase-config.js` **sozlama**
- `tools/` modellar va teksturalarni qayta yasash (Blender/bpy, KTX2, meshopt), effektlarni solishtirish

## 6. Manbalar va litsenziyalar

**Poly Haven, CC0** (<https://polyhaven.com/license>): `grass_path_3`, `forest_ground_04`, `forest_leaves_02`, `leafy_grass`, `rock_face_03`, `bark_brown_02`, `pine_bark` teksturalari; `kloofendal_48d_partly_cloudy_puresky` HDRI osmon.

Mashina, salon, ekipaj, daraxt va o'simlik modellari, stikerlar: Lokdrift Studio uchun `tools/` skriptlari bilan yasalgan. Haqiqiy brend logotipi, nomi yoki davlat raqami ishlatilmagan.

three.js (MIT), PeerJS (MIT), Firebase JS SDK (Apache-2.0), Basis Universal (Apache-2.0), meshoptimizer (MIT), Rubik shrifti (SIL OFL 1.1).

## Ilova (PWA)

Ilova o'rnatilganda `src/offline.js` butun o'yinni telefonga yuklaydi, `sw.js` internet yo'qligida shu nusxadan ochadi. Har chiqarishda `version.json` va `index.html` dagi versiyadan keyin `node tools/files.mjs` ishga tushirilishi shart (`files.json` yangilanadi).
