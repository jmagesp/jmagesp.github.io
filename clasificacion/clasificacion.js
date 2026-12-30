// =============================================================================
//  clasificacion.js — la clasificación mundial de los juegos de jmagesp
// -----------------------------------------------------------------------------
//  Modo Avión y Viajes: pide las tablas al servidor (servidor/clasificacion: un
//  Worker de Cloudflare) y las enseña con un podio, la lista, los países... Si
//  el servidor no contesta (en España, durante el fútbol), las saca de su copia
//  en GitHub, de hace unos minutos, y lo avisa.
//  La primera, «Jugadores»: todos los dados de alta, por partidas ganadas.
//  Eaglebolt tiene la suya en su propia página (/eaglebolt/clasificacion/):
//  aquí, su tarjeta y el botón de abajo llevan a ella, en el mismo idioma.
//  Las banderas (banderas.webp) y los nombres de los países y de los juegos en
//  los diez idiomas (datos.json) salen del juego.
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

// La copia de las tablas, para cuando el servidor no contesta: durante el fútbol,
// los operadores de España cortan direcciones de Cloudflare, también las de
// workers.dev. La hace cada 15 minutos .github/workflows/clasificacion.yml (en el
// repositorio de esta web, fuera de España) y la deja en la rama «datos», que se
// lee desde raw.githubusercontent.com. Para probarla en este ordenador:
// ?copia=http://127.0.0.1:<puerto>/<archivo>.json (solo si la página es local).
const COPIA_WEB = 'https://raw.githubusercontent.com/jmagesp/jmagesp.github.io/datos/instantanea.json';
function direccionCopia() {
    const otra = new URLSearchParams(location.search).get('copia');
    const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
    if (otra && local && /^http:\/\/(127\.0\.0\.1|localhost):\d+\/[\w./-]+$/.test(otra)) return otra;
    return COPIA_WEB;
}
const ESPERA_DIRECTO = 6000;    // (Cortado, no contesta nunca: no se le espera más)
const VIDA_COPIA = 120000;      // (La copia se vuelve a pedir pasados dos minutos)
let COPIA = null;               // { generado, tablas, datos: { '<tabla>|<periodo>': respuesta } }
let copiaPedida = 0;
let directoCaido = 0;           // Cuándo dejó de contestar el servidor (0: contesta)
let deCopia = false;            // Lo que se ve ahora sale de la copia

async function pedirDirecto(ruta) {
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), ESPERA_DIRECTO);
    try {
        const r = await fetch(servidor() + ruta, { cache: 'no-cache', signal: corte.signal });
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
    const tabla = u.pathname.endsWith('/v1/jugadores') ? 'jugadores' : q.get('t') || '';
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
    // (La tarjeta de Eaglebolt sigue «En directo»: su página tiene su propio servidor.)
    for (const e of document.querySelectorAll('[data-t="enDirecto"]:not(#ir-eb *)')) e.textContent = si ? t('copiaCorta', hace) : t('enDirecto');
    const p = $('copia');
    p.hidden = !si;
    p.textContent = si ? t('copia', hace) : '';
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
        avisar: 'Avisar de este jugador',
        porque: '¿Por qué avisas de «%s»?',
        motivos: { nombre: 'Su nombre es ofensivo', trampas: 'Hace trampas', suplanta: 'Se hace pasar por otra persona' },
        explica: 'Si avisan varias personas, deja de salir hasta que se revise.', cancelar: 'Cancelar', enviar: 'Avisar',
        gracias: 'Gracias por avisar.', puesto: 'Puesto %d',
        comoTitulo: '¿Cómo salgo aquí?',
        comoTexto: 'La clasificación viene encendida en el juego: la primera vez que lo abres, pon tu nombre, elige tu país y pulsa «Empezar»; ya sales en «Jugadores». Cada partida que acabas suma a tu puntuación general, y tus récords de VECTOR RUNNER, del reto del día y de los recreativos se mandan solos (sin internet, más tarde). Se quita en Ajustes, en «Clasificación mundial».',
        privTitulo: 'Lo que se publica',
        privTexto: 'Solo el nombre que elijas, tu país, cuántas partidas ganas y juegas, y tus récords con su fecha. Nada más. Para quitarlo todo: en el juego, Logros → «Quitar mis datos de la web».',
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
        avisar: 'Report this player',
        porque: 'Why are you reporting “%s”?',
        motivos: { nombre: 'Offensive name', trampas: 'Cheating', suplanta: 'Pretending to be someone else' },
        explica: 'If several people report them, they stop showing until it is reviewed.', cancelar: 'Cancel', enviar: 'Report',
        gracias: 'Thanks for letting us know.', puesto: 'Position %d',
        comoTitulo: 'How do I get on here?',
        comoTexto: 'The leaderboard is on by default in the game: the first time you open it, enter your name, choose your country and tap “Start”; you’re now listed under “Players”. Every game you finish adds to your overall score, and your records in VECTOR RUNNER, the daily challenge and the arcade games are sent automatically (without internet, later). You can turn it off in Settings, under “World leaderboard”.',
        privTitulo: 'What gets published',
        privTexto: 'Only the name you choose, your country, how many games you win and play, and your records with their dates. Nothing else. To remove it all: in the game, Achievements → “Remove my data from the website”.',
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
        avisar: '举报这位玩家',
        porque: '为什么举报“%s”？',
        motivos: { nombre: '名字不雅', trampas: '作弊', suplanta: '冒充他人' },
        explica: '如果有多人举报，该玩家将暂不显示，直到审核完成。', cancelar: '取消', enviar: '举报',
        gracias: '谢谢你的举报。', puesto: '第 %d 名',
        comoTitulo: '怎样才能上榜？',
        comoTexto: '游戏中的全球排行榜默认开启：第一次打开游戏时，填写名字、选择国家并点击“开始”，你就会出现在“玩家”榜上。每完成一局都会计入你的总成绩，你在 VECTOR RUNNER、每日挑战和街机游戏中的纪录也会自动发送（没有网络时稍后发送）。可以在“设置”的“全球排行榜”中关闭。',
        privTitulo: '会发布哪些内容',
        privTexto: '只有你选择的名字、你的国家、你赢了和玩了多少局，以及你的纪录和日期。仅此而已。要全部删除：在游戏中进入“成就”→“从网站上删除我的数据”。',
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
        avisar: 'इस खिलाड़ी की शिकायत करें',
        porque: '«%s» की शिकायत क्यों कर रहे हैं?',
        motivos: { nombre: 'नाम आपत्तिजनक है', trampas: 'धोखा देकर खेलता है', suplanta: 'किसी और के नाम से खेलता है' },
        explica: 'कई लोग शिकायत करें तो जाँच होने तक यह नाम नहीं दिखता।', cancelar: 'रद्द करें', enviar: 'शिकायत करें',
        gracias: 'बताने के लिए धन्यवाद।', puesto: 'स्थान %d',
        comoTitulo: 'मैं यहाँ कैसे आऊँ?',
        comoTexto: 'खेल में विश्व लीडरबोर्ड शुरू से चालू रहता है: खेल पहली बार खोलने पर अपना नाम लिखें, अपना देश चुनें और «शुरू करें» छुएँ; आप «खिलाड़ी» में दिखने लगेंगे। हर पूरा किया गया खेल आपके कुल स्कोर में जुड़ता है, और VECTOR RUNNER, आज की चुनौती और आर्केड खेलों में आपके रिकॉर्ड अपने-आप भेजे जाते हैं (इंटरनेट न हो तो बाद में)। इसे सेटिंग्स में «विश्व लीडरबोर्ड» से बंद कर सकते हैं।',
        privTitulo: 'क्या प्रकाशित होता है',
        privTexto: 'सिर्फ़ आपका चुना हुआ नाम, आपका देश, आपने कितने खेल जीते और खेले, और तारीख़ के साथ आपके रिकॉर्ड। और कुछ नहीं। सब हटाने के लिए: खेल में उपलब्धियाँ → «वेबसाइट से मेरा डेटा हटाएँ»।',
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
        avisar: 'الإبلاغ عن هذا اللاعب',
        porque: 'لماذا تبلّغ عن «%s»؟',
        motivos: { nombre: 'اسمه مسيء', trampas: 'يغش', suplanta: 'ينتحل شخصية غيره' },
        explica: 'إذا أبلغ عنه عدة أشخاص يتوقف ظهوره حتى تتم المراجعة.', cancelar: 'إلغاء', enviar: 'إبلاغ',
        gracias: 'شكرًا على الإبلاغ.', puesto: 'المركز %d',
        comoTitulo: 'كيف أظهر هنا؟',
        comoTexto: 'الترتيب العالمي مُفعّل في اللعبة من البداية: أول مرة تفتحها، اكتب اسمك واختر بلدك والمس «ابدأ»، فتظهر في «اللاعبون». كل مباراة تنهيها تُضاف إلى نتيجتك العامة، وتُرسل أرقامك القياسية في VECTOR RUNNER وتحدي اليوم وألعاب الأركيد تلقائيًا (ودون إنترنت، لاحقًا). ويمكنك إيقافه من الإعدادات، في «الترتيب العالمي».',
        privTitulo: 'ما الذي يُنشر',
        privTexto: 'فقط الاسم الذي تختاره وبلدك وعدد المباريات التي تفوز بها وتلعبها وأرقامك القياسية مع تواريخها. لا شيء غير ذلك. لحذف كل شيء: في اللعبة، الإنجازات ← «احذف بياناتي من الموقع».',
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
        avisar: 'Signaler ce joueur',
        porque: 'Pourquoi signaler «\u00a0%s\u00a0»\u00a0?',
        motivos: { nombre: 'Nom offensant', trampas: 'Triche', suplanta: 'Usurpation d’identité' },
        explica: 'Si plusieurs personnes le signalent, il n’apparaît plus jusqu’à vérification.', cancelar: 'Annuler', enviar: 'Signaler',
        gracias: 'Merci de nous l’avoir signalé.', puesto: 'Place %d',
        comoTitulo: 'Comment apparaître ici\u00a0?',
        comoTexto: 'Dans le jeu, le classement est activé au départ\u00a0: la première fois que vous l’ouvrez, choisissez un nom et votre pays, puis touchez «\u00a0Commencer\u00a0»\u00a0; vous apparaissez alors dans «\u00a0Joueurs\u00a0». Chaque partie terminée s’ajoute à votre score général, et vos records de VECTOR RUNNER, du défi du jour et des jeux d’arcade sont envoyés tout seuls (sans Internet, plus tard). On peut le désactiver dans les Réglages, à «\u00a0Classement mondial\u00a0».',
        privTitulo: 'Ce qui est publié',
        privTexto: 'Seulement le nom que vous choisissez, votre pays, le nombre de parties gagnées et jouées, et vos records avec leur date. Rien d’autre. Pour tout retirer\u00a0: dans le jeu, Succès → «\u00a0Retirer mes données du site\u00a0».',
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
        avisar: 'এই খেলোয়াড়কে রিপোর্ট করুন',
        porque: '«%s»-কে কেন রিপোর্ট করছেন?',
        motivos: { nombre: 'নামটি আপত্তিকর', trampas: 'প্রতারণা করে', suplanta: 'অন্যের পরিচয় ব্যবহার করে' },
        explica: 'কয়েকজন রিপোর্ট করলে যাচাই না হওয়া পর্যন্ত এটি দেখা যায় না।', cancelar: 'বাতিল', enviar: 'রিপোর্ট করুন',
        gracias: 'জানানোর জন্য ধন্যবাদ।', puesto: 'স্থান %d',
        comoTitulo: 'আমি এখানে কীভাবে আসব?',
        comoTexto: 'গেমে বিশ্ব লিডারবোর্ড শুরু থেকেই চালু থাকে: গেমটি প্রথমবার খুললে একটি নাম দিন, আপনার দেশ বাছুন আর «শুরু করুন» চাপুন; তখনই আপনাকে «খেলোয়াড়»-এ দেখা যাবে। প্রতিটি শেষ করা খেলা আপনার মোট স্কোরে যোগ হয়, আর VECTOR RUNNER, আজকের চ্যালেঞ্জ ও আর্কেড গেমে আপনার রেকর্ড নিজে থেকেই পাঠানো হয় (ইন্টারনেট না থাকলে পরে)। সেটিংসে «বিশ্ব লিডারবোর্ড»-এ গিয়ে এটি বন্ধ করা যায়।',
        privTitulo: 'কী প্রকাশিত হয়',
        privTexto: 'শুধু আপনার বাছাই করা নাম, আপনার দেশ, আপনি কতগুলো খেলা জিতেছেন ও খেলেছেন, আর তারিখসহ আপনার রেকর্ড। আর কিছু না। সব সরাতে: গেমে অর্জন → «ওয়েবসাইট থেকে আমার তথ্য সরান»।',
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
        avisar: 'Denunciar este jogador',
        porque: 'Por que denunciar «%s»?',
        motivos: { nombre: 'Nome ofensivo', trampas: 'Trapaça', suplanta: 'Finge ser outra pessoa' },
        explica: 'Se várias pessoas denunciarem, deixa de aparecer até ser revisto.', cancelar: 'Cancelar', enviar: 'Denunciar',
        gracias: 'Obrigado por avisar.', puesto: '%dº lugar',
        comoTitulo: 'Como apareço aqui?',
        comoTexto: 'No jogo, a classificação vem ligada: na primeira vez que você o abre, escolha um nome e o seu país e toque em «Começar»; pronto, você aparece em «Jogadores». Cada partida que você termina soma à sua pontuação geral, e seus recordes de VECTOR RUNNER, do desafio do dia e dos fliperamas são enviados sozinhos (sem internet, depois). Dá para desligá-la nas Configurações, em «Classificação mundial».',
        privTitulo: 'O que é publicado',
        privTexto: 'Só o nome que você escolher, seu país, quantas partidas você ganha e joga, e seus recordes com a data. Nada mais. Para remover tudo: no jogo, Conquistas → «Remover meus dados do site».',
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
        avisar: 'Пожаловаться на этого игрока',
        porque: 'Почему вы жалуетесь на «%s»?',
        motivos: { nombre: 'Оскорбительное имя', trampas: 'Жульничает', suplanta: 'Выдаёт себя за другого' },
        explica: 'Если пожалуются несколько человек, игрок не показывается до проверки.', cancelar: 'Отмена', enviar: 'Пожаловаться',
        gracias: 'Спасибо, что сообщили.', puesto: '%d-е место',
        comoTitulo: 'Как сюда попасть?',
        comoTexto: 'В игре мировой рейтинг включён по умолчанию: при первом запуске впишите имя, выберите страну и нажмите «Начать» — и вы уже в таблице «Игроки». Каждая законченная партия добавляется к общему счёту, а ваши рекорды в VECTOR RUNNER, задании дня и аркадах отправляются сами (без интернета — позже). Выключить его можно в настройках, в разделе «Мировой рейтинг».',
        privTitulo: 'Что публикуется',
        privTexto: 'Только выбранное вами имя, ваша страна, сколько партий вы выиграли и сыграли, и ваши рекорды с датами. Больше ничего. Чтобы удалить всё: в игре «Достижения» → «Удалить мои данные с сайта».',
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
        avisar: 'Laporkan pemain ini',
        porque: 'Mengapa Anda melaporkan «%s»?',
        motivos: { nombre: 'Nama tidak pantas', trampas: 'Curang', suplanta: 'Menyamar sebagai orang lain' },
        explica: 'Jika beberapa orang melaporkannya, pemain ini tidak ditampilkan sampai diperiksa.', cancelar: 'Batal', enviar: 'Laporkan',
        gracias: 'Terima kasih sudah memberi tahu.', puesto: 'Peringkat %d',
        comoTitulo: 'Bagaimana caranya muncul di sini?',
        comoTexto: 'Di game, papan peringkat dunia aktif sejak awal: saat pertama kali dibuka, isi nama, pilih negaramu, lalu ketuk «Mulai»; kamu langsung muncul di «Pemain». Setiap permainan yang selesai menambah skor keseluruhanmu, dan rekormu di VECTOR RUNNER, tantangan harian, dan game arkade terkirim sendiri (tanpa internet, nanti). Kamu bisa menonaktifkannya di Pengaturan, di «Papan peringkat dunia».',
        privTitulo: 'Apa yang diterbitkan',
        privTexto: 'Hanya nama yang kamu pilih, negaramu, berapa permainan yang kamu menangkan dan mainkan, serta rekormu beserta tanggalnya. Tidak ada yang lain. Untuk menghapus semuanya: di game, Pencapaian → «Hapus dataku dari situs».',
        privEnlace: 'Kebijakan privasi', descubre: 'Kenali Modo Avión y Viajes',
    },
};

// Los textos de la página nueva (el podio, los dos juegos, Eaglebolt...).
const T2 = {
    es: {
        web: 'Los juegos', enDirecto: 'En directo', copia: 'El servidor en directo no responde desde tu conexión: son los datos de hace %s min.', copiaCorta: 'Hace %s min',
        sub: 'Los mejores de todo el mundo en Modo Avión y Viajes: quién gana más partidas, VECTOR RUNNER, el reto del día y los recreativos.',
        statRecords: 'Récords', statTablas: 'Tablas', statRetos: 'Retos de hoy',
        pJugadores: 'Jugadores', victorias: 'Victorias: %s', partidas: 'Partidas: %s', sinContar: 'Sin contar aún', nuevo: 'Nuevo',
        actualizar: 'Actualizar', compartir: 'Copiar el enlace de esta tabla', copiado: 'Enlace copiado. ¡Reta a tus amigos!',
        buscar: 'Busca un nombre…', sinNadie: 'Nadie con ese nombre en esta tabla.',
        paisesTitulo: 'Países en esta tabla', paisesAyuda: 'Pulsa un país para ver solo a sus jugadores.',
        tu: '¿Tú?', soyYo: 'Soy yo: resáltame', noSoyYo: 'No soy yo',
        yoMarcado: 'Hecho. Saldrás resaltado en todas las tablas (solo en este aparato).',
        tuPuesto: 'Tu puesto: %d', verme: 'Ver',
    },
    en: {
        web: 'The games', enDirecto: 'Live', copia: 'The live server isn’t answering from your connection: this is the data from %s min ago.', copiaCorta: '%s min ago',
        sub: 'The best players in the world at Modo Avión y Viajes: who wins the most games, VECTOR RUNNER, the daily challenge and the arcade games.',
        statRecords: 'Records', statTablas: 'Boards', statRetos: 'Today’s challenges',
        pJugadores: 'Players', victorias: 'Wins: %s', partidas: 'Games: %s', sinContar: 'Not counted yet', nuevo: 'New',
        actualizar: 'Refresh', compartir: 'Copy the link to this board', copiado: 'Link copied. Challenge your friends!',
        buscar: 'Search a name…', sinNadie: 'Nobody with that name on this board.',
        paisesTitulo: 'Countries on this board', paisesAyuda: 'Tap a country to see only its players.',
        tu: 'You?', soyYo: 'That’s me: highlight me', noSoyYo: 'That’s not me',
        yoMarcado: 'Done. You’ll be highlighted on every board (on this device only).',
        tuPuesto: 'Your position: %d', verme: 'Show',
    },
    zh: {
        web: '游戏', enDirecto: '实时', copia: '实时服务器在你的网络下没有响应：以下是 %s 分钟前的数据。', copiaCorta: '%s 分钟前',
        sub: 'Modo Avión y Viajes 的全球高手：谁赢得最多、VECTOR RUNNER、每日挑战和街机游戏。',
        statRecords: '纪录', statTablas: '榜单', statRetos: '今日挑战',
        pJugadores: '玩家', victorias: '获胜：%s', partidas: '局数：%s', sinContar: '尚未统计', nuevo: '新',
        actualizar: '刷新', compartir: '复制这个榜单的链接', copiado: '链接已复制。去挑战你的朋友吧！',
        buscar: '搜索名字…', sinNadie: '这个榜单上没有叫这个名字的玩家。',
        paisesTitulo: '这个榜单上的国家', paisesAyuda: '点一个国家，只看该国的玩家。',
        tu: '你？', soyYo: '这是我：高亮显示', noSoyYo: '这不是我',
        yoMarcado: '好了。你会在所有榜单上高亮显示（仅限本设备）。',
        tuPuesto: '你的名次：%d', verme: '查看',
    },
    hi: {
        web: 'खेल', enDirecto: 'लाइव', copia: 'आपके कनेक्शन से लाइव सर्वर जवाब नहीं दे रहा: ये %s मिनट पहले के आँकड़े हैं।', copiaCorta: '%s मिनट पहले',
        sub: 'Modo Avión y Viajes में दुनिया के सबसे अच्छे खिलाड़ी: सबसे ज़्यादा जीतने वाले, VECTOR RUNNER, आज की चुनौती और आर्केड खेल।',
        statRecords: 'रिकॉर्ड', statTablas: 'तालिकाएँ', statRetos: 'आज की चुनौतियाँ',
        pJugadores: 'खिलाड़ी', victorias: 'जीत: %s', partidas: 'खेल: %s', sinContar: 'अभी गिनती नहीं', nuevo: 'नया',
        actualizar: 'ताज़ा करें', compartir: 'इस तालिका का लिंक कॉपी करें', copiado: 'लिंक कॉपी हो गया। अपने दोस्तों को चुनौती दें!',
        buscar: 'कोई नाम खोजें…', sinNadie: 'इस तालिका में इस नाम का कोई नहीं है।',
        paisesTitulo: 'इस तालिका के देश', paisesAyuda: 'सिर्फ़ उसी देश के खिलाड़ी देखने के लिए किसी देश पर टैप करें।',
        tu: 'आप?', soyYo: 'यह मैं हूँ: मुझे हाइलाइट करें', noSoyYo: 'यह मैं नहीं हूँ',
        yoMarcado: 'हो गया। आप हर तालिका में हाइलाइट दिखेंगे (सिर्फ़ इस डिवाइस पर)।',
        tuPuesto: 'आपका स्थान: %d', verme: 'देखें',
    },
    ar: {
        web: 'الألعاب', enDirecto: 'مباشر', copia: 'الخادم المباشر لا يستجيب من اتصالك: هذه بيانات قبل %s دقيقة.', copiaCorta: 'قبل %s دقيقة',
        sub: 'الأفضل في العالم في Modo Avión y Viajes: الأكثر فوزًا بالمباريات وVECTOR RUNNER وتحدي اليوم وألعاب الأركيد.',
        statRecords: 'الأرقام القياسية', statTablas: 'الجداول', statRetos: 'تحديات اليوم',
        pJugadores: 'اللاعبون', victorias: 'الانتصارات: %s', partidas: 'المباريات: %s', sinContar: 'لم تُحتسب بعد', nuevo: 'جديد',
        actualizar: 'تحديث', compartir: 'انسخ رابط هذا الجدول', copiado: 'تم نسخ الرابط. تحدَّ أصدقاءك!',
        buscar: 'ابحث عن اسم…', sinNadie: 'لا أحد بهذا الاسم في هذا الجدول.',
        paisesTitulo: 'البلدان في هذا الجدول', paisesAyuda: 'اضغط على بلد لترى لاعبيه فقط.',
        tu: 'أنت؟', soyYo: 'هذا أنا: ميّزني', noSoyYo: 'هذا ليس أنا',
        yoMarcado: 'تم. ستظهر مميزًا في كل الجداول (على هذا الجهاز فقط).',
        tuPuesto: 'مركزك: %d', verme: 'اعرض',
    },
    fr: {
        web: 'Les jeux', enDirecto: 'En direct', copia: 'Le serveur en direct ne répond pas depuis votre connexion\u00a0: voici les données d’il y a %s\u00a0min.', copiaCorta: 'Il y a %s\u00a0min',
        sub: 'Les meilleurs du monde entier dans Modo Avión y Viajes\u00a0: qui gagne le plus de parties, VECTOR RUNNER, le défi du jour et les jeux d’arcade.',
        statRecords: 'Records', statTablas: 'Classements', statRetos: 'Défis du jour',
        pJugadores: 'Joueurs', victorias: 'Victoires\u00a0: %s', partidas: 'Parties\u00a0: %s', sinContar: 'Pas encore comptées', nuevo: 'Nouveau',
        actualizar: 'Actualiser', compartir: 'Copier le lien de ce classement', copiado: 'Lien copié. Défiez vos amis\u00a0!',
        buscar: 'Chercher un nom…', sinNadie: 'Personne ne s’appelle ainsi dans ce classement.',
        paisesTitulo: 'Pays de ce classement', paisesAyuda: 'Touchez un pays pour ne voir que ses joueurs.',
        tu: 'Vous\u00a0?', soyYo: 'C’est moi\u00a0: me mettre en valeur', noSoyYo: 'Ce n’est pas moi',
        yoMarcado: 'C’est fait. Vous serez mis en valeur dans tous les classements (sur cet appareil seulement).',
        tuPuesto: 'Votre place\u00a0: %d', verme: 'Voir',
    },
    bn: {
        web: 'গেমগুলো', enDirecto: 'লাইভ', copia: 'আপনার সংযোগ থেকে লাইভ সার্ভার সাড়া দিচ্ছে না: এগুলো %s মিনিট আগের তথ্য।', copiaCorta: '%s মিনিট আগে',
        sub: 'Modo Avión y Viajes-এ সারা বিশ্বের সেরারা: কে সবচেয়ে বেশি জেতে, VECTOR RUNNER, আজকের চ্যালেঞ্জ আর আর্কেড গেম।',
        statRecords: 'রেকর্ড', statTablas: 'তালিকা', statRetos: 'আজকের চ্যালেঞ্জ',
        pJugadores: 'খেলোয়াড়', victorias: 'জয়: %s', partidas: 'খেলা: %s', sinContar: 'এখনও গোনা হয়নি', nuevo: 'নতুন',
        actualizar: 'রিফ্রেশ করুন', compartir: 'এই তালিকার লিংক কপি করুন', copiado: 'লিংক কপি হয়েছে। বন্ধুদের চ্যালেঞ্জ করুন!',
        buscar: 'একটি নাম খুঁজুন…', sinNadie: 'এই তালিকায় এই নামে কেউ নেই।',
        paisesTitulo: 'এই তালিকার দেশগুলো', paisesAyuda: 'শুধু সেই দেশের খেলোয়াড় দেখতে একটি দেশে চাপ দিন।',
        tu: 'আপনি?', soyYo: 'এটা আমি: আমাকে হাইলাইট করুন', noSoyYo: 'এটা আমি নই',
        yoMarcado: 'হয়ে গেছে। সব তালিকায় আপনাকে হাইলাইট করে দেখানো হবে (শুধু এই ডিভাইসে)।',
        tuPuesto: 'আপনার স্থান: %d', verme: 'দেখুন',
    },
    pt: {
        web: 'Os jogos', enDirecto: 'Ao vivo', copia: 'O servidor ao vivo não está respondendo na sua conexão: estes são os dados de %s min atrás.', copiaCorta: 'Há %s min',
        sub: 'Os melhores do mundo em Modo Avión y Viajes: quem ganha mais partidas, VECTOR RUNNER, o desafio do dia e os fliperamas.',
        statRecords: 'Recordes', statTablas: 'Tabelas', statRetos: 'Desafios de hoje',
        pJugadores: 'Jogadores', victorias: 'Vitórias: %s', partidas: 'Partidas: %s', sinContar: 'Ainda sem contar', nuevo: 'Novo',
        actualizar: 'Atualizar', compartir: 'Copiar o link desta tabela', copiado: 'Link copiado. Desafie seus amigos!',
        buscar: 'Procure um nome…', sinNadie: 'Ninguém com esse nome nesta tabela.',
        paisesTitulo: 'Países nesta tabela', paisesAyuda: 'Toque num país para ver só os jogadores dele.',
        tu: 'Você?', soyYo: 'Sou eu: me destaque', noSoyYo: 'Não sou eu',
        yoMarcado: 'Pronto. Você vai aparecer em destaque em todas as tabelas (só neste aparelho).',
        tuPuesto: 'Sua posição: %d', verme: 'Ver',
    },
    ru: {
        web: 'Игры', enDirecto: 'Онлайн', copia: 'Сервер не отвечает с вашего подключения: это данные %s мин назад.', copiaCorta: '%s мин назад',
        sub: 'Лучшие игроки мира в Modo Avión y Viajes: кто выигрывает больше всех партий, VECTOR RUNNER, задание дня и аркады.',
        statRecords: 'Рекорды', statTablas: 'Таблицы', statRetos: 'Заданий сегодня',
        pJugadores: 'Игроки', victorias: 'Побед: %s', partidas: 'Партий: %s', sinContar: 'Ещё не подсчитано', nuevo: 'Новый',
        actualizar: 'Обновить', compartir: 'Скопировать ссылку на эту таблицу', copiado: 'Ссылка скопирована. Бросьте вызов друзьям!',
        buscar: 'Найти имя…', sinNadie: 'В этой таблице нет никого с таким именем.',
        paisesTitulo: 'Страны в этой таблице', paisesAyuda: 'Нажмите на страну, чтобы видеть только её игроков.',
        tu: 'Вы?', soyYo: 'Это я: выделить меня', noSoyYo: 'Это не я',
        yoMarcado: 'Готово. Вы будете выделены во всех таблицах (только на этом устройстве).',
        tuPuesto: 'Ваше место: %d', verme: 'Показать',
    },
    id: {
        web: 'Game', enDirecto: 'Langsung', copia: 'Server langsung tidak merespons dari koneksimu: ini data %s menit yang lalu.', copiaCorta: '%s menit lalu',
        sub: 'Yang terbaik di seluruh dunia di Modo Avión y Viajes: siapa yang paling banyak menang, VECTOR RUNNER, tantangan harian, dan game arkade.',
        statRecords: 'Rekor', statTablas: 'Papan', statRetos: 'Tantangan hari ini',
        pJugadores: 'Pemain', victorias: 'Menang: %s', partidas: 'Permainan: %s', sinContar: 'Belum dihitung', nuevo: 'Baru',
        actualizar: 'Muat ulang', compartir: 'Salin tautan papan ini', copiado: 'Tautan disalin. Tantang teman-temanmu!',
        buscar: 'Cari nama…', sinNadie: 'Tidak ada yang bernama itu di papan ini.',
        paisesTitulo: 'Negara di papan ini', paisesAyuda: 'Ketuk negara untuk melihat pemainnya saja.',
        tu: 'Kamu?', soyYo: 'Ini aku: sorot aku', noSoyYo: 'Ini bukan aku',
        yoMarcado: 'Beres. Kamu akan disorot di semua papan (hanya di perangkat ini).',
        tuPuesto: 'Peringkatmu: %d', verme: 'Lihat',
    },
};
for (const l of IDIOMAS) Object.assign(T[l], T2[l]);

// ---------------------------------------------------------------------------
const $ = id => document.getElementById(id);
const estado = {
    idioma: 'es', pestana: 'jugadores', pais: '', periodo: 'todo',
    dia: '', reto: '', juego: '', variante: 0,
};
let DATOS = null;           // datos.json
let TABLAS = [];            // [{ tabla, jugadores }] de /v1/tablas
let JUGADORES = 0;          // Cuántos dados de alta (también de /v1/tablas)
let HOY = '';               // 'AAAA-MM-DD' (el día del servidor)
let pidiendo = 0;           // Para no pintar una respuesta vieja
let ultimaTabla = '';       // Para el confeti: solo al llegar a otra tabla
let YO = null;              // { ref, nick }: quien dijo «soy yo» en este aparato
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)');
const CLAVE_YO = 'clasificacion-yo';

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
// Un color para cada jugador (siempre el mismo) y la primera letra de su nombre.
function tono(texto) {
    let h = 0;
    for (const c of texto) h = (h * 31 + c.codePointAt(0)) >>> 0;
    return String(h % 360);
}
function inicial(nick) { return (Array.from(nick.trim())[0] || '?').toLocaleUpperCase(LOCALE[estado.idioma]); }
// Para buscar sin que importen mayúsculas ni acentos.
function normal(s) { return s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase(); }
// (Empatados, el mismo puesto. Los «sin contar» de «Jugadores», con valor null,
// empatan entre ellos.)
function puestos(filas) {
    let p = 0, anterior;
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
    if (estado.pestana === 'jugadores') return 'jugadores';
    if (estado.pestana === 'vr') return 'vectorrunner';
    if (estado.pestana === 'retos') return estado.reto;
    return estado.juego ? `${estado.juego}-${estado.variante}` : '';
}

// --- Las cifras de arriba ------------------------------------------------------
// Las cifras pequeñas desaniman: las de arriba salen a partir de estos jugadores,
// y cuántos hay en cada tabla, a partir de estos otros.
const MINIMO_CIFRAS = 50;
const MINIMO_TABLA = 10;
const cuantos = n => n >= MINIMO_TABLA ? numero(n) : '';
function pintarResumen(id, total, texto) {
    $(id).textContent = texto;
    $(id).classList.toggle('pocos', total !== null && total < MINIMO_TABLA);
}

function pintarCifras(animar) {
    $('cifras').hidden = JUGADORES < MINIMO_CIFRAS;
    if ($('cifras').hidden) return;
    const hoy = HOY ? HOY.replace(/-/g, '') : diaLocal(0);
    const records = TABLAS.reduce((a, x) => a + x.jugadores, 0);
    const retosHoy = TABLAS.filter(x => x.tabla.startsWith(`reto-${hoy}-`)).length;
    contar($('c-jugadores'), numero, JUGADORES, 150, animar);
    contar($('c-records'), numero, records, 300, animar);
    contar($('c-tablas'), numero, TABLAS.length, 450, animar);
    contar($('c-retos'), numero, retosHoy, 600, animar);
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
            }, cuantos(x.jugadores));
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
            }, cuantos(total));
        })));
        const variantes = Object.keys(r[estado.juego]).map(Number).sort((a, b) => a - b);
        if (variantes.length > 1 || nombreVariante(estado.juego, variantes[0])) {
            e.append(filaChips(t('modo'), variantes.map(v => chip(nombreVariante(estado.juego, v) || String(v + 1),
                v === estado.variante, () => { estado.variante = v; cambiar(); }, cuantos(r[estado.juego][v])))));
        }
    }
}

// El podio: los tres primeros (y un «¿Tú?» en cada sitio libre).
function pintarPodio(r, animar) {
    const podio = $('podio');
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
            avatar.append(bandera(f.pais));
            const valor = crear('span', 'valor');
            if (f.valor === null) {
                // (En «Jugadores», quien aún no ha mandado sus partidas: su juego es de antes.)
                valor.textContent = '—';
                valor.classList.add('sin-contar');
                valor.title = t('sinContar');
                valor.setAttribute('aria-label', t('sinContar'));
            } else {
                if (r.unidad === 'g') valor.setAttribute('aria-label', t('victorias', numero(f.valor)));
                contar(valor, v => marca(r.unidad, v), f.valor, [900, 750, 600][i], animar);
            }
            quien.append(valor, crear('span', 'pais-nombre', DATOS.paises[f.pais] ? nombrePais(f.pais) : ''));
        }
        const bloque = crear('span', 'bloque');
        bloque.append(crear('b', '', numero(f ? pos[i] : i + 1)));
        e.append(quien, bloque);
        return e;
    }));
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

let relojAnimar = 0;
function pintarLista(r, animar) {
    const lista = $('filas');
    clearTimeout(relojAnimar);
    lista.classList.toggle('animar', animar);
    // (Acabada la entrada, se quita: así el destello de «Ver» no la repite.)
    if (animar) relojAnimar = setTimeout(() => lista.classList.remove('animar'), 2600);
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

        const quien = crear('div', 'jugador');
        const linea = crear('span', 'nick-linea');
        linea.append(crear('span', 'nick', f.nick));
        // (En «Jugadores», la fecha es la del alta: «Nuevo»; y abajo, sus partidas.)
        const deJugadores = r.unidad === 'g';
        if (HOY && f.fecha === HOY) linea.append(crear('span', 'nuevo', t(deJugadores ? 'nuevo' : 'hoy')));
        const meta = crear('div', 'meta');
        // (En «Jugadores» no cabe el país entero: lo dice la bandera, también en voz alta.
        // Y quien aún no ha mandado sus partidas, porque su juego es de antes: «sin contar».)
        const sinContar = f.valor === null;
        meta.append(bandera(f.pais), crear('span', '', deJugadores ?
            (sinContar ? t('sinContar') : t('partidas', numero(f.jugadas || 0))) :
            (DATOS.paises[f.pais] ? nombrePais(f.pais) + ' · ' : '') + fecha(f.fecha, true)));
        quien.append(linea, meta);

        // La barra: lo cerca que está del primero (al revés si gana el menor, como el tiempo).
        const k = sinContar ? 0 : r.orden === 'asc' ? (f.valor > 0 ? mejor / f.valor : 1) : (mejor > 0 ? f.valor / mejor : 0);
        const m = crear('div', 'marca');
        const barra = crear('span', 'barra');
        const relleno = crear('i');
        relleno.style.setProperty('--p', String(Math.max(0, Math.min(1, k))));
        barra.append(relleno);
        const valor = crear('b', sinContar ? 'sin-contar' : '', sinContar ? '—' : marca(r.unidad, f.valor));
        if (sinContar) valor.setAttribute('aria-label', t('sinContar'));
        else if (deJugadores) valor.setAttribute('aria-label', t('victorias', numero(f.valor)));
        m.append(valor, barra);

        const botones = crear('div', 'botones-fila');
        const yo = crear('button', 'icono-boton estrella');
        yo.type = 'button';
        yo.innerHTML = ICONO_ESTRELLA;
        yo.append(crear('span', 'rotulo'));
        yo.addEventListener('click', () => soyYo(f, li));
        const av = crear('button', 'icono-boton avisar');
        av.type = 'button';
        av.title = t('avisar');
        av.setAttribute('aria-label', t('avisar') + ': ' + f.nick);
        av.innerHTML = ICONO_AVISAR;
        av.append(crear('span', 'rotulo', t('avisar')));
        av.addEventListener('click', () => avisar(f, av));
        botones.append(yo, av);

        li.append(p, ini, quien, m, botonMas(f, li), botones);
        return li;
    }));
}

// Cuántos de cada país (entre los que se ven).
function pintarPaises(r, animar) {
    const cuenta = {};
    for (const f of r.filas) if (DATOS.paises[f.pais]) cuenta[f.pais] = (cuenta[f.pais] || 0) + 1;
    const col = new Intl.Collator(LOCALE[estado.idioma]);
    const lista = Object.entries(cuenta)
        .sort((a, b) => b[1] - a[1] || col.compare(nombrePais(a[0]), nombrePais(b[0]))).slice(0, 10);
    $('paises-caja').hidden = !lista.length;
    if (!lista.length) return;
    const max = lista[0][1];
    const ol = $('paises');
    ol.classList.toggle('animar', animar);
    ol.replaceChildren(...lista.map(([iso, n], i) => {
        const li = crear('li');
        const b = crear('button');
        b.type = 'button';
        b.setAttribute('aria-pressed', estado.pais === iso ? 'true' : 'false');
        b.style.setProperty('--i', i);
        const barra = crear('span', 'barra');
        const relleno = crear('i');
        relleno.style.setProperty('--p', String(n / max));
        barra.append(relleno);
        b.append(bandera(iso), crear('span', 'pn', nombrePais(iso)), crear('span', 'pc', numero(n)), barra);
        b.addEventListener('click', () => {
            estado.pais = estado.pais === iso ? '' : iso;
            $('pais').value = estado.pais;
            cambiar();
        });
        li.append(b);
        return li;
    }));
}

function filtrarBusqueda() {
    const q = normal($('buscar').value.trim());
    let vistos = 0;
    for (const li of $('filas').children) {
        const sale = !q || li.dataset.nick.includes(q);
        li.hidden = !sale;
        if (sale) vistos++;
    }
    $('sin-nadie').hidden = !q || vistos > 0 || !$('filas').children.length;
}

// --- «Soy yo»: resaltarse en todas las tablas (se guarda solo en este aparato) ---
function leerYo() {
    try {
        const y = JSON.parse(localStorage.getItem(CLAVE_YO));
        return y && typeof y.ref === 'string' ? y : null;
    } catch { return null; }
}
function soyYo(f, li) {
    YO = YO && YO.ref === f.ref ? null : { ref: f.ref, nick: f.nick };
    try {
        if (YO) localStorage.setItem(CLAVE_YO, JSON.stringify(YO));
        else localStorage.removeItem(CLAVE_YO);
    } catch { /* (Sin almacenamiento: dura hasta cerrar la página) */ }
    marcarYo();
    if (YO) {
        nota(t('yoMarcado'));
        li.classList.remove('destello');
        void li.offsetWidth;
        li.classList.add('destello');
    }
}
function marcarYo() {
    for (const li of $('filas').children) {
        const es = !!YO && li.dataset.ref === YO.ref;
        li.classList.toggle('yo', es);
        const b = li.querySelector('.estrella');
        b.setAttribute('aria-pressed', es ? 'true' : 'false');
        b.title = t(es ? 'noSoyYo' : 'soyYo');
        b.querySelector('.rotulo').textContent = b.title;
        b.setAttribute('aria-label', b.title + ': ' + li.querySelector('.nick').textContent);
    }
    for (const e of $('podio').children) e.classList.toggle('yo', !!YO && e.dataset.ref === YO.ref);
    pintarBarraYo();
}
function filaYo() {
    return YO ? [...$('filas').children].find(li => li.dataset.ref === YO.ref) : null;
}
function pintarBarraYo() {
    const li = filaYo();
    $('yo-barra').hidden = !li;
    if (li) $('yo-texto').textContent = `${li.querySelector('.nick').textContent} · ${t('tuPuesto', numero(+li.dataset.puesto))}`;
}

// --- Confeti para el primero -----------------------------------------------------
function confeti() {
    if (QUIETO.matches) return;
    const oro = document.querySelector('#podio .e1:not(.libre) .avatar');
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

// --- Avisos, la tabla y el servidor --------------------------------------------------
function pintarAviso(titulo, texto, boton, podioLibre) {
    $('filas').replaceChildren();
    $('sin-nadie').hidden = true;
    $('buscar-caja').hidden = true;
    $('paises-caja').hidden = true;
    if (podioLibre) pintarPodio(null, true);
    else $('podio').replaceChildren();
    const a = $('aviso');
    a.replaceChildren(crear('strong', '', titulo));
    if (texto) a.append(crear('span', '', texto));
    if (boton) a.append(boton);
    a.hidden = false;
    pintarBarraYo();
}
function botonReintentar() {
    const b = crear('button', 'boton boton-cristal', t('reintentar'));
    b.type = 'button';
    b.addEventListener('click', () => empezar());
    return b;
}

async function pintarTabla(silencioso) {
    const tabla = tablaElegida();
    $('filtro-periodo').hidden = estado.pestana === 'retos';       // (Un reto es de un día)
    if (!tabla) {
        ++pidiendo;
        $('resumen').textContent = '';
        pintarAviso(t(estado.pestana === 'retos' ? 'sinRetos' : 'sinRecreativos'), t('vacioComo'), null, true);
        return;
    }
    const yo = ++pidiendo;
    document.body.classList.add('cargando');
    if (!silencioso) pintarResumen('resumen', null, t('cargando'));
    const jugadores = tabla === 'jugadores';
    const q = new URLSearchParams(jugadores ? { n: '500' } : { t: tabla, n: '100' });
    if (estado.pais) q.set('pais', estado.pais);
    if (estado.pestana !== 'retos' && estado.periodo !== 'todo') q.set('periodo', estado.periodo);
    try {
        const r = await pedir(`/v1/${jugadores ? 'jugadores' : 'tabla'}?${q}`);
        if (yo !== pidiendo) return;
        const nueva = tabla !== ultimaTabla;
        ultimaTabla = tabla;
        pintarResumen('resumen', r.total, t('jugadores', numero(r.total)));
        if (!r.filas.length) {
            const filtrado = estado.pais || (estado.pestana !== 'retos' && estado.periodo !== 'todo');
            pintarAviso(t(filtrado ? 'vacioFiltro' : 'vacio'), filtrado ? '' : t('vacioComo'), null, true);
            return;
        }
        const animar = !silencioso;
        $('aviso').hidden = true;
        $('buscar-caja').hidden = r.filas.length < MINIMO_TABLA && !$('buscar').value;     // (Con pocos se ven todos)
        pintarPodio(r, animar);
        pintarLista(r, animar);
        pintarPaises(r, animar);
        filtrarBusqueda();
        marcarYo();
        if (animar && nueva) setTimeout(confeti, 1150);
    } catch {
        if (yo !== pidiendo || silencioso) return;     // (Si falla al refrescar solo, se queda lo de antes)
        $('resumen').textContent = '';
        pintarAviso(t('error'), '', botonReintentar());
    } finally {
        if (yo === pidiendo) document.body.classList.remove('cargando');
    }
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

async function avisar(f, boton) {
    const motivo = await pedirMotivo(f);
    if (!motivo) return;
    boton.disabled = true;
    try {
        await fetch(`${servidor()}/v1/denuncia`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: f.ref, motivo }),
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
    relojNota = setTimeout(() => { n.hidden = true; }, 3200);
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

// --- Los textos fijos, el idioma y los filtros ----------------------------------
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
    document.title = `${t('titulo')} · Modo Avión y Viajes`;
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
    $('p-retos-texto').textContent = DATOS.textos.reto[iIdioma()];
    $('p-recreativos-texto').textContent = DATOS.textos.recreativos[iIdioma()];
    $('buscar').placeholder = t('buscar');
    for (const id of ['actualizar', 'compartir']) $(id).title = t(id);
    // La web de los juegos está en español y en inglés.
    const web = l === 'es' ? '../' : '../en/';
    document.querySelector('.logo').href = web;
    $('volver').href = web;
    $('descubre-ma').href = web + '#modo-avion';
    // La clasificación de Eaglebolt, en su página: en el mismo idioma.
    $('ir-eb').href = $('clasif-eb').href = aEaglebolt();
    $('clasif-eb').textContent = `${t('titulo')} · Eaglebolt`;
    // Los países, por su nombre en este idioma.
    const sel = $('pais');
    const col = new Intl.Collator(LOCALE[l]);
    const isos = Object.keys(DATOS.paises).sort((a, b) => col.compare(nombrePais(a), nombrePais(b)));
    sel.replaceChildren(new Option(t('mundo'), ''), ...isos.map(i => new Option(nombrePais(i), i)));
    sel.value = estado.pais;
    // (Si se ve la copia, su aviso también en el idioma nuevo.)
    if (deCopia) ponerCopia(true);
}

function pintarControles() {
    for (const b of document.querySelectorAll('#pestanas button')) {
        b.setAttribute('aria-selected', b.dataset.pestana === estado.pestana ? 'true' : 'false');
    }
    $('panel').setAttribute('aria-labelledby', 'p-' + estado.pestana);
    for (const b of document.querySelectorAll('#periodo button')) {
        b.setAttribute('aria-pressed', b.dataset.periodo === estado.periodo ? 'true' : 'false');
    }
}

// La clasificación de Eaglebolt: /eaglebolt/clasificacion/, en este idioma.
const aEaglebolt = () => `../eaglebolt/clasificacion/#l=${estado.idioma}`;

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
// (Devuelve false si se va a otra página: los enlaces de antes a Eaglebolt,
// «#j=eb», llevan ahora a su página.)
function leerDireccion() {
    const q = new URLSearchParams(location.hash.slice(1));
    if (IDIOMAS.includes(q.get('l'))) estado.idioma = q.get('l');
    if (q.get('j') === 'eb') { location.replace(aEaglebolt()); return false; }
    if (['jugadores', 'vr', 'retos', 'recreativos'].includes(q.get('v'))) estado.pestana = q.get('v');
    const tabla = q.get('t') || '';
    let m = /^reto-(\d{8})-[a-z0-9]+-\d+$/.exec(tabla);
    if (m) { estado.reto = tabla; estado.dia = m[1]; }
    m = /^([a-z0-9]+)-(\d+)$/.exec(tabla);
    if (m) { estado.juego = m[1]; estado.variante = +m[2]; }
    estado.pais = /^[A-Z]{2}$/.test(q.get('pais') || '') ? q.get('pais') : '';
    estado.periodo = ['semana', 'mes', 'todo'].includes(q.get('periodo')) ? q.get('periodo') : 'todo';
    return true;
}

function cambiar(silencioso, sinEleccion) {
    document.body.classList.toggle('en-retos', estado.pestana === 'retos');
    document.body.classList.toggle('en-jugadores', estado.pestana === 'jugadores');
    pintarControles();
    if (!sinEleccion) {
        const antes = [...document.querySelectorAll('.fila-chips')].map(f => f.scrollLeft);
        pintarEleccion();
        // (En pantallas pequeñas se deslizan: donde estaban, y con el elegido a la vista.)
        document.querySelectorAll('.fila-chips').forEach((f, i) => {
            f.scrollLeft = antes[i] || 0;
            const c = f.querySelector('[aria-pressed=true]')?.getBoundingClientRect(), caja = f.getBoundingClientRect();
            if (c && (c.left < caja.left || c.right > caja.right)) f.scrollLeft += c.left - caja.left - (caja.width - c.width) / 2;
        });
    }
    pintarBotonFiltros($('pais'), estado.pestana === 'retos' ? '' : estado.periodo);
    guardarEnDireccion();
    pintarTabla(silencioso);
}

// Pide las tablas que hay y pinta la elegida. ('silencioso': el refresco solo,
// cada minuto: sin animaciones y sin avisos si falla.)
async function empezar(silencioso) {
    const antes = JSON.stringify(TABLAS) + JUGADORES;
    try {
        const j = await pedir('/v1/tablas');
        AVISO = j.aviso && typeof j.aviso === 'object' ? j.aviso : null;
        pintarAvisoPanel();
        TABLAS = j.tablas || [];
        JUGADORES = Number.isSafeInteger(j.jugadores) ? j.jugadores : 0;
        HOY = typeof j.hoy === 'string' ? j.hoy : '';
    } catch {
        if (silencioso) return;
        TABLAS = [];
        pintarControles();
        $('eleccion').replaceChildren();
        $('resumen').textContent = '';
        pintarAviso(t('error'), '', botonReintentar());
        return;
    }
    pintarCifras(!silencioso);
    // (Al refrescar solo, los botones de arriba se rehacen únicamente si ha cambiado algo.)
    cambiar(silencioso, silencioso && antes === JSON.stringify(TABLAS) + JUGADORES);
}

async function iniciar() {
    // El idioma: el de la dirección, o el del navegador (o inglés).
    const delNavegador = (navigator.languages || [navigator.language || 'en']).map(x => x.slice(0, 2).toLowerCase());
    estado.idioma = delNavegador.find(x => IDIOMAS.includes(x)) || 'en';
    if (!leerDireccion()) return;
    YO = leerYo();
    DATOS = await (await fetch('datos.json', { cache: 'no-cache' })).json();

    const sel = $('idioma');
    sel.replaceChildren(...IDIOMAS.map(l => new Option(NOMBRE_IDIOMA[l], l)));
    sel.value = estado.idioma;
    sel.addEventListener('change', () => { estado.idioma = sel.value; pintarTextos(); pintarCifras(false); cambiar(); });
    $('pais').addEventListener('change', e => { estado.pais = e.target.value; cambiar(); });
    for (const b of document.querySelectorAll('#pestanas button')) {
        b.addEventListener('click', () => { estado.pestana = b.dataset.pestana; cambiar(); });
    }
    for (const b of document.querySelectorAll('#periodo button')) {
        b.addEventListener('click', () => { estado.periodo = b.dataset.periodo; cambiar(); });
    }
    $('buscar').addEventListener('input', filtrarBusqueda);
    $('ver-filtros').addEventListener('click', abrirFiltros);
    $('actualizar').addEventListener('click', () => empezar());
    $('compartir').addEventListener('click', compartir);
    $('yo-ver').addEventListener('click', () => {
        const li = filaYo();
        if (!li) return;
        if ($('buscar').value) { $('buscar').value = ''; filtrarBusqueda(); }
        li.scrollIntoView({ behavior: QUIETO.matches ? 'auto' : 'smooth', block: 'center' });
        li.classList.remove('destello');
        void li.offsetWidth;
        li.classList.add('destello');
    });
    // (Un enlace a otra tabla con la página ya abierta.)
    window.addEventListener('hashchange', () => {
        if (!leerDireccion()) return;
        sel.value = estado.idioma;
        pintarTextos();
        pintarBarraYo();
        cambiar();
    });
    // En directo: cada minuto, si se está mirando, se pide otra vez sin hacer ruido.
    setInterval(() => {
        if (document.visibilityState === 'visible' && !document.body.classList.contains('cargando')) empezar(true);
    }, 60000);
    pintarTextos();
    pintarControles();
    pintarBarraYo();
    empezar();
}

iniciar();
