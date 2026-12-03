import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
    import {
      getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
      signInWithEmailAndPassword, signOut
    } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
    import {
      getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc,
      collection, addDoc, query, where, getDocs, onSnapshot,
      orderBy, serverTimestamp, arrayUnion, arrayRemove
    } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

    const firebaseConfig = window.HEXACHAT_FIREBASE_CONFIG || {};

    const firebaseConfigured = ["apiKey", "authDomain", "projectId", "appId"].every((key) => {
      const value = firebaseConfig[key];
      return typeof value === "string" && value.trim() !== "" && !value.includes("YOUR_");
    });
    const app = firebaseConfigured ? initializeApp(firebaseConfig) : null;
    const auth = app ? getAuth(app) : null;
    const db = app ? getFirestore(app) : null;

    const TALKSEVEN_API = "https://talkseven-api.elnurimanov366.workers.dev";

    async function uploadTalkSevenMedia(file, kind) {
      if (!auth?.currentUser) throw new Error("Əvvəl hesabınıza daxil olun.");
      const token = await auth.currentUser.getIdToken();
      const endpoint = new URL(`${TALKSEVEN_API}/upload`);
      endpoint.searchParams.set("kind", kind);
      endpoint.searchParams.set("filename", file.name || "upload");
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}`, "Content-Type": file.type || "application/octet-stream" },
        body: file
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Media upload failed (${response.status})`);
      return result;
    }

    function dataUrlToBlob(dataUrl) {
      const [meta, data] = dataUrl.split(",");
      const mime = (meta.match(/data:([^;]+)/) || [])[1] || "image/jpeg";
      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return new Blob([bytes], { type: mime });
    }

    const TRANSLATIONS = {
      az: {
        online: "Onlayn", offline: "Oflayn", login: "Daxil ol", signup: "Qeydiyyat",
        displayName: "Görünən Ad", email: "E-poçt", password: "Şifrə",
        authSubtitle: "Şəxsi mesajlar, qruplar, sunucular, topluluqlar, səsli mesaj, zəng & ekran paylaşımı",
        navFeatures: "Özellikler", navSpaces: "Sunucular & Topluluklar", navVoice: "Sesli Mesaj & Ekran",
        heroBadge: "Discord esintili topluluklar • TalkSeven tasarımı",
        heroTitle: "Sohbet et, sesli mesaj gönder, ekran paylaş ve kendi dünyanı kur.",
        heroDesc: "TalkSeven özel mesajları, grupları, sunucuları, açık toplulukları, canlı sesli aramayı, ekran paylaşımını ve sesli mesajları tek yerde buluşturur.",
        createAccountCta: "Hesap Oluştur",
        previewMsg1: "Sesli mesaj gönder, ekranı yalnızca paylaştığında aç ve arkadaşını #ID ile bul.",
        voiceMsg: "Səsli Mesaj", recordingVoice: "Səs yazılır...", cancel: "Ləğv et", sendVoice: "Göndər",
        cardVoiceTitle: "Sesli Mesaj & Arama",
        cardVoiceDesc: "Mikrofonla sesli mesaj kaydet, gönder ve dinle; aramada ekran kutusu yalnızca yayında görünür.",
        cardHubTitle: "Sunucular & Topluluklar",
        cardHubDesc: "Metin kanalları aç, kod ile katıl, toplulukları keşfet ve 40 topluluk ayarını yönet.",
        cardCustomTitle: "TalkSeven Profil & 46 Ayar",
        cardCustomDesc: "Hitap, hobiler, 24 saatlik durumlar, 5 dil, 4 tema ve 46 genel ayarla tarzını oluştur.",
        status: "Status", stories24h: "Statuslar (24s)", share: "Paylaş", myStatus: "Statusum",
        find: "+ Tap", createGroup: "Qrup Yarat", serverCommunity: "Sunucu / Topluluq",
        groups: "Qruplar", directMessages: "Şəxsi Mesajlar",
        noChatsYet: "Hələ söhbət yoxdur. Yuxarıda dostun #ID kodunu yazın.",
        textChannels: "Mətn Kanalları", voiceRoom: "Canlı Səs & Ekran Yayımı", voiceChannel: "Səsli Kanal",
        join: "Qoşul", welcomeTitle: "TalkSeven-a xoş gəlmisiniz!",
        welcomeDesc: "Dost seçin, səs mesajı göndərin, zəng edin, ekran paylaşın və ya sunucu / topluluq qurun.",
        explore: "Kəşf Et", copyCode: "Kod", typing: "Yazır...",
        replyingTo: "Cavablanır: ", stickers: "Stikerlər", emojis: "Emojilər",
        send: "Göndər", generalSettings: "Ümumi Ayarlar & Profil", choosePhoto: "Şəkil Seç",
        removePhoto: "Sil", language: "Dil", theme: "Tema", themeDark: "Tünd",
        themeLight: "İşıqlı", themeCyber: "Neon", themeEmerald: "Zümrüd",
        saveChanges: "Yadda Saxla", logout: "Çıxış", type: "Növ", name: "Ad",
        description: "Açıqlama", create: "Yarat", joinByCode: "Kod ilə Qoşul",
        manageChannels: "Kanalları İdarə Et & Sil", newChannel: "Yeni Kanal",
        addMemberById: "#ID ilə Üzv Əlavə Et", add: "Əlavə et", leaveHub: "Tərk Et",
        communities: "Topluluqlar", video: "Video", groupSettings: "Ayarlar", addPhoto: "Şəkil Seç",
        acceptCall: "Cavabla", declineCall: "Rədd et", mic: "Mikrofon", camera: "Kamera",
        screenShare: "Ekran", stopScreen: "Yayımı Saxla", hangup: "Bitir",
        remoteStream: "Qarşı Tərəf", yourStream: "Sənin Yayımın",
        aboutMe: "Description", hobbies: "Hobbilər", messageUser: "Mesaj Yaz", callUser: "Zəng Et",
        profileTab: "Profil & Xitab", settings45Tab: "46 Ümumi Ayar", appearanceTab: "Dil & Tema",
        nicknameLabel: "Xitab (Nickname)", cityLabel: "Şəhər / Status Qeydi",
        dhubOverview: "Ümumi & Kanallar", dhubModeration: "Moderasiya",
        dhubAdvanced: "40 Topluluq Ayarı", dhubMembers: "Üzvlər"
      },
      tr: {
        online: "Çevrimiçi", offline: "Çevrimdışı", login: "Giriş Yap", signup: "Kayıt Ol",
        displayName: "Görünen Ad", email: "E-posta", password: "Şifre",
        authSubtitle: "Özel mesajlar, gruplar, sunucular, topluluklar, sesli mesaj, arama & ekran paylaşımı",
        navFeatures: "Özellikler", navSpaces: "Sunucular & Topluluklar", navVoice: "Sesli Mesaj & Ekran",
        heroBadge: "Discord esintili topluluklar • TalkSeven tasarımı",
        heroTitle: "Sohbet et, sesli mesaj gönder, ekran paylaş ve kendi dünyanı kur.",
        heroDesc: "TalkSeven özel mesajları, grupları, sunucuları, açık toplulukları, canlı sesli aramayı, ekran paylaşımını ve sesli mesajları tek yerde buluşturur.",
        createAccountCta: "Hesap Oluştur",
        previewMsg1: "Sesli mesaj gönder, ekranı yalnızca paylaştığında aç ve arkadaşını #ID ile bul.",
        voiceMsg: "Sesli Mesaj", recordingVoice: "Ses kaydediliyor...", cancel: "İptal", sendVoice: "Gönder",
        cardVoiceTitle: "Sesli Mesaj & Arama",
        cardVoiceDesc: "Mikrofonla sesli mesaj kaydet, gönder ve dinle; aramada ekran kutusu yalnızca yayında görünür.",
        cardHubTitle: "Sunucular & Topluluklar",
        cardHubDesc: "Metin kanalları aç, kod ile katıl, toplulukları keşfet ve 40 topluluk ayarını yönet.",
        cardCustomTitle: "TalkSeven Profil & 46 Ayar",
        cardCustomDesc: "Hitap, hobiler, 24 saatlik durumlar, 5 dil, 4 tema ve 46 genel ayarla tarzını oluştur.",
        status: "Durum", stories24h: "Durumlar (24s)", share: "Paylaş", myStatus: "Durumum",
        find: "+ Bul", createGroup: "Grup Kur", serverCommunity: "Sunucu / Topluluk",
        groups: "Gruplar", directMessages: "Direkt Mesajlar",
        noChatsYet: "Henüz sohbet yok. Yukarıdan arkadaşının #ID kodunu yaz.",
        textChannels: "Metin Kanalları", voiceRoom: "Canlı Ses & Ekran Yayını", voiceChannel: "Sesli Kanal",
        join: "Katıl", welcomeTitle: "TalkSeven'e Hoş Geldiniz!",
        welcomeDesc: "Arkadaş seç, sesli mesaj gönder, ara, ekran paylaş veya sunucu / topluluk kur.",
        explore: "Keşfet", copyCode: "Kod", typing: "Yazıyor...",
        replyingTo: "Yanıtlanıyor: ", stickers: "Çıkartmalar", emojis: "Emojiler",
        send: "Gönder", generalSettings: "Genel Ayarlar & Profil", choosePhoto: "Fotoğraf Seç",
        removePhoto: "Sil", language: "Dil", theme: "Tema", themeDark: "Koyu",
        themeLight: "Açık", themeCyber: "Neon", themeEmerald: "Zümrüt",
        saveChanges: "Kaydet", logout: "Çıkış Yap", type: "Tür", name: "Ad",
        description: "Açıklama", create: "Oluştur", joinByCode: "Kod ile Katıl",
        manageChannels: "Kanalları Yönet & Sil", newChannel: "Yeni Kanal",
        addMemberById: "#ID ile Üye Ekle", add: "Ekle", leaveHub: "Ayrıl",
        communities: "Topluluklar", video: "Video", groupSettings: "Ayarlar", addPhoto: "Fotoğraf Seç",
        acceptCall: "Yanıtla", declineCall: "Reddet", mic: "Mikrofon", camera: "Kamera",
        screenShare: "Ekran", stopScreen: "Yayını Durdur", hangup: "Kapat",
        remoteStream: "Karşı Taraf", yourStream: "Yayınınız",
        aboutMe: "Description", hobbies: "Hobiler", messageUser: "Mesaj Yaz", callUser: "Ara",
        profileTab: "Profil & Hitap", settings45Tab: "46 Genel Ayar", appearanceTab: "Dil & Tema",
        nicknameLabel: "Hitap (Nickname)", cityLabel: "Şehir / Not",
        dhubOverview: "Genel & Kanallar", dhubModeration: "Moderasyon",
        dhubAdvanced: "40 Topluluq Ayarı", dhubMembers: "Üyeler"
      },
      en: {
        online: "Online", offline: "Offline", login: "Sign In", signup: "Sign Up",
        displayName: "Display Name", email: "Email", password: "Password",
        authSubtitle: "Direct messages, groups, servers, communities, voice notes, calls & screen share",
        navFeatures: "Features", navSpaces: "Servers & Communities", navVoice: "Voice Notes & Screen",
        heroBadge: "Discord-inspired hubs • TalkSeven style",
        heroTitle: "Chat, send voice notes, share screen, and build your space.",
        heroDesc: "TalkSeven brings together DMs, groups, servers, public communities, live calls, screen sharing, and voice messages.",
        createAccountCta: "Create Account",
        previewMsg1: "Send voice notes, show screen only while sharing, and connect via #ID.",
        voiceMsg: "Voice Message", recordingVoice: "Recording voice...", cancel: "Cancel", sendVoice: "Send",
        cardVoiceTitle: "Voice Notes & Calls",
        cardVoiceDesc: "Record and play voice messages; in calls, the screen box only appears during active sharing.",
        cardHubTitle: "Servers & Communities",
        cardHubDesc: "Create text channels, join with codes, explore communities, and manage 40 hub settings.",
        cardCustomTitle: "TalkSeven Profile & 46 Settings",
        cardCustomDesc: "Customize nicknames, hobbies, 24h stories, 5 languages, 4 themes, and 46 general settings.",
        status: "Status", stories24h: "Stories (24h)", share: "Share", myStatus: "My Status",
        find: "+ Find", createGroup: "Create Group", serverCommunity: "Server / Community",
        groups: "Groups", directMessages: "Direct Messages",
        noChatsYet: "No chats yet. Enter a friend's #ID above.",
        textChannels: "Text Channels", voiceRoom: "Live Voice & Screen Share", voiceChannel: "Voice Channel",
        join: "Join", welcomeTitle: "Welcome to TalkSeven!",
        welcomeDesc: "Pick a friend, send a voice note, call, share screen, or build a server / community.",
        explore: "Explore", copyCode: "Code", typing: "Typing...",
        replyingTo: "Replying to: ", stickers: "Stickers", emojis: "Emojis",
        send: "Send", generalSettings: "General Settings & Profile", choosePhoto: "Choose Photo",
        removePhoto: "Remove", language: "Language", theme: "Theme", themeDark: "Dark",
        themeLight: "Light", themeCyber: "Neon", themeEmerald: "Emerald",
        saveChanges: "Save Changes", logout: "Log Out", type: "Type", name: "Name",
        description: "Description", create: "Create", joinByCode: "Join by Code",
        manageChannels: "Manage & Delete Channels", newChannel: "New Channel",
        addMemberById: "Add Member by #ID", add: "Add", leaveHub: "Leave",
        communities: "Communities", video: "Video", groupSettings: "Settings", addPhoto: "Choose Photo",
        acceptCall: "Accept", declineCall: "Decline", mic: "Mic", camera: "Camera",
        screenShare: "Screen", stopScreen: "Stop Share", hangup: "End",
        remoteStream: "Remote", yourStream: "You",
        aboutMe: "Description", hobbies: "Hobbies", messageUser: "Message", callUser: "Call",
        profileTab: "Profile & Nickname", settings45Tab: "46 General Settings", appearanceTab: "Language & Theme",
        nicknameLabel: "Nickname", cityLabel: "City / Note",
        dhubOverview: "Overview & Channels", dhubModeration: "Moderation",
        dhubAdvanced: "40 Community Settings", dhubMembers: "Members"
      },
      ru: {
        online: "В сети", offline: "Не в сети", login: "Войти", signup: "Регистрация",
        displayName: "Имя", email: "Эл. почта", password: "Пароль",
        authSubtitle: "Личные чаты, группы, серверы, сообщества, голосовые, звонки и экран",
        navFeatures: "Возможности", navSpaces: "Серверы и сообщества", navVoice: "Голосовые и экран",
        heroBadge: "В духе Discord • Стиль TalkSeven",
        heroTitle: "Общайся, отправляй голосовые, делись экраном и создавай пространство.",
        heroDesc: "TalkSeven объединяет личные сообщения, группы, серверы, сообщества, звонки, показ экрана и голосовые сообщения.",
        createAccountCta: "Создать аккаунт",
        previewMsg1: "Отправляй голосовые, показывай экран только во время трансляции и находи друзей по #ID.",
        voiceMsg: "Голосовое сообщение", recordingVoice: "Запись голоса...", cancel: "Отмена", sendVoice: "Отправить",
        cardVoiceTitle: "Голосовые и звонки",
        cardVoiceDesc: "Записывайте и слушайте голосовые сообщения; окно экрана появляется только при трансляции.",
        cardHubTitle: "Серверы и сообщества",
        cardHubDesc: "Создавайте каналы, входите по коду, изучайте сообщества и настраивайте 40 параметров.",
        cardCustomTitle: "Профиль TalkSeven и 46 настроек",
        cardCustomDesc: "Никнеймы, хобби, статусы на 24ч, 5 языков, 4 темы и 46 общих настроек.",
        status: "Статус", stories24h: "Статусы (24ч)", share: "Поделиться", myStatus: "Мой статус",
        find: "+ Найти", createGroup: "Создать группу", serverCommunity: "Сервер / Сообщество",
        groups: "Группы", directMessages: "Личные сообщения",
        noChatsYet: "Чатов пока нет. Введите #ID друга выше.",
        textChannels: "Текстовые каналы", voiceRoom: "Голос и показ экрана", voiceChannel: "Голосовой канал",
        join: "Войти", welcomeTitle: "Добро пожаловать в TalkSeven!",
        welcomeDesc: "Выберите друга, отправьте голосовое, позвоните, поделитесь экраном или создайте сервер.",
        explore: "Обзор", copyCode: "Код", typing: "Печатает...",
        replyingTo: "Ответ: ", stickers: "Стикеры", emojis: "Эмодзи",
        send: "Отправить", generalSettings: "Общие настройки и профиль", choosePhoto: "Выбрать фото",
        removePhoto: "Удалить", language: "Язык", theme: "Тема", themeDark: "Тёмная",
        themeLight: "Светлая", themeCyber: "Неон", themeEmerald: "Изумруд",
        saveChanges: "Сохранить", logout: "Выйти", type: "Тип", name: "Название",
        description: "Описание", create: "Создать", joinByCode: "Войти по коду",
        manageChannels: "Каналы и удаление", newChannel: "Новый канал",
        addMemberById: "Добавить по #ID", add: "Добавить", leaveHub: "Выйти",
        communities: "Сообщества", video: "Видео", groupSettings: "Настройки", addPhoto: "Выбрать фото",
        acceptCall: "Ответить", declineCall: "Отклонить", mic: "Мик.", camera: "Камера",
        screenShare: "Экран", stopScreen: "Стоп экран", hangup: "Завершить",
        remoteStream: "Собеседник", yourStream: "Вы",
        aboutMe: "Description", hobbies: "Хобби", messageUser: "Написать", callUser: "Позвонить",
        profileTab: "Профиль и ник", settings45Tab: "46 общих настроек", appearanceTab: "Язык и тема",
        nicknameLabel: "Никнейм (Обращение)", cityLabel: "Город / Заметка",
        dhubOverview: "Обзор и каналы", dhubModeration: "Модерация",
        dhubAdvanced: "40 настроек сообщества", dhubMembers: "Участники"
      },
      es: {
        online: "En línea", offline: "Desconectado", login: "Iniciar sesión", signup: "Registrarse",
        displayName: "Nombre visible", email: "Correo", password: "Contraseña",
        authSubtitle: "Mensajes directos, grupos, servidores, comunidades, notas de voz, llamadas y pantalla",
        navFeatures: "Funciones", navSpaces: "Servidores y comunidades", navVoice: "Voz y pantalla",
        heroBadge: "Inspirado en Discord • Estilo TalkSeven",
        heroTitle: "Chatea, envía notas de voz, comparte pantalla y crea tu espacio.",
        heroDesc: "TalkSeven reúne mensajes directos, grupos, servidores, comunidades, llamadas en vivo, pantalla compartida y notas de voz.",
        createAccountCta: "Crear cuenta",
        previewMsg1: "Envía notas de voz, muestra la pantalla solo al compartir y conecta por #ID.",
        voiceMsg: "Nota de voz", recordingVoice: "Grabando voz...", cancel: "Cancelar", sendVoice: "Enviar",
        cardVoiceTitle: "Notas de voz y llamadas",
        cardVoiceDesc: "Graba y escucha notas de voz; en llamadas, la pantalla solo aparece al compartir.",
        cardHubTitle: "Servidores y comunidades",
        cardHubDesc: "Crea canales de texto, únete con código, explora comunidades y gestiona 40 ajustes.",
        cardCustomTitle: "Perfil TalkSeven y 46 ajustes",
        cardCustomDesc: "Apodos, aficiones, estados 24h, 5 idiomas, 4 temas y 46 ajustes generales.",
        status: "Estado", stories24h: "Estados (24h)", share: "Compartir", myStatus: "Mi estado",
        find: "+ Buscar", createGroup: "Crear grupo", serverCommunity: "Servidor / Comunidad",
        groups: "Grupos", directMessages: "Mensajes directos",
        noChatsYet: "Aún no hay chats. Escribe el #ID de un amigo arriba.",
        textChannels: "Canales de texto", voiceRoom: "Voz y pantalla en vivo", voiceChannel: "Canal de voz",
        join: "Unirse", welcomeTitle: "¡Bienvenido a TalkSeven!",
        welcomeDesc: "Elige un amigo, envía una nota de voz, llama, comparte pantalla o crea un servidor.",
        explore: "Explorar", copyCode: "Código", typing: "Escribiendo...",
        replyingTo: "Respondiendo a: ", stickers: "Stickers", emojis: "Emojis",
        send: "Enviar", generalSettings: "Ajustes generales y perfil", choosePhoto: "Elegir foto",
        removePhoto: "Eliminar", language: "Idioma", theme: "Tema", themeDark: "Oscuro",
        themeLight: "Claro", themeCyber: "Neón", themeEmerald: "Esmeralda",
        saveChanges: "Guardar cambios", logout: "Cerrar sesión", type: "Tipo", name: "Nombre",
        description: "Descripción", create: "Crear", joinByCode: "Unirse por código",
        manageChannels: "Gestionar y eliminar canales", newChannel: "Nuevo canal",
        addMemberById: "Añadir por #ID", add: "Añadir", leaveHub: "Salir",
        communities: "Comunidades", video: "Video", groupSettings: "Ajustes", addPhoto: "Elegir foto",
        acceptCall: "Aceptar", declineCall: "Rechazar", mic: "Micrófono", camera: "Cámara",
        screenShare: "Pantalla", stopScreen: "Detener", hangup: "Colgar",
        remoteStream: "Remoto", yourStream: "Tú",
        aboutMe: "Description", hobbies: "Aficiones", messageUser: "Mensaje", callUser: "Llamar",
        profileTab: "Perfil y apodo", settings45Tab: "46 ajustes generales", appearanceTab: "Idioma y tema",
        nicknameLabel: "Apodo (Nickname)", cityLabel: "Ciudad / Nota",
        dhubOverview: "General y canales", dhubModeration: "Moderación",
        dhubAdvanced: "40 ajustes de comunidad", dhubMembers: "Miembros"
      }
    };

    const GENERAL_46_OPTIONS = [
      ["g01_sound", "Bildiriş Səsi", true], ["g02_vibrate", "Telefon Vibrasiyası (Mobil)", true],
      ["g03_push", "Brauzer / Mobil Bildiriş", true], ["g04_title_alert", "Sekme Başlığında Xəbərdarlıq", true],
      ["g05_typing_send", "Yazır Siqnalı Göndər", true], ["g06_typing_show", "Yazır Göstəricisini Göstər", true],
      ["g07_online_show", "Onlayn Statusu Göstər", true], ["g08_lastseen_show", "Son Aktivlik Vaxtını Göstər", true],
      ["g09_compact", "Sıx Mesaj Görünüşü", false], ["g10_no_anim", "Animasiyaları Azalt", false],
      ["g11_enter_send", "Enter ilə Göndər", true], ["g12_auto_img", "Şəkilləri Avtomatik Aç", true],
      ["g13_auto_vid", "Videoları Hazır Saxla", true], ["g14_emoji_big", "Tək Emoji Böyük Görünsün", true],
      ["g15_stickers", "Stiker Panelini Aktiv Saxla", true], ["g16_timestamps", "Mesaj Saatlarını Göstər", true],
      ["g17_show_nick", "Xitab (Nickname) Göstər", true], ["g18_show_hobbies", "Profildə Hobbiləri Göstər", true],
      ["g19_show_bio", "Profildə Description Göstər", true], ["g20_show_city", "Profildə Şəhər Göstər", true],
      ["g21_dm_requests", "Naməlum #ID Mesajlarına İcazə", true], ["g22_group_invites", "Qrup Dəvətlərinə İcazə", true],
      ["g23_server_invites", "Sunucu Dəvətlərinə İcazə", true], ["g24_call_ring", "Zəng Zəng Səsi", true],
      ["g25_call_vibrate", "Zəng Vibrasiyası", true], ["g26_hd_call", "Yüksək Keyfiyyətli Zəng", true],
      ["g27_echo_cancel", "Əks-Səda Ləğvi (AEC)", true], ["g28_noise_supp", "Səs-Küy Azaltma (NS)", true],
      ["g29_auto_gain", "Mikrofon Səs Bərabərləşdirmə", true], ["g30_screen_audio", "Ekran Yayımında Səs", true],
      ["g31_pip_video", "Şəkil-İçində-Şəkil Rejimi", true], ["g32_stories_24h", "24 Saatlıq Statusları Göstər", true],
      ["g33_story_previews", "Status Şəkillərini Göstər", true], ["g34_unread_badge", "Oxunmamış Sayğac", true],
      ["g35_rail_badge", "Sol Panel Sayğacı", true], ["g36_safe_links", "Keçid Xəbərdarlığı", true],
      ["g37_profanity_filter", "Söz Filtri", false], ["g38_data_saver", "İnternet Trafikinə Qənaət", false],
      ["g39_cache_rooms", "Otaqları Yadda Saxla", true], ["g40_smart_scroll", "Yeni Mesajda Avto-Sürüşdür", true],
      ["g41_spellcheck", "Yazı Yoxlanışı (Spellcheck)", true], ["g42_mobile_bridge", "Mobil WebView Körpüsü", true],
      ["g43_key_shortcuts", "Qısa Yol Düymələri", true], ["g44_high_contrast", "Yüksək Kontrast Mətn", false],
      ["g45_read_receipt", "Oxundu İşarəsi", true], ["g46_auto_reconnect", "Bağlantı Bərpası", true]
    ];

    const COMMUNITY_40_OPTIONS = [
      ["c01", "İctimai Kəşf Siyahısında Görünsün", true], ["c02", "Kod ilə Giriş Açıqdır", true],
      ["c03", "Yeni Üzvlərə Xoş Gəldin Mesajı", true], ["c04", "Qaydalar Kanalı Tələb Olunsun", true],
      ["c05", "Təsdiqlənmiş Üzv Rozeti", true], ["c06", "Canlı Səsli Otaqlar Aktivdir", true],
      ["c07", "Ekran Paylaşımı İcazəsi", true], ["c08", "Video Zəng İcazəsi", true],
      ["c09", "Şəkil Yükləmə İcazəsi", true], ["c10", "Video Keçid Paylaşımı", true],
      ["c11", "Stiker & Emoji İcazəsi", true], ["c12", "Xarici Linklərə İcazə", true],
      ["c13", "Slow Mode (Yavaş Rejim)", false], ["c14", "Anti-Spam Mühafizəsi", true],
      ["c15", "Anti-Flood Mühafizəsi", true], ["c16", "Yüksək Təhlükəsizlik Səviyyəsi", false],
      ["c17", "Tədbir Elanları Aktivdir", true], ["c18", "Anket & Səsvermə Modul", true],
      ["c19", "Forum / Mövzu Kanalları", true], ["c20", "Elanlar Yalnız Rəhbərlik Üçün", false],
      ["c21", "Xitab (Nickname) Göstərilsin", true], ["c22", "Üzv Hobbiləri Görünsün", true],
      ["c23", "Üzv Bio / Description Görünsün", true], ["c24", "Onlayn Üzv Sayğacı", true],
      ["c25", "Kanal Silmə Təsdiqi", true], ["c26", "Yeni Kanal Bildirişi", true],
      ["c27", "Üzv Giriş/Çıxış Qeydi", true], ["c28", "Dəvət Linki Yaradılması", true],
      ["c29", "Qonaq Baxış Rejimi", false], ["c30", "Səsli Otaq Limiti (25 nəfər)", true],
      ["c31", "Ekran Yayımı 1080p Rejimi", true], ["c32", "Mesaj Redaktə İcazəsi", true],
      ["c33", "Mesaj Silmə İcazəsi", true], ["c34", "Pin / Sabit Mesajlar", true],
      ["c35", "Topluluq Etiketləri (Tags)", true], ["c36", "Dil Seçimi Filtrləməsi", false],
      ["c37", "Moderasiya Jurnalı", true], ["c38", "Avtomatik Xəbərdarlıq", true],
      ["c39", "Tədbir Xatırlatması", true], ["c40", "Topluluq Arxiv Rejimi", false]
    ];

    let currentLang = localStorage.getItem("hexachat_lang") || "az";
    document.getElementById("language-select").value = currentLang;

    let generalSettingsState = JSON.parse(localStorage.getItem("hexachat_g46") || "{}");
    GENERAL_46_OPTIONS.forEach(([key, , defVal]) => {
      if (typeof generalSettingsState[key] !== "boolean") generalSettingsState[key] = defVal;
    });

    function gOpt(key) { return Boolean(generalSettingsState[key]); }
    function t(key) { return (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]) || TRANSLATIONS.az[key] || key; }

    window.setLanguage = (lang) => {
      currentLang = TRANSLATIONS[lang] ? lang : "az";
      localStorage.setItem("hexachat_lang", currentLang);
      document.documentElement.setAttribute("lang", currentLang);
      applyTranslations();
      showToast(t("saveChanges"));
    };

    function applyTranslations() {
      document.querySelectorAll("[data-i18n]").forEach((el) => {
        el.textContent = t(el.getAttribute("data-i18n"));
      });
      const scrLbl = document.getElementById("screen-btn-label");
      if (scrLbl) scrLbl.textContent = isSharingScreen ? t("stopScreen") : t("screenShare");
      document.body.classList.toggle("compact-ui", gOpt("g09_compact"));
      document.body.classList.toggle("no-anim", gOpt("g10_no_anim"));
    }
    applyTranslations();

    let authMode = "login";
    let currentUserData = null;
    let currentRoom = null;
    let activeServer = null;
    let unsubscribeActiveMessages = null;
    let unsubscribeUserDoc = null;
    let unsubscribeTyping = null;
    let unsubscribePeerPresence = null;
    let unsubscribeIncomingCalls = null;
    let unsubscribeCallDoc = null;
    const roomListeners = {};
    const unreadByRoom = {};
    let pendingAvatarBase64 = "";
    let pendingStatusImage = "";
    let pendingStatusVideoFile = null;
    let pendingStatusVideoObjectUrl = "";
    let selectedChatVideoFile = null;
    let unsubscribeStatuses = null;
    let statusDocsCache = [];
    let statusExpiryTimer = null;
    let callLaunchPending = false;
    let replyToMessage = null;
    let heartbeatTimer = null;
    let typingStopTimer = null;
    let originalTitle = document.title;
    let titleBlinkTimer = null;

    let mediaRecorder = null;
    let voiceChunks = [];
    let voiceRecTimer = null;
    let voiceRecSeconds = 0;
    let voiceStream = null;
    let voiceDiscardOnStop = false;
    let voiceRecordRoomId = null;
    let voiceRecordUserId = null;

    let peerConnection = null;
    let localStream = null;
    let screenStream = null;
    let activeCallDocId = null;
    let incomingCallData = null;
    let callTimerInterval = null;
    let callSeconds = 0;
    let micMuted = false;
    let camOff = false;
    let isSharingScreen = false;
    let hasRemoteVideoTrack = false;

    const RTC_CONFIG = {
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }]
    };

    function refreshCallMediaVisibility() {
      const mediaGrid = document.getElementById("call-media-grid");
      const localCard = document.getElementById("local-video-card");
      const remoteCard = document.getElementById("remote-video-card");
      const showLocal = Boolean(isSharingScreen || (localStream && localStream.getVideoTracks().some(tr => tr.enabled)));
      const showRemote = Boolean(hasRemoteVideoTrack);

      localCard.classList.toggle("hidden", !showLocal);
      localCard.classList.toggle("flex", showLocal);
      remoteCard.classList.toggle("hidden", !showRemote);
      remoteCard.classList.toggle("flex", showRemote);

      const anyVideo = showLocal || showRemote;
      mediaGrid.classList.toggle("hidden", !anyVideo);
      mediaGrid.classList.toggle("grid", anyVideo);

      const scrLbl = document.getElementById("screen-btn-label");
      if (scrLbl) scrLbl.textContent = isSharingScreen ? t("stopScreen") : t("screenShare");
    }

    function triggerAlertEffects(title, body) {
      if (gOpt("g01_sound")) {
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          const ctx = new AudioCtx();
          if (ctx.state === "suspended") ctx.resume();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(920, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + 0.16);
          gain.gain.setValueAtTime(0.22, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.21);
        } catch (e) {}
      }
      if (gOpt("g02_vibrate") && navigator.vibrate) {
        try { navigator.vibrate([120, 60, 120]); } catch (e) {}
      }
      if (gOpt("g03_push") && "Notification" in window && Notification.permission === "granted") {
        try { new Notification(title || "TalkSeven", { body: body || "", silent: !gOpt("g01_sound") }); } catch (e) {}
      }
      if (gOpt("g04_title_alert") && document.hidden) {
        clearInterval(titleBlinkTimer);
        let flag = false;
        titleBlinkTimer = setInterval(() => {
          document.title = flag ? originalTitle : `(${body || "TalkSeven"})`;
          flag = !flag;
        }, 1000);
      }
    }

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && titleBlinkTimer) {
        clearInterval(titleBlinkTimer);
        document.title = originalTitle;
      }
      setPresence(!document.hidden);
    });

    function requestNotificationPermissionOnce() {
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    }

    function isUserTrulyOnline(userObj) {
      if (!userObj || userObj.isOnline === false) return false;
      return Date.now() - Number(userObj.lastSeen || 0) < 45000;
    }

    async function setPresence(online) {
      if (!auth.currentUser || !gOpt("g07_online_show")) return;
      await updateDoc(doc(db, "users", auth.currentUser.uid), { isOnline: Boolean(online), lastSeen: Date.now() }).catch(() => {});
    }

    function startPresenceHeartbeat() {
      stopPresenceHeartbeat();
      setPresence(true);
      heartbeatTimer = setInterval(() => { if (!document.hidden) setPresence(true); }, 20000);
      window.addEventListener("beforeunload", handleBeforeUnload);
    }

    function handleBeforeUnload() {
      if (!auth.currentUser) return;
      updateDoc(doc(db, "users", auth.currentUser.uid), { isOnline: false, lastSeen: Date.now() }).catch(() => {});
    }

    function stopPresenceHeartbeat() {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      heartbeatTimer = null;
      window.removeEventListener("beforeunload", handleBeforeUnload);
    }

    window.handleTypingInput = async () => {
      if (!currentRoom || !currentUserData || !gOpt("g05_typing_send")) return;
      const typingRef = doc(db, "chats", currentRoom.id, "typing", currentUserData.uid);
      await setDoc(typingRef, { uid: currentUserData.uid, username: currentUserData.username, updatedAt: Date.now() }).catch(() => {});
      clearTimeout(typingStopTimer);
      typingStopTimer = setTimeout(() => { deleteDoc(typingRef).catch(() => {}); }, 2200);
    };

    function listenToRoomTyping(roomId) {
      if (unsubscribeTyping) unsubscribeTyping();
      unsubscribeTyping = onSnapshot(collection(db, "chats", roomId, "typing"), (snap) => {
        const bar = document.getElementById("typing-indicator-bar");
        const txt = document.getElementById("typing-indicator-text");
        if (!gOpt("g06_typing_show") || !currentUserData) { bar.classList.add("hidden"); return; }
        const activeTypers = [];
        snap.forEach((d) => {
          const data = d.data();
          if (data.uid !== currentUserData.uid && Date.now() - Number(data.updatedAt || 0) < 3500) {
            activeTypers.push(data.username || t("typing"));
          }
        });
        if (activeTypers.length > 0) {
          txt.textContent = `${activeTypers.join(", ")} ${t("typing")}`;
          bar.classList.remove("hidden");
        } else {
          bar.classList.add("hidden");
        }
      });
    }

    function getLastSeen(roomId) { return Number(localStorage.getItem("hexachat_seen_" + roomId) || 0); }

    function markRoomAsRead(roomId) {
      unreadByRoom[roomId] = 0;
      localStorage.setItem("hexachat_seen_" + roomId, String(Date.now()));
      updateUnreadBadgeUI(roomId, 0);
      updateTotalUnreadRail();
    }

    function updateUnreadBadgeUI(roomId, count) {
      const badge = document.querySelector(`[data-unread-badge="${roomId}"]`);
      if (!badge) return;
      if (count > 0 && gOpt("g34_unread_badge")) {
        badge.textContent = count > 99 ? "99+" : String(count);
        badge.classList.remove("hidden");
      } else {
        badge.textContent = "0";
        badge.classList.add("hidden");
      }
    }

    function updateTotalUnreadRail() {
      const total = Object.values(unreadByRoom).reduce((sum, n) => sum + (Number(n) || 0), 0);
      const railBadge = document.getElementById("total-unread-rail");
      if (!railBadge) return;
      if (total > 0 && gOpt("g35_rail_badge")) {
        railBadge.textContent = total > 99 ? "99+" : String(total);
        railBadge.classList.remove("hidden");
      } else {
        railBadge.classList.add("hidden");
      }
    }

    function watchRoomForNotifications(roomId) {
      if (roomListeners[roomId]) return;
      let prevCount = null;
      const q = query(collection(db, "chats", roomId, "messages"), orderBy("createdAt", "asc"));
      roomListeners[roomId] = onSnapshot(q, (snap) => {
        if (!currentUserData) return;
        const lastSeen = getLastSeen(roomId);
        let unreadCount = 0;
        snap.forEach((docSnap) => {
          const m = docSnap.data();
          const msgTime = m.createdAt?.toMillis ? m.createdAt.toMillis() : Date.now();
          if (m.senderId !== currentUserData.uid && msgTime > lastSeen && currentRoom?.id !== roomId) unreadCount++;
        });
        unreadByRoom[roomId] = unreadCount;
        updateUnreadBadgeUI(roomId, unreadCount);
        updateTotalUnreadRail();
        if (prevCount !== null && snap.size > prevCount) {
          const newest = snap.docs[snap.docs.length - 1]?.data();
          if (newest && newest.senderId !== currentUserData.uid && (currentRoom?.id !== roomId || document.hidden)) {
            const preview = newest.type === "audio" ? `🎙 ${t("voiceMsg")}` : (newest.text || "[Media]");
            triggerAlertEffects(newest.senderName || "TalkSeven", preview);
            showToast(`${newest.senderName}: ${preview}`);
          }
        }
        prevCount = snap.size;
      });
    }

    const STICKERS = [
      { label: "Salam!", emoji: "👋✨", bg: "from-indigo-500 to-purple-600" },
      { label: "Super!", emoji: "🔥🚀", bg: "from-orange-500 to-rose-600" },
      { label: "GG WP", emoji: "🎮🏆", bg: "from-emerald-500 to-teal-600" },
      { label: "Sevgi", emoji: "❤️🥰", bg: "from-pink-500 to-rose-500" },
      { label: "Parti!", emoji: "🎉🥳", bg: "from-fuchsia-500 to-purple-600" },
      { label: "Əla!", emoji: "😎👌", bg: "from-cyan-500 to-blue-600" }
    ];
    const EMOJIS = ["😀","😂","🤣","😍","🥰","😎","🤩","🥳","🤔","😅","😭","🔥","❤️","💯","👍","👏","🙏","🎉","🚀","⚡","🎮","🎧","🎬","📸"];

    function initMediaPickers() {
      const sGrid = document.getElementById("stickers-grid");
      sGrid.innerHTML = "";
      STICKERS.forEach((st) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `p-2 rounded-2xl bg-gradient-to-br ${st.bg} text-white flex flex-col items-center justify-center shadow hover:scale-105 transition`;
        btn.innerHTML = `<span class="text-2xl">${st.emoji}</span><span class="text-[10px] font-bold mt-1">${st.label}</span>`;
        btn.onclick = () => sendSticker(st);
        sGrid.appendChild(btn);
      });

      const eGrid = document.getElementById("emojis-grid");
      eGrid.innerHTML = "";
      EMOJIS.forEach((em) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hover:scale-125 transition p-1";
        btn.textContent = em;
        btn.onclick = () => {
          const inp = document.getElementById("message-input");
          inp.value += em;
          inp.focus();
          handleTypingInput();
        };
        eGrid.appendChild(btn);
      });
    }
    initMediaPickers();

    const savedTheme = localStorage.getItem("hexachat_theme") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);

    window.setTheme = (theme) => {
      document.documentElement.setAttribute("data-theme", theme);
      localStorage.setItem("hexachat_theme", theme);
    };

    window.closeModal = (id) => {
      document.getElementById(id)?.classList.add("hidden");
      if (id === "status-viewer-modal") {
        const video = document.getElementById("viewer-status-video");
        if (video) { video.pause(); video.removeAttribute("src"); video.load(); }
      }
      if (id === "status-creator-modal") {
        const preview = document.getElementById("status-preview-video");
        if (preview) { preview.pause(); preview.removeAttribute("src"); preview.load(); preview.classList.add("hidden"); }
        if (pendingStatusVideoObjectUrl) URL.revokeObjectURL(pendingStatusVideoObjectUrl);
        pendingStatusVideoObjectUrl = "";
        pendingStatusVideoFile = null;
        pendingStatusImage = "";
      }
    };

    function showToast(msg) {
      const toast = document.getElementById("toast");
      document.getElementById("toast-text").textContent = msg;
      toast.classList.remove("hidden");
      toast.classList.add("flex");
      clearTimeout(window._toastTimer);
      window._toastTimer = setTimeout(() => {
        toast.classList.add("hidden");
        toast.classList.remove("flex");
      }, 2800);
    }

    function generateRandomCode(prefix, len = 6) {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
      let res = prefix;
      for (let i = 0; i < len; i++) res += chars.charAt(Math.floor(Math.random() * chars.length));
      return res;
    }

    window.openAuthModal = (mode = "login") => {
      switchAuthTab(mode);
      document.getElementById("auth-error").classList.add("hidden");
      document.getElementById("auth-modal").classList.remove("hidden");
    };

    window.switchAuthTab = (mode) => {
      authMode = mode;
      const loginBtn = document.getElementById("tab-login");
      const signupBtn = document.getElementById("tab-signup");
      const userWrap = document.getElementById("username-wrapper");
      const submitBtn = document.getElementById("auth-submit-btn").querySelector("span");

      if (mode === "login") {
        loginBtn.className = "py-2.5 text-xs font-semibold rounded-xl bg-app-accent text-white shadow transition";
        signupBtn.className = "py-2.5 text-xs font-semibold rounded-xl text-app-muted hover:text-app-main transition";
        userWrap.classList.add("hidden");
        submitBtn.textContent = t("login");
      } else {
        signupBtn.className = "py-2.5 text-xs font-semibold rounded-xl bg-app-accent text-white shadow transition";
        loginBtn.className = "py-2.5 text-xs font-semibold rounded-xl text-app-muted hover:text-app-main transition";
        userWrap.classList.remove("hidden");
        submitBtn.textContent = t("signup");
      }
    };

    window.handleAuthSubmit = async (e) => {
      e.preventDefault();
      if (!firebaseConfigured) {
        const errBox = document.getElementById("auth-error");
        errBox.textContent = "Firebase quraşdırılmayıb. Öz Firebase layihənizin Web konfiqurasiyasını firebase-config.js faylına əlavə edin.";
        errBox.classList.remove("hidden");
        return;
      }
      requestNotificationPermissionOnce();
      const email = document.getElementById("auth-email").value.trim();
      const password = document.getElementById("auth-password").value;
      const username = document.getElementById("auth-username").value.trim() || email.split("@")[0];
      const errBox = document.getElementById("auth-error");
      errBox.classList.add("hidden");

      try {
        if (authMode === "signup") {
          const cred = await createUserWithEmailAndPassword(auth, email, password);
          const profile = {
            uid: cred.user.uid, email, username, nickname: "", bio: "", hobbies: [], city: "",
            customId: generateRandomCode("#", 6), avatar: "", contacts: [], groups: [], servers: [],
            isOnline: true, lastSeen: Date.now()
          };
          await setDoc(doc(db, "users", cred.user.uid), profile);
          currentUserData = profile;
        } else {
          await signInWithEmailAndPassword(auth, email, password);
        }
        closeModal("auth-modal");
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove("hidden");
      }
    };

    async function ensureUserProfileDoc(user) {
      const userRef = doc(db, "users", user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) return snap.data();
      const fallbackProfile = {
        uid: user.uid, email: user.email || "", username: (user.email || "User").split("@")[0],
        nickname: "", bio: "", hobbies: [], city: "", customId: generateRandomCode("#", 6),
        avatar: "", contacts: [], groups: [], servers: [], isOnline: true, lastSeen: Date.now()
      };
      await setDoc(userRef, fallbackProfile);
      return fallbackProfile;
    }

    if (auth) onAuthStateChanged(auth, async (user) => {
      if (unsubscribeUserDoc) unsubscribeUserDoc();
      if (unsubscribeIncomingCalls) unsubscribeIncomingCalls();
      if (unsubscribeStatuses) unsubscribeStatuses();
      unsubscribeStatuses = null;
      statusDocsCache = [];
      if (statusExpiryTimer) clearInterval(statusExpiryTimer);
      statusExpiryTimer = null;
      stopPresenceHeartbeat();

      if (user) {
        requestNotificationPermissionOnce();
        const userRef = doc(db, "users", user.uid);
        currentUserData = await ensureUserProfileDoc(user);
        renderMyProfile();

        closeModal("auth-modal");
        document.getElementById("landing-screen").classList.add("hidden");
        document.getElementById("chat-screen").classList.add("active");

        startPresenceHeartbeat();
        listenForIncomingCalls(user.uid);
        await loadContacts();
        await loadGroups();
        await loadServersRail();
        await loadStories();

        unsubscribeUserDoc = onSnapshot(userRef, async (docSnap) => {
          if (!docSnap.exists()) return;
          currentUserData = docSnap.data();
          renderMyProfile();
          await loadContacts();
          await loadGroups();
          await loadServersRail();
          await loadStories();
        });
      } else {
        currentUserData = null;
        currentRoom = null;
        activeServer = null;
        document.body.classList.remove("mobile-chat-open");
        document.getElementById("chat-screen").classList.remove("active");
        document.getElementById("landing-screen").classList.remove("hidden");
      }
    });

    function renderMyProfile() {
      if (!currentUserData) return;
      document.getElementById("my-username").textContent = currentUserData.username;
      document.getElementById("my-custom-id").textContent = currentUserData.customId;
      const nickBadge = document.getElementById("my-nickname-badge");
      if (currentUserData.nickname && gOpt("g17_show_nick")) {
        nickBadge.textContent = `@${currentUserData.nickname}`;
        nickBadge.classList.remove("hidden");
      } else {
        nickBadge.classList.add("hidden");
      }
      const img = document.getElementById("my-avatar-img");
      const fb = document.getElementById("my-avatar-fallback");
      if (currentUserData.avatar) {
        img.src = currentUserData.avatar;
        img.classList.remove("hidden");
        fb.classList.add("hidden");
      } else {
        img.classList.add("hidden");
        fb.classList.remove("hidden");
        fb.textContent = currentUserData.username.charAt(0).toUpperCase();
      }
    }

    function formatDuration(sec) {
      return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
    }

    window.toggleVoiceNoteRecording = async () => {
      if (!currentRoom || !currentUserData) { showToast("Əvvəl hesabınıza daxil olub söhbət seçin"); return; }
      if (mediaRecorder && mediaRecorder.state === "recording") { stopAndSendVoiceNote(); return; }

      try {
        voiceRecordRoomId = currentRoom.id;
        voiceRecordUserId = currentUserData.uid;
        voiceStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: gOpt("g27_echo_cancel"), noiseSuppression: gOpt("g28_noise_supp"), autoGainControl: gOpt("g29_auto_gain") },
          video: false
        });
        voiceChunks = [];
        voiceDiscardOnStop = false;
        voiceRecSeconds = 0;

        const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : (MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "");
        mediaRecorder = mimeType ? new MediaRecorder(voiceStream, { mimeType }) : new MediaRecorder(voiceStream);

        mediaRecorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) voiceChunks.push(ev.data); };
        mediaRecorder.onstop = async () => {
          clearInterval(voiceRecTimer);
          document.getElementById("voice-recording-bar").classList.add("hidden");
          document.getElementById("voice-recording-bar").classList.remove("flex");
          document.getElementById("voice-rec-btn").classList.remove("bg-rose-600", "text-white");

          const recordedSec = Math.max(1, voiceRecSeconds);
          if (voiceStream) { voiceStream.getTracks().forEach((tr) => tr.stop()); voiceStream = null; }
          if (voiceDiscardOnStop || voiceChunks.length === 0) { voiceChunks = []; return; }

          const blob = new Blob(voiceChunks, { type: mediaRecorder.mimeType || "audio/webm" });
          voiceChunks = [];
          const roomId = voiceRecordRoomId;
          const senderUid = voiceRecordUserId;
          if (currentRoom?.id !== roomId || currentUserData?.uid !== senderUid) {
            showToast("Səs göndərilmədi: söhbət dəyişib.");
            return;
          }
          try {
            const uploaded = await uploadTalkSevenMedia(blob, "chat-audio");
            if (currentRoom?.id !== roomId || currentUserData?.uid !== senderUid) {
              showToast("Söhbət dəyişib. Səs əvvəlki söhbətə göndərilmədi.");
              return;
            }
            await dispatchPayload({
              type: "audio",
              text: `${t("voiceMsg")} (${formatDuration(recordedSec)})`,
              audioUrl: uploaded.mediaUrl,
              storagePath: uploaded.storagePath,
              duration: formatDuration(recordedSec),
              mimeType: blob.type || "audio/webm"
            });
            showToast("Səsli mesaj göndərildi.");
          } catch (error) {
            console.error("Voice message upload failed", error);
            showToast(`Səs göndərilmədi: ${error.message || "server xətası"}`);
          }
        };

        mediaRecorder.start(200);
        document.getElementById("voice-rec-timer").textContent = "00:00";
        document.getElementById("voice-recording-bar").classList.remove("hidden");
        document.getElementById("voice-recording-bar").classList.add("flex");
        document.getElementById("voice-rec-btn").classList.add("bg-rose-600", "text-white");
        voiceRecTimer = setInterval(() => {
          voiceRecSeconds++;
          document.getElementById("voice-rec-timer").textContent = formatDuration(voiceRecSeconds);
        }, 1000);
      } catch (err) {
        showToast(err.message || "Mikrofon icazəsi verilmədi");
      }
    };

    window.stopAndSendVoiceNote = () => {
      if (mediaRecorder && mediaRecorder.state === "recording") { voiceDiscardOnStop = false; mediaRecorder.stop(); }
    };

    window.cancelVoiceRecording = () => {
      voiceDiscardOnStop = true;
      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      } else {
        clearInterval(voiceRecTimer);
        if (voiceStream) { voiceStream.getTracks().forEach((tr) => tr.stop()); voiceStream = null; }
        document.getElementById("voice-recording-bar").classList.add("hidden");
        document.getElementById("voice-recording-bar").classList.remove("flex");
      }
    };

    window.openProfileView = async (uid) => {
      if (!uid || !currentUserData) return;
      const snap = await getDoc(doc(db, "users", uid));
      if (!snap.exists()) return;
      const u = snap.data();

      document.getElementById("view-prof-name").textContent = u.username;
      document.getElementById("view-prof-id").textContent = u.customId;
      const nickEl = document.getElementById("view-prof-nickname");
      if (u.nickname && gOpt("g17_show_nick")) { nickEl.textContent = `@${u.nickname}`; nickEl.classList.remove("hidden"); }
      else { nickEl.classList.add("hidden"); }

      document.getElementById("view-prof-location").textContent = (u.city && gOpt("g20_show_city")) ? `• ${u.city}` : "";
      document.getElementById("view-prof-bio").textContent = (u.bio && gOpt("g19_show_bio")) ? u.bio : "—";

      const hobBox = document.getElementById("view-prof-hobbies");
      hobBox.innerHTML = "";
      const hobbies = Array.isArray(u.hobbies) ? u.hobbies : [];
      if (hobbies.length > 0 && gOpt("g18_show_hobbies")) {
        hobbies.forEach((h) => {
          const tag = document.createElement("span");
          tag.className = "px-2.5 py-1 rounded-xl bg-app-accent-soft text-app-accent text-xs font-medium";
          tag.textContent = `#${h}`;
          hobBox.appendChild(tag);
        });
      } else {
        hobBox.innerHTML = `<span class="text-xs text-app-muted">—</span>`;
      }

      const online = isUserTrulyOnline(u);
      const presBadge = document.getElementById("view-prof-presence");
      presBadge.textContent = online ? t("online") : t("offline");
      presBadge.className = `px-2.5 py-1 rounded-full text-[11px] font-mono border ${
        online ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : "bg-app-input text-app-muted border-app"
      }`;

      const pImg = document.getElementById("view-prof-img");
      const pFb = document.getElementById("view-prof-fb");
      if (u.avatar) { pImg.src = u.avatar; pImg.classList.remove("hidden"); pFb.classList.add("hidden"); }
      else { pImg.classList.add("hidden"); pFb.classList.remove("hidden"); pFb.textContent = u.username.charAt(0).toUpperCase(); }

      const dmBtn = document.getElementById("view-prof-dm-btn");
      const callBtn = document.getElementById("view-prof-call-btn");
      if (u.uid === currentUserData.uid) {
        dmBtn.textContent = t("profileTab");
        dmBtn.onclick = () => { closeModal("profile-view-modal"); openSettings("profile"); };
        callBtn.classList.add("hidden");
      } else {
        dmBtn.textContent = t("messageUser");
        callBtn.classList.remove("hidden");
        dmBtn.onclick = async () => {
          await updateDoc(doc(db, "users", currentUserData.uid), { contacts: arrayUnion(u.uid) });
          closeModal("profile-view-modal");
          openRoom({
            type: "dm", id: [currentUserData.customId, u.customId].sort().join("_"),
            title: u.username, subtitle: u.customId, avatar: u.avatar, peerUid: u.uid, code: u.customId
          });
        };
        callBtn.onclick = () => { closeModal("profile-view-modal"); startDirectCall(u.uid, u.username, "voice"); };
      }
      document.getElementById("profile-view-modal").classList.remove("hidden");
    };

    window.handleHeaderTitleClick = () => { if (currentRoom?.type === "dm" && currentRoom.peerUid) openProfileView(currentRoom.peerUid); };
    window.copyMyID = () => { if (currentUserData) { navigator.clipboard.writeText(currentUserData.customId); showToast(currentUserData.customId); } };
    window.copyActiveRoomCode = () => { if (currentRoom?.code) { navigator.clipboard.writeText(currentRoom.code); showToast(currentRoom.code); } };

    function listenForIncomingCalls(myUid) {
      const q = query(collection(db, "calls"), where("calleeId", "==", myUid), where("status", "==", "ringing"));
      unsubscribeIncomingCalls = onSnapshot(q, (snap) => {
        const banner = document.getElementById("incoming-call-banner");
        if (snap.empty) { incomingCallData = null; banner.classList.add("hidden"); banner.classList.remove("flex"); return; }
        const docSnap = snap.docs[0];
        incomingCallData = { id: docSnap.id, ...docSnap.data() };
        document.getElementById("incoming-caller-name").textContent = incomingCallData.callerName || "TalkSeven";
        document.getElementById("incoming-call-type").textContent = (incomingCallData.mode || "voice").toUpperCase();
        banner.classList.remove("hidden");
        banner.classList.add("flex");
        triggerAlertEffects(incomingCallData.callerName, "Call");
      });
    }

    async function ensureAudioStream() {
      if (localStream && localStream.getAudioTracks().length > 0) {
        localStream.getAudioTracks().forEach(tr => { tr.enabled = !micMuted; });
        return localStream;
      }
      const micOnly = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: gOpt("g27_echo_cancel"), noiseSuppression: gOpt("g28_noise_supp"), autoGainControl: gOpt("g29_auto_gain") },
        video: false
      });
      micOnly.getAudioTracks().forEach(tr => { tr.enabled = !micMuted; });
      if (!localStream) localStream = micOnly;
      else micOnly.getAudioTracks().forEach(tr => localStream.addTrack(tr));
      return localStream;
    }

    async function setupCallMedia(mode) {
      await ensureAudioStream();
      if (mode === "video") {
        const camStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
        camStream.getVideoTracks().forEach(tr => { tr.enabled = !camOff; localStream.addTrack(tr); });
        document.getElementById("local-video").srcObject = localStream;
      } else if (mode === "screen") {
        await startScreenCaptureInternal();
      }
      refreshCallMediaVisibility();
    }

    async function startScreenCaptureInternal() {
      if (!navigator.mediaDevices?.getDisplayMedia) { showToast("Screen share unsupported"); return false; }
      const disp = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: gOpt("g30_screen_audio") });
      screenStream = disp;
      isSharingScreen = true;
      document.getElementById("local-video").srcObject = screenStream;

      if (peerConnection) {
        const vidTrack = screenStream.getVideoTracks()[0];
        const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === "video");
        if (sender && vidTrack) await sender.replaceTrack(vidTrack);
        else if (vidTrack) peerConnection.addTrack(vidTrack, screenStream);
      }
      disp.getVideoTracks()[0].onended = () => stopScreenShareInternal();
      refreshCallMediaVisibility();
      return true;
    }

    function stopScreenShareInternal() {
      isSharingScreen = false;
      if (screenStream) { screenStream.getTracks().forEach(tr => tr.stop()); screenStream = null; }
      const fallbackCam = localStream ? localStream.getVideoTracks()[0] || null : null;
      document.getElementById("local-video").srcObject = fallbackCam ? localStream : null;
      if (peerConnection) {
        const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === "video");
        if (sender) sender.replaceTrack(fallbackCam).catch(() => {});
      }
      refreshCallMediaVisibility();
    }

    function createPeerConnection(callDocId, isCaller) {
      const pc = new RTCPeerConnection(RTC_CONFIG);
      if (localStream) localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
      if (screenStream) screenStream.getTracks().forEach(track => pc.addTrack(track, screenStream));

      pc.ontrack = (event) => {
        const stream = event.streams[0];
        if (!stream) return;
        if (event.track.kind === "audio") {
          const audioEl = document.getElementById("remote-audio");
          audioEl.srcObject = stream;
          audioEl.play().catch(() => {});
        } else if (event.track.kind === "video") {
          hasRemoteVideoTrack = true;
          const remoteVid = document.getElementById("remote-video");
          remoteVid.srcObject = stream;
          remoteVid.play().catch(() => {});
          event.track.onended = () => { hasRemoteVideoTrack = false; remoteVid.srcObject = null; refreshCallMediaVisibility(); };
          refreshCallMediaVisibility();
        }
      };

      const candidatesCol = collection(db, "calls", callDocId, isCaller ? "callerCandidates" : "calleeCandidates");
      pc.onicecandidate = async (event) => { if (event.candidate) await addDoc(candidatesCol, event.candidate.toJSON()).catch(() => {}); };

      const remoteCandidatesCol = collection(db, "calls", callDocId, isCaller ? "calleeCandidates" : "callerCandidates");
      onSnapshot(remoteCandidatesCol, (snap) => {
        snap.docChanges().forEach(async (change) => {
          if (change.type === "added") {
            try { await pc.addIceCandidate(new RTCIceCandidate(change.doc.data())); } catch (e) {}
          }
        });
      });
      return pc;
    }

    function showCallStage(label) {
      document.getElementById("call-stage").classList.remove("hidden");
      document.getElementById("call-stage").classList.add("flex");
      document.getElementById("call-status-label").textContent = label;
      callSeconds = 0;
      clearInterval(callTimerInterval);
      callTimerInterval = setInterval(() => {
        callSeconds++;
        document.getElementById("call-timer").textContent = formatDuration(callSeconds);
      }, 1000);
      refreshCallMediaVisibility();
    }

    window.startRoomCall = async (mode = "voice") => {
      if (currentRoom?.type === "dm" && currentRoom.peerUid) { await startDirectCall(currentRoom.peerUid, currentRoom.title, mode); return; }
      showToast("Səsli və görüntülü zəng hazırda şəxsi söhbətdə işləyir.");
    };

    async function startDirectCall(targetUid, targetName, mode) {
      if (!currentUserData?.uid || !targetUid || targetUid === currentUserData.uid) return;
      if (callLaunchPending) { showToast("Zəng hazırlanır. Bir az gözləyin."); return; }
      callLaunchPending = true;
      try {
        const uid = currentUserData.uid;
        const [outgoing, incoming] = await Promise.all([
          getDocs(query(collection(db, "calls"), where("callerId", "==", uid))),
          getDocs(query(collection(db, "calls"), where("calleeId", "==", uid)))
        ]);
        const now = Date.now();
        const callDocs = [...new Map([...outgoing.docs, ...incoming.docs].map((callDoc) => [callDoc.id, callDoc])).values()];
        const staleRings = callDocs.filter((callDoc) => {
          const data = callDoc.data();
          return ["preparing", "ringing"].includes(data.status) && Number(data.createdAt) > 0 && now - Number(data.createdAt) >= 2 * 60 * 1000;
        });
        await Promise.all(staleRings.map((callDoc) => updateDoc(callDoc.ref, { status: "ended", endedAt: now, endReason: "missed" }).catch(() => {})));
        const activeCall = callDocs.find((callDoc) => {
          const data = callDoc.data();
          if (!["preparing", "ringing", "connected"].includes(data.status)) return false;
          const createdAt = Number(data.createdAt) || 0;
          const maxAge = data.status === "connected" ? 12 * 60 * 60 * 1000 : 2 * 60 * 1000;
          return createdAt && now - createdAt < maxAge;
        });
        if (activeCall) {
          const call = activeCall.data();
          const otherName = call.callerId === uid ? call.calleeName : call.callerName;
          showToast(`Artıq aktiv zəng var${otherName ? `: ${otherName}` : "."}`);
          return;
        }
        const callRef = await addDoc(collection(db, "calls"), {
          callerId: uid, callerName: currentUserData.username,
          calleeId: targetUid, calleeName: targetName, mode, status: "preparing",
          createdAt: now, expiresAt: now + 2 * 60 * 1000
        });
        location.href = `call.html?callId=${encodeURIComponent(callRef.id)}&role=caller&mode=${encodeURIComponent(mode)}&returnTo=index.html`;
      } catch (error) {
        showToast(error.message || "Zəng başlatmaq mümkün olmadı.");
      } finally {
        callLaunchPending = false;
      }
    }

    window.acceptIncomingCall = async () => {
      if (!incomingCallData) return;
      const callId = incomingCallData.id;
      document.getElementById("incoming-call-banner").classList.add("hidden");
      document.getElementById("incoming-call-banner").classList.remove("flex");
      location.href = `call.html?callId=${encodeURIComponent(callId)}&role=callee&returnTo=index.html`;
    };

    window.declineIncomingCall = async () => {
      if (!incomingCallData) return;
      await updateDoc(doc(db, "calls", incomingCallData.id), { status: "declined" }).catch(() => {});
      incomingCallData = null;
      document.getElementById("incoming-call-banner").classList.add("hidden");
      document.getElementById("incoming-call-banner").classList.remove("flex");
    };

    window.toggleCallMic = async () => {
      micMuted = !micMuted;
      const stream = await ensureAudioStream();
      stream.getAudioTracks().forEach((tr) => { tr.enabled = !micMuted; });
      if (screenStream) screenStream.getAudioTracks().forEach((tr) => { tr.enabled = !micMuted; });
      showToast(micMuted ? "Mic Off" : "Mic On");
    };

    window.toggleScreenShare = async () => {
      try {
        if (!isSharingScreen) {
          if (!peerConnection && !localStream) { await startRoomCall("screen"); return; }
          await startScreenCaptureInternal();
          showToast(t("screenShare"));
        } else {
          stopScreenShareInternal();
          showToast(t("stopScreen"));
        }
      } catch (e) { isSharingScreen = false; refreshCallMediaVisibility(); }
    };

    function cleanupCallUIOnly() {
      clearInterval(callTimerInterval);
      if (unsubscribeCallDoc) unsubscribeCallDoc();
      unsubscribeCallDoc = null;
      if (peerConnection) { peerConnection.close(); peerConnection = null; }
      if (localStream) { localStream.getTracks().forEach((tr) => tr.stop()); localStream = null; }
      if (screenStream) { screenStream.getTracks().forEach((tr) => tr.stop()); screenStream = null; }
      isSharingScreen = false; hasRemoteVideoTrack = false; micMuted = false; camOff = false; activeCallDocId = null;
      document.getElementById("local-video").srcObject = null;
      document.getElementById("remote-video").srcObject = null;
      document.getElementById("remote-audio").srcObject = null;
      refreshCallMediaVisibility();
      document.getElementById("call-stage").classList.add("hidden");
      document.getElementById("call-stage").classList.remove("flex");
    }

    window.endActiveCall = async () => {
      if (activeCallDocId) await updateDoc(doc(db, "calls", activeCallDocId), { status: "ended" }).catch(() => {});
      cleanupCallUIOnly();
    };

    window.openStatusCreator = () => {
      pendingStatusImage = "";
      pendingStatusVideoFile = null;
      document.getElementById("status-text-input").value = "";
      document.getElementById("status-preview-img").classList.add("hidden");
      document.getElementById("status-image-input").value = "";
      document.getElementById("status-video-input").value = "";
      const preview = document.getElementById("status-preview-video");
      preview.pause(); preview.removeAttribute("src"); preview.load(); preview.classList.add("hidden");
      if (pendingStatusVideoObjectUrl) URL.revokeObjectURL(pendingStatusVideoObjectUrl);
      pendingStatusVideoObjectUrl = "";
      document.getElementById("status-creator-modal").classList.remove("hidden");
    };

    window.handleStatusImageSelect = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      pendingStatusVideoFile = null;
      document.getElementById("status-video-input").value = "";
      document.getElementById("status-preview-video").classList.add("hidden");
      compressImage(file, 600, (base64) => {
        pendingStatusImage = base64;
        const img = document.getElementById("status-preview-img");
        img.src = base64;
        img.classList.remove("hidden");
      });
    };

    window.handleStatusVideoSelect = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!(file.type === "video/mp4" || file.name.toLowerCase().endsWith(".mp4")) || file.size > 25 * 1024 * 1024) {
        e.target.value = "";
        showToast("25 MB-dan kiçik MP4 video seçin.");
        return;
      }
      pendingStatusImage = "";
      document.getElementById("status-preview-img").classList.add("hidden");
      document.getElementById("status-image-input").value = "";
      if (pendingStatusVideoObjectUrl) URL.revokeObjectURL(pendingStatusVideoObjectUrl);
      pendingStatusVideoFile = file;
      pendingStatusVideoObjectUrl = URL.createObjectURL(file);
      const preview = document.getElementById("status-preview-video");
      preview.src = pendingStatusVideoObjectUrl;
      preview.classList.remove("hidden");
    };

    window.publishStatus = async () => {
      if (!currentUserData) return;
      const text = document.getElementById("status-text-input").value.trim();
      if (!text && !pendingStatusImage && !pendingStatusVideoFile) return;
      const createdAt = Date.now();
      const mediaType = pendingStatusVideoFile ? "video" : pendingStatusImage ? "image" : "text";
      const status = {
        uid: currentUserData.uid, username: currentUserData.username, text,
        image: pendingStatusImage, visibility: "public", mediaType, createdAt,
        expiresAt: createdAt + (mediaType === "video" ? 12 : 24) * 60 * 60 * 1000
      };
      try {
        if (pendingStatusVideoFile) {
          showToast("Video statusu R2 yaddaşına yüklənir…");
          const uploaded = await uploadTalkSevenMedia(pendingStatusVideoFile, "status-video");
          status.mediaUrl = uploaded.mediaUrl;
          status.storagePath = uploaded.storagePath;
          status.expiresAt = uploaded.expiresAt;
        } else if (pendingStatusImage) {
          const imageBlob = dataUrlToBlob(pendingStatusImage);
          const imageFile = new File([imageBlob], `status-${createdAt}.jpg`, { type: imageBlob.type || "image/jpeg" });
          const uploaded = await uploadTalkSevenMedia(imageFile, "status-image");
          status.image = uploaded.mediaUrl;
          status.storagePath = uploaded.storagePath;
          status.expiresAt = uploaded.expiresAt;
        }
        await addDoc(collection(db, "statuses"), status);
        closeModal("status-creator-modal");
        await loadStories();
        showToast(mediaType === "video" ? "Video statusu paylaşıldı; 12 saat sonra silinəcək." : "Status paylaşıldı.");
      } catch (error) {
        console.error("Status publishing failed", error);
        showToast(`Status göndərilmədi: ${error.message || "server xətası"}`);
      }
    };

    function loadStories() {
      if (!currentUserData || !gOpt("g32_stories_24h")) {
        if (unsubscribeStatuses) unsubscribeStatuses();
        unsubscribeStatuses = null;
        renderStories([]);
        return;
      }
      if (!unsubscribeStatuses) {
        unsubscribeStatuses = onSnapshot(collection(db, "statuses"), (snap) => {
          statusDocsCache = snap.docs;
          renderStories(statusDocsCache);
        }, (error) => console.warn("Status listener failed", error));
        if (!statusExpiryTimer) statusExpiryTimer = setInterval(() => renderStories(statusDocsCache), 60_000);
      }
      renderStories(statusDocsCache);
    }

    function renderStories(statusDocs = []) {
      const bar = document.getElementById("stories-bar");
      const addBtn = bar.firstElementChild;
      bar.innerHTML = "";
      bar.appendChild(addBtn);
      if (!gOpt("g32_stories_24h")) return;

      const now = Date.now();
      statusDocs.forEach((docSnap) => {
        const st = docSnap.data();
        const createdAt = Number(st.createdAt) || 0;
        const expiresAt = Number(st.expiresAt) || createdAt + (st.mediaType === "video" ? 12 : 24) * 60 * 60 * 1000;
        if (expiresAt <= now) return;
        const showImg = st.image && gOpt("g33_story_previews");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "flex flex-col items-center gap-1 shrink-0";
        btn.innerHTML = `
          <div class="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 via-pink-500 to-amber-400">
            <div class="w-full h-full rounded-full bg-app-card flex items-center justify-center font-bold text-xs overflow-hidden">
              ${showImg ? `<img src="${st.image}" class="w-full h-full object-cover" />` : st.username.charAt(0).toUpperCase()}
            </div>
          </div>
          <span class="text-[10px] text-app-main max-w-[54px] truncate">${st.username}</span>
        `;
        btn.onclick = () => {
          document.getElementById("viewer-status-user").textContent = st.username;
          document.getElementById("viewer-status-time").textContent = new Date(createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          document.getElementById("viewer-status-text").textContent = st.text || "";
          const vImg = document.getElementById("viewer-status-img");
          const vVideo = document.getElementById("viewer-status-video");
          vVideo.pause(); vVideo.removeAttribute("src"); vVideo.load(); vVideo.classList.add("hidden");
          if (st.mediaType === "video" && st.mediaUrl) {
            vImg.classList.add("hidden");
            vVideo.src = st.mediaUrl;
            vVideo.classList.remove("hidden");
          } else if (st.image) { vImg.src = st.image; vImg.classList.remove("hidden"); }
          else { vImg.classList.add("hidden"); }
          document.getElementById("status-viewer-modal").classList.remove("hidden");
        };
        bar.appendChild(btn);
      });
    }

    window.switchRailMode = () => {
      activeServer = null;
      document.getElementById("rail-dm-btn").classList.add("active-rail");
      document.querySelectorAll(".server-rail-item").forEach((el) => el.classList.remove("active-rail"));
      document.getElementById("dm-sidebar-content").classList.remove("hidden");
      document.getElementById("server-sidebar-content").classList.add("hidden");
    };

    window.openCreateHubModal = () => document.getElementById("create-hub-modal").classList.remove("hidden");

    window.createServerOrCommunity = async () => {
      if (!currentUserData) return;
      const type = document.getElementById("hub-type-select").value;
      const name = document.getElementById("hub-name-input").value.trim();
      const desc = document.getElementById("hub-desc-input").value.trim() || "TalkSeven";
      if (!name) return;

      const code = generateRandomCode(type === "community" ? "COM-" : "SRV-", 5).toUpperCase();
      const default40 = {};
      COMMUNITY_40_OPTIONS.forEach(([k, , v]) => { default40[k] = v; });

      const serverRef = await addDoc(collection(db, "servers"), {
        name, desc, type, code, ownerId: currentUserData.uid, members: [currentUserData.uid],
        channels: ["general", "announcements", "media"], communitySettings40: default40
      });
      await updateDoc(doc(db, "users", currentUserData.uid), { servers: arrayUnion(serverRef.id) });
      document.getElementById("hub-name-input").value = "";
      document.getElementById("hub-desc-input").value = "";
      closeModal("create-hub-modal");
    };

    window.joinServerByCode = async () => {
      if (!currentUserData) return;
      const code = document.getElementById("join-server-code-input").value.trim().toUpperCase();
      if (!code) return;
      const snap = await getDocs(query(collection(db, "servers"), where("code", "==", code)));
      if (snap.empty) return;
      const srvDoc = snap.docs[0];
      await updateDoc(doc(db, "servers", srvDoc.id), { members: arrayUnion(currentUserData.uid) });
      await updateDoc(doc(db, "users", currentUserData.uid), { servers: arrayUnion(srvDoc.id) });
      closeModal("create-hub-modal");
    };

    async function loadServersRail() {
      if (!currentUserData) return;
      const rail = document.getElementById("servers-rail-list");
      rail.innerHTML = "";
      for (const id of (currentUserData.servers || [])) {
        const snap = await getDoc(doc(db, "servers", id));
        if (!snap.exists()) continue;
        const srv = { id: snap.id, ...snap.data() };
        (srv.channels || []).forEach((ch) => watchRoomForNotifications(`srv_${srv.id}_${ch}`));
        if (activeServer?.id === srv.id) { activeServer = srv; renderServerChannels(); }

        const btn = document.createElement("button");
        btn.type = "button";
        btn.title = srv.name;
        btn.className = `server-pill server-rail-item w-12 h-12 rounded-3xl hover:rounded-2xl bg-app-card border border-app text-xs font-bold flex items-center justify-center shrink-0 ${
          activeServer?.id === srv.id ? "active-rail" : ""
        }`;
        btn.textContent = srv.name.slice(0, 2).toUpperCase();
        btn.onclick = () => selectServer(srv, btn);
        rail.appendChild(btn);
      }
    }

    function selectServer(srv, btnEl) {
      activeServer = srv;
      document.getElementById("rail-dm-btn").classList.remove("active-rail");
      document.querySelectorAll(".server-rail-item").forEach((el) => el.classList.remove("active-rail"));
      if (btnEl) btnEl.classList.add("active-rail");
      document.getElementById("active-server-badge").textContent = srv.type === "community" ? "COM" : "SRV";
      document.getElementById("active-server-code").textContent = srv.code;
      document.getElementById("active-server-desc").textContent = srv.desc;
      document.getElementById("dm-sidebar-content").classList.add("hidden");
      document.getElementById("server-sidebar-content").classList.remove("hidden");
      renderServerChannels();
    }

    function renderServerChannels() {
      if (!activeServer) return;
      const list = document.getElementById("server-channels-list");
      list.innerHTML = "";
      (activeServer.channels || []).forEach((ch) => {
        const roomId = `srv_${activeServer.id}_${ch}`;
        watchRoomForNotifications(roomId);
        const unread = unreadByRoom[roomId] || 0;
        const isSelected = currentRoom?.id === roomId;

        const wrap = document.createElement("div");
        wrap.className = `w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-1 text-xs font-medium transition ${
          isSelected ? "bg-app-accent-soft text-app-accent font-semibold" : "text-app-muted hover:bg-app-elevated/60 hover:text-app-main"
        }`;

        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = "flex-1 flex items-center justify-between gap-2 text-left min-w-0";
        openBtn.innerHTML = `
          <span class="flex items-center gap-2 truncate"><span class="text-sm font-mono">#</span><span class="truncate">${ch}</span></span>
          <span data-unread-badge="${roomId}" class="${unread > 0 ? "" : "hidden"} px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white shrink-0">${unread}</span>
        `;
        openBtn.onclick = () => {
          openRoom({ type: "channel", id: roomId, title: `# ${ch}`, subtitle: `${activeServer.name} • ${activeServer.code}`, code: activeServer.code });
          renderServerChannels();
        };

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "p-1 rounded-lg text-rose-400/80 hover:text-rose-400 hover:bg-rose-500/10 shrink-0";
        delBtn.textContent = "✕";
        delBtn.onclick = (ev) => { ev.stopPropagation(); deleteChannelFromServer(ch); };

        wrap.appendChild(openBtn);
        wrap.appendChild(delBtn);
        list.appendChild(wrap);
      });
    }

    async function deleteChannelFromServer(chName) {
      if (!activeServer) return;
      const updated = (activeServer.channels || []).filter((c) => c !== chName);
      await updateDoc(doc(db, "servers", activeServer.id), { channels: updated });
      activeServer.channels = updated;
      if (currentRoom?.id === `srv_${activeServer.id}_${chName}`) {
        currentRoom = null;
        document.getElementById("active-chat-container").classList.add("hidden");
        document.getElementById("empty-chat-state").classList.remove("hidden");
      }
      renderServerChannels();
      renderDHubChannels();
    }

    window.copyServerCode = () => { if (activeServer) { navigator.clipboard.writeText(activeServer.code); showToast(activeServer.code); } };
    window.openAddChannelModal = () => document.getElementById("add-channel-modal").classList.remove("hidden");

    window.createNewChannel = async () => {
      if (!activeServer) return;
      const chName = document.getElementById("new-channel-name").value.trim().toLowerCase().replace(/\s+/g, "-");
      if (!chName) return;
      await updateDoc(doc(db, "servers", activeServer.id), { channels: arrayUnion(chName) });
      activeServer.channels.push(chName);
      document.getElementById("new-channel-name").value = "";
      closeModal("add-channel-modal");
      renderServerChannels();
    };

    let dhubTargetKind = "server";
    let dhubWorking40 = {};

    window.openDiscordHubModal = async () => {
      if (activeServer) {
        dhubTargetKind = "server";
        document.getElementById("dhub-badge").textContent = activeServer.type === "community" ? "COMMUNITY (40)" : "SERVER (36)";
        document.getElementById("dhub-title").textContent = activeServer.name;
        document.getElementById("dhub-name-input").value = activeServer.name;
        document.getElementById("dhub-desc-input").value = activeServer.desc || "";
        document.getElementById("dhub-desc-wrap").classList.remove("hidden");
        document.getElementById("dhub-channels-section").classList.remove("hidden");
        document.getElementById("dhub-add-member-wrap").classList.add("hidden");
        dhubWorking40 = {};
        COMMUNITY_40_OPTIONS.forEach(([k, , v]) => { dhubWorking40[k] = activeServer.communitySettings40?.[k] ?? v; });
        renderDHubChannels();
      } else if (currentRoom?.type === "group") {
        dhubTargetKind = "group";
        const snap = await getDoc(doc(db, "groups", currentRoom.groupId));
        const grp = snap.data() || {};
        document.getElementById("dhub-badge").textContent = "GROUP";
        document.getElementById("dhub-title").textContent = grp.name || currentRoom.title;
        document.getElementById("dhub-name-input").value = grp.name || currentRoom.title;
        document.getElementById("dhub-desc-wrap").classList.add("hidden");
        document.getElementById("dhub-channels-section").classList.add("hidden");
        document.getElementById("dhub-add-member-wrap").classList.remove("hidden");
        dhubWorking40 = {};
        COMMUNITY_40_OPTIONS.forEach(([k, , v]) => { dhubWorking40[k] = grp.communitySettings40?.[k] ?? v; });
      }
      renderDHub40Grid();
      switchDHubTab("overview");
      document.getElementById("discord-hub-modal").classList.remove("hidden");
    };

    window.switchDHubTab = (tabName) => {
      ["overview", "moderation", "community40", "members"].forEach((tKey) => {
        document.getElementById(`dhub-tab-${tKey}`).classList.toggle("hidden", tKey !== tabName);
      });
      document.querySelectorAll("[data-dhub-tab]").forEach((btn) => {
        const active = btn.getAttribute("data-dhub-tab") === tabName;
        btn.className = active
          ? "px-3 py-2 rounded-xl bg-app-accent text-white text-xs font-semibold text-left whitespace-nowrap"
          : "px-3 py-2 rounded-xl text-app-muted hover:text-app-main text-xs font-medium text-left whitespace-nowrap";
      });
    };

    function renderDHubChannels() {
      const box = document.getElementById("dhub-channels-list");
      box.innerHTML = "";
      (activeServer?.channels || []).forEach((ch) => {
        const row = document.createElement("div");
        row.className = "px-3.5 py-2 rounded-xl bg-app-input border border-app flex items-center justify-between text-xs";
        row.innerHTML = `<span class="font-mono font-semibold">#${ch}</span>`;
        const del = document.createElement("button");
        del.type = "button";
        del.className = "px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-[11px] font-semibold";
        del.textContent = "Sil";
        del.onclick = () => deleteChannelFromServer(ch);
        row.appendChild(del);
        box.appendChild(row);
      });
    }

    function renderDHub40Grid() {
      const modGrid = document.getElementById("dhub-mod-switches");
      const grid40 = document.getElementById("dhub-40-grid");
      modGrid.innerHTML = "";
      grid40.innerHTML = "";
      const count = dhubTargetKind === "server" && activeServer?.type === "server" ? 36 : 40;
      document.getElementById("dhub-40-counter").textContent = `${count} / ${count}`;

      COMMUNITY_40_OPTIONS.slice(0, count).forEach(([key, label], idx) => {
        const card = document.createElement("label");
        card.className = "p-3 rounded-2xl bg-app-input border border-app flex items-center justify-between gap-2 cursor-pointer text-xs";
        card.innerHTML = `<span class="font-medium leading-snug"><span class="font-mono text-app-accent mr-1">${idx + 1}.</span>${label}</span>`;
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = Boolean(dhubWorking40[key]);
        cb.className = "w-4 h-4 accent-indigo-500 shrink-0";
        cb.onchange = () => { dhubWorking40[key] = cb.checked; };
        card.appendChild(cb);
        grid40.appendChild(card);
      });

      COMMUNITY_40_OPTIONS.slice(0, 12).forEach(([key, label], idx) => {
        const card = document.createElement("label");
        card.className = "p-3 rounded-2xl bg-app-input border border-app flex items-center justify-between gap-2 cursor-pointer text-xs";
        card.innerHTML = `<span class="font-medium leading-snug"><span class="font-mono text-app-accent mr-1">${idx + 1}.</span>${label}</span>`;
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = Boolean(dhubWorking40[key]);
        cb.className = "w-4 h-4 accent-indigo-500 shrink-0";
        cb.onchange = () => { dhubWorking40[key] = cb.checked; };
        card.appendChild(cb);
        modGrid.appendChild(card);
      });
    }

    window.saveDiscordHubSettings = async () => {
      const newName = document.getElementById("dhub-name-input").value.trim();
      if (!newName) return;
      if (dhubTargetKind === "server" && activeServer) {
        const newDesc = document.getElementById("dhub-desc-input").value.trim();
        await updateDoc(doc(db, "servers", activeServer.id), { name: newName, desc: newDesc, communitySettings40: dhubWorking40 });
        activeServer.name = newName; activeServer.desc = newDesc; activeServer.communitySettings40 = dhubWorking40;
        document.getElementById("active-server-desc").textContent = newDesc;
      } else if (dhubTargetKind === "group" && currentRoom?.type === "group") {
        await updateDoc(doc(db, "groups", currentRoom.groupId), { name: newName, communitySettings40: dhubWorking40 });
        currentRoom.title = newName;
        document.getElementById("peer-username").textContent = newName;
      }
      closeModal("discord-hub-modal");
      showToast(t("saveChanges"));
    };

    window.addMemberFromDHub = async () => {
      if (currentRoom?.type !== "group") return;
      let code = document.getElementById("dhub-member-id-input").value.trim();
      if (!code) return;
      if (!code.startsWith("#")) code = "#" + code;
      const snap = await getDocs(query(collection(db, "users"), where("customId", "==", code)));
      if (snap.empty) return;
      const peer = snap.docs[0].data();
      await updateDoc(doc(db, "groups", currentRoom.groupId), { members: arrayUnion(peer.uid) });
      await updateDoc(doc(db, "users", peer.uid), { groups: arrayUnion(currentRoom.groupId) });
      document.getElementById("dhub-member-id-input").value = "";
      showToast(peer.username);
    };

    window.leaveCurrentDHub = async () => {
      if (!currentUserData) return;
      if (dhubTargetKind === "server" && activeServer) {
        await updateDoc(doc(db, "users", currentUserData.uid), { servers: arrayRemove(activeServer.id) });
        await updateDoc(doc(db, "servers", activeServer.id), { members: arrayRemove(currentUserData.uid) }).catch(() => {});
        closeModal("discord-hub-modal");
        switchRailMode("dm");
      } else if (dhubTargetKind === "group" && currentRoom?.type === "group") {
        await updateDoc(doc(db, "users", currentUserData.uid), { groups: arrayRemove(currentRoom.groupId) });
        await updateDoc(doc(db, "groups", currentRoom.groupId), { members: arrayRemove(currentUserData.uid) }).catch(() => {});
        closeModal("discord-hub-modal");
        closeMobileChat();
      }
    };

    window.openCommunityExplorer = async () => {
      if (!currentUserData) return;
      document.getElementById("explorer-modal").classList.remove("hidden");
      const list = document.getElementById("public-communities-list");
      list.innerHTML = `<p class="text-xs text-app-muted text-center py-6">...</p>`;
      const snap = await getDocs(query(collection(db, "servers"), where("type", "==", "community")));
      list.innerHTML = "";
      snap.forEach((docSnap) => {
        const c = docSnap.data();
        const isJoined = (currentUserData.servers || []).includes(docSnap.id);
        const card = document.createElement("div");
        card.className = "p-3.5 rounded-2xl bg-app-input border border-app flex items-center justify-between gap-3";
        card.innerHTML = `
          <div class="min-w-0">
            <div class="font-bold text-sm truncate">${c.name}</div>
            <p class="text-xs text-app-muted truncate">${c.desc}</p>
            <span class="text-[10px] font-mono text-app-accent">${c.members?.length || 1} • ${c.code}</span>
          </div>
          <button type="button" class="px-3.5 py-1.5 rounded-xl bg-app-accent text-white text-xs font-semibold shrink-0">${t("join")}</button>
        `;
        card.querySelector("button").onclick = async () => {
          if (!isJoined) {
            await updateDoc(doc(db, "servers", docSnap.id), { members: arrayUnion(currentUserData.uid) });
            await updateDoc(doc(db, "users", currentUserData.uid), { servers: arrayUnion(docSnap.id) });
          }
          closeModal("explorer-modal");
        };
        list.appendChild(card);
      });
    };

    window.openCreateGroupModal = () => document.getElementById("create-group-modal").classList.remove("hidden");

    window.createGroupChat = async () => {
      if (!currentUserData) return;
      const name = document.getElementById("new-group-name").value.trim();
      let memberCode = document.getElementById("new-group-member-id").value.trim();
      if (!name) return;

      const members = [currentUserData.uid];
      if (memberCode) {
        if (!memberCode.startsWith("#")) memberCode = "#" + memberCode;
        const snap = await getDocs(query(collection(db, "users"), where("customId", "==", memberCode)));
        if (!snap.empty) members.push(snap.docs[0].data().uid);
      }
      const grpRef = await addDoc(collection(db, "groups"), { name, code: generateRandomCode("GRP-", 5).toUpperCase(), members });
      for (const uid of members) await updateDoc(doc(db, "users", uid), { groups: arrayUnion(grpRef.id) }).catch(() => {});
      document.getElementById("new-group-name").value = "";
      document.getElementById("new-group-member-id").value = "";
      closeModal("create-group-modal");
    };

    async function loadGroups() {
      if (!currentUserData) return;
      const sec = document.getElementById("groups-section");
      const list = document.getElementById("groups-list");
      const countEl = document.getElementById("groups-count");
      const grpIds = currentUserData.groups || [];
      countEl.textContent = grpIds.length;
      if (grpIds.length === 0) { sec.classList.add("hidden"); return; }
      sec.classList.remove("hidden");
      list.innerHTML = "";

      for (const id of grpIds) {
        const snap = await getDoc(doc(db, "groups", id));
        if (!snap.exists()) continue;
        const grp = { id: snap.id, ...snap.data() };
        const roomId = `grp_${grp.id}`;
        watchRoomForNotifications(roomId);
        const unread = unreadByRoom[roomId] || 0;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `w-full p-2.5 rounded-2xl flex items-center justify-between gap-2 text-left transition ${
          currentRoom?.id === roomId ? "bg-app-accent-soft border border-indigo-500/30" : "hover:bg-app-elevated/60"
        }`;
        btn.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center shrink-0">${grp.name.slice(0, 2).toUpperCase()}</div>
            <div class="min-w-0">
              <div class="font-semibold text-sm truncate">${grp.name}</div>
              <div class="text-[11px] font-mono text-app-muted">${grp.members.length} • ${grp.code}</div>
            </div>
          </div>
          <span data-unread-badge="${roomId}" class="${unread > 0 ? "" : "hidden"} px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white shrink-0">${unread}</span>
        `;
        btn.onclick = () => openRoom({ type: "group", id: roomId, groupId: grp.id, title: grp.name, subtitle: `${grp.members.length} • ${grp.code}`, code: grp.code });
        list.appendChild(btn);
      }
    }

    async function loadContacts() {
      if (!currentUserData) return;
      const listEl = document.getElementById("contacts-list");
      const countEl = document.getElementById("contacts-count");
      const contactUids = currentUserData.contacts || [];
      countEl.textContent = contactUids.length;
      if (contactUids.length === 0) return;

      const fragment = document.createDocumentFragment();
      for (const uid of contactUids) {
        const snap = await getDoc(doc(db, "users", uid));
        if (!snap.exists()) continue;
        const peer = snap.data();
        const online = isUserTrulyOnline(peer);
        const roomId = [currentUserData.customId, peer.customId].sort().join("_");
        watchRoomForNotifications(roomId);
        const unread = unreadByRoom[roomId] || 0;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `w-full p-2.5 rounded-2xl flex items-center justify-between gap-2 text-left transition ${
          currentRoom?.id === roomId ? "bg-app-accent-soft border border-indigo-500/30" : "hover:bg-app-elevated/60"
        }`;
        btn.onclick = () => openRoom({
          type: "dm", id: roomId, title: peer.username, subtitle: peer.customId, avatar: peer.avatar, peerUid: peer.uid, code: peer.customId
        });

        const avatarHtml = peer.avatar
          ? `<img src="${peer.avatar}" class="w-10 h-10 rounded-full object-cover border border-app shrink-0" />`
          : `<div class="w-10 h-10 rounded-full bg-app-accent text-white font-bold flex items-center justify-center shrink-0">${peer.username.charAt(0).toUpperCase()}</div>`;
        const dotColor = online ? "bg-emerald-400" : "bg-slate-500";
        const nickPart = (peer.nickname && gOpt("g17_show_nick")) ? ` • @${peer.nickname}` : "";

        btn.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="relative shrink-0">
              ${avatarHtml}
              <span class="w-2.5 h-2.5 rounded-full ${dotColor} border-2 border-[#10172c] absolute bottom-0 right-0"></span>
            </div>
            <div class="min-w-0">
              <div class="font-semibold text-sm truncate">${peer.username}${nickPart}</div>
              <div class="text-[10px] ${online ? "text-emerald-400" : "text-app-muted"} truncate">${online ? t("online") : t("offline")} • <span class="font-mono">${peer.customId}</span></div>
            </div>
          </div>
          <span data-unread-badge="${roomId}" class="${unread > 0 ? "" : "hidden"} px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white shrink-0">${unread}</span>
        `;
        fragment.appendChild(btn);
      }
      listEl.innerHTML = "";
      listEl.appendChild(fragment);
    }

    window.searchUserByID = async (e) => {
      e.preventDefault();
      let raw = document.getElementById("search-id-input").value.trim();
      if (!raw || !currentUserData) return;
      const code = raw.startsWith("#") ? raw : "#" + raw;
      if (code === currentUserData.customId) { showToast("Öz #ID kodundur"); return; }

      const snap = await getDocs(query(collection(db, "users"), where("customId", "==", code)));
      if (snap.empty) { showToast(`${code} tapılmadı`); return; }

      const peer = snap.docs[0].data();
      await updateDoc(doc(db, "users", currentUserData.uid), { contacts: arrayUnion(peer.uid) });
      document.getElementById("search-id-input").value = "";
      openRoom({
        type: "dm", id: [currentUserData.customId, peer.customId].sort().join("_"),
        title: peer.username, subtitle: peer.customId, avatar: peer.avatar, peerUid: peer.uid, code: peer.customId
      });
    };

    function openRoom(room) {
      if (!currentUserData) return;
      currentRoom = room;
      clearReply();
      markRoomAsRead(room.id);
      listenToRoomTyping(room.id);

      if (unsubscribePeerPresence) unsubscribePeerPresence();
      const dotEl = document.getElementById("peer-status-dot");
      const presTextEl = document.getElementById("peer-presence-text");

      if (room.type === "dm" && room.peerUid) {
        dotEl.classList.remove("hidden");
        unsubscribePeerPresence = onSnapshot(doc(db, "users", room.peerUid), (snap) => {
          if (!snap.exists()) return;
          const pData = snap.data();
          const online = isUserTrulyOnline(pData);
          dotEl.className = `w-2.5 h-2.5 rounded-full ${online ? "bg-emerald-400" : "bg-slate-500"} border-2 border-[#10172c] absolute bottom-0 right-0`;
          const nickSuffix = (pData.nickname && gOpt("g17_show_nick")) ? ` (@${pData.nickname})` : "";
          presTextEl.textContent = `• ${online ? t("online") : t("offline")}`;
          presTextEl.className = online ? "text-emerald-400" : "text-app-muted";
          document.getElementById("peer-username").textContent = `${pData.username}${nickSuffix}`;
        });
      } else {
        dotEl.classList.add("hidden");
        presTextEl.textContent = "";
      }

      document.body.classList.add("mobile-chat-open");
      document.getElementById("empty-chat-state").classList.add("hidden");
      document.getElementById("active-chat-container").classList.remove("hidden");
      document.getElementById("peer-username").textContent = room.title;
      document.getElementById("peer-custom-id").textContent = room.subtitle;
      document.getElementById("group-settings-btn").classList.toggle("hidden", room.type !== "group");

      const img = document.getElementById("peer-avatar-img");
      const fb = document.getElementById("peer-avatar-fallback");
      if (room.avatar) { img.src = room.avatar; img.classList.remove("hidden"); fb.classList.add("hidden"); }
      else { img.classList.add("hidden"); fb.classList.remove("hidden"); fb.textContent = room.type === "channel" ? "#" : room.type === "group" ? "G" : room.title.charAt(0).toUpperCase(); }

      if (unsubscribeActiveMessages) unsubscribeActiveMessages();
      unsubscribeActiveMessages = onSnapshot(query(collection(db, "chats", room.id, "messages"), orderBy("createdAt", "asc")), (snapshot) => {
        if (!currentUserData) return;
        markRoomAsRead(room.id);
        const box = document.getElementById("messages-box");
        box.innerHTML = "";

        snapshot.forEach((docSnap) => {
          const m = docSnap.data();
          const createdAtMs = m.createdAt?.toMillis ? m.createdAt.toMillis() : Number(m.createdAt) || 0;
          if (createdAtMs && createdAtMs + 5 * 24 * 60 * 60 * 1000 <= Date.now()) return;
          const isMe = m.senderId === currentUserData.uid;
          const timeStr = (gOpt("g16_timestamps") && m.createdAt?.toDate)
            ? m.createdAt.toDate().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

          const row = document.createElement("div");
          row.className = `flex flex-col ${isMe ? "items-end" : "items-start"} msg-animate group`;

          if (!isMe && currentRoom.type !== "dm") {
            const senderTag = document.createElement("button");
            senderTag.type = "button";
            senderTag.className = "text-[11px] font-semibold text-app-accent mb-0.5 px-1 hover:underline";
            senderTag.textContent = m.senderName || "";
            senderTag.onclick = () => { if (m.senderId) openProfileView(m.senderId); };
            row.appendChild(senderTag);
          }

          const bubble = document.createElement("div");
          bubble.className = `msg-bubble-pad max-w-[85%] sm:max-w-[70%] px-3.5 py-2.5 rounded-2xl text-sm break-words shadow-sm ${
            m.type === "sticker" ? "bg-transparent shadow-none p-0" : isMe ? "bubble-me rounded-br-sm" : "bubble-other rounded-bl-sm"
          }`;

          if (m.replyTo) {
            const rep = document.createElement("div");
            rep.className = "text-[11px] px-2.5 py-1 mb-1.5 rounded-lg bg-black/20 border-l-2 border-white/60 opacity-90 truncate";
            rep.textContent = `↪ ${m.replyTo}`;
            bubble.appendChild(rep);
          }

          if (m.type === "audio" && (m.audioUrl || m.audioDataUrl)) {
            const wrap = document.createElement("div");
            wrap.className = "flex flex-col gap-1.5 min-w-[200px] sm:min-w-[230px]";
            wrap.innerHTML = `<div class="flex items-center justify-between gap-2 text-[11px] font-semibold"><span>🎙 ${t("voiceMsg")}</span><span class="font-mono opacity-85">${m.duration || ""}</span></div>`;
            const aud = document.createElement("audio");
            aud.controls = true; aud.preload = "metadata"; aud.src = m.audioUrl || m.audioDataUrl; aud.className = "w-full h-8 max-w-full";
            wrap.appendChild(aud);
            bubble.appendChild(wrap);
          } else if (m.type === "image") {
            const pic = document.createElement("img");
            pic.src = m.mediaUrl; pic.className = "max-h-64 rounded-xl object-contain cursor-pointer";
            pic.onclick = () => window.open(m.mediaUrl, "_blank");
            bubble.appendChild(pic);
          } else if (m.type === "video") {
            const vidContainer = document.createElement("div");
            vidContainer.className = "w-64 sm:w-72 rounded-xl overflow-hidden bg-black";
            const ytMatch = m.mediaUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
            vidContainer.innerHTML = ytMatch
          ? `<iframe class="w-full h-40" src="https://www.youtube.com/embed/${ytMatch[1]}" frameborder="0" allowfullscreen></iframe>`
              : `<video src="${m.mediaUrl}" controls class="w-full max-h-52"></video>`;
            bubble.appendChild(vidContainer);
          } else if (m.type === "sticker") {
            bubble.innerHTML = `<div class="px-5 py-3 rounded-3xl bg-gradient-to-br ${m.stickerBg || "from-indigo-500 to-purple-600"} text-white text-center shadow-lg"><div class="text-4xl">${m.stickerEmoji}</div><div class="text-xs font-bold mt-1">${m.text}</div></div>`;
          } else {
            const txt = document.createElement("div");
            txt.textContent = m.text;
            bubble.appendChild(txt);
          }

          row.appendChild(bubble);
          const footer = document.createElement("div");
          footer.className = "flex items-center gap-2 mt-1 px-1 text-[10px] text-app-muted";
          const time = document.createElement("span"); time.textContent = timeStr;
          const timeLeftMs = createdAtMs ? createdAtMs + 5 * 24 * 60 * 60 * 1000 - Date.now() : Infinity;
          footer.appendChild(time);
          if (timeLeftMs > 0 && timeLeftMs <= 24 * 60 * 60 * 1000) {
            const expiry = document.createElement("span");
            expiry.className = "text-amber-300";
            expiry.textContent = `${Math.max(1, Math.ceil(timeLeftMs / (60 * 60 * 1000)))} saat sonra silinir`;
            footer.appendChild(expiry);
          }
          row.appendChild(footer);
          box.appendChild(row);
          if (createdAtMs) setTimeout(() => row.remove(), Math.max(0, createdAtMs + 5 * 24 * 60 * 60 * 1000 - Date.now()));
        });

        if (gOpt("g40_smart_scroll")) box.scrollTop = box.scrollHeight;
      });
    }

    window.closeMobileChat = () => document.body.classList.remove("mobile-chat-open");
    window.clearReply = () => { replyToMessage = null; document.getElementById("reply-preview-bar").classList.add("hidden"); };
    window.toggleStickerPanel = () => document.getElementById("sticker-emoji-panel").classList.toggle("hidden");

    window.switchMediaPickerTab = (tab) => {
      const isSt = tab === "stickers";
      document.getElementById("stickers-grid").classList.toggle("hidden", !isSt);
      document.getElementById("emojis-grid").classList.toggle("hidden", isSt);
      document.getElementById("tab-stickers").className = isSt ? "px-3 py-1 rounded-lg bg-app-accent text-white text-xs font-semibold" : "px-3 py-1 rounded-lg bg-app-input text-app-muted text-xs font-semibold";
      document.getElementById("tab-emojis").className = !isSt ? "px-3 py-1 rounded-lg bg-app-accent text-white text-xs font-semibold" : "px-3 py-1 rounded-lg bg-app-input text-app-muted text-xs font-semibold";
    };

    async function dispatchPayload(payload) {
      if (!currentRoom || !currentUserData) return;
      await addDoc(collection(db, "chats", currentRoom.id, "messages"), {
        senderId: currentUserData.uid, senderName: currentUserData.username,
        replyTo: replyToMessage || "", createdAt: serverTimestamp(), ...payload
      });
      await deleteDoc(doc(db, "chats", currentRoom.id, "typing", currentUserData.uid)).catch(() => {});
      clearReply();
      if (currentRoom.type === "dm" && currentRoom.peerUid) {
        await updateDoc(doc(db, "users", currentRoom.peerUid), { contacts: arrayUnion(currentUserData.uid) }).catch(() => {});
      }
    }

    window.sendMessage = async (e) => {
      e.preventDefault();
      if (!currentRoom || !currentUserData) { showToast("Əvvəl söhbət otağı seçin"); return; }
      const input = document.getElementById("message-input");
      const text = input.value.trim();
      if (!text) return;
      input.value = "";
      document.getElementById("sticker-emoji-panel").classList.add("hidden");
      await dispatchPayload({ type: "text", text });
    };

    async function sendSticker(st) {
      document.getElementById("sticker-emoji-panel").classList.add("hidden");
      await dispatchPayload({ type: "sticker", text: st.label, stickerEmoji: st.emoji, stickerBg: st.bg });
    }

    window.handleSendImage = async (e) => {
      const file = e.target.files[0];
      if (!file || !currentRoom || !currentUserData) return;
      const input = e.target;
      compressImage(file, 720, async (base64) => {
        try {
          const blob = dataUrlToBlob(base64);
          const imageFile = new File([blob], `image-${Date.now()}.jpg`, { type: blob.type || "image/jpeg" });
          const uploaded = await uploadTalkSevenMedia(imageFile, "chat-image");
          await dispatchPayload({ type: "image", text: "Image", mediaUrl: uploaded.mediaUrl, storagePath: uploaded.storagePath });
        } catch (error) {
          console.error("Image upload failed", error);
          showToast(`Şəkil göndərilmədi: ${error.message || "server xətası"}`);
        } finally { input.value = ""; }
      });
    };

    window.openVideoModal = () => {
      selectedChatVideoFile = null;
      document.getElementById("chat-video-file").value = "";
      document.getElementById("selected-video-name").textContent = "";
      document.getElementById("video-modal").classList.remove("hidden");
    };

    window.updateSelectedVideoName = (event) => {
      selectedChatVideoFile = event.target.files?.[0] || null;
      document.getElementById("selected-video-name").textContent = selectedChatVideoFile?.name || "";
    };

    window.sendVideoFile = async () => {
      if (!currentRoom || !currentUserData) { showToast("Əvvəl söhbət seçin."); return; }
      const file = selectedChatVideoFile;
      if (!file) { showToast("Göndərmək üçün MP4 video seçin."); return; }
      if (!(file.type === "video/mp4" || file.name.toLowerCase().endsWith(".mp4")) || file.size > 25 * 1024 * 1024) {
        showToast("25 MB-dan kiçik MP4 fayl seçin."); return;
      }
      const sendButton = document.querySelector('#video-modal button[onclick="sendVideoFile()"]');
      sendButton.disabled = true; sendButton.textContent = "Yüklənir…";
      const roomId = currentRoom.id;
      const senderUid = currentUserData.uid;
      try {
        const uploaded = await uploadTalkSevenMedia(file, "chat-video");
        if (currentRoom?.id !== roomId || currentUserData?.uid !== senderUid) {
          showToast("Söhbət dəyişib. Video əvvəlki söhbətə göndərilmədi.");
          return;
        }
        await dispatchPayload({ type: "video", text: file.name, mediaUrl: uploaded.mediaUrl, mediaType: "video/mp4", storagePath: uploaded.storagePath });
        closeModal("video-modal");
        selectedChatVideoFile = null;
        document.getElementById("chat-video-file").value = "";
        document.getElementById("selected-video-name").textContent = "";
        showToast("Video göndərildi.");
      } catch (error) {
        console.error("Chat video upload failed", error);
        showToast(`Video yüklənmədi: ${error.message || "server xətası"}`);
      } finally {
        sendButton.disabled = false; sendButton.textContent = "Videonu göndər";
      }
    };

    function compressImage(file, maxWidth, callback) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = img.width * scale; canvas.height = img.height * scale;
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          callback(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }

    function renderGeneral46Grid() {
      const grid = document.getElementById("general-45-grid");
      grid.innerHTML = "";
      GENERAL_46_OPTIONS.forEach(([key, label], idx) => {
        const card = document.createElement("label");
        card.className = "p-3 rounded-2xl bg-app-input border border-app flex items-center justify-between gap-2 cursor-pointer text-xs";
        card.innerHTML = `<span class="font-medium leading-snug"><span class="font-mono text-app-accent mr-1">${idx + 1}.</span>${label}</span>`;
        const cb = document.createElement("input");
        cb.type = "checkbox"; cb.checked = Boolean(generalSettingsState[key]); cb.className = "w-4 h-4 accent-indigo-500 shrink-0";
        cb.onchange = () => { generalSettingsState[key] = cb.checked; localStorage.setItem("hexachat_g46", JSON.stringify(generalSettingsState)); applyTranslations(); };
        card.appendChild(cb);
        grid.appendChild(card);
      });
    }

    window.switchSettingsTab = (tabName) => {
      ["profile", "general45", "appearance"].forEach((sKey) => {
        document.getElementById(`stab-${sKey}`).classList.toggle("hidden", sKey !== tabName);
      });
      document.querySelectorAll("[data-stab]").forEach((btn) => {
        const active = btn.getAttribute("data-stab") === tabName;
        btn.className = active
          ? "px-3 py-2 rounded-xl bg-app-accent text-white text-xs font-semibold text-left whitespace-nowrap"
          : "px-3 py-2 rounded-xl text-app-muted hover:text-app-main text-xs font-medium text-left whitespace-nowrap";
      });
    };

    window.openSettings = (initialTab = "profile") => {
      if (!currentUserData) return;
      pendingAvatarBase64 = currentUserData.avatar || "";
      document.getElementById("settings-username-input").value = currentUserData.username || "";
      document.getElementById("settings-nickname-input").value = currentUserData.nickname || "";
      document.getElementById("settings-bio-input").value = currentUserData.bio || "";
      document.getElementById("settings-hobbies-input").value = Array.isArray(currentUserData.hobbies) ? currentUserData.hobbies.join(", ") : "";
      document.getElementById("settings-city-input").value = currentUserData.city || "";
      document.getElementById("language-select").value = currentLang;
      renderGeneral46Grid();
      updateSettingsAvatarPreview();
      switchSettingsTab(initialTab);
      document.getElementById("settings-modal").classList.remove("hidden");
    };

    function updateSettingsAvatarPreview() {
      const img = document.getElementById("settings-avatar-img");
      const fb = document.getElementById("settings-avatar-fallback");
      if (pendingAvatarBase64) { img.src = pendingAvatarBase64; img.classList.remove("hidden"); fb.classList.add("hidden"); }
      else { img.classList.add("hidden"); fb.classList.remove("hidden"); fb.textContent = (currentUserData?.username || "?").charAt(0).toUpperCase(); }
    }

    window.handleAvatarUpload = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      compressImage(file, 200, (base64) => { pendingAvatarBase64 = base64; updateSettingsAvatarPreview(); });
    };

    window.removeAvatar = () => { pendingAvatarBase64 = ""; updateSettingsAvatarPreview(); };

    window.saveProfileSettings = async () => {
      if (!currentUserData) return;
      const newName = document.getElementById("settings-username-input").value.trim();
      if (!newName) return;
      const nickname = document.getElementById("settings-nickname-input").value.trim();
      const bio = document.getElementById("settings-bio-input").value.trim();
      const hobbies = document.getElementById("settings-hobbies-input").value.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 12);
      const city = document.getElementById("settings-city-input").value.trim();

      await updateDoc(doc(db, "users", currentUserData.uid), { username: newName, nickname, bio, hobbies, city, avatar: pendingAvatarBase64 });
      localStorage.setItem("hexachat_g46", JSON.stringify(generalSettingsState));
      closeModal("settings-modal");
      showToast(t("saveChanges"));
    };

    window.logoutUser = async () => {
      cancelVoiceRecording();
      await endActiveCall();
      await setPresence(false);
      stopPresenceHeartbeat();
      if (unsubscribeActiveMessages) unsubscribeActiveMessages();
      if (unsubscribeUserDoc) unsubscribeUserDoc();
      if (unsubscribeTyping) unsubscribeTyping();
      if (unsubscribePeerPresence) unsubscribePeerPresence();
      if (unsubscribeIncomingCalls) unsubscribeIncomingCalls();
      await signOut(auth);
      closeModal("settings-modal");
    };
