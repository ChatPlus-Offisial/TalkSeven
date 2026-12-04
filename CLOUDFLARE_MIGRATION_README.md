# TalkSeven — Cloudflare migration package

Bu ZIP orijinal UI-ni saxlayır və `cloudflare-api.js` əlavə edir. Bu modul mövcud Worker endpoint-ləri üçün Firebase-dən asılı olmayan API client-dir.

## Vacib məhdudiyyət
Bu, hələ tam Firebase silinməsi deyil. Yüklənmiş `chat.html` və `call.html` daxilində Firebase Auth/Firestore çoxsaylı funksiyalarda istifadə olunur: profil, kontaktlar, qruplar, serverlər, zəng siqnallaşması və real-time mesajlar. Mövcud Worker isə yalnız auth, user search, direct chats/messages, statuses, upload/media və presence endpoint-lərini verir. Firebase SDK-larını indi kor-koranə silmək bu funksiyaları sıradan çıxarar. Ona görə bu ZIP-i tam hazır migrasiya kimi təqdim etmirəm.

## API client-də olan çağırışlar
Qeydiyyat, giriş, cari sessiya, çıxış, istifadəçi axtarışı, söhbət siyahısı, direct chat yaratmaq, mesajları oxumaq/göndərmək, statusları oxumaq/yazmaq, R2 upload və presence.

## Qalan iş
1. `chat.html`-də Firebase Auth/Firestore axınlarını bu client-ə köçürmək.
2. WebSocket real-time mesajları və autentifikasiyanı bağlamaq.
3. Qruplar, serverlər, kontaktlar, zənglər, ICE signaling və profil endpoint-lərini Worker-ə əlavə etmək.
4. Yalnız bundan sonra bütün Firebase SDK importlarını və config çağırışlarını silmək.

`wrangler.toml`-da D1 database ID placeholder olaraq qalırsa, real ID ilə əvəz edilməlidir. `JWT_SECRET` Cloudflare Worker Secrets-də saxlanmalıdır, GitHub-a commit edilməməlidir.
