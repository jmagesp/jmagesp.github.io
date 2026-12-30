// =============================================================================
//  clasificacion.js — la clasificación mundial de Eaglebolt
// -----------------------------------------------------------------------------
//  Pide las tablas al servidor de Eaglebolt (servidor/clasificacion en el
//  repositorio del juego: un Worker de Cloudflare) y las enseña con un podio,
//  la lista y los países: tres tablas, una por dificultad (puntos-0, -1 y -2),
//  con la mejor partida de cada piloto, la fase a la que llegó y su avión. Si
//  el servidor no contesta (en España, durante el fútbol), las saca de su copia
//  en GitHub, de hace unos minutos, y lo avisa.
//  Es una página aparte de la de Modo Avión y Viajes (/clasificacion/, que es
//  de ese juego), con su mismo aspecto. Las banderas (banderas.webp) y los
//  nombres de los países (datos.json) son una copia de los de esa página.
//  Todo lo que viene del servidor se pone como texto (nunca como HTML).
// =============================================================================
'use strict';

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

// Los textos de la página.
const T = {
    es: {
        copia: 'El servidor en directo no responde desde tu conexión: son los datos de hace %s min.',
        copiaCorta: 'Hace %s min',
        actualizar: 'Actualizar',
        avisar: 'Avisar de este jugador',
        buscar: 'Busca un nombre…',
        cargando: 'Cargando…',
        comoTextoEb: 'En Eaglebolt, pulsa el globo «Mundial» del menú principal (o la tecla G), pon tu nombre de piloto y tu país y pulsa «Darme de alta». Desde entonces, cada partida de un jugador que acabes manda sus puntos (sin internet, en cuanto lo haya) y aquí sale tu mejor partida de cada dificultad. Las misiones y las partidas a dos no cuentan.',
        comoTitulo: '¿Cómo salgo aquí?',
        compartir: 'Copiar el enlace de esta tabla',
        porque: '¿Por qué avisas de «%s»?',
        motivos: { nombre: 'Su nombre es ofensivo', trampas: 'Hace trampas', suplanta: 'Se hace pasar por otra persona' },
        explica: 'Si avisan varias personas, deja de salir hasta que se revise.', cancelar: 'Cancelar', enviar: 'Avisar',
        copiado: 'Enlace copiado. ¡Reta a tus amigos!',
        descubreEb: 'Descubre Eaglebolt',
        dificil: 'Difícil',
        enDirecto: 'En directo',
        error: 'Ahora mismo no se puede cargar la clasificación. Prueba dentro de un rato.',
        todos: 'Todos', facil: 'Fácil',
        fase: 'Fase %s',
        gracias: 'Gracias por avisar.',
        hoy: 'Hoy',
        idioma: 'Idioma',
        mes: 'Este mes',
        mundo: 'Todo el mundo',
        noSoyYo: 'No soy yo',
        normal: 'Normal',
        pais: 'País',
        paisesAyuda: 'Pulsa un país para ver solo a sus jugadores.',
        paisesTitulo: 'Países en esta tabla',
        periodo: 'Periodo',
        pilotos: 'Pilotos: %d',
        privEnlace: 'Política de privacidad',
        privTextoEb: 'Solo el nombre de piloto que elijas, tu país y tu mejor partida de cada dificultad (puntos, fase, avión y fecha). Sin cuentas ni correos. Para quitarlo todo: en el juego, «Mundial» → «Borrarme».',
        privTitulo: 'Lo que se publica',
        puesto: 'Puesto %d',
        reintentar: 'Reintentar',
        semana: 'Esta semana',
        siempre: 'Siempre',
        sinJuegoEb: '¿Aún no tienes Eaglebolt?',
        sinNadie: 'Nadie con ese nombre en esta tabla.',
        soyYo: 'Soy yo: resáltame',
        statHoyEb: 'Jugaron hoy',
        statPaises: 'Países',
        statPartidas: 'Partidas',
        statPilotos: 'Pilotos',
        subEb: 'Los mejores pilotos del mundo en Eaglebolt: la mejor partida de cada uno en Fácil, Normal y Difícil, con la fase a la que llegó y su avión.',
        titulo: 'Clasificación mundial',
        tu: '¿Tú?',
        tuPuesto: 'Tu puesto: %d',
        vacioComoEb: 'Apúntate desde el juego (el globo «Mundial» del menú) y sé el primero.',
        vacioEb: 'Todavía no hay ningún piloto en esta tabla.',
        vacioFiltro: 'Nadie con estos filtros.',
        verme: 'Ver',
        web: 'Los juegos',
        yoMarcado: 'Hecho. Saldrás resaltado en todas las tablas (solo en este aparato).',
    },
    en: {
        copia: 'The live server isn’t answering from your connection: this is the data from %s min ago.',
        copiaCorta: '%s min ago',
        actualizar: 'Refresh',
        avisar: 'Report this player',
        buscar: 'Search a name…',
        cargando: 'Loading…',
        comoTextoEb: 'In Eaglebolt, tap the “World” globe on the main menu (or press G), enter your pilot name and your country and tap “Join”. From then on, every single-player game you finish sends its score (without internet, as soon as you’re back online) and your best game on each difficulty shows up here. Missions and two-player games don’t count.',
        comoTitulo: 'How do I get on here?',
        compartir: 'Copy the link to this board',
        porque: 'Why are you reporting “%s”?',
        motivos: { nombre: 'Offensive name', trampas: 'Cheating', suplanta: 'Pretending to be someone else' },
        explica: 'If several people report them, they stop showing until it is reviewed.', cancelar: 'Cancel', enviar: 'Report',
        copiado: 'Link copied. Challenge your friends!',
        descubreEb: 'Discover Eaglebolt',
        dificil: 'Hard',
        enDirecto: 'Live',
        error: 'The leaderboard can’t be loaded right now. Try again in a while.',
        todos: 'All', facil: 'Easy',
        fase: 'Stage %s',
        gracias: 'Thanks for letting us know.',
        hoy: 'Today',
        idioma: 'Language',
        mes: 'This month',
        mundo: 'Whole world',
        noSoyYo: 'That’s not me',
        normal: 'Normal',
        pais: 'Country',
        paisesAyuda: 'Tap a country to see only its players.',
        paisesTitulo: 'Countries on this board',
        periodo: 'Period',
        pilotos: 'Pilots: %d',
        privEnlace: 'Privacy policy',
        privTextoEb: 'Only the pilot name you choose, your country and your best game on each difficulty (score, stage, plane and date). No accounts, no emails. To remove it all: in the game, “World” → “Remove me”.',
        privTitulo: 'What gets published',
        puesto: 'Position %d',
        reintentar: 'Try again',
        semana: 'This week',
        siempre: 'All time',
        sinJuegoEb: 'Don’t have Eaglebolt yet?',
        sinNadie: 'Nobody with that name on this board.',
        soyYo: 'That’s me: highlight me',
        statHoyEb: 'Played today',
        statPaises: 'Countries',
        statPartidas: 'Games',
        statPilotos: 'Pilots',
        subEb: 'The best pilots in the world at Eaglebolt: everyone’s best game on Easy, Normal and Hard, with the stage they reached and their plane.',
        titulo: 'World leaderboard',
        tu: 'You?',
        tuPuesto: 'Your position: %d',
        vacioComoEb: 'Join from the game (the “World” globe on the menu) and be the first.',
        vacioEb: 'No pilots on this board yet.',
        vacioFiltro: 'Nobody with these filters.',
        verme: 'Show',
        web: 'The games',
        yoMarcado: 'Done. You’ll be highlighted on every board (on this device only).',
    },
    zh: {
        copia: '实时服务器在你的网络下没有响应：以下是 %s 分钟前的数据。',
        copiaCorta: '%s 分钟前',
        actualizar: '刷新',
        avisar: '举报这位玩家',
        buscar: '搜索名字…',
        cargando: '加载中…',
        comoTextoEb: '在 Eaglebolt 中，点主菜单上的“世界”地球（或按 G 键），输入飞行员名字和国家，然后点“加入”。之后，你打完的每一局单人游戏都会发送分数（没网时，等有网再发），这里会显示你在每个难度下的最佳一局。任务和双人游戏不计入。',
        comoTitulo: '怎样才能上榜？',
        compartir: '复制这个榜单的链接',
        porque: '为什么举报“%s”？',
        motivos: { nombre: '名字不雅', trampas: '作弊', suplanta: '冒充他人' },
        explica: '如果有多人举报，该玩家将暂不显示，直到审核完成。', cancelar: '取消', enviar: '举报',
        copiado: '链接已复制。去挑战你的朋友吧！',
        descubreEb: '了解 Eaglebolt',
        dificil: '困难',
        enDirecto: '实时',
        error: '现在无法加载排行榜，请稍后再试。',
        todos: '全部', facil: '简单',
        fase: '第 %s 关',
        gracias: '谢谢你的举报。',
        hoy: '今天',
        idioma: '语言',
        mes: '本月',
        mundo: '全世界',
        noSoyYo: '这不是我',
        normal: '普通',
        pais: '国家',
        paisesAyuda: '点一个国家，只看该国的玩家。',
        paisesTitulo: '这个榜单上的国家',
        periodo: '时间',
        pilotos: '飞行员：%d',
        privEnlace: '隐私政策',
        privTextoEb: '只有你选的飞行员名字、你的国家，以及你在每个难度下的最佳一局（分数、关卡、飞机和日期）。没有账号，也不需要邮箱。想全部删除：在游戏里，“世界”→“删除我”。',
        privTitulo: '会发布哪些内容',
        puesto: '第 %d 名',
        reintentar: '重试',
        semana: '本周',
        siempre: '全部',
        sinJuegoEb: '还没有 Eaglebolt？',
        sinNadie: '这个榜单上没有叫这个名字的玩家。',
        soyYo: '这是我：高亮显示',
        statHoyEb: '今日玩家',
        statPaises: '国家',
        statPartidas: '局数',
        statPilotos: '飞行员',
        subEb: 'Eaglebolt 的全球顶尖飞行员：每人在简单、普通和困难难度下的最佳一局，以及到达的关卡和所用的飞机。',
        titulo: '全球排行榜',
        tu: '你？',
        tuPuesto: '你的名次：%d',
        vacioComoEb: '在游戏里加入（菜单上的“世界”地球），成为第一名。',
        vacioEb: '这个榜单上还没有飞行员。',
        vacioFiltro: '没有符合条件的玩家。',
        verme: '查看',
        web: '游戏',
        yoMarcado: '好了。你会在所有榜单上高亮显示（仅限本设备）。',
    },
    hi: {
        copia: 'आपके कनेक्शन से लाइव सर्वर जवाब नहीं दे रहा: ये %s मिनट पहले के आँकड़े हैं।',
        copiaCorta: '%s मिनट पहले',
        actualizar: 'ताज़ा करें',
        avisar: 'इस खिलाड़ी की शिकायत करें',
        buscar: 'कोई नाम खोजें…',
        cargando: 'लोड हो रहा है…',
        comoTextoEb: 'Eaglebolt में मुख्य मेनू पर “World” ग्लोब दबाएँ (या G कुंजी), अपना पायलट नाम और देश डालें और “Join” दबाएँ। उसके बाद, आपका हर पूरा किया गया एक-खिलाड़ी खेल अपना स्कोर भेजता है (इंटरनेट न हो तो, मिलते ही) और यहाँ हर कठिनाई में आपका सबसे अच्छा खेल दिखता है। मिशन और दो खिलाड़ियों वाले खेल नहीं गिने जाते।',
        comoTitulo: 'मैं यहाँ कैसे आऊँ?',
        compartir: 'इस तालिका का लिंक कॉपी करें',
        porque: '«%s» की शिकायत क्यों कर रहे हैं?',
        motivos: { nombre: 'नाम आपत्तिजनक है', trampas: 'धोखा देकर खेलता है', suplanta: 'किसी और के नाम से खेलता है' },
        explica: 'कई लोग शिकायत करें तो जाँच होने तक यह नाम नहीं दिखता।', cancelar: 'रद्द करें', enviar: 'शिकायत करें',
        copiado: 'लिंक कॉपी हो गया। अपने दोस्तों को चुनौती दें!',
        descubreEb: 'Eaglebolt देखें',
        dificil: 'कठिन',
        enDirecto: 'लाइव',
        error: 'अभी लीडरबोर्ड लोड नहीं हो पा रहा। थोड़ी देर बाद फिर कोशिश करें।',
        todos: 'सभी', facil: 'आसान',
        fase: 'चरण %s',
        gracias: 'बताने के लिए धन्यवाद।',
        hoy: 'आज',
        idioma: 'भाषा',
        mes: 'इस महीने',
        mundo: 'पूरी दुनिया',
        noSoyYo: 'यह मैं नहीं हूँ',
        normal: 'सामान्य',
        pais: 'देश',
        paisesAyuda: 'सिर्फ़ उसी देश के खिलाड़ी देखने के लिए किसी देश पर टैप करें।',
        paisesTitulo: 'इस तालिका के देश',
        periodo: 'अवधि',
        pilotos: 'पायलट: %d',
        privEnlace: 'निजता नीति',
        privTextoEb: 'सिर्फ़ आपका चुना हुआ पायलट नाम, आपका देश और हर कठिनाई में आपका सबसे अच्छा खेल (स्कोर, चरण, विमान और तारीख़)। न कोई खाता, न ईमेल। सब हटाने के लिए: खेल में “World” → “Remove me”।',
        privTitulo: 'क्या प्रकाशित होता है',
        puesto: 'स्थान %d',
        reintentar: 'फिर कोशिश करें',
        semana: 'इस हफ़्ते',
        siempre: 'हमेशा',
        sinJuegoEb: 'अभी तक Eaglebolt नहीं है?',
        sinNadie: 'इस तालिका में इस नाम का कोई नहीं है।',
        soyYo: 'यह मैं हूँ: मुझे हाइलाइट करें',
        statHoyEb: 'आज खेले',
        statPaises: 'देश',
        statPartidas: 'खेल',
        statPilotos: 'पायलट',
        subEb: 'Eaglebolt में दुनिया के सबसे अच्छे पायलट: आसान, सामान्य और कठिन में हर किसी का सबसे अच्छा खेल, साथ में वह चरण जहाँ तक वे पहुँचे और उनका विमान।',
        titulo: 'विश्व लीडरबोर्ड',
        tu: 'आप?',
        tuPuesto: 'आपका स्थान: %d',
        vacioComoEb: 'खेल में जुड़ें (मेनू पर “World” ग्लोब) और पहले बनें।',
        vacioEb: 'इस तालिका में अभी कोई पायलट नहीं है।',
        vacioFiltro: 'इन फ़िल्टरों के साथ कोई नहीं।',
        verme: 'देखें',
        web: 'खेल',
        yoMarcado: 'हो गया। आप हर तालिका में हाइलाइट दिखेंगे (सिर्फ़ इस डिवाइस पर)।',
    },
    ar: {
        copia: 'الخادم المباشر لا يستجيب من اتصالك: هذه بيانات قبل %s دقيقة.',
        copiaCorta: 'قبل %s دقيقة',
        actualizar: 'تحديث',
        avisar: 'الإبلاغ عن هذا اللاعب',
        buscar: 'ابحث عن اسم…',
        cargando: 'جارٍ التحميل…',
        comoTextoEb: 'في Eaglebolt، اضغط على الكرة الأرضية «World» في القائمة الرئيسية (أو المفتاح G)، واكتب اسمك كطيار وبلدك، ثم اضغط «Join». بعد ذلك، كل مباراة فردية تنهيها ترسل نقاطها (من دون إنترنت، فور توفره) ويظهر هنا أفضل مباراة لك في كل مستوى صعوبة. المهمات والمباريات الثنائية لا تُحتسب.',
        comoTitulo: 'كيف أظهر هنا؟',
        compartir: 'انسخ رابط هذا الجدول',
        porque: 'لماذا تبلّغ عن «%s»؟',
        motivos: { nombre: 'اسمه مسيء', trampas: 'يغش', suplanta: 'ينتحل شخصية غيره' },
        explica: 'إذا أبلغ عنه عدة أشخاص يتوقف ظهوره حتى تتم المراجعة.', cancelar: 'إلغاء', enviar: 'إبلاغ',
        copiado: 'تم نسخ الرابط. تحدَّ أصدقاءك!',
        descubreEb: 'اكتشف Eaglebolt',
        dificil: 'صعب',
        enDirecto: 'مباشر',
        error: 'لا يمكن تحميل الترتيب الآن. حاول بعد قليل.',
        todos: 'الكل', facil: 'سهل',
        fase: 'المرحلة %s',
        gracias: 'شكرًا على الإبلاغ.',
        hoy: 'اليوم',
        idioma: 'اللغة',
        mes: 'هذا الشهر',
        mundo: 'العالم كله',
        noSoyYo: 'هذا ليس أنا',
        normal: 'عادي',
        pais: 'البلد',
        paisesAyuda: 'اضغط على بلد لترى لاعبيه فقط.',
        paisesTitulo: 'البلدان في هذا الجدول',
        periodo: 'المدة',
        pilotos: 'الطيارون: %d',
        privEnlace: 'سياسة الخصوصية',
        privTextoEb: 'فقط اسم الطيار الذي تختاره، وبلدك، وأفضل مباراة لك في كل مستوى صعوبة (النقاط والمرحلة والطائرة والتاريخ). بلا حسابات ولا بريد إلكتروني. لحذف كل شيء: في اللعبة، «World» ← «Remove me».',
        privTitulo: 'ما الذي يُنشر',
        puesto: 'المركز %d',
        reintentar: 'أعد المحاولة',
        semana: 'هذا الأسبوع',
        siempre: 'دائمًا',
        sinJuegoEb: 'ألا تملك Eaglebolt بعد؟',
        sinNadie: 'لا أحد بهذا الاسم في هذا الجدول.',
        soyYo: 'هذا أنا: ميّزني',
        statHoyEb: 'لعبوا اليوم',
        statPaises: 'الدول',
        statPartidas: 'المباريات',
        statPilotos: 'الطيارون',
        subEb: 'أفضل الطيارين في العالم في Eaglebolt: أفضل مباراة لكل واحد في السهل والعادي والصعب، مع المرحلة التي وصل إليها وطائرته.',
        titulo: 'الترتيب العالمي',
        tu: 'أنت؟',
        tuPuesto: 'مركزك: %d',
        vacioComoEb: 'انضم من داخل اللعبة (الكرة الأرضية «World» في القائمة) وكن الأول.',
        vacioEb: 'لا يوجد أي طيار في هذا الجدول بعد.',
        vacioFiltro: 'لا أحد بهذه المرشحات.',
        verme: 'اعرض',
        web: 'الألعاب',
        yoMarcado: 'تم. ستظهر مميزًا في كل الجداول (على هذا الجهاز فقط).',
    },
    fr: {
        copia: 'Le serveur en direct ne répond pas depuis votre connexion\u00a0: voici les données d’il y a %s\u00a0min.',
        copiaCorta: 'Il y a %s\u00a0min',
        actualizar: 'Actualiser',
        avisar: 'Signaler ce joueur',
        buscar: 'Chercher un nom…',
        cargando: 'Chargement…',
        comoTextoEb: 'Dans Eaglebolt, touchez le globe « Mondial » du menu principal (ou la touche G), indiquez votre nom de pilote et votre pays, puis touchez « M’inscrire ». Ensuite, chaque partie en solo que vous terminez envoie son score (sans internet, dès que la connexion revient) et votre meilleure partie de chaque difficulté apparaît ici. Les missions et les parties à deux ne comptent pas.',
        comoTitulo: 'Comment apparaître ici ?',
        compartir: 'Copier le lien de ce classement',
        porque: 'Pourquoi signaler «\u00a0%s\u00a0»\u00a0?',
        motivos: { nombre: 'Nom offensant', trampas: 'Triche', suplanta: 'Usurpation d’identité' },
        explica: 'Si plusieurs personnes le signalent, il n’apparaît plus jusqu’à vérification.', cancelar: 'Annuler', enviar: 'Signaler',
        copiado: 'Lien copié. Défiez vos amis !',
        descubreEb: 'Découvrir Eaglebolt',
        dificil: 'Difficile',
        enDirecto: 'En direct',
        error: 'Impossible de charger le classement pour le moment. Réessayez un peu plus tard.',
        todos: 'Tous', facil: 'Facile',
        fase: 'Phase %s',
        gracias: 'Merci de nous l’avoir signalé.',
        hoy: 'Aujourd’hui',
        idioma: 'Langue',
        mes: 'Ce mois-ci',
        mundo: 'Le monde entier',
        noSoyYo: 'Ce n’est pas moi',
        normal: 'Normal',
        pais: 'Pays',
        paisesAyuda: 'Touchez un pays pour ne voir que ses joueurs.',
        paisesTitulo: 'Pays de ce classement',
        periodo: 'Période',
        pilotos: 'Pilotes : %d',
        privEnlace: 'Politique de confidentialité',
        privTextoEb: 'Seulement le nom de pilote que vous choisissez, votre pays et votre meilleure partie dans chaque difficulté (score, phase, avion et date). Ni compte ni e-mail. Pour tout retirer : dans le jeu, « Mondial » → « Me retirer ».',
        privTitulo: 'Ce qui est publié',
        puesto: 'Place %d',
        reintentar: 'Réessayer',
        semana: 'Cette semaine',
        siempre: 'Depuis toujours',
        sinJuegoEb: 'Vous n’avez pas encore Eaglebolt ?',
        sinNadie: 'Personne ne s’appelle ainsi dans ce classement.',
        soyYo: 'C’est moi : me mettre en valeur',
        statHoyEb: 'Ont joué aujourd’hui',
        statPaises: 'Pays',
        statPartidas: 'Parties',
        statPilotos: 'Pilotes',
        subEb: 'Les meilleurs pilotes du monde dans Eaglebolt : la meilleure partie de chacun en Facile, Normal et Difficile, avec la phase atteinte et son avion.',
        titulo: 'Classement mondial',
        tu: 'Vous ?',
        tuPuesto: 'Votre place : %d',
        vacioComoEb: 'Inscrivez-vous depuis le jeu (le globe « Mondial » du menu) et soyez le premier.',
        vacioEb: 'Aucun pilote dans ce classement pour l’instant.',
        vacioFiltro: 'Personne avec ces filtres.',
        verme: 'Voir',
        web: 'Les jeux',
        yoMarcado: 'C’est fait. Vous serez mis en valeur dans tous les classements (sur cet appareil seulement).',
    },
    bn: {
        copia: 'আপনার সংযোগ থেকে লাইভ সার্ভার সাড়া দিচ্ছে না: এগুলো %s মিনিট আগের তথ্য।',
        copiaCorta: '%s মিনিট আগে',
        actualizar: 'রিফ্রেশ করুন',
        avisar: 'এই খেলোয়াড়কে রিপোর্ট করুন',
        buscar: 'একটি নাম খুঁজুন…',
        cargando: 'লোড হচ্ছে…',
        comoTextoEb: 'Eaglebolt-এ মূল মেনুর “World” গ্লোবে চাপুন (বা G কী), আপনার পাইলট নাম আর দেশ দিন, তারপর “Join” চাপুন। এরপর আপনার শেষ করা প্রতিটি একক খেলা তার পয়েন্ট পাঠায় (ইন্টারনেট না থাকলে, পাওয়া মাত্র) আর এখানে প্রতিটি কাঠিন্যে আপনার সেরা খেলা দেখা যায়। মিশন আর দুজনের খেলা গোনা হয় না।',
        comoTitulo: 'আমি এখানে কীভাবে আসব?',
        compartir: 'এই তালিকার লিংক কপি করুন',
        porque: '«%s»-কে কেন রিপোর্ট করছেন?',
        motivos: { nombre: 'নামটি আপত্তিকর', trampas: 'প্রতারণা করে', suplanta: 'অন্যের পরিচয় ব্যবহার করে' },
        explica: 'কয়েকজন রিপোর্ট করলে যাচাই না হওয়া পর্যন্ত এটি দেখা যায় না।', cancelar: 'বাতিল', enviar: 'রিপোর্ট করুন',
        copiado: 'লিংক কপি হয়েছে। বন্ধুদের চ্যালেঞ্জ করুন!',
        descubreEb: 'Eaglebolt দেখুন',
        dificil: 'কঠিন',
        enDirecto: 'লাইভ',
        error: 'এখন লিডারবোর্ড লোড করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
        todos: 'সবাই', facil: 'সহজ',
        fase: 'পর্যায় %s',
        gracias: 'জানানোর জন্য ধন্যবাদ।',
        hoy: 'আজ',
        idioma: 'ভাষা',
        mes: 'এই মাস',
        mundo: 'সারা বিশ্ব',
        noSoyYo: 'এটা আমি নই',
        normal: 'সাধারণ',
        pais: 'দেশ',
        paisesAyuda: 'শুধু সেই দেশের খেলোয়াড় দেখতে একটি দেশে চাপ দিন।',
        paisesTitulo: 'এই তালিকার দেশগুলো',
        periodo: 'সময়',
        pilotos: 'পাইলট: %d',
        privEnlace: 'গোপনীয়তা নীতি',
        privTextoEb: 'শুধু আপনার বাছাই করা পাইলট নাম, আপনার দেশ আর প্রতিটি কাঠিন্যে আপনার সেরা খেলা (পয়েন্ট, পর্যায়, বিমান আর তারিখ)। কোনো অ্যাকাউন্ট বা ইমেল নেই। সব মুছতে: গেমে “World” → “Remove me”।',
        privTitulo: 'কী প্রকাশিত হয়',
        puesto: 'স্থান %d',
        reintentar: 'আবার চেষ্টা করুন',
        semana: 'এই সপ্তাহ',
        siempre: 'সব সময়',
        sinJuegoEb: 'এখনও Eaglebolt নেই?',
        sinNadie: 'এই তালিকায় এই নামে কেউ নেই।',
        soyYo: 'এটা আমি: আমাকে হাইলাইট করুন',
        statHoyEb: 'আজ খেলেছেন',
        statPaises: 'দেশ',
        statPartidas: 'খেলা',
        statPilotos: 'পাইলট',
        subEb: 'Eaglebolt-এ সারা বিশ্বের সেরা পাইলটরা: সহজ, সাধারণ আর কঠিনে প্রত্যেকের সেরা খেলা, সঙ্গে কোন পর্যায় পর্যন্ত পৌঁছেছেন আর তাঁর বিমান।',
        titulo: 'বিশ্ব লিডারবোর্ড',
        tu: 'আপনি?',
        tuPuesto: 'আপনার স্থান: %d',
        vacioComoEb: 'গেম থেকে যোগ দিন (মেনুর “World” গ্লোব) আর প্রথম হন।',
        vacioEb: 'এই তালিকায় এখনও কোনো পাইলট নেই।',
        vacioFiltro: 'এই ফিল্টারে কেউ নেই।',
        verme: 'দেখুন',
        web: 'গেমগুলো',
        yoMarcado: 'হয়ে গেছে। সব তালিকায় আপনাকে হাইলাইট করে দেখানো হবে (শুধু এই ডিভাইসে)।',
    },
    pt: {
        copia: 'O servidor ao vivo não está respondendo na sua conexão: estes são os dados de %s min atrás.',
        copiaCorta: 'Há %s min',
        actualizar: 'Atualizar',
        avisar: 'Denunciar este jogador',
        buscar: 'Procure um nome…',
        cargando: 'Carregando…',
        comoTextoEb: 'No Eaglebolt, toque no globo “Mundial” do menu principal (ou na tecla G), coloque seu nome de piloto e seu país e toque em “Entrar”. A partir daí, cada partida de um jogador que você terminar envia a pontuação (sem internet, assim que houver conexão) e aqui aparece sua melhor partida em cada dificuldade. As missões e as partidas a dois não contam.',
        comoTitulo: 'Como apareço aqui?',
        compartir: 'Copiar o link desta tabela',
        porque: 'Por que denunciar «%s»?',
        motivos: { nombre: 'Nome ofensivo', trampas: 'Trapaça', suplanta: 'Finge ser outra pessoa' },
        explica: 'Se várias pessoas denunciarem, deixa de aparecer até ser revisto.', cancelar: 'Cancelar', enviar: 'Denunciar',
        copiado: 'Link copiado. Desafie seus amigos!',
        descubreEb: 'Conheça Eaglebolt',
        dificil: 'Difícil',
        enDirecto: 'Ao vivo',
        error: 'Agora não é possível carregar a classificação. Tente daqui a pouco.',
        todos: 'Todos', facil: 'Fácil',
        fase: 'Fase %s',
        gracias: 'Obrigado por avisar.',
        hoy: 'Hoje',
        idioma: 'Idioma',
        mes: 'Este mês',
        mundo: 'O mundo todo',
        noSoyYo: 'Não sou eu',
        normal: 'Normal',
        pais: 'País',
        paisesAyuda: 'Toque num país para ver só os jogadores dele.',
        paisesTitulo: 'Países nesta tabela',
        periodo: 'Período',
        pilotos: 'Pilotos: %d',
        privEnlace: 'Política de privacidade',
        privTextoEb: 'Só o nome de piloto que você escolher, seu país e sua melhor partida em cada dificuldade (pontos, fase, avião e data). Sem contas nem e-mails. Para remover tudo: no jogo, “Mundial” → “Me remover”.',
        privTitulo: 'O que é publicado',
        puesto: '%dº lugar',
        reintentar: 'Tentar de novo',
        semana: 'Esta semana',
        siempre: 'Sempre',
        sinJuegoEb: 'Ainda não tem o Eaglebolt?',
        sinNadie: 'Ninguém com esse nome nesta tabela.',
        soyYo: 'Sou eu: me destaque',
        statHoyEb: 'Jogaram hoje',
        statPaises: 'Países',
        statPartidas: 'Partidas',
        statPilotos: 'Pilotos',
        subEb: 'Os melhores pilotos do mundo em Eaglebolt: a melhor partida de cada um no Fácil, Normal e Difícil, com a fase alcançada e o avião.',
        titulo: 'Classificação mundial',
        tu: 'Você?',
        tuPuesto: 'Sua posição: %d',
        vacioComoEb: 'Entre pelo jogo (o globo “Mundial” do menu) e seja o primeiro.',
        vacioEb: 'Ainda não há nenhum piloto nesta tabela.',
        vacioFiltro: 'Ninguém com estes filtros.',
        verme: 'Ver',
        web: 'Os jogos',
        yoMarcado: 'Pronto. Você vai aparecer em destaque em todas as tabelas (só neste aparelho).',
    },
    ru: {
        copia: 'Сервер не отвечает с вашего подключения: это данные %s мин назад.',
        copiaCorta: '%s мин назад',
        actualizar: 'Обновить',
        avisar: 'Пожаловаться на этого игрока',
        buscar: 'Найти имя…',
        cargando: 'Загрузка…',
        comoTextoEb: 'В Eaglebolt нажмите на глобус «Мир» в главном меню (или клавишу G), введите имя пилота и страну и нажмите «Участвовать». После этого каждая законченная одиночная игра отправляет свои очки (без интернета — как только он появится), а здесь показывается ваша лучшая игра на каждом уровне сложности. Миссии и игры вдвоём не считаются.',
        comoTitulo: 'Как сюда попасть?',
        compartir: 'Скопировать ссылку на эту таблицу',
        porque: 'Почему вы жалуетесь на «%s»?',
        motivos: { nombre: 'Оскорбительное имя', trampas: 'Жульничает', suplanta: 'Выдаёт себя за другого' },
        explica: 'Если пожалуются несколько человек, игрок не показывается до проверки.', cancelar: 'Отмена', enviar: 'Пожаловаться',
        copiado: 'Ссылка скопирована. Бросьте вызов друзьям!',
        descubreEb: 'Узнать об Eaglebolt',
        dificil: 'Сложный',
        enDirecto: 'Онлайн',
        error: 'Сейчас не удаётся загрузить рейтинг. Попробуйте чуть позже.',
        todos: 'Все', facil: 'Лёгкий',
        fase: 'Этап %s',
        gracias: 'Спасибо, что сообщили.',
        hoy: 'Сегодня',
        idioma: 'Язык',
        mes: 'За месяц',
        mundo: 'Весь мир',
        noSoyYo: 'Это не я',
        normal: 'Обычный',
        pais: 'Страна',
        paisesAyuda: 'Нажмите на страну, чтобы видеть только её игроков.',
        paisesTitulo: 'Страны в этой таблице',
        periodo: 'Период',
        pilotos: 'Пилотов: %d',
        privEnlace: 'Политика конфиденциальности',
        privTextoEb: 'Только выбранное вами имя пилота, страна и лучшая игра на каждом уровне сложности (очки, этап, самолёт и дата). Без аккаунтов и почты. Чтобы удалить всё: в игре «Мир» → «Удалить меня».',
        privTitulo: 'Что публикуется',
        puesto: '%d-е место',
        reintentar: 'Повторить',
        semana: 'За неделю',
        siempre: 'За всё время',
        sinJuegoEb: 'Ещё нет Eaglebolt?',
        sinNadie: 'В этой таблице нет никого с таким именем.',
        soyYo: 'Это я: выделить меня',
        statHoyEb: 'Играли сегодня',
        statPaises: 'Страны',
        statPartidas: 'Игры',
        statPilotos: 'Пилоты',
        subEb: 'Лучшие пилоты мира в Eaglebolt: лучшая игра каждого на лёгком, обычном и сложном уровне — с этапом, до которого он дошёл, и его самолётом.',
        titulo: 'Мировой рейтинг',
        tu: 'Вы?',
        tuPuesto: 'Ваше место: %d',
        vacioComoEb: 'Запишитесь в игре (глобус «Мир» в меню) и станьте первым.',
        vacioEb: 'В этой таблице пока нет ни одного пилота.',
        vacioFiltro: 'С такими фильтрами никого нет.',
        verme: 'Показать',
        web: 'Игры',
        yoMarcado: 'Готово. Вы будете выделены во всех таблицах (только на этом устройстве).',
    },
    id: {
        copia: 'Server langsung tidak merespons dari koneksimu: ini data %s menit yang lalu.',
        copiaCorta: '%s menit lalu',
        actualizar: 'Muat ulang',
        avisar: 'Laporkan pemain ini',
        buscar: 'Cari nama…',
        cargando: 'Memuat…',
        comoTextoEb: 'Di Eaglebolt, ketuk bola dunia “World” di menu utama (atau tombol G), masukkan nama pilot dan negaramu, lalu ketuk “Join”. Sejak itu, setiap permainan satu pemain yang kamu selesaikan mengirim skornya (tanpa internet, begitu ada koneksi) dan permainan terbaikmu di setiap tingkat kesulitan muncul di sini. Misi dan permainan berdua tidak dihitung.',
        comoTitulo: 'Bagaimana caranya muncul di sini?',
        compartir: 'Salin tautan papan ini',
        porque: 'Mengapa Anda melaporkan «%s»?',
        motivos: { nombre: 'Nama tidak pantas', trampas: 'Curang', suplanta: 'Menyamar sebagai orang lain' },
        explica: 'Jika beberapa orang melaporkannya, pemain ini tidak ditampilkan sampai diperiksa.', cancelar: 'Batal', enviar: 'Laporkan',
        copiado: 'Tautan disalin. Tantang teman-temanmu!',
        descubreEb: 'Kenali Eaglebolt',
        dificil: 'Sulit',
        enDirecto: 'Langsung',
        error: 'Papan peringkat tidak bisa dimuat sekarang. Coba lagi nanti.',
        todos: 'Semua', facil: 'Mudah',
        fase: 'Tahap %s',
        gracias: 'Terima kasih sudah memberi tahu.',
        hoy: 'Hari ini',
        idioma: 'Bahasa',
        mes: 'Bulan ini',
        mundo: 'Seluruh dunia',
        noSoyYo: 'Ini bukan aku',
        normal: 'Normal',
        pais: 'Negara',
        paisesAyuda: 'Ketuk negara untuk melihat pemainnya saja.',
        paisesTitulo: 'Negara di papan ini',
        periodo: 'Periode',
        pilotos: 'Pilot: %d',
        privEnlace: 'Kebijakan privasi',
        privTextoEb: 'Hanya nama pilot yang kamu pilih, negaramu, dan permainan terbaikmu di setiap tingkat kesulitan (skor, tahap, pesawat, dan tanggal). Tanpa akun dan tanpa email. Untuk menghapus semuanya: di game, “World” → “Remove me”.',
        privTitulo: 'Apa yang diterbitkan',
        puesto: 'Peringkat %d',
        reintentar: 'Coba lagi',
        semana: 'Minggu ini',
        siempre: 'Sepanjang masa',
        sinJuegoEb: 'Belum punya Eaglebolt?',
        sinNadie: 'Tidak ada yang bernama itu di papan ini.',
        soyYo: 'Ini aku: sorot aku',
        statHoyEb: 'Main hari ini',
        statPaises: 'Negara',
        statPartidas: 'Permainan',
        statPilotos: 'Pilot',
        subEb: 'Pilot terbaik di seluruh dunia di Eaglebolt: permainan terbaik setiap orang di Mudah, Normal, dan Sulit, dengan tahap yang dicapai dan pesawatnya.',
        titulo: 'Papan peringkat dunia',
        tu: 'Kamu?',
        tuPuesto: 'Peringkatmu: %d',
        vacioComoEb: 'Daftar dari game (bola dunia “World” di menu) dan jadilah yang pertama.',
        vacioEb: 'Belum ada pilot di papan ini.',
        vacioFiltro: 'Tidak ada yang cocok dengan filter ini.',
        verme: 'Lihat',
        web: 'Game',
        yoMarcado: 'Beres. Kamu akan disorot di semua papan (hanya di perangkat ini).',
    },
};

// ---------------------------------------------------------------------------
const $ = id => document.getElementById(id);
const estado = { idioma: 'es' };
let DATOS = null;           // datos.json: las banderas y los nombres de los países
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)');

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
function bandera(iso) {
    const p = iso && DATOS.paises[iso];
    if (!p) return crear('span', 'sin-bandera');
    const e = crear('span', 'bandera');
    const { cols, celda, margen } = DATOS.sprite;
    // (El dibujo entero, a la escala --k del CSS: así sirve para cualquier tamaño.)
    const x = (p.i % cols) * celda[0] + margen, y = Math.floor(p.i / cols) * celda[1] + margen;
    e.style.backgroundPosition = `calc(-${x}px * var(--k)) calc(-${y}px * var(--k))`;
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
// Un color para cada jugador (siempre el mismo) y la primera letra de su nombre.
function tono(texto) {
    let h = 0;
    for (const c of texto) h = (h * 31 + c.codePointAt(0)) >>> 0;
    return String(h % 360);
}
function inicial(nick) { return (Array.from(nick.trim())[0] || '?').toLocaleUpperCase(LOCALE[estado.idioma]); }
// Para buscar sin que importen mayúsculas ni acentos.
function normal(s) { return s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase(); }
// (Empatados, el mismo puesto.)
function puestos(filas) {
    let p = 0, anterior = null;
    return filas.map((f, i) => { if (f.valor !== anterior) p = i + 1; anterior = f.valor; return p; });
}
// Para buscar sin que importen mayúsculas ni acentos.
function normal(s) { return s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase(); }
// (Empatados, el mismo puesto.)
function puestos(filas) {
    let p = 0, anterior = null;
    return filas.map((f, i) => { if (f.valor !== anterior) p = i + 1; anterior = f.valor; return p; });
}
// (Empatados, el mismo puesto.)
function puestos(filas) {
    let p = 0, anterior = null;
    return filas.map((f, i) => { if (f.valor !== anterior) p = i + 1; anterior = f.valor; return p; });
}

// Un número que sube de 0 hasta el final (y, si el navegador no anima, se pone
// el final igualmente).
function contar(el, aTexto, fin, retraso, animar) {
    el.textContent = aTexto(fin);
    if (!animar || QUIETO.matches || !fin) return;
    el.textContent = aTexto(0);
    const dura = 1100;
    setTimeout(() => {
        let t0 = null;
        const paso = ts => {
            if (!el.isConnected) return;
            t0 ??= ts;
            const k = Math.min(1, (ts - t0) / dura);
            el.textContent = aTexto(Math.round(fin * (1 - Math.pow(1 - k, 3))));
            if (k < 1) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
    }, retraso);
    setTimeout(() => { if (el.isConnected) el.textContent = aTexto(fin); }, retraso + dura + 400);
}

// En pantallas pequeñas, el país y el periodo van plegados en un botón que dice
// lo elegido: así la lista se ve nada más entrar.
function pintarBotonFiltros(pais, periodo) {
    const b = $('ver-filtros');
    const lugar = pais.options[pais.selectedIndex]?.text || t('mundo');
    const cuando = periodo ? t({ semana: 'semana', mes: 'mes', todo: 'siempre' }[periodo]) : '';
    b.querySelector('span').textContent = [lugar, cuando].filter(Boolean).join(' · ');
    b.setAttribute('aria-label', `${t('pais')}: ${lugar}` + (cuando ? `. ${t('periodo')}: ${cuando}` : ''));
}
function abrirFiltros() {
    const si = $('filtros').classList.toggle('abiertos');
    $('ver-filtros').setAttribute('aria-expanded', si ? 'true' : 'false');
}

// En pantallas pequeñas, cada fila enseña lo principal; este botón abre el resto
// (también «Soy yo» y avisar, que ahí llevan su texto).
const ABIERTAS = new Set();     // (Por su ref: el refresco de cada minuto no las cierra.)
function botonMas(f, li) {
    const b = crear('button', 'mas');
    b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    b.setAttribute('aria-label', `${f.nick}: ${t('soyYo')} / ${t('avisar')}`);
    const poner = si => {
        li.classList.toggle('abierta', si);
        b.setAttribute('aria-expanded', si ? 'true' : 'false');
    };
    poner(ABIERTAS.has(f.ref));
    b.addEventListener('click', () => {
        const si = !li.classList.contains('abierta');
        if (si) ABIERTAS.add(f.ref); else ABIERTAS.delete(f.ref);
        poner(si);
    });
    return b;
}

const ICONO_AVISAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 2a1 1 0 0 1 1 1v.4C7.3 2.8 8.7 2.5 10.2 2.9c1.6.4 2.6 1.3 4.3 1.6 1.4.2 2.7 0 4.1-.6a1 1 0 0 1 1.4.9v9a1 1 0 0 1-.6.9c-1.9.9-3.7 1.1-5.4.8-1.8-.3-2.9-1.2-4.4-1.6-1.2-.3-2.3-.1-3.6.6V21a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1Z"/></svg>';
const ICONO_ESTRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2.8 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.1l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9Z"/></svg>';

// --- Confeti para el primero -----------------------------------------------------
function confeti(podio = 'podio') {
    if (QUIETO.matches) return;
    const oro = document.querySelector(`#${podio} .e1:not(.libre) .avatar`);
    if (!oro) return;
    const caja = oro.getBoundingClientRect();
    if (!caja.width || caja.bottom < 0 || caja.top > innerHeight) return;
    const x = caja.left + caja.width / 2, y = caja.top + caja.height / 2;
    const c = $('confeti'), ctx = c.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colores = ['#ffcf3f', '#e5ad00', '#b3261e', '#14694a', '#a84518', '#231f20'];
    const trozos = Array.from({ length: 150 }, () => {
        const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * .95, v = 5 + Math.random() * 10;
        return {
            x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .22 + Math.random() * .12,
            r: Math.random() * 6.3, vr: (Math.random() - .5) * .45,
            w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, c: colores[Math.random() * colores.length | 0],
        };
    });
    const dura = 3400;
    let t0 = null;
    const paso = ts => {
        t0 ??= ts;
        const pasado = ts - t0;
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, pasado - dura * .6) / (dura * .4));
        for (const p of trozos) {
            p.vx *= .985; p.vy = p.vy * .985 + p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.r);
            ctx.fillStyle = p.c;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7)) + 1);
            ctx.restore();
        }
        if (pasado < dura) requestAnimationFrame(paso);
        else ctx.clearRect(0, 0, innerWidth, innerHeight);
    };
    requestAnimationFrame(paso);
}

let relojNota = 0;
function nota(texto) {
    const n = $('nota');
    n.textContent = texto;
    n.hidden = false;
    clearTimeout(relojNota);
    relojNota = setTimeout(() => { n.hidden = true; }, 3200);
}

// =============================================================================
//  Las tablas
// =============================================================================
const SERVIDOR_EB = 'https://eaglebolt-clasificacion.testerjuegos1.workers.dev';

// Para probarla en este ordenador: ?servidor=http://127.0.0.1:8797 (solo si la
// página también es local).
function servidorEb() {
    const otro = new URLSearchParams(location.search).get('servidor');
    const local = h => /^(127\.0\.0\.1|localhost)$/.test(h);
    if (otro && local(location.hostname) && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(otro)) return otro;
    return SERVIDOR_EB;
}

// La copia de las tablas, para cuando el servidor no contesta: durante el fútbol,
// los operadores de España cortan direcciones de Cloudflare, también las de
// workers.dev. La hace cada 15 minutos .github/workflows/clasificacion-eb.yml (en
// el repositorio de esta web, fuera de España; su fuente, en el del juego:
// servidor/clasificacion/copia) y la deja en la rama «datos-eb», que se lee desde
// raw.githubusercontent.com. (Es otra que la de Modo Avión, la rama «datos».)
// Para probarla en este ordenador: ?copia=http://127.0.0.1:<puerto>/<archivo>.json
// (solo si la página es local).
const COPIA_WEB = 'https://raw.githubusercontent.com/jmagesp/jmagesp.github.io/datos-eb/instantanea.json';
function direccionCopia() {
    const otra = new URLSearchParams(location.search).get('copia');
    const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
    if (otra && local && /^http:\/\/(127\.0\.0\.1|localhost):\d+\/[\w./-]+$/.test(otra)) return otra;
    return COPIA_WEB;
}
const ESPERA_DIRECTO = 6000;    // (Cortado, no contesta nunca: no se le espera más)
const VIDA_COPIA = 120000;      // (La copia se vuelve a pedir pasados dos minutos)
let COPIA = null;               // { generado, tablas, datos: { 'puntos-N|<periodo>': respuesta } }
let copiaPedida = 0;
let directoCaido = 0;           // Cuándo dejó de contestar el servidor (0: contesta)
let deCopia = false;            // Lo que se ve ahora sale de la copia

async function pedirDirecto(ruta) {
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), ESPERA_DIRECTO);
    try {
        // (Siempre lo de ahora: sin lo que el navegador tenga guardado de antes.)
        const r = await fetch(servidorEb() + ruta, { cache: 'no-cache', signal: corte.signal });
        if (!r.ok) throw new Error(String(r.status));
        return await r.json();
    } finally {
        clearTimeout(reloj);
    }
}

// La misma respuesta que daría el servidor, sacada de la copia. (El país se
// filtra aquí, entre las 100 primeras de la tabla, que es lo que guarda.)
async function pedirCopia(ruta) {
    if (!COPIA || Date.now() - copiaPedida > VIDA_COPIA) {
        const r = await fetch(direccionCopia(), { cache: 'no-cache' });
        if (!r.ok) throw new Error(String(r.status));
        const c = await r.json();
        if (!c || !c.tablas || !c.datos) throw new Error('copia');
        COPIA = c;
        copiaPedida = Date.now();
    }
    const u = new URL(ruta, location.href);
    if (u.pathname.endsWith('/v1/tablas')) return COPIA.tablas;
    const q = u.searchParams;
    const tabla = q.get('t') || '';
    const r = COPIA.datos[`${tabla}|${q.get('periodo') || 'todo'}`];
    if (!r) return { tabla, orden: 'desc', unidad: '', total: 0, filas: [] };
    const pais = q.get('pais');
    if (!pais) return r;
    const filas = r.filas.filter(f => f.pais === pais);
    return { ...r, total: filas.length, filas };
}

// Del servidor, o de la copia si no contesta. (Si acaba de fallar, no se le
// vuelve a esperar hasta pasado un minuto: el refresco solo lo prueba.)
async function pedir(ruta) {
    if (!directoCaido || Date.now() - directoCaido > 60000) {
        try {
            const r = await pedirDirecto(ruta);
            directoCaido = 0;
            ponerCopia(false);
            return r;
        } catch {
            directoCaido = Date.now();
        }
    }
    const r = await pedirCopia(ruta);
    ponerCopia(true);
    return r;
}

// Avisa de que se ve la copia (y de cuándo es), arriba y bajo los botones.
function ponerCopia(si) {
    deCopia = si;
    document.body.classList.toggle('en-copia', si);
    const min = si ? Math.round((Date.now() - Date.parse(COPIA.generado)) / 60000) : 0;
    const hace = numero(Number.isFinite(min) ? Math.max(1, min) : 1);
    for (const e of document.querySelectorAll('[data-t="enDirecto"]:not(#ir-ma *)')) e.textContent = si ? t('copiaCorta', hace) : t('enDirecto');
    const p = $('copia');
    p.hidden = !si;
    p.textContent = si ? t('copia', hace) : '';
}

// Los países que se pueden elegir en el juego. (Los que no tienen bandera en
// banderas.webp salen con su código; su nombre, el del navegador.)
const PAISES_EB = ('AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH ' +
    'CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY ' +
    'HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA ' +
    'MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PR PS PT PW ' +
    'PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA ' +
    'UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW').split(' ');

// Los aviones, como en el juego (en el orden de IDIOMAS: es en zh hi ar fr bn
// pt ru id; los de hindi, árabe, bengalí e indonesio, traducidos aquí).
const AVIONES_EB = [
    ['Ala delta', 'Hang glider', '滑翔翼', 'हैंग ग्लाइडर', 'طائرة شراعية', 'Deltaplane', 'হ্যাং গ্লাইডার', 'Asa-delta', 'Дельтаплан', 'Gantole'],
    ['Avioneta', 'Prop plane', '轻型飞机', 'हल्का विमान', 'طائرة خفيفة', 'Avionnette', 'হালকা বিমান', 'Monomotor', 'Лёгкий самолёт', 'Pesawat baling-baling'],
    ['Caza', 'Fighter', '战斗机', 'लड़ाकू विमान', 'مقاتلة', 'Chasseur', 'যুদ্ধবিমান', 'Caça', 'Истребитель', 'Pesawat tempur'],
    ['Furtivo', 'Stealth', '隐形战机', 'स्टेल्थ विमान', 'طائرة شبحية', 'Furtif', 'স্টেলথ বিমান', 'Furtivo', 'Невидимка', 'Pesawat siluman'],
    ['Bombardero', 'Bomber', '轰炸机', 'बमवर्षक', 'قاذفة', 'Bombardier', 'বোমারু বিমান', 'Bombardeiro', 'Бомбардировщик', 'Pengebom'],
    ['Helicóptero', 'Helicopter', '直升机', 'हेलीकॉप्टर', 'مروحية', 'Hélicoptère', 'হেলিকপ্টার', 'Helicóptero', 'Вертолёт', 'Helikopter'],
    ['Biplano', 'Biplane', '双翼机', 'बाइप्लेन', 'طائرة ذات سطحين', 'Biplan', 'বাইপ্লেন', 'Biplano', 'Биплан', 'Pesawat bersayap ganda'],
    ['Espía', 'Spy plane', '侦察机', 'जासूसी विमान', 'طائرة تجسس', 'Avion espion', 'গুপ্তচর বিমান', 'Avião espião', 'Самолёт-шпион', 'Pesawat mata-mata'],
    ['Platillo', 'Saucer', '飞碟', 'उड़न तश्तरी', 'صحن طائر', 'Soucoupe', 'উড়ন্ত চাকি', 'Disco voador', 'Тарелка', 'Piring terbang'],
    ['Caza de hélice', 'Prop fighter', '螺旋桨战斗机', 'प्रोपेलर लड़ाकू', 'مقاتلة مروحية', 'Chasseur à hélice', 'প্রপেলার যুদ্ধবিমান', 'Caça a hélice', 'Винтовой истребитель', 'Tempur baling-baling'],
    ['Avión de ataque', 'Attacker', '攻击机', 'हमलावर विमान', 'طائرة هجومية', 'Avion d’attaque', 'আক্রমণকারী বিমান', 'Avião de ataque', 'Штурмовик', 'Pesawat serang'],
    ['Convertiplano', 'Tiltrotor', '倾转旋翼机', 'टिल्टरोटर', 'طائرة بمراوح قابلة للإمالة', 'Convertible', 'টিল্টরোটর', 'Convertiplano', 'Конвертоплан', 'Tiltrotor'],
    ['Prototipo', 'Prototype', '原型机', 'प्रोटोटाइप', 'نموذج أولي', 'Prototype', 'প্রোটোটাইপ', 'Protótipo', 'Прототип', 'Prototipe'],
    ['Autogiro', 'Gyrocopter', '旋翼机', 'जाइरोकॉप्टर', 'جيروكوبتر', 'Autogire', 'জাইরোকপ্টার', 'Autogiro', 'Автожир', 'Girokopter'],
    ['Ala volante', 'Flying wing', '飞翼', 'फ़्लाइंग विंग', 'جناح طائر', 'Aile volante', 'উড়ন্ত ডানা', 'Asa voadora', 'Летающее крыло', 'Sayap terbang'],
    ['Nave estelar', 'Starship', '星舰', 'स्टारशिप', 'سفينة فضائية', 'Vaisseau stellaire', 'স্টারশিপ', 'Nave estelar', 'Звёздный корабль', 'Kapal bintang'],
];

const CLAVE_YO_EB = 'clasificacion-yo-eb';
const TODOS = -1;       // La tabla general: todos los pilotos, de las tres dificultades
const DIFICULTADES = ['facil', 'normal', 'dificil'];
const eb = {
    tabla: TODOS, pais: '', periodo: 'todo',    // Lo elegido (también en la dirección: #d=1&pais=...)
    tablas: [0, 0, 0],                       // Cuántos pilotos hay en cada dificultad
    cifras: null,                            // Las de arriba: { jugadores, partidas, paises, hoyJugadores }
    hoy: '',                                 // 'AAAA-MM-DD' (el día del servidor)
    r: null,                                 // La última tabla que llegó (para repintarla en otro idioma)
    pidiendo: 0, ultima: null, empezado: false,
    yo: null,                                // { ref, nick }: «soy yo» (en este aparato)
};

let nombresRegion = null, idiomaRegion = '';
function nombrePaisEb(iso) {
    if (DATOS.paises[iso]) return nombrePais(iso);
    try {
        if (idiomaRegion !== estado.idioma) {
            nombresRegion = new Intl.DisplayNames([LOCALE[estado.idioma], 'en'], { type: 'region' });
            idiomaRegion = estado.idioma;
        }
        return nombresRegion.of(iso) || iso;
    } catch { return iso; }
}
function banderaEb(iso) {
    if (DATOS.paises[iso]) return bandera(iso);
    const e = crear('span', 'sin-bandera' + (iso ? ' codigo' : ''), iso || '');
    if (iso) {
        e.title = nombrePaisEb(iso);
        e.setAttribute('role', 'img');
        e.setAttribute('aria-label', e.title);
    }
    return e;
}
function avionEb(i) {
    const a = AVIONES_EB[i];
    return a ? a[iIdioma()] : '';
}

// Las cifras pequeñas desaniman: las de arriba salen a partir de estos jugadores,
// y cuántos hay en cada tabla, a partir de estos otros.
const MINIMO_CIFRAS = 50;
const MINIMO_TABLA = 10;
const cuantos = n => n >= MINIMO_TABLA ? numero(n) : '';
function pintarResumen(id, total, texto) {
    $(id).textContent = texto;
    $(id).classList.toggle('pocos', total !== null && total < MINIMO_TABLA);
}

function pintarCifrasEb(animar) {
    const c = eb.cifras;
    $('cifras').hidden = !c || c.jugadores < MINIMO_CIFRAS;
    if ($('cifras').hidden) return;
    const claves = ['statPilotos', 'statPartidas', 'statPaises', 'statHoyEb'];
    const valores = c ? [c.jugadores, c.partidas, c.paises, c.hoyJugadores] : [];
    ['c-jugadores', 'c-records', 'c-tablas', 'c-retos'].forEach((id, i) => {
        $(id).nextElementSibling.textContent = t(claves[i]);
        if (c) contar($(id), numero, valores[i], 150 * (i + 1), animar);
        else $(id).textContent = '–';
    });
}

function pintarControlesEb() {
    for (const b of document.querySelectorAll('#eb-pestanas button')) {
        const n = +b.dataset.tabla;
        b.setAttribute('aria-selected', n === eb.tabla ? 'true' : 'false');
        b.querySelector('.cuenta').textContent = cuantos(eb.tablas[n] || 0);
    }
    $('eb-panel').setAttribute('aria-labelledby', 'eb-p' + eb.tabla);
    for (const b of document.querySelectorAll('#eb-periodo button')) {
        b.setAttribute('aria-pressed', b.dataset.periodo === eb.periodo ? 'true' : 'false');
    }
    $('eb-pais').value = eb.pais;
    pintarBotonFiltros($('eb-pais'), eb.periodo);
}

// (Con cada idioma: los países por su nombre en él.)
function pintarTextosEb() {
    $('eb-buscar').placeholder = t('buscar');
    for (const id of ['actualizar', 'compartir']) $('eb-' + id).title = t(id);
    const sel = $('eb-pais');
    const col = new Intl.Collator(LOCALE[estado.idioma]);
    const nombres = Object.fromEntries(PAISES_EB.map(i => [i, nombrePaisEb(i)]));
    const isos = [...PAISES_EB].sort((a, b) => col.compare(nombres[a], nombres[b]));
    sel.replaceChildren(new Option(t('mundo'), ''), ...isos.map(i => new Option(nombres[i], i)));
    sel.value = eb.pais;
}

function pintarAvisoEb(titulo, texto, boton, podioLibre) {
    $('eb-filas').replaceChildren();
    $('eb-sin-nadie').hidden = true;
    $('eb-buscar-caja').hidden = true;
    $('eb-paises-caja').hidden = true;
    if (podioLibre) pintarPodioEb(null, true);
    else $('eb-podio').replaceChildren();
    const a = $('eb-aviso');
    a.replaceChildren(crear('strong', '', titulo));
    if (texto) a.append(crear('span', '', texto));
    if (boton) a.append(boton);
    a.hidden = false;
    pintarBarraYo();
}
function botonReintentarEb() {
    const b = crear('button', 'boton boton-cristal', t('reintentar'));
    b.type = 'button';
    b.addEventListener('click', () => empezarEb());
    return b;
}

function pintarPodioEb(r, animar) {
    const podio = $('eb-podio');
    podio.classList.toggle('sin-animar', !animar);
    const filas = r ? r.filas : [];
    const pos = puestos(filas);
    podio.replaceChildren(...[0, 1, 2].map(i => {
        const f = filas[i];
        const e = crear('div', `escalon e${i + 1}` + (f ? '' : ' libre'));
        const quien = crear('div', 'quien');
        if (i === 0) quien.append(crear('span', 'corona'));
        const avatar = crear('span', 'avatar', f ? inicial(f.nick) : '?');
        quien.append(avatar, crear('span', 'nick', f ? f.nick : t('tu')));
        if (f) {
            e.dataset.ref = f.ref;
            avatar.style.setProperty('--h', tono(f.ref || f.nick));
            avatar.append(banderaEb(f.pais));
            const valor = crear('span', 'valor');
            contar(valor, numero, f.valor, [900, 750, 600][i], animar);
            quien.append(valor, crear('span', 'pais-nombre', f.pais ? nombrePaisEb(f.pais) : ''));
        }
        const bloque = crear('span', 'bloque');
        bloque.append(crear('b', '', numero(f ? pos[i] : i + 1)));
        e.append(quien, bloque);
        return e;
    }));
}

let relojAnimarEb = 0;
function pintarListaEb(r, animar) {
    const lista = $('eb-filas');
    clearTimeout(relojAnimarEb);
    lista.classList.toggle('animar', animar);
    if (animar) relojAnimarEb = setTimeout(() => lista.classList.remove('animar'), 2600);
    const pos = puestos(r.filas);
    const mejor = r.filas[0].valor;
    lista.replaceChildren(...r.filas.map((f, i) => {
        const li = crear('li', 'fila');
        li.dataset.ref = f.ref;
        li.dataset.nick = normal(f.nick);
        li.dataset.puesto = pos[i];
        li.style.setProperty('--i', i);

        const p = crear('span', 'puesto' + (pos[i] <= 3 ? ' m' + pos[i] : ''), numero(pos[i]));
        p.setAttribute('aria-label', t('puesto', pos[i]));
        const ini = crear('span', 'inicial', inicial(f.nick));
        ini.style.setProperty('--h', tono(f.ref || f.nick));
        ini.setAttribute('aria-hidden', 'true');

        // El nombre; debajo, su país y el día; y luego hasta dónde llegó y con qué avión.
        const quien = crear('div', 'jugador');
        const linea = crear('span', 'nick-linea');
        linea.append(crear('span', 'nick', f.nick));
        if (eb.hoy && f.fecha === eb.hoy) linea.append(crear('span', 'nuevo', t('hoy')));
        const meta = crear('div', 'meta');
        meta.append(banderaEb(f.pais), crear('span', '', (f.pais ? nombrePaisEb(f.pais) + ' · ' : '') + fecha(f.fecha, true)));
        const vuelo = crear('div', 'meta vuelo');
        // (En «Todos», también la dificultad; el avión, aparte: en pantallas pequeñas sale al abrir la fila.)
        const avion = avionEb(f.avion);
        vuelo.append(crear('span', '', [DIFICULTADES[f.dificultad] && t(DIFICULTADES[f.dificultad]), t('fase', numero(f.fase))].filter(Boolean).join(' · ')));
        if (avion) vuelo.append(crear('span', 'avion', avion));
        quien.append(linea, meta, vuelo);

        const m = crear('div', 'marca');
        const barra = crear('span', 'barra');
        const relleno = crear('i');
        relleno.style.setProperty('--p', String(mejor > 0 ? Math.max(0, Math.min(1, f.valor / mejor)) : 0));
        barra.append(relleno);
        m.append(crear('b', '', numero(f.valor)), barra);

        const botones = crear('div', 'botones-fila');
        const yo = crear('button', 'icono-boton estrella');
        yo.type = 'button';
        yo.innerHTML = ICONO_ESTRELLA;
        yo.append(crear('span', 'rotulo'));
        yo.addEventListener('click', () => soyYoEb(f, li));
        const av = crear('button', 'icono-boton avisar');
        av.type = 'button';
        av.title = t('avisar');
        av.setAttribute('aria-label', t('avisar') + ': ' + f.nick);
        av.innerHTML = ICONO_AVISAR;
        av.append(crear('span', 'rotulo', t('avisar')));
        av.addEventListener('click', () => avisarEb(f, av));
        botones.append(yo, av);

        li.append(p, ini, quien, m, botonMas(f, li), botones);
        return li;
    }));
}

// Cuántos de cada país (entre los que se ven).
function pintarPaisesEb(r, animar) {
    const cuenta = {};
    for (const f of r.filas) if (f.pais) cuenta[f.pais] = (cuenta[f.pais] || 0) + 1;
    const col = new Intl.Collator(LOCALE[estado.idioma]);
    const lista = Object.entries(cuenta)
        .sort((a, b) => b[1] - a[1] || col.compare(nombrePaisEb(a[0]), nombrePaisEb(b[0]))).slice(0, 10);
    $('eb-paises-caja').hidden = !lista.length;
    if (!lista.length) return;
    const max = lista[0][1];
    const ol = $('eb-paises');
    ol.classList.toggle('animar', animar);
    ol.replaceChildren(...lista.map(([iso, n], i) => {
        const li = crear('li');
        const b = crear('button');
        b.type = 'button';
        b.setAttribute('aria-pressed', eb.pais === iso ? 'true' : 'false');
        b.style.setProperty('--i', i);
        const barra = crear('span', 'barra');
        const relleno = crear('i');
        relleno.style.setProperty('--p', String(n / max));
        barra.append(relleno);
        b.append(banderaEb(iso), crear('span', 'pn', nombrePaisEb(iso)), crear('span', 'pc', numero(n)), barra);
        b.addEventListener('click', () => {
            eb.pais = eb.pais === iso ? '' : iso;
            cambiarEb();
        });
        li.append(b);
        return li;
    }));
}

function filtrarBusquedaEb() {
    const q = normal($('eb-buscar').value.trim());
    let vistos = 0;
    for (const li of $('eb-filas').children) {
        const sale = !q || li.dataset.nick.includes(q);
        li.hidden = !sale;
        if (sale) vistos++;
    }
    $('eb-sin-nadie').hidden = !q || vistos > 0 || !$('eb-filas').children.length;
}

// «Soy yo» (solo en este aparato; con su propia clave, aparte de la de Modo
// Avión, que está en el mismo sitio).
function leerYoEb() {
    try {
        const y = JSON.parse(localStorage.getItem(CLAVE_YO_EB));
        return y && typeof y.ref === 'string' ? y : null;
    } catch { return null; }
}
function soyYoEb(f, li) {
    eb.yo = eb.yo && eb.yo.ref === f.ref ? null : { ref: f.ref, nick: f.nick };
    try {
        if (eb.yo) localStorage.setItem(CLAVE_YO_EB, JSON.stringify(eb.yo));
        else localStorage.removeItem(CLAVE_YO_EB);
    } catch { /* (Sin almacenamiento: dura hasta cerrar la página) */ }
    marcarYoEb();
    if (eb.yo) {
        nota(t('yoMarcado'));
        li.classList.remove('destello');
        void li.offsetWidth;
        li.classList.add('destello');
    }
}
function marcarYoEb() {
    for (const li of $('eb-filas').children) {
        const es = !!eb.yo && li.dataset.ref === eb.yo.ref;
        li.classList.toggle('yo', es);
        const b = li.querySelector('.estrella');
        b.setAttribute('aria-pressed', es ? 'true' : 'false');
        b.title = t(es ? 'noSoyYo' : 'soyYo');
        b.querySelector('.rotulo').textContent = b.title;
        b.setAttribute('aria-label', b.title + ': ' + li.querySelector('.nick').textContent);
    }
    for (const e of $('eb-podio').children) e.classList.toggle('yo', !!eb.yo && e.dataset.ref === eb.yo.ref);
    pintarBarraYo();
}

// Por qué se avisa: un cuadro con los tres motivos. Da el elegido, o '' si se cierra.
function pedirMotivo(f) {
    return new Promise(resolver => {
        const cuadro = crear('dialog', 'motivo'), form = crear('form');
        const acabar = motivo => { cuadro.close(); cuadro.remove(); resolver(motivo); };
        const titulo = crear('h2');
        titulo.id = 'motivo-titulo';
        titulo.textContent = t('porque', f.nick);
        cuadro.setAttribute('aria-labelledby', titulo.id);
        form.append(titulo);
        for (const [id, texto] of Object.entries(T[estado.idioma].motivos)) {
            const fila = crear('label'), punto = crear('input');
            punto.type = 'radio';
            punto.name = 'motivo';
            punto.value = id;
            punto.required = true;
            fila.append(punto, texto);
            form.append(fila);
        }
        const explica = crear('p'), botones = crear('div', 'motivo-botones');
        explica.textContent = t('explica');
        const no = crear('button', 'boton boton-cristal'), si = crear('button', 'boton');
        no.type = 'button';
        no.textContent = t('cancelar');
        no.addEventListener('click', () => acabar(''));
        si.textContent = t('enviar');
        botones.append(no, si);
        form.append(explica, botones);
        cuadro.append(form);
        form.addEventListener('submit', e => { e.preventDefault(); acabar(new FormData(form).get('motivo') || ''); });
        cuadro.addEventListener('click', e => { if (e.target === cuadro) acabar(''); });        // Fuera del cuadro
        cuadro.addEventListener('close', () => acabar(''));                                     // Con Escape
        document.body.append(cuadro);
        cuadro.showModal();
    });
}

async function avisarEb(f, boton) {
    const motivo = await pedirMotivo(f);
    if (!motivo) return;
    boton.disabled = true;
    try {
        await fetch(`${servidorEb()}/v1/denuncia`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: f.ref, motivo }),
        });
    } catch { /* (Da igual: se da las gracias igual) */ }
    nota(t('gracias'));
}

function pintarRespuestaEb(r, animar, conConfeti) {
    pintarResumen('eb-resumen', r.total, t('pilotos', numero(r.total)));
    if (!r.filas.length) {
        const filtrado = eb.pais || eb.periodo !== 'todo';
        pintarAvisoEb(t(filtrado ? 'vacioFiltro' : 'vacioEb'), filtrado ? '' : t('vacioComoEb'), null, true);
        return;
    }
    $('eb-aviso').hidden = true;
    $('eb-buscar-caja').hidden = r.filas.length < MINIMO_TABLA && !$('eb-buscar').value;     // (Con pocos se ven todos)
    pintarPodioEb(r, animar);
    pintarListaEb(r, animar);
    pintarPaisesEb(r, animar);
    filtrarBusquedaEb();
    marcarYoEb();
    if (animar && conConfeti) setTimeout(() => confeti('eb-podio'), 1150);
}

// «Todos»: el servidor da una tabla por dificultad; aquí se juntan. Cada piloto
// sale una vez, con su mejor partida y la dificultad en que la hizo.
async function pedirTodos(q) {
    const partes = await Promise.all(DIFICULTADES.map((_, d) => {
        q.set('t', 'puntos-' + d);
        return pedir(`/v1/tabla?${q}`);
    }));
    const mejores = new Map();
    let faltan = false;
    partes.forEach((r, dificultad) => {
        if (!Array.isArray(r.filas)) throw new Error('filas');
        if (r.total > r.filas.length) faltan = true;
        for (const f of r.filas) {
            const otra = mejores.get(f.ref);
            if (!otra || f.valor > otra.valor) mejores.set(f.ref, { ...f, dificultad });
        }
    });
    const filas = [...mejores.values()].sort((a, b) => b.valor - a.valor);
    // (Si una tabla viene cortada, cuántos son en total lo dice el servidor.)
    return { ...partes[1], filas, total: faltan ? Math.max(filas.length, eb.cifras?.jugadores || 0) : filas.length };
}

async function pintarTablaEb(silencioso) {
    const yo = ++eb.pidiendo;
    document.body.classList.add('cargando-eb');
    if (!silencioso) pintarResumen('eb-resumen', null, t('cargando'));
    const general = eb.tabla === TODOS;
    const q = new URLSearchParams(general ? { n: '500' } : { t: 'puntos-' + eb.tabla, n: '100' });
    if (eb.pais) q.set('pais', eb.pais);
    if (eb.periodo !== 'todo') q.set('periodo', eb.periodo);
    try {
        const r = general ? await pedirTodos(q) : await pedir(`/v1/tabla?${q}`);
        if (yo !== eb.pidiendo) return;
        if (!Array.isArray(r.filas)) throw new Error('filas');
        const nueva = eb.tabla !== eb.ultima;
        eb.ultima = eb.tabla;
        eb.r = r;
        pintarRespuestaEb(r, !silencioso, nueva);
    } catch {
        if (yo !== eb.pidiendo || silencioso) return;     // (Si falla al refrescar solo, se queda lo de antes)
        eb.r = null;
        $('eb-resumen').textContent = '';
        pintarAvisoEb(t('error'), '', botonReintentarEb());
    } finally {
        if (yo === eb.pidiendo) document.body.classList.remove('cargando-eb');
    }
}

function cambiarEb(silencioso) {
    pintarControlesEb();
    guardarEnDireccion();
    pintarTablaEb(silencioso);
}

// Pide cuántos hay (las cifras de arriba y las de cada dificultad) y pinta la
// tabla elegida.
async function empezarEb(silencioso) {
    eb.empezado = true;
    try {
        const j = await pedir('/v1/tablas');
        AVISO = j.aviso && typeof j.aviso === 'object' ? j.aviso : null;
        pintarAvisoPanel();
        const n = v => Number.isSafeInteger(v) && v > 0 ? v : 0;
        const tablas = Array.isArray(j.tablas) ? j.tablas : [];
        eb.tablas = [0, 1, 2].map(i => n((tablas.find(x => x && x.tabla === 'puntos-' + i) || {}).jugadores));
        eb.cifras = { jugadores: n(j.jugadores), partidas: n(j.partidas), paises: n(j.paises), hoyJugadores: n(j.hoyJugadores) };
        eb.hoy = typeof j.hoy === 'string' ? j.hoy : '';
    } catch {
        if (silencioso) return;
        pintarControlesEb();
        $('eb-resumen').textContent = '';
        pintarAvisoEb(t('error'), '', botonReintentarEb());
        return;
    }
    pintarCifrasEb(!silencioso);
    cambiarEb(silencioso);
}

function iniciarEb() {
    eb.yo = leerYoEb();
    for (const b of document.querySelectorAll('#eb-pestanas button')) {
        b.addEventListener('click', () => { eb.tabla = +b.dataset.tabla; cambiarEb(); });
    }
    for (const b of document.querySelectorAll('#eb-periodo button')) {
        b.addEventListener('click', () => { eb.periodo = b.dataset.periodo; cambiarEb(); });
    }
    $('eb-pais').addEventListener('change', e => { eb.pais = e.target.value; cambiarEb(); });
    $('eb-buscar').addEventListener('input', filtrarBusquedaEb);
    $('ver-filtros').addEventListener('click', abrirFiltros);
    $('eb-actualizar').addEventListener('click', () => empezarEb());
    $('eb-compartir').addEventListener('click', compartir);
    // En directo: cada minuto, si se está mirando, se pide otra vez sin hacer ruido.
    setInterval(() => {
        if (document.visibilityState === 'visible' && eb.empezado &&
            !document.body.classList.contains('cargando-eb')) empezarEb(true);
    }, 60000);
}
// (Otro idioma: lo que ya hay, otra vez, con sus nombres de países y aviones.)
function repintarEb() {
    pintarControlesEb();
    if (eb.r) pintarRespuestaEb(eb.r, false, false);
}

// --- «Soy yo»: la barra de abajo --------------------------------------------------
function filaYo() {
    return eb.yo ? [...$('eb-filas').children].find(li => li.dataset.ref === eb.yo.ref) : null;
}
function pintarBarraYo() {
    const li = filaYo();
    $('yo-barra').hidden = !li;
    if (li) $('yo-texto').textContent = `${li.querySelector('.nick').textContent} · ${t('tuPuesto', numero(+li.dataset.puesto))}`;
}

async function compartir() {
    guardarEnDireccion();
    try {
        await navigator.clipboard.writeText(location.href);
        nota(t('copiado'));
    } catch {
        nota(location.href);
    }
}

// --- Los textos fijos, el idioma y la dirección ---------------------------------
// El aviso que se pone desde el panel de administración (va en /v1/tablas): en
// español, o en inglés para los demás idiomas.
let AVISO = null;
function pintarAvisoPanel() {
    const texto = AVISO && AVISO[estado.idioma === 'es' ? 'es' : 'en'], caja = $('aviso-panel');
    caja.hidden = typeof texto !== 'string' || !texto;
    caja.textContent = caja.hidden ? '' : texto;
    caja.classList.toggle('problema', !!AVISO && AVISO.tipo === 'aviso');
}

function pintarTextos() {
    const l = estado.idioma;
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    pintarAvisoPanel();
    document.title = `${t('titulo')} · Eaglebolt`;
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
    $('sub').textContent = t('subEb');
    // La web de los juegos está en español y en inglés.
    const web = l === 'es' ? '../../' : '../../en/';
    document.querySelector('.logo').href = web;
    $('volver').href = web;
    $('descubre-eb').href = web + '#eaglebolt';
    // La otra clasificación, la de Modo Avión y Viajes (su página, en su idioma).
    $('ir-ma').href = $('clasif-ma').href = `../../clasificacion/#l=${l}`;
    $('clasif-ma').textContent = `${t('titulo')} · Modo Avión y Viajes`;
    pintarTextosEb();
    // (Si se ve la copia, su aviso también en el idioma nuevo.)
    if (deCopia) ponerCopia(true);
}

// Lo elegido, en la dirección (#l=es&d=1&pais=ES&periodo=mes): se puede
// compartir el enlace de una tabla.
function guardarEnDireccion() {
    const q = new URLSearchParams();
    q.set('l', estado.idioma);
    q.set('d', eb.tabla === TODOS ? 'todos' : String(eb.tabla));
    if (eb.pais) q.set('pais', eb.pais);
    if (eb.periodo !== 'todo') q.set('periodo', eb.periodo);
    history.replaceState(null, '', '#' + q);
}
function leerDireccion() {
    const q = new URLSearchParams(location.hash.slice(1));
    if (IDIOMAS.includes(q.get('l'))) estado.idioma = q.get('l');
    eb.tabla = /^[0-2]$/.test(q.get('d') || '') ? +q.get('d') : TODOS;
    eb.pais = PAISES_EB.includes(q.get('pais')) ? q.get('pais') : '';
    eb.periodo = ['semana', 'mes', 'todo'].includes(q.get('periodo')) ? q.get('periodo') : 'todo';
}

async function iniciar() {
    // El idioma: el de la dirección, o el del navegador (o inglés).
    const delNavegador = (navigator.languages || [navigator.language || 'en']).map(x => x.slice(0, 2).toLowerCase());
    estado.idioma = delNavegador.find(x => IDIOMAS.includes(x)) || 'en';
    leerDireccion();
    try {
        DATOS = await (await fetch('datos.json')).json();
    } catch {
        DATOS = { paises: {}, sprite: { cols: 1, celda: [0, 0], margen: 0 } };     // (Sin banderas: sus códigos)
    }

    const sel = $('idioma');
    sel.replaceChildren(...IDIOMAS.map(l => new Option(NOMBRE_IDIOMA[l], l)));
    sel.value = estado.idioma;
    sel.addEventListener('change', () => {
        estado.idioma = sel.value;
        pintarTextos();
        pintarCifrasEb(false);
        repintarEb();
        guardarEnDireccion();
    });
    iniciarEb();
    $('yo-ver').addEventListener('click', () => {
        const li = filaYo();
        if (!li) return;
        if ($('eb-buscar').value) { $('eb-buscar').value = ''; filtrarBusquedaEb(); }
        li.scrollIntoView({ behavior: QUIETO.matches ? 'auto' : 'smooth', block: 'center' });
        li.classList.remove('destello');
        void li.offsetWidth;
        li.classList.add('destello');
    });
    // (Un enlace a otra tabla con la página ya abierta.)
    window.addEventListener('hashchange', () => {
        leerDireccion();
        sel.value = estado.idioma;
        pintarTextos();
        pintarCifrasEb(false);
        cambiarEb();
    });
    pintarTextos();
    pintarCifrasEb(false);
    pintarControlesEb();
    empezarEb();
}

iniciar();
