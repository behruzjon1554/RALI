# O'z mashinangni qo'shish
1. GLB faylni shu papkaga qo'y, masalan `models/mening.glb` (5 MB dan kichik, Draco yoki meshopt bo'lsa ham bo'ladi).
2. `cars.json` ga qator qo'sh: `{"id":"mening","name":"Mening mashinam","base":"wrc","file":"models/mening.glb","speed":240,"color":"#0b4fc4","author":"Muallif (CC-BY 4.0)"}`
   - `base`: fizikasi va kabinasi olinadigan mashina (wrc, sedan, truck, ...).
   - Mashina teskari qarab tursa `"turn":180`.
   - Mavjud mashinani almashtirish uchun o'sha `id` ning `file` ini to'ldir.
3. G'ildiraklar aylanishi uchun modelda ularning nomida `wheel` bo'lsin (Wheel_FL, Wheel_FR, ...).
