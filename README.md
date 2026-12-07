# TalkSeven T7 — Universal Frontend

## Quruluş
- `index.html` — animasiyalı landing page
- `login.html`, `register.html` — giriş və qeydiyyat
- `verify.html` — hazırkı Worker-də email verification olmadığı üçün məlumat səhifəsi
- `app.html` — responsive tətbiq paneli
- `css/main.css` — bütün səhifələrin dizaynı
- `js/config.js` — API bağlantısı və Bearer token
- `js/auth.js` — qeydiyyat/giriş
- `js/app.js` — profil, axtarış, şəxsi söhbətlər, mesajlar, WebSocket, statuslar

## Backend
Frontend mövcud Worker ünvanına qoşulub:
`https://talkseven-api.elnurimanov366.workers.dev`

İstifadə olunan mövcud endpoint-lər:
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`
- `GET /users/search`
- `GET /chats`, `POST /chats/direct`
- `GET/POST /chats/:id/messages`
- `GET/POST /statuses`
- `POST /presence`
- WebSocket `GET /chats/:id/connect`

Worker-də hazırda dostluq sorğusu, qrup/kanal yaratma, Game Hub, video/audio zəng və email təsdiqi endpoint-ləri yoxdur. Buna görə bu versiya həmin funksiyaları işləyirmiş kimi göstərmir. Game Hub və İcmalar “Hazırlanır” kimi işarələnib.

## Qeydlər
- API Bearer token-i `sessionStorage`-da saxlanılır.
- Mesaj mətnləri Worker siyasətinə uyğun 28 gün, media 5 gün saxlanılır.
- Status mətnləri Worker-də 12 saatlıq müddətlə yaradılır (Worker POST endpoint-ində image status 24 saat, digər statuslar 12 saat).
- GitHub Pages və ya başqa statik hostda kök qovluqdan yayımlamaq üçün hazırdır.
- Worker CORS hazırda `*` icazəsi verir; production mərhələsində domenlə məhdudlaşdırılması tövsiyə olunur.
