// =============================================================================
//  clasificacion.js — la página de la clasificación mundial de Modo Avión
// -----------------------------------------------------------------------------
//  Pide las tablas al servidor (servidor/clasificacion: un Worker de
//  Cloudflare) y las enseña. Las banderas (banderas.webp) y los nombres de los
//  países y de los juegos en los diez idiomas (datos.json) salen del juego.
//  Todo lo que viene del servidor se pone como texto (nunca como HTML).
// =============================================================================
'use strict';

const SERVIDOR_WEB = 'https://modoavion-clasificacion.testerjuegos1.workers.dev';

// Para probarla en este ordenador: ?servidor=http://127.0.0.1:8787 (solo si la
// página también es local).
function servidor() {
    const otro = new URLSearchParams(location.search).get('servidor');
    const local = h => /^(127\.0\.0\.1|localhost)$/.test(h);
    if (otro && local(location.hostname) && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(otro)) return otro;
    return SERVIDOR_WEB;
}

const IDIOMAS = ['es', 'en', 'zh', 'hi', 'ar', 'fr', 'bn', 'pt', 'ru', 'id'];
const NOMBRE_IDIOMA = {
    es: 'Español', en: 'English', zh: '中文', hi: 'हिन्दी', ar: 'العربية', fr: 'Français', bn: 'বাংলা',
    pt: 'Português', ru: 'Русский', id: 'Bahasa Indonesia',
};
// Las cifras, como en el juego (las de siempre, también en árabe y bengalí).
const LOCALE = {
    es: 'es-ES', en: 'en-GB', zh: 'zh-CN', hi: 'hi-IN-u-nu-latn', ar: 'ar-u-nu-latn', fr: 'fr-FR', bn: 'bn-u-nu-latn',
    pt: 'pt-BR', ru: 'ru-RU', id: 'id-ID',
};
const METROS = { es: 'm', en: 'm', zh: '米', hi: 'मी', ar: 'م', fr: 'm', bn: 'মি', pt: 'm', ru: 'м', id: 'm' };

// Los textos de la página. (Los nombres de los ajustes, como en el juego.)
const T = {
    es: {
        titulo: 'Clasificación mundial', idioma: 'Idioma', pais: 'País', mundo: 'Todo el mundo', periodo: 'Periodo',
        semana: 'Esta semana', mes: 'Este mes', siempre: 'Siempre', dia: 'Día', hoy: 'Hoy', ayer: 'Ayer', juego: 'Juego',
        modo: 'Modo', jugador: 'Jugador', marca: 'Marca', fecha: 'Fecha', jugadores: 'Jugadores: %d',
        cargando: 'Cargando…', vacio: 'Todavía no hay nadie en esta tabla.', vacioFiltro: 'Nadie con estos filtros.',
        vacioComo: 'Ponte un nombre en el juego, juega con internet y sé el primero.',
        error: 'Ahora mismo no se puede cargar la clasificación. Prueba dentro de un rato.', reintentar: 'Reintentar',
        sinRetos: 'Estos días aún no hay récords del reto del día.', sinRecreativos: 'Aún no hay récords de los recreativos.',
        avisar: 'Avisar de este nombre',
        confirmar: '¿Avisar de que «%s» no es un nombre apropiado? Si avisan varias personas, deja de salir.',
        gracias: 'Gracias por avisar.', puesto: 'Puesto %d',
        comoTitulo: '¿Cómo salgo aquí?',
        comoTexto: 'La clasificación viene encendida en el juego: basta con ponerte un nombre (el juego te lo pide la primera vez que lo abres) y elegir tu país. Tus récords de VECTOR RUNNER, del reto del día y de los recreativos se mandan solos cuando hay internet. Se quita en Ajustes, en «Clasificación mundial».',
        privTitulo: 'Lo que se publica',
        privTexto: 'Solo el nombre que elijas, tu país y tus récords con su fecha. Nada más. Para quitarlos: en el juego, Logros → «Quitar mis récords de la web».',
        privEnlace: 'Política de privacidad', descubre: 'Descubre Modo Avión y Viajes',
    },
    en: {
        titulo: 'World leaderboard', idioma: 'Language', pais: 'Country', mundo: 'Whole world', periodo: 'Period',
        semana: 'This week', mes: 'This month', siempre: 'All time', dia: 'Day', hoy: 'Today', ayer: 'Yesterday', juego: 'Game',
        modo: 'Mode', jugador: 'Player', marca: 'Record', fecha: 'Date', jugadores: 'Players: %d',
        cargando: 'Loading…', vacio: 'Nobody on this board yet.', vacioFiltro: 'Nobody with these filters.',
        vacioComo: 'Set a name in the game, play with internet on and be the first.',
        error: 'The leaderboard can’t be loaded right now. Try again in a while.', reintentar: 'Try again',
        sinRetos: 'No daily challenge records these days yet.', sinRecreativos: 'No arcade records yet.',
        avisar: 'Report this name',
        confirmar: 'Report that “%s” is not an appropriate name? If several people report it, it stops showing.',
        gracias: 'Thanks for letting us know.', puesto: 'Position %d',
        comoTitulo: 'How do I get on here?',
        comoTexto: 'The leaderboard is on by default in the game: just set a name (the game asks the first time you open it) and choose your country. Your records in VECTOR RUNNER, the daily challenge and the arcade games are sent automatically when there’s internet. You can turn it off in Settings, under “World leaderboard”.',
        privTitulo: 'What gets published',
        privTexto: 'Only the name you choose, your country and your records with their dates. Nothing else. To remove them: in the game, Achievements → “Remove my records from the website”.',
        privEnlace: 'Privacy policy', descubre: 'Discover Modo Avión y Viajes',
    },
    zh: {
        titulo: '全球排行榜', idioma: '语言', pais: '国家', mundo: '全世界', periodo: '时间',
        semana: '本周', mes: '本月', siempre: '全部', dia: '日期', hoy: '今天', ayer: '昨天', juego: '游戏',
        modo: '模式', jugador: '玩家', marca: '纪录', fecha: '日期', jugadores: '玩家：%d',
        cargando: '加载中…', vacio: '这个榜单上还没有人。', vacioFiltro: '没有符合条件的玩家。',
        vacioComo: '在游戏中起个名字，联网游玩，成为第一名吧。',
        error: '现在无法加载排行榜，请稍后再试。', reintentar: '重试',
        sinRetos: '这几天还没有每日挑战的纪录。', sinRecreativos: '还没有街机游戏的纪录。',
        avisar: '举报这个名字',
        confirmar: '举报“%s”不是合适的名字吗？如果有多人举报，它将不再显示。',
        gracias: '谢谢你的举报。', puesto: '第 %d 名',
        comoTitulo: '怎样才能上榜？',
        comoTexto: '游戏中的全球排行榜默认开启：只需起个名字（第一次打开游戏时会请你填写）并选择你的国家。有网络时，你在 VECTOR RUNNER、每日挑战和街机游戏中的纪录会自动发送。可以在“设置”的“全球排行榜”中关闭。',
        privTitulo: '会发布哪些内容',
        privTexto: '只有你选择的名字、你的国家，以及你的纪录和日期。仅此而已。要删除它们：在游戏中进入“成就”→“从网站上删除我的纪录”。',
        privEnlace: '隐私政策', descubre: '了解 Modo Avión y Viajes',
    },
    hi: {
        titulo: 'विश्व लीडरबोर्ड', idioma: 'भाषा', pais: 'देश', mundo: 'पूरी दुनिया', periodo: 'अवधि',
        semana: 'इस हफ़्ते', mes: 'इस महीने', siempre: 'हमेशा', dia: 'दिन', hoy: 'आज', ayer: 'कल', juego: 'खेल',
        modo: 'मोड', jugador: 'खिलाड़ी', marca: 'रिकॉर्ड', fecha: 'तारीख़', jugadores: 'खिलाड़ी: %d',
        cargando: 'लोड हो रहा है…', vacio: 'इस तालिका में अभी कोई नहीं है।', vacioFiltro: 'इन फ़िल्टरों के साथ कोई नहीं।',
        vacioComo: 'खेल में अपना नाम रखें, इंटरनेट के साथ खेलें और पहले बनें।',
        error: 'अभी लीडरबोर्ड लोड नहीं हो पा रहा। थोड़ी देर बाद फिर कोशिश करें।', reintentar: 'फिर कोशिश करें',
        sinRetos: 'इन दिनों आज की चुनौती के अभी कोई रिकॉर्ड नहीं हैं।', sinRecreativos: 'आर्केड खेलों के अभी कोई रिकॉर्ड नहीं हैं।',
        avisar: 'इस नाम की शिकायत करें',
        confirmar: 'क्या शिकायत करें कि «%s» उचित नाम नहीं है? कई लोग शिकायत करें तो यह दिखना बंद हो जाता है।',
        gracias: 'बताने के लिए धन्यवाद।', puesto: 'स्थान %d',
        comoTitulo: 'मैं यहाँ कैसे आऊँ?',
        comoTexto: 'खेल में विश्व लीडरबोर्ड शुरू से चालू रहता है: बस एक नाम रखें (खेल पहली बार खोलने पर पूछता है) और अपना देश चुनें। इंटरनेट होने पर VECTOR RUNNER, आज की चुनौती और आर्केड खेलों में आपके रिकॉर्ड अपने-आप भेजे जाते हैं। इसे सेटिंग्स में «विश्व लीडरबोर्ड» से बंद कर सकते हैं।',
        privTitulo: 'क्या प्रकाशित होता है',
        privTexto: 'सिर्फ़ आपका चुना हुआ नाम, आपका देश और तारीख़ के साथ आपके रिकॉर्ड। और कुछ नहीं। उन्हें हटाने के लिए: खेल में उपलब्धियाँ → «वेबसाइट से मेरे रिकॉर्ड हटाएँ»।',
        privEnlace: 'निजता नीति', descubre: 'Modo Avión y Viajes देखें',
    },
    ar: {
        titulo: 'الترتيب العالمي', idioma: 'اللغة', pais: 'البلد', mundo: 'العالم كله', periodo: 'المدة',
        semana: 'هذا الأسبوع', mes: 'هذا الشهر', siempre: 'دائمًا', dia: 'اليوم', hoy: 'اليوم', ayer: 'أمس', juego: 'اللعبة',
        modo: 'النمط', jugador: 'اللاعب', marca: 'الرقم القياسي', fecha: 'التاريخ', jugadores: 'اللاعبون: %d',
        cargando: 'جارٍ التحميل…', vacio: 'لا أحد في هذا الجدول بعد.', vacioFiltro: 'لا أحد بهذه المرشحات.',
        vacioComo: 'اختر اسمًا في اللعبة، والعب مع الإنترنت، وكن الأول.',
        error: 'لا يمكن تحميل الترتيب الآن. حاول بعد قليل.', reintentar: 'أعد المحاولة',
        sinRetos: 'لا توجد أرقام قياسية لتحدي اليوم في هذه الأيام بعد.', sinRecreativos: 'لا توجد أرقام قياسية لألعاب الأركيد بعد.',
        avisar: 'الإبلاغ عن هذا الاسم',
        confirmar: 'هل تريد الإبلاغ عن أن «%s» ليس اسمًا لائقًا؟ إذا أبلغ عنه عدة أشخاص يتوقف ظهوره.',
        gracias: 'شكرًا على الإبلاغ.', puesto: 'المركز %d',
        comoTitulo: 'كيف أظهر هنا؟',
        comoTexto: 'الترتيب العالمي مُفعّل في اللعبة من البداية: يكفي أن تختار اسمًا (تطلبه اللعبة أول مرة تفتحها) وأن تختار بلدك. تُرسل أرقامك القياسية في VECTOR RUNNER وتحدي اليوم وألعاب الأركيد تلقائيًا عند توفر الإنترنت. ويمكنك إيقافه من الإعدادات، في «الترتيب العالمي».',
        privTitulo: 'ما الذي يُنشر',
        privTexto: 'فقط الاسم الذي تختاره وبلدك وأرقامك القياسية مع تواريخها. لا شيء غير ذلك. لحذفها: في اللعبة، الإنجازات ← «احذف أرقامي القياسية من الموقع».',
        privEnlace: 'سياسة الخصوصية', descubre: 'اكتشف Modo Avión y Viajes',
    },
    fr: {
        titulo: 'Classement mondial', idioma: 'Langue', pais: 'Pays', mundo: 'Le monde entier', periodo: 'Période',
        semana: 'Cette semaine', mes: 'Ce mois-ci', siempre: 'Depuis toujours', dia: 'Jour', hoy: 'Aujourd’hui', ayer: 'Hier',
        juego: 'Jeu', modo: 'Mode', jugador: 'Joueur', marca: 'Record', fecha: 'Date', jugadores: 'Joueurs\u00a0: %d',
        cargando: 'Chargement…', vacio: 'Personne dans ce classement pour l’instant.', vacioFiltro: 'Personne avec ces filtres.',
        vacioComo: 'Choisissez un nom dans le jeu, jouez avec Internet et soyez le premier.',
        error: 'Impossible de charger le classement pour le moment. Réessayez un peu plus tard.', reintentar: 'Réessayer',
        sinRetos: 'Pas encore de records du défi du jour ces jours-ci.', sinRecreativos: 'Pas encore de records des jeux d’arcade.',
        avisar: 'Signaler ce nom',
        confirmar: 'Signaler que «\u00a0%s\u00a0» n’est pas un nom approprié\u00a0? Si plusieurs personnes le signalent, il n’apparaît plus.',
        gracias: 'Merci de nous l’avoir signalé.', puesto: 'Place %d',
        comoTitulo: 'Comment apparaître ici\u00a0?',
        comoTexto: 'Dans le jeu, le classement est activé au départ\u00a0: il suffit de choisir un nom (le jeu le demande la première fois que vous l’ouvrez) et votre pays. Vos records de VECTOR RUNNER, du défi du jour et des jeux d’arcade sont envoyés tout seuls quand il y a Internet. On peut le désactiver dans les Réglages, à «\u00a0Classement mondial\u00a0».',
        privTitulo: 'Ce qui est publié',
        privTexto: 'Seulement le nom que vous choisissez, votre pays et vos records avec leur date. Rien d’autre. Pour les retirer\u00a0: dans le jeu, Succès → «\u00a0Retirer mes records du site\u00a0».',
        privEnlace: 'Politique de confidentialité', descubre: 'Découvrir Modo Avión y Viajes',
    },
    bn: {
        titulo: 'বিশ্ব লিডারবোর্ড', idioma: 'ভাষা', pais: 'দেশ', mundo: 'সারা বিশ্ব', periodo: 'সময়',
        semana: 'এই সপ্তাহ', mes: 'এই মাস', siempre: 'সব সময়', dia: 'দিন', hoy: 'আজ', ayer: 'গতকাল', juego: 'গেম',
        modo: 'মোড', jugador: 'খেলোয়াড়', marca: 'রেকর্ড', fecha: 'তারিখ', jugadores: 'খেলোয়াড়: %d',
        cargando: 'লোড হচ্ছে…', vacio: 'এই তালিকায় এখনো কেউ নেই।', vacioFiltro: 'এই ফিল্টারে কেউ নেই।',
        vacioComo: 'গেমে একটি নাম দিন, ইন্টারনেটসহ খেলুন আর প্রথম হোন।',
        error: 'এখন লিডারবোর্ড লোড করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।', reintentar: 'আবার চেষ্টা করুন',
        sinRetos: 'এই কদিনে আজকের চ্যালেঞ্জের এখনো কোনো রেকর্ড নেই।', sinRecreativos: 'আর্কেড গেমের এখনো কোনো রেকর্ড নেই।',
        avisar: 'এই নামটি রিপোর্ট করুন',
        confirmar: '«%s» উপযুক্ত নাম নয় বলে রিপোর্ট করবেন? কয়েকজন রিপোর্ট করলে এটি আর দেখা যায় না।',
        gracias: 'জানানোর জন্য ধন্যবাদ।', puesto: 'স্থান %d',
        comoTitulo: 'আমি এখানে কীভাবে আসব?',
        comoTexto: 'গেমে বিশ্ব লিডারবোর্ড শুরু থেকেই চালু থাকে: শুধু একটি নাম দিন (গেমটি প্রথমবার খুললে তা চায়) আর আপনার দেশ বাছুন। ইন্টারনেট থাকলে VECTOR RUNNER, আজকের চ্যালেঞ্জ ও আর্কেড গেমে আপনার রেকর্ড নিজে থেকেই পাঠানো হয়। সেটিংসে «বিশ্ব লিডারবোর্ড»-এ গিয়ে এটি বন্ধ করা যায়।',
        privTitulo: 'কী প্রকাশিত হয়',
        privTexto: 'শুধু আপনার বাছাই করা নাম, আপনার দেশ আর তারিখসহ আপনার রেকর্ড। আর কিছু না। সরাতে: গেমে অর্জন → «ওয়েবসাইট থেকে আমার রেকর্ড সরান»।',
        privEnlace: 'গোপনীয়তা নীতি', descubre: 'Modo Avión y Viajes দেখুন',
    },
    pt: {
        titulo: 'Classificação mundial', idioma: 'Idioma', pais: 'País', mundo: 'O mundo todo', periodo: 'Período',
        semana: 'Esta semana', mes: 'Este mês', siempre: 'Sempre', dia: 'Dia', hoy: 'Hoje', ayer: 'Ontem', juego: 'Jogo',
        modo: 'Modo', jugador: 'Jogador', marca: 'Recorde', fecha: 'Data', jugadores: 'Jogadores: %d',
        cargando: 'Carregando…', vacio: 'Ainda não há ninguém nesta tabela.', vacioFiltro: 'Ninguém com estes filtros.',
        vacioComo: 'Escolha um nome no jogo, jogue com internet e seja o primeiro.',
        error: 'Agora não é possível carregar a classificação. Tente daqui a pouco.', reintentar: 'Tentar de novo',
        sinRetos: 'Ainda não há recordes do desafio do dia nestes dias.', sinRecreativos: 'Ainda não há recordes dos fliperamas.',
        avisar: 'Denunciar este nome',
        confirmar: 'Denunciar que «%s» não é um nome apropriado? Se várias pessoas denunciarem, ele deixa de aparecer.',
        gracias: 'Obrigado por avisar.', puesto: '%dº lugar',
        comoTitulo: 'Como apareço aqui?',
        comoTexto: 'No jogo, a classificação vem ligada: basta escolher um nome (o jogo pede na primeira vez que você o abre) e o seu país. Seus recordes de VECTOR RUNNER, do desafio do dia e dos fliperamas são enviados sozinhos quando há internet. Dá para desligá-la nas Configurações, em «Classificação mundial».',
        privTitulo: 'O que é publicado',
        privTexto: 'Só o nome que você escolher, seu país e seus recordes com a data. Nada mais. Para removê-los: no jogo, Conquistas → «Remover meus recordes do site».',
        privEnlace: 'Política de privacidade', descubre: 'Conheça Modo Avión y Viajes',
    },
    ru: {
        titulo: 'Мировой рейтинг', idioma: 'Язык', pais: 'Страна', mundo: 'Весь мир', periodo: 'Период',
        semana: 'За неделю', mes: 'За месяц', siempre: 'За всё время', dia: 'День', hoy: 'Сегодня', ayer: 'Вчера', juego: 'Игра',
        modo: 'Режим', jugador: 'Игрок', marca: 'Рекорд', fecha: 'Дата', jugadores: 'Игроков: %d',
        cargando: 'Загрузка…', vacio: 'В этой таблице пока никого нет.', vacioFiltro: 'С такими фильтрами никого нет.',
        vacioComo: 'Впишите имя в игре, играйте с интернетом и станьте первым.',
        error: 'Сейчас не удаётся загрузить рейтинг. Попробуйте чуть позже.', reintentar: 'Повторить',
        sinRetos: 'В эти дни рекордов задания дня пока нет.', sinRecreativos: 'Рекордов в аркадах пока нет.',
        avisar: 'Пожаловаться на это имя',
        confirmar: 'Сообщить, что «%s» — неподходящее имя? Если пожалуются несколько человек, оно перестанет показываться.',
        gracias: 'Спасибо, что сообщили.', puesto: '%d-е место',
        comoTitulo: 'Как сюда попасть?',
        comoTexto: 'В игре мировой рейтинг включён по умолчанию: достаточно вписать имя (игра спросит его при первом запуске) и выбрать страну. Ваши рекорды в VECTOR RUNNER, задании дня и аркадах отправляются сами, когда есть интернет. Выключить его можно в настройках, в разделе «Мировой рейтинг».',
        privTitulo: 'Что публикуется',
        privTexto: 'Только выбранное вами имя, ваша страна и ваши рекорды с датами. Больше ничего. Чтобы удалить их: в игре «Достижения» → «Удалить мои рекорды с сайта».',
        privEnlace: 'Политика конфиденциальности', descubre: 'Узнать о Modo Avión y Viajes',
    },
    id: {
        titulo: 'Papan peringkat dunia', idioma: 'Bahasa', pais: 'Negara', mundo: 'Seluruh dunia', periodo: 'Periode',
        semana: 'Minggu ini', mes: 'Bulan ini', siempre: 'Sepanjang masa', dia: 'Hari', hoy: 'Hari ini', ayer: 'Kemarin',
        juego: 'Game', modo: 'Mode', jugador: 'Pemain', marca: 'Rekor', fecha: 'Tanggal', jugadores: 'Pemain: %d',
        cargando: 'Memuat…', vacio: 'Belum ada siapa pun di papan ini.', vacioFiltro: 'Tidak ada yang cocok dengan filter ini.',
        vacioComo: 'Isi nama di game, main dengan internet, dan jadilah yang pertama.',
        error: 'Papan peringkat tidak bisa dimuat sekarang. Coba lagi nanti.', reintentar: 'Coba lagi',
        sinRetos: 'Belum ada rekor tantangan harian beberapa hari ini.', sinRecreativos: 'Belum ada rekor game arkade.',
        avisar: 'Laporkan nama ini',
        confirmar: 'Laporkan bahwa «%s» bukan nama yang pantas? Jika beberapa orang melaporkannya, nama itu tidak ditampilkan lagi.',
        gracias: 'Terima kasih sudah memberi tahu.', puesto: 'Peringkat %d',
        comoTitulo: 'Bagaimana caranya muncul di sini?',
        comoTexto: 'Di game, papan peringkat dunia aktif sejak awal: cukup isi nama (game memintanya saat pertama kali dibuka) dan pilih negaramu. Rekormu di VECTOR RUNNER, tantangan harian, dan game arkade terkirim sendiri saat ada internet. Kamu bisa menonaktifkannya di Pengaturan, di «Papan peringkat dunia».',
        privTitulo: 'Apa yang diterbitkan',
        privTexto: 'Hanya nama yang kamu pilih, negaramu, dan rekormu beserta tanggalnya. Tidak ada yang lain. Untuk menghapusnya: di game, Pencapaian → «Hapus rekorku dari situs».',
        privEnlace: 'Kebijakan privasi', descubre: 'Kenali Modo Avión y Viajes',
    },
};

// ---------------------------------------------------------------------------
const $ = id => document.getElementById(id);
const estado = {
    idioma: 'es', pestana: 'vr', pais: '', periodo: 'todo',
    dia: '', reto: '', juego: '', variante: 0,
};
let DATOS = null;           // datos.json
let TABLAS = [];            // [{ tabla, jugadores }] de /v1/tablas
let pidiendo = 0;           // Para no pintar una respuesta vieja

function t(clave, ...args) {
    let s = (T[estado.idioma] || T.en)[clave] ?? T.en[clave] ?? clave;
    for (const a of args) s = s.replace(/%[sd]/, a);
    return s;
}
const iIdioma = () => Math.max(0, IDIOMAS.indexOf(estado.idioma));

function crear(etiqueta, clase, texto) {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
}

// --- Lo que se ve de cada cosa -------------------------------------------------
function nombrePais(iso) {
    const p = DATOS.paises[iso];
    return p ? p.n[iIdioma()] : iso;
}
function nombreJuego(id) {
    if (id === 'vectorrunner') return 'VECTOR RUNNER';
    const j = DATOS.juegos[id];
    return j ? j.n[iIdioma()] : id;
}
function nombreVariante(id, v) {
    const j = DATOS.juegos[id];
    return j && j.v[v] ? j.v[v][iIdioma()] : '';
}
function bandera(iso) {
    const p = iso && DATOS.paises[iso];
    if (!p) return crear('span', 'sin-bandera');
    const e = crear('span', 'bandera');
    const { cols } = DATOS.sprite;
    // (El dibujo va a la cuarta parte: celdas de 32×22, la bandera a 1 px.)
    e.style.backgroundPosition = `-${(p.i % cols) * 32 + 1}px -${Math.floor(p.i / cols) * 22 + 1}px`;
    e.title = nombrePais(iso);
    e.setAttribute('role', 'img');
    e.setAttribute('aria-label', nombrePais(iso));
    return e;
}
function numero(n) { return new Intl.NumberFormat(LOCALE[estado.idioma]).format(n); }
function marca(unidad, v) {
    if (unidad === 's') {
        const h = Math.floor(v / 3600), m = Math.floor(v / 60) % 60, s = v % 60;
        const dos = x => String(x).padStart(2, '0');
        return h ? `${h}:${dos(m)}:${dos(s)}` : `${m}:${dos(s)}`;
    }
    if (unidad === 'm') return numero(v) + '\u00a0' + METROS[estado.idioma];
    return numero(v);
}
function fecha(iso, corta) {
    const [a, m, d] = iso.split('-').map(Number);
    const f = new Date(a, m - 1, d);
    return new Intl.DateTimeFormat(LOCALE[estado.idioma], corta ? { day: 'numeric', month: 'short' } : { dateStyle: 'medium' }).format(f);
}
// AAAAMMDD de hoy (en este aparato) y de hace 'n' días.
function diaLocal(n) {
    const f = new Date();
    f.setDate(f.getDate() - (n || 0));
    return `${f.getFullYear()}${String(f.getMonth() + 1).padStart(2, '0')}${String(f.getDate()).padStart(2, '0')}`;
}
function nombreDia(aaaammdd) {
    if (aaaammdd === diaLocal(0)) return t('hoy');
    if (aaaammdd === diaLocal(1)) return t('ayer');
    const f = new Date(+aaaammdd.slice(0, 4), +aaaammdd.slice(4, 6) - 1, +aaaammdd.slice(6, 8));
    return new Intl.DateTimeFormat(LOCALE[estado.idioma], { weekday: 'short', day: 'numeric' }).format(f);
}

// --- Las tablas que hay ------------------------------------------------------
function retos() {
    // { 'AAAAMMDD': [{ tabla, juego, variante, jugadores }] }
    const r = {};
    for (const x of TABLAS) {
        const m = /^reto-(\d{8})-([a-z0-9]+)-(\d+)$/.exec(x.tabla);
        if (m) (r[m[1]] ||= []).push({ tabla: x.tabla, juego: m[2], variante: +m[3], jugadores: x.jugadores });
    }
    return r;
}
function recreativos() {
    // { juego: { variante: jugadores } }
    const r = {};
    for (const x of TABLAS) {
        const m = /^([a-z0-9]+)-(\d+)$/.exec(x.tabla);
        if (m && DATOS.juegos[m[1]]) (r[m[1]] ||= {})[+m[2]] = x.jugadores;
    }
    return r;
}

// La tabla que toca según lo elegido ('' si no hay ninguna).
function tablaElegida() {
    if (estado.pestana === 'vr') return 'vectorrunner';
    if (estado.pestana === 'retos') return estado.reto;
    return estado.juego ? `${estado.juego}-${estado.variante}` : '';
}

// --- Pintar --------------------------------------------------------------------
function chip(texto, pulsado, alPulsar, extra) {
    const b = crear('button', 'chip', texto);
    b.type = 'button';
    b.setAttribute('aria-pressed', pulsado ? 'true' : 'false');
    if (extra) b.append(crear('small', '', extra));
    b.addEventListener('click', alPulsar);
    return b;
}
function filaChips(etiqueta, chips) {
    const f = crear('div', 'fila-chips');
    f.append(crear('span', 'etiqueta', etiqueta), ...chips);
    return f;
}

function pintarEleccion() {
    const e = $('eleccion');
    e.replaceChildren();
    if (estado.pestana === 'retos') {
        const r = retos();
        const dias = Object.keys(r).sort().reverse();
        if (!dias.length) return;
        if (!r[estado.dia]) estado.dia = dias[0];
        const deHoy = r[estado.dia].sort((a, b) => nombreJuego(a.juego).localeCompare(nombreJuego(b.juego)));
        if (!deHoy.some(x => x.tabla === estado.reto)) estado.reto = deHoy[0].tabla;
        e.append(filaChips(t('dia'), dias.map(d => chip(nombreDia(d), d === estado.dia, () => {
            estado.dia = d; estado.reto = ''; cambiar();
        }))));
        e.append(filaChips(t('juego'), deHoy.map(x => {
            const v = nombreVariante(x.juego, x.variante);
            return chip(nombreJuego(x.juego) + (v ? ' · ' + v : ''), x.tabla === estado.reto, () => {
                estado.reto = x.tabla; cambiar();
            }, numero(x.jugadores));
        })));
    } else if (estado.pestana === 'recreativos') {
        const r = recreativos();
        const juegos = Object.keys(r).sort((a, b) => nombreJuego(a).localeCompare(nombreJuego(b), LOCALE[estado.idioma]));
        if (!juegos.length) return;
        if (!r[estado.juego]) { estado.juego = juegos[0]; estado.variante = +Object.keys(r[juegos[0]])[0]; }
        if (r[estado.juego][estado.variante] === undefined) estado.variante = +Object.keys(r[estado.juego])[0];
        e.append(filaChips(t('juego'), juegos.map(j => {
            const total = Object.values(r[j]).reduce((a, b) => a + b, 0);
            return chip(nombreJuego(j), j === estado.juego, () => {
                estado.juego = j; estado.variante = +Object.keys(r[j])[0]; cambiar();
            }, numero(total));
        })));
        const variantes = Object.keys(r[estado.juego]).map(Number).sort((a, b) => a - b);
        if (variantes.length > 1 || nombreVariante(estado.juego, variantes[0])) {
            e.append(filaChips(t('modo'), variantes.map(v => chip(nombreVariante(estado.juego, v) || String(v + 1),
                v === estado.variante, () => { estado.variante = v; cambiar(); }, numero(r[estado.juego][v])))));
        }
    }
}

function pintarAviso(titulo, texto, boton) {
    $('filas').replaceChildren();
    $('tabla').hidden = true;
    const a = $('aviso');
    a.replaceChildren(crear('strong', '', titulo));
    if (texto) a.append(crear('span', '', texto));
    if (boton) a.append(boton);
    a.hidden = false;
}

function pintarFilas(r) {
    const cuerpo = $('filas');
    cuerpo.replaceChildren();
    $('aviso').hidden = true;
    $('tabla').hidden = false;
    let puesto = 0, anterior = null;
    r.filas.forEach((f, i) => {
        // (Empatados, el mismo puesto.)
        if (f.valor !== anterior) puesto = i + 1;
        anterior = f.valor;
        const tr = document.createElement('tr');
        const p = crear('span', 'puesto' + (puesto <= 3 ? ' m' + puesto : ''), numero(puesto));
        p.setAttribute('aria-label', t('puesto', puesto));
        const td1 = crear('td', 'c-puesto');
        td1.append(p);
        const quien = crear('div', 'jugador');
        const nombre = crear('div');
        nombre.append(crear('div', 'nick', f.nick), crear('div', 'fecha-movil', fecha(f.fecha, true)));
        quien.append(bandera(f.pais), nombre);
        const td2 = crear('td', 'c-jugador');
        td2.append(quien);
        const td3 = crear('td', 'c-marca', marca(r.unidad, f.valor));
        const td4 = crear('td', 'c-fecha', fecha(f.fecha));
        const td5 = crear('td', 'c-avisar');
        const b = crear('button', 'avisar');
        b.type = 'button';
        b.title = t('avisar');
        b.setAttribute('aria-label', t('avisar') + ': ' + f.nick);
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 2a1 1 0 0 1 1 1v.4C7.3 2.8 8.7 2.5 10.2 2.9c1.6.4 2.6 1.3 4.3 1.6 1.4.2 2.7 0 4.1-.6a1 1 0 0 1 1.4.9v9a1 1 0 0 1-.6.9c-1.9.9-3.7 1.1-5.4.8-1.8-.3-2.9-1.2-4.4-1.6-1.2-.3-2.3-.1-3.6.6V21a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1Z"/></svg>';
        b.addEventListener('click', () => avisar(f, b));
        td5.append(b);
        tr.append(td1, td2, td3, td4, td5);
        cuerpo.append(tr);
    });
}

async function pintarTabla() {
    const tabla = tablaElegida();
    $('filtro-periodo').hidden = estado.pestana === 'retos';       // (Un reto es de un día)
    if (!tabla) {
        $('resumen').textContent = '';
        pintarAviso(t(estado.pestana === 'retos' ? 'sinRetos' : 'sinRecreativos'), t('vacioComo'));
        return;
    }
    const yo = ++pidiendo;
    document.body.classList.add('cargando');
    $('resumen').textContent = t('cargando');
    const q = new URLSearchParams({ t: tabla, n: '100' });
    if (estado.pais) q.set('pais', estado.pais);
    if (estado.pestana !== 'retos' && estado.periodo !== 'todo') q.set('periodo', estado.periodo);
    try {
        const res = await fetch(`${servidor()}/v1/tabla?${q}`);
        if (!res.ok) throw new Error(String(res.status));
        const r = await res.json();
        if (yo !== pidiendo) return;
        $('resumen').textContent = t('jugadores', numero(r.total));
        if (!r.filas.length) {
            const filtrado = estado.pais || (estado.pestana !== 'retos' && estado.periodo !== 'todo');
            pintarAviso(t(filtrado ? 'vacioFiltro' : 'vacio'), filtrado ? '' : t('vacioComo'));
        } else {
            pintarFilas(r);
        }
    } catch {
        if (yo !== pidiendo) return;
        $('resumen').textContent = '';
        const b = crear('button', 'boton boton-cristal', t('reintentar'));
        b.type = 'button';
        b.addEventListener('click', () => empezar());
        pintarAviso(t('error'), '', b);
    } finally {
        if (yo === pidiendo) document.body.classList.remove('cargando');
    }
}

async function avisar(f, boton) {
    if (!confirm(t('confirmar', f.nick))) return;
    boton.disabled = true;
    try {
        await fetch(`${servidor()}/v1/denuncia`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: f.ref }),
        });
    } catch { /* (Da igual: se da las gracias igual) */ }
    nota(t('gracias'));
}

let relojNota = 0;
function nota(texto) {
    const n = $('nota');
    n.textContent = texto;
    n.hidden = false;
    clearTimeout(relojNota);
    relojNota = setTimeout(() => { n.hidden = true; }, 3000);
}

// --- Los textos fijos, el idioma y los filtros ----------------------------------
function pintarTextos() {
    const l = estado.idioma;
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    document.title = `${t('titulo')} · Modo Avión y Viajes`;
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
    $('p-retos').textContent = DATOS.textos.reto[iIdioma()];
    $('p-recreativos').textContent = DATOS.textos.recreativos[iIdioma()];
    // Los países, por su nombre en este idioma.
    const sel = $('pais');
    const col = new Intl.Collator(LOCALE[l]);
    const isos = Object.keys(DATOS.paises).sort((a, b) => col.compare(nombrePais(a), nombrePais(b)));
    sel.replaceChildren(new Option(t('mundo'), ''), ...isos.map(i => new Option(nombrePais(i), i)));
    sel.value = estado.pais;
}

function pintarControles() {
    for (const b of document.querySelectorAll('#pestanas button')) {
        b.setAttribute('aria-selected', b.dataset.pestana === estado.pestana ? 'true' : 'false');
    }
    for (const b of document.querySelectorAll('#periodo button')) {
        b.setAttribute('aria-pressed', b.dataset.periodo === estado.periodo ? 'true' : 'false');
    }
}

// El estado, en la dirección (#...): se puede compartir el enlace de una tabla.
function guardarEnDireccion() {
    const q = new URLSearchParams();
    q.set('l', estado.idioma);
    q.set('v', estado.pestana);
    if (estado.pestana === 'retos' && estado.reto) q.set('t', estado.reto);
    if (estado.pestana === 'recreativos' && estado.juego) q.set('t', `${estado.juego}-${estado.variante}`);
    if (estado.pais) q.set('pais', estado.pais);
    if (estado.periodo !== 'todo') q.set('periodo', estado.periodo);
    history.replaceState(null, '', '#' + q);
}
function leerDireccion() {
    const q = new URLSearchParams(location.hash.slice(1));
    if (IDIOMAS.includes(q.get('l'))) estado.idioma = q.get('l');
    if (['vr', 'retos', 'recreativos'].includes(q.get('v'))) estado.pestana = q.get('v');
    const tabla = q.get('t') || '';
    let m = /^reto-(\d{8})-[a-z0-9]+-\d+$/.exec(tabla);
    if (m) { estado.reto = tabla; estado.dia = m[1]; }
    m = /^([a-z0-9]+)-(\d+)$/.exec(tabla);
    if (m) { estado.juego = m[1]; estado.variante = +m[2]; }
    if (/^[A-Z]{2}$/.test(q.get('pais') || '')) estado.pais = q.get('pais');
    if (['semana', 'mes', 'todo'].includes(q.get('periodo'))) estado.periodo = q.get('periodo');
}

function cambiar() {
    document.body.classList.toggle('en-retos', estado.pestana === 'retos');
    pintarControles();
    pintarEleccion();
    guardarEnDireccion();
    pintarTabla();
}

async function empezar() {
    try {
        const r = await fetch(`${servidor()}/v1/tablas`);
        if (!r.ok) throw new Error(String(r.status));
        TABLAS = (await r.json()).tablas || [];
    } catch {
        TABLAS = [];
        const b = crear('button', 'boton boton-cristal', t('reintentar'));
        b.type = 'button';
        b.addEventListener('click', () => empezar());
        pintarControles();
        $('eleccion').replaceChildren();
        $('resumen').textContent = '';
        pintarAviso(t('error'), '', b);
        return;
    }
    cambiar();
}

async function iniciar() {
    // El idioma: el de la dirección, o el del navegador (o inglés).
    const delNavegador = (navigator.languages || [navigator.language || 'en']).map(x => x.slice(0, 2).toLowerCase());
    estado.idioma = delNavegador.find(x => IDIOMAS.includes(x)) || 'en';
    leerDireccion();
    DATOS = await (await fetch('datos.json')).json();

    const sel = $('idioma');
    sel.replaceChildren(...IDIOMAS.map(l => new Option(NOMBRE_IDIOMA[l], l)));
    sel.value = estado.idioma;
    sel.addEventListener('change', () => { estado.idioma = sel.value; pintarTextos(); cambiar(); });
    $('pais').addEventListener('change', e => { estado.pais = e.target.value; cambiar(); });
    for (const b of document.querySelectorAll('#pestanas button')) {
        b.addEventListener('click', () => { estado.pestana = b.dataset.pestana; cambiar(); });
    }
    for (const b of document.querySelectorAll('#periodo button')) {
        b.type = 'button';
        b.addEventListener('click', () => { estado.periodo = b.dataset.periodo; cambiar(); });
    }
    // (Un enlace a otra tabla con la página ya abierta.)
    window.addEventListener('hashchange', () => {
        leerDireccion();
        sel.value = estado.idioma;
        pintarTextos();
        cambiar();
    });
    pintarTextos();
    pintarControles();
    empezar();
}

iniciar();
