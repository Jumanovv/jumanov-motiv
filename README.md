# Jumanov Motiv

Shaxsiy motivatsion veb-sayt — HTML, CSS va JavaScript (frameworksiz).

- **Sayt:** https://jumanovv.github.io/jumanov-motiv/
- **Admin panel:** https://jumanovv.github.io/jumanov-motiv/admin

## Tuzilishi
| Fayl | Vazifasi |
|---|---|
| `index.html`, `style.css`, `script.js` | Saytning o'zi |
| `data.js` | Barcha ma'lumotlar (ism, playlist, gaplar, kartochkalar, havolalar) |
| `admin.html`, `admin.js` | Admin panel — `data.js` ni GitHub orqali yangilaydi |
| `icons.js` | Kartochka ikonkalari |
| `music/` | MP3 fayllar |
| `serve.py` | Kompyuterda ko'rish uchun server: `python serve.py` → http://127.0.0.1:5500 |

## Admin paneldan saytni yangilash
1. `/admin` ni oching → **Sozlamalar** → GitHub token kiriting (bir marta).
2. Istalgan narsani o'zgartiring → **🚀 Saytga chiqarish**.
3. 1–2 daqiqadan so'ng o'zgarish saytda hamma uchun ko'rinadi.

## Admin panelga kirish
Admin panel login va parol so'raydi. Repozitoriyda parolning o'zi yo'q — `admin.js` da faqat uning tuzli PBKDF2-SHA256 xeshi saqlanadi.
5 marta noto'g'ri kiritilsa, forma 30 soniyaga bloklanadi. Tab yopilganda paneldan chiqiladi.

> Bu brauzer tomonidagi himoya ("eshik"). Saytni haqiqatan o'zgartirishni GitHub token himoya qiladi — u faqat egasining brauzerida saqlanadi.
