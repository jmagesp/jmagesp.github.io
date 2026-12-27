# Genera la web de jmagesp (español e inglés) desde plantilla.html.
# Uso (desde la carpeta de la web): python fuente/construir_web.py . <versión>
#   La versión (por ejemplo 20261222a) va en los ?v= de css/js y en sw.js:
#   cámbiala en cada publicación para que nadie se quede con lo viejo.
#  - index.html y en/index.html (mismos enlaces y estructura en los dos idiomas)
#  - manifest.webmanifest y en/manifest.webmanifest
#  - img/app-180.png, img/app-192.png, img/app-512.png (del icono de
#    desarrollador, solo si está perfil-desarrollador/icono_512x512.png)
#  - la versión de sw.js
#  - el ?v= de los módulos de js/ (para que el navegador no mezcle versiones)
import html
import json
import os
import re
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = sys.argv[1]
VERSION = sys.argv[2] if len(sys.argv) > 2 else "1"
e = html.escape

# ---------------------------------------------------------------------------
#  Los enlaces, en un solo sitio (los dos idiomas)
# ---------------------------------------------------------------------------
ENLACES = {
    "es": {
        "eb_play": "https://play.google.com/store/apps/details?id=com.aguiladeacero.juego2",
        "eb_ms": "https://apps.microsoft.com/detail/9pc4sm699s08",
        "eb_manual": "eaglebolt/manual/",
        "eb_priv": "https://jmagesp.github.io/privacidad/eaglebolt.html",
        "eb_clasif": "eaglebolt/clasificacion/#l=es",
        "ma_play": "https://play.google.com/store/apps/details?id=com.modoavion.juegos&hl=es_419",
        "ma_ms": "https://apps.microsoft.com/detail/9pm5vqw1gzhn?hl=es-ES&gl=ES",
        "ma_manual": "https://jmagesp.github.io/modoavion/manual/",
        "ma_priv": "https://jmagesp.github.io/modoavion/privacidad/",
        "ma_clasif": "clasificacion/#l=es",
        "ap_priv": "chatmule/privacidad/#es",
        "url_es": "./", "url_en": "en/",
    },
    "en": {
        "eb_play": "https://play.google.com/store/apps/details?id=com.aguiladeacero.juego2&hl=en",
        "eb_ms": "https://apps.microsoft.com/detail/9pc4sm699s08?hl=en-US",
        "eb_manual": "../eaglebolt/manual/#en",
        "eb_priv": "https://jmagesp.github.io/privacidad/eaglebolt.html#en",
        "eb_clasif": "../eaglebolt/clasificacion/#l=en",
        "ma_play": "https://play.google.com/store/apps/details?id=com.modoavion.juegos&hl=en",
        "ma_ms": "https://apps.microsoft.com/detail/9pm5vqw1gzhn?hl=en-US&gl=US",
        "ma_manual": "https://jmagesp.github.io/modoavion/manual/#en",
        "ma_priv": "https://jmagesp.github.io/modoavion/privacidad/#en",
        "ma_clasif": "../clasificacion/#l=en",
        "ap_priv": "../chatmule/privacidad/#en",
        "url_es": "../", "url_en": "./",
    },
}

# ---------------------------------------------------------------------------
#  Los textos
# ---------------------------------------------------------------------------
T = {
    "es": {
        "titulo": "Eaglebolt y Modo Avión y Viajes · Juegos de jmagesp",
        "descripcion": "Dos juegos, un mismo cielo: Eaglebolt, combate aéreo arcade en 3D con 15 mundos y 15 jefes, y Modo Avión y Viajes, 134 juegos sin conexión. Sin anuncios, con clasificación mundial en directo.",
        "og_titulo": "Dos juegos. Un mismo cielo.",
        "og_desc": "Eaglebolt, combate aéreo arcade en 3D, y Modo Avión y Viajes, 134 juegos sin conexión. Sin anuncios.",
        "saltar": "Saltar al contenido", "marca_aria": "jmagesp · Inicio", "marca_sub": "juegos",
        "nav_aria": "Pantallas", "logros_aria": "Tus logros en la web", "sonido_aria": "Sonidos de la web",
        "ini_chip": "Juegos indie hechos a mano · Sin anuncios",
        "ini_h1": 'Dos juegos.<br>Un mismo <span class="degradado">cielo</span>.',
        "ini_entradilla": "Combate aéreo en 3D con quince jefes que se enfurecen, y 134 juegos para jugar sin conexión, solo o juntos por la wifi. En el móvil, la tablet y el ordenador.",
        "ini_cta": "Descubre los juegos", "ini_trailer": "Ver el tráiler",
        "c_jefes": "jefes finales", "c_juegos": "juegos sin conexión", "c_anuncios": "anuncios", "c_idiomas": "idiomas",
        "eb_arte_alt": "Dos cazas sobrevuelan el valle de cerezos al atardecer en Eaglebolt",
        "eb_sello": "Versión 3.1", "eb_genero": "Combate aéreo arcade en 3D",
        "ma_arte_alt": "Una avioneta de juguete vuela sobre el mar, un tren y una carretera en Modo Avión y Viajes",
        "ma_sello": "134 juegos", "ma_nombre": "Modo Avión y Viajes", "ma_genero": "Para jugar sin conexión",
        "en_directo": "En directo",
        "cinta_defecto": "La clasificación mundial de los dos juegos, en directo: ¿quién va primero?",
        "vistas_aria": "Qué ver", "v_juego": "El juego", "v_capturas_eb": "Capturas y vídeo", "v_capturas_ma": "Capturas",
        "carrusel": "carrusel", "escena_aria": "Capturas y vídeo de Eaglebolt", "video": "eaglebolt-volcan.mp4",
        "play_aria": "Reproducir el vídeo", "anterior": "Anterior", "siguiente": "Siguiente", "ver_grande": "Ver en grande",
        "filtros_aria": "Filtrar las capturas", "f_todo": "Todo", "f_video": "Vídeo", "f_accion": "Acción",
        "f_jefes": "Jefes", "f_mundos": "Mundos", "f_hangar": "Hangar",
        "vid_t": "El volcán y su nave nodriza", "vid_x": "Un ovni gigante con un láser que barre la pantalla. Y es solo uno de los quince jefes.",
        "eb_version": "Versión 3.1 · Android y Windows", "eb_lema": "Despega y toma el cielo.",
        "eb_desc": "Un matamarcianos de scroll lateral en 3D con gráficos realistas: esquiva lluvias de balas y derriba oleadas de drones, cazas y bombarderos mientras tanques, robots y barcos te disparan desde abajo.",
        "eb_d1": "aviones, cada uno con su arma", "eb_d2": "mundos, cada uno con su jefe", "eb_d3": "enemigos de aire, tierra y mar",
        "eb_d4": "vinilos animados", "eb_d5": "logros y un reto cada día", "eb_d6": "idiomas",
        "eb_r1": "Campaña de 15 misiones, con dos medallas cada una",
        "eb_r2": "Tras cada jefe, una mejora a elegir entre tres cartas",
        "eb_r3": "Una IA que aprende cómo juegas, con lluvia, niebla y tormentas",
        "eb_r4": "Dos jugadores en el mismo aparato o por la wifi, sin internet",
        "t_conseguir": "Consíguelo en", "t_descargar": "Descárgalo en", "t_pronto": "Próximamente en",
        "manual_jugador": "Manual del jugador", "privacidad": "Privacidad", "clasif_mundial": "Clasificación mundial", "manual": "Manual",
        "eb_nota": "Gratis y sin anuncios. Se juega entero sin pagar: todo se gana jugando.",
        "ma_version": "Versión 1.1 · Android y Windows",
        "ma_titulo_html": 'Modo Avión <span>y Viajes</span>', "ma_lema": "134 juegos para cuando no hay conexión.",
        "ma_sub_aria": "Sobre Modo Avión y Viajes", "ma_s1": "Resumen", "ma_s2": "Los 134 juegos", "ma_s3": "Jugar en red",
        "ma_desc": "En el avión, en el tren, en el coche o en casa. Sin internet, sin anuncios y sin cuentas, todo en 3D de juguete y a pantalla completa.",
        "ma_v1t": "Juntos sin internet", "ma_v1x": "De 2 a 4, cada uno en su aparato, en la misma wifi.",
        "ma_v2t": "Clasificación mundial", "ma_v2x": "VECTOR RUNNER, el reto del día y los recreativos.",
        "ma_v3t": "Tres retos cada día", "ma_v3x": "Los mismos para todos, con racha y 16 logros.",
        "ma_v4t": "Un profesor con IA", "ma_v4x": "Te aconseja al acabar, sin internet. Y un copiloto.",
        "ma_v5t": "Gratis para probar", "ma_v5x": "24 juegos abiertos; una sola compra abre los 134.",
        "ma_v6t": "Sin anuncios ni cuentas", "ma_v6x": "Ni servidores: los aparatos se hablan por la wifi.",
        "ru_pregunta": "¿A qué juego?", "ru_inicio": "Gira la ruleta y descúbrelos todos", "ru_nuevo": "¡Nuevo!", "ru_girar": "Girar",
        "secciones_aria": "Secciones",
        "red_aria": "Un móvil comparte su zona wifi y otros dos móviles y un portátil se conectan a él",
        "red_h3": "Solo hace falta un móvil.",
        "red_p": "Para jugar juntos no hace falta internet: uno de los móviles hace de wifi y los demás se conectan a él. Sin servidores, sin cuentas y sin gastar datos.",
        "red_1b": "Uno enciende la zona wifi de su móvil.", "red_1x": "En Android, el propio juego te lleva a ese ajuste.",
        "red_2b": "Los demás se conectan a esa wifi,", "red_2x": "desde su móvil, tablet u ordenador.",
        "red_3b": "Uno crea la partida y los demás se unen:", "red_3x": "aparece sola en «Partidas cerca». De 2 a 4 jugadores.",
        "red_nota": "¿En casa? Vuestra wifi también vale, aunque no tenga internet.",
        "aparatos_aria": "Ver en", "ap_movil": "Móvil", "ap_pc": "Ordenador",
        "moviles_aria": "Capturas de Modo Avión y Viajes en el móvil",
        "ma_pc_t": "En el ordenador,", "ma_pc_x": "a pantalla completa y aprovechando todo el ancho.",
        "ma_pc_alt": "Modo Avión y Viajes en un ordenador, a pantalla completa",
        "cl_h2": '¿Quién es el mejor <span class="degradado-oro">del mundo</span>?',
        "cl_desc": "Jugadores de todo el mundo, cada uno con su bandera. Ponte un nombre en el juego y sal tú también.",
        "cl_periodo": "Periodo", "cl_siempre": "Siempre", "cl_mes": "Este mes", "cl_semana": "Esta semana",
        "cl_juegos_aria": "Juego", "ma_corto": "Modo Avión", "cl_tabla": "Tabla", "cl_jugadores": "Jugadores",
        "cl_ver_toda": "Ver toda la clasificación", "cl_dificultad": "Dificultad",
        "cl_facil": "Fácil", "cl_normal": "Normal", "cl_dificil": "Difícil",
        "cl_pie": "Es voluntario y solo sale el nombre que elijas, con tu país. Se quita desde el propio juego.",
        "ay_h2": "Todo a mano", "ay_sub": "Descargas, manuales y privacidad de cada juego, a un toque.",
        "ay_pronto": "Próximamente", "ay_ap_priv": "Privacidad de ChatMule",
        "ay_eb_sub": "Combate aéreo en 3D · versión 3.1", "ay_android_gratis": "Para Android, gratis",
        "ay_windows_gratis": "Para Windows, gratis", "ay_eb_manual": "Controles, jefes y aviones",
        "ay_eb_priv": "Sin cuentas ni datos personales", "ay_ma_sub": "134 juegos sin conexión · versión 1.1",
        "ay_android_probar": "Para Android, gratis para probar", "ay_windows": "Para Windows",
        "ay_ma_manual": "Cómo se juega, en red y más", "ay_ma_priv": "En diez idiomas",
        "pr_1t": "Sin anuncios", "pr_1x": "Nada que interrumpa la partida.",
        "pr_2t": "Sin conexión", "pr_2x": "Ni para jugar juntos hace falta internet.",
        "pr_3t": "Hechos a mano", "pr_3x": "En C++ con raylib, con su propio motor 3D.",
        "pr_4t": "Para todo el mundo", "pr_4x": "Hasta 14 idiomas, en el móvil y el ordenador.",
        "compartir": "Compartir la web", "instalar": "Instalar la web",
        "sin_conexion": "Como los juegos, esta web también funciona sin conexión una vez abierta.",
        "legal": "© 2026 jmagesp · Google Play es una marca de Google LLC. Microsoft Store es una marca de Microsoft Corporation. App Store y iPhone son marcas de Apple Inc.",
        "v_app": "La app", "v_capturas_ap": "Vídeo y capturas", "ap_f_pc": "Vídeo y ordenador", "ap_f_movil": "Móvil",
        "ap_escena_aria": "Vídeo y capturas de ChatMule en el ordenador", "ap_moviles_aria": "Capturas de ChatMule en el móvil",
        "ap_video": "chatmule.mp4", "ap_vid_t": "ChatMule en menos de un minuto",
        "ap_vid_x": "Hablar, compartir, descargar y manejar tu PC desde el móvil.",
        "ap_sello": "Próximamente · Android, iPhone, Windows y Linux", "ap_lema": "Mensajes y archivos, de equipo a equipo.",
        "ap_desc": "Una app para hablar y pasar archivos con quien tú aceptas.",
        "ap_desc2": "Los dos equipos se conectan directamente siempre que pueden, y tus chats se guardan cifrados en tu dispositivo, no en la nube.",
        "ap_v1t": "Cifrado de extremo a extremo", "ap_v1x": "Solo puede leerlo quien habla contigo.",
        "ap_v2t": "Sin teléfono ni correo", "ap_v2x": "Tu propio número, y decides quién te escribe.",
        "ap_v3t": "Videollamadas", "ap_v3x": "Entre dos personas y también cifradas.",
        "ap_v4t": "Archivos sin rodeos", "ap_v4x": "Fotos y vídeos en su calidad original.",
        "ap_v5t": "Carpetas compartidas", "ap_v5x": "Con los contactos o grupos que elijas.",
        "ap_v6t": "Grupos y notas", "ap_v6x": "Hasta 20 personas, y notas de voz y vídeo.",
        "ap_v7t": "Descargas P2P", "ap_v7x": "De varias fuentes, y solo si te conectas.",
        "ap_v8t": "Tu PC, desde el móvil", "ap_v8x": "Maneja sus descargas y cópialas en el móvil.",
        "ap_v9t": "A tu gusto", "ap_v9x": "Siete colores, modo oscuro y 46 idiomas.",
        "ap_ver_video": "Ver el vídeo",
        "ap_nota": "Sin anuncios. Las personas, los mensajes y los archivos del vídeo y de las capturas son inventados.",
        "pista": "<kbd>←</kbd><kbd>→</kbd> cambiar de pantalla · <kbd>1</kbd>–<kbd>6</kbd> ir directo",
        "visor_aria": "Capturas", "cerrar": "Cerrar",
        "lg_titulo": "Tus logros en la web", "lg_sub": "Explora la web y ve desbloqueándolos. Se guardan en este aparato.",
        "lg_borrar": "Empezar de cero",
        "menu": ["Inicio", "Eaglebolt", "Modo Avión", "Apps", "Clasificación", "Ayuda"],
        "abajo": ["Inicio", "Eaglebolt", "Modo Avión", "Apps", "Ranking", "Ayuda"],  # (en el móvil, más cortos)
        "og_locale": "es_ES", "og_locale_alt": "en_US",
    },
    "en": {
        "titulo": "Eaglebolt and Airplane Mode & Travel · Games by jmagesp",
        "descripcion": "Two games, one sky: Eaglebolt, 3D arcade aerial combat with 15 worlds and 15 bosses, and Airplane Mode & Travel, 134 offline games. No ads, with a live world leaderboard.",
        "og_titulo": "Two games. One sky.",
        "og_desc": "Eaglebolt, 3D arcade aerial combat, and Airplane Mode & Travel, 134 offline games. No ads.",
        "saltar": "Skip to content", "marca_aria": "jmagesp · Home", "marca_sub": "games",
        "nav_aria": "Screens", "logros_aria": "Your achievements on the site", "sonido_aria": "Site sounds",
        "ini_chip": "Handmade indie games · No ads",
        "ini_h1": 'Two games.<br>One <span class="degradado">sky</span>.',
        "ini_entradilla": "3D aerial combat with fifteen bosses that get angry, and 134 games to play offline, alone or together over Wi-Fi. On your phone, tablet and computer.",
        "ini_cta": "Discover the games", "ini_trailer": "Watch the trailer",
        "c_jefes": "end bosses", "c_juegos": "offline games", "c_anuncios": "ads", "c_idiomas": "languages",
        "eb_arte_alt": "Two fighters fly over the cherry blossom valley at sunset in Eaglebolt",
        "eb_sello": "Version 3.1", "eb_genero": "3D arcade aerial combat",
        "ma_arte_alt": "A toy plane flies over the sea, a train and a road in Airplane Mode & Travel",
        "ma_sello": "134 games", "ma_nombre": "Airplane Mode & Travel", "ma_genero": "Games to play offline",
        "en_directo": "Live",
        "cinta_defecto": "The world leaderboard of both games, live: who’s in first place?",
        "vistas_aria": "What to see", "v_juego": "The game", "v_capturas_eb": "Screenshots & video", "v_capturas_ma": "Screenshots",
        "carrusel": "carousel", "escena_aria": "Eaglebolt screenshots and video", "video": "eaglebolt-volcan-en.mp4",
        "play_aria": "Play the video", "anterior": "Previous", "siguiente": "Next", "ver_grande": "View larger",
        "filtros_aria": "Filter the screenshots", "f_todo": "All", "f_video": "Video", "f_accion": "Action",
        "f_jefes": "Bosses", "f_mundos": "Worlds", "f_hangar": "Hangar",
        "vid_t": "The volcano and its mothership", "vid_x": "A giant UFO with a laser that sweeps the screen. And it’s just one of the fifteen bosses.",
        "eb_version": "Version 3.1 · Android and Windows", "eb_lema": "Take off and own the sky.",
        "eb_desc": "A side-scrolling 3D shoot ’em up with realistic graphics: dodge storms of bullets and shoot down waves of drones, fighters and bombers while tanks, robots and ships fire at you from below.",
        "eb_d1": "planes, each with its own weapon", "eb_d2": "worlds, each with its boss", "eb_d3": "air, land and sea enemies",
        "eb_d4": "animated liveries", "eb_d5": "achievements and a daily challenge", "eb_d6": "languages",
        "eb_r1": "A 15-mission campaign with two medals each",
        "eb_r2": "After every boss, pick an upgrade from three cards",
        "eb_r3": "An AI that learns how you play, plus rain, fog and storms",
        "eb_r4": "Two players on the same device or over Wi-Fi, no internet",
        "t_conseguir": "Get it on", "t_descargar": "Get it from", "t_pronto": "Coming soon to",
        "manual_jugador": "Player’s manual", "privacidad": "Privacy", "clasif_mundial": "World leaderboard", "manual": "Manual",
        "eb_nota": "Free and with no ads. You can play all of it without paying: everything is earned by playing.",
        "ma_version": "Version 1.1 · Android and Windows",
        "ma_titulo_html": 'Airplane Mode <span>&amp; Travel</span>', "ma_lema": "134 games for when there’s no connection.",
        "ma_sub_aria": "About Airplane Mode & Travel", "ma_s1": "Overview", "ma_s2": "The 134 games", "ma_s3": "Play together",
        "ma_desc": "On the plane, the train, in the car or at home. No internet, no ads and no accounts, all in toy-like 3D and full screen.",
        "ma_v1t": "Together, no internet", "ma_v1x": "2 to 4 players, each on their own device, on the same Wi-Fi.",
        "ma_v2t": "World leaderboard", "ma_v2x": "VECTOR RUNNER, the daily challenge and the arcade games.",
        "ma_v3t": "Three challenges a day", "ma_v3x": "The same for everyone, with streaks and 16 achievements.",
        "ma_v4t": "An AI coach", "ma_v4x": "Tips when you finish, offline. And a copilot.",
        "ma_v5t": "Free to try", "ma_v5x": "24 games unlocked; one purchase unlocks all 134.",
        "ma_v6t": "No ads, no accounts", "ma_v6x": "No servers either: devices talk over your Wi-Fi.",
        "ru_pregunta": "What to play?", "ru_inicio": "Spin the wheel and discover them all", "ru_nuevo": "New!", "ru_girar": "Spin",
        "secciones_aria": "Sections",
        "red_aria": "A phone shares its hotspot and two other phones and a laptop connect to it",
        "red_h3": "All it takes is one phone.",
        "red_p": "You don’t need internet to play together: one phone acts as the Wi-Fi and the others connect to it. No servers, no accounts and no data used.",
        "red_1b": "One player turns on their phone’s hotspot.", "red_1x": "On Android, the game itself takes you to that setting.",
        "red_2b": "The others connect to that Wi-Fi,", "red_2x": "from their phone, tablet or computer.",
        "red_3b": "One creates the game and the others join:", "red_3x": "it shows up by itself under “Nearby games”. 2 to 4 players.",
        "red_nota": "At home? Your own Wi-Fi works too, even with no internet.",
        "aparatos_aria": "View on", "ap_movil": "Phone", "ap_pc": "Computer",
        "moviles_aria": "Airplane Mode & Travel screenshots on a phone",
        "ma_pc_t": "On the computer,", "ma_pc_x": "full screen and using the whole width.",
        "ma_pc_alt": "Airplane Mode & Travel on a computer, full screen",
        "cl_h2": 'Who’s the best <span class="degradado-oro">in the world</span>?',
        "cl_desc": "Players from all over the world, each with their flag. Set a name in the game and join them.",
        "cl_periodo": "Period", "cl_siempre": "All time", "cl_mes": "This month", "cl_semana": "This week",
        "cl_juegos_aria": "Game", "ma_corto": "Airplane Mode", "cl_tabla": "Board", "cl_jugadores": "Players",
        "cl_ver_toda": "See the full leaderboard", "cl_dificultad": "Difficulty",
        "cl_facil": "Easy", "cl_normal": "Normal", "cl_dificil": "Hard",
        "cl_pie": "It’s optional and only shows the name you choose, with your country. You can remove it from the game itself.",
        "ay_h2": "Everything at hand", "ay_sub": "Downloads, manuals and privacy for each game, one tap away.",
        "ay_pronto": "Coming soon", "ay_ap_priv": "ChatMule privacy",
        "ay_eb_sub": "3D aerial combat · version 3.1", "ay_android_gratis": "For Android, free",
        "ay_windows_gratis": "For Windows, free", "ay_eb_manual": "Controls, bosses and planes",
        "ay_eb_priv": "No accounts or personal data", "ay_ma_sub": "134 offline games · version 1.1",
        "ay_android_probar": "For Android, free to try", "ay_windows": "For Windows",
        "ay_ma_manual": "How to play, together and more", "ay_ma_priv": "In ten languages",
        "pr_1t": "No ads", "pr_1x": "Nothing to interrupt your game.",
        "pr_2t": "Offline", "pr_2x": "Not even playing together needs internet.",
        "pr_3t": "Handmade", "pr_3x": "In C++ with raylib, with their own 3D engine.",
        "pr_4t": "For everyone", "pr_4x": "Up to 14 languages, on phone and computer.",
        "compartir": "Share the site", "instalar": "Install the site",
        "sin_conexion": "Just like the games, this site also works offline once you’ve opened it.",
        "legal": "© 2026 jmagesp · Google Play is a trademark of Google LLC. Microsoft Store is a trademark of Microsoft Corporation. App Store and iPhone are trademarks of Apple Inc.",
        "v_app": "The app", "v_capturas_ap": "Video & screenshots", "ap_f_pc": "Video & computer", "ap_f_movil": "Phone",
        "ap_escena_aria": "ChatMule video and computer screenshots", "ap_moviles_aria": "ChatMule screenshots on a phone",
        "ap_video": "chatmule-en.mp4", "ap_vid_t": "ChatMule in under a minute",
        "ap_vid_x": "Chat, share, download and control your PC from your phone.",
        "ap_sello": "Coming soon · Android, iPhone, Windows and Linux", "ap_lema": "Messages and files, device to device.",
        "ap_desc": "An app for talking and passing files with the people you accept.",
        "ap_desc2": "The two devices connect directly whenever they can, and your chats are stored encrypted on your device, not in the cloud.",
        "ap_v1t": "End-to-end encrypted", "ap_v1x": "Only the person you’re talking to can read it.",
        "ap_v2t": "No phone number, no email", "ap_v2x": "Your own number: you decide who writes.",
        "ap_v3t": "Video calls", "ap_v3x": "Between two people, and encrypted too.",
        "ap_v4t": "Files, straight there", "ap_v4x": "Photos and videos in original quality.",
        "ap_v5t": "Shared folders", "ap_v5x": "With the contacts or groups you choose.",
        "ap_v6t": "Groups and notes", "ap_v6x": "Up to 20 people, plus voice and video notes.",
        "ap_v7t": "P2P downloads", "ap_v7x": "Several sources, and only if you connect.",
        "ap_v8t": "Your PC, from your phone", "ap_v8x": "Manage its downloads and copy them over.",
        "ap_v9t": "Your way", "ap_v9x": "Seven colors, dark mode and 46 languages.",
        "ap_ver_video": "Watch the video",
        "ap_nota": "No ads. The people, messages and files in the video and screenshots are made up.",
        "pista": "<kbd>←</kbd><kbd>→</kbd> change screen · <kbd>1</kbd>–<kbd>6</kbd> jump to one",
        "visor_aria": "Screenshots", "cerrar": "Close",
        "lg_titulo": "Your achievements on the site", "lg_sub": "Explore the site to unlock them. They’re saved on this device.",
        "lg_borrar": "Start over",
        "menu": ["Home", "Eaglebolt", "Airplane Mode", "Apps", "Leaderboard", "Help"],
        "abajo": ["Home", "Eaglebolt", "Airplane", "Apps", "Ranking", "Help"],
        "og_locale": "en_US", "og_locale_alt": "es_ES",
    },
}
# Lo que ya va con HTML dentro (el resto se escapa)
CON_HTML = {"ini_h1", "ma_titulo_html", "cl_h2", "pista"}

# Los textos de js/web.js
JS = {
    "es": {
        "logro": "¡Logro desbloqueado!", "logrosDe": "{n} de {t} logros", "porDescubrir": "Por descubrir",
        "secreto": "Logro secreto", "borrarSeguro": "¿Seguro que quieres empezar los logros de cero?",
        "cuenta": "{i} / {n}", "ruCuenta": "{n} de {t} descubiertos", "ruTodos": "¡Los has descubierto todos!",
        "cargando": "Cargando…", "vacio": "Aún no hay nadie aquí: ¡sé el primero!",
        "error": "Ahora no se puede cargar. Prueba dentro de un rato.",
        "copia": "· datos de hace {m} min", "copiaH": "· datos de hace {h} h", "fase": "fase {n}", "victorias": "{n} victorias", "partidas": "{n} partidas",
        "sinContar": "sin contar aún", "pts": "pts", "m": "m", "tu": "¿Tú?",
        "cintaMa": "VECTOR RUNNER", "cintaJug": "Más victorias en Modo Avión", "cintaEb": "Eaglebolt · {d}",
        "lider": "va primero con", "dificultades": ["Fácil", "Normal", "Difícil"],
        "copiado": "Enlace copiado", "compartirTitulo": "Juegos de jmagesp",
        "compartirTexto": "Eaglebolt y Modo Avión y Viajes: dos juegos, un mismo cielo.",
        "sonidoSi": "Sonidos activados", "sonidoNo": "Sonidos desactivados",
        "mando": "Mando conectado: LB y RB cambian de pantalla",
        "sinRed": "Sin conexión: estás viendo la web guardada",
        "otroIdioma": "Prefer English?", "otroIdiomaEnlace": "Switch to English",
    },
    "en": {
        "logro": "Achievement unlocked!", "logrosDe": "{n} of {t} achievements", "porDescubrir": "Not yet unlocked",
        "secreto": "Secret achievement", "borrarSeguro": "Are you sure you want to reset your achievements?",
        "cuenta": "{i} / {n}", "ruCuenta": "{n} of {t} discovered", "ruTodos": "You’ve discovered them all!",
        "cargando": "Loading…", "vacio": "Nobody here yet: be the first!",
        "error": "It can’t be loaded right now. Try again in a while.",
        "copia": "· data from {m} min ago", "copiaH": "· data from {h} h ago", "fase": "stage {n}", "victorias": "{n} wins", "partidas": "{n} games",
        "sinContar": "not counted yet", "pts": "pts", "m": "m", "tu": "You?",
        "cintaMa": "VECTOR RUNNER", "cintaJug": "Most wins in Airplane Mode", "cintaEb": "Eaglebolt · {d}",
        "lider": "leads with", "dificultades": ["Easy", "Normal", "Hard"],
        "copiado": "Link copied", "compartirTitulo": "Games by jmagesp",
        "compartirTexto": "Eaglebolt and Airplane Mode & Travel: two games, one sky.",
        "sonidoSi": "Sounds on", "sonidoNo": "Sounds off",
        "mando": "Controller connected: LB and RB change screen",
        "sinRed": "Offline: you’re viewing the saved site",
        "otroIdioma": "¿Prefieres español?", "otroIdiomaEnlace": "Ver en español",
    },
}

LOGROS = {
    "es": [
        ("despegue", "Despegue", "Entra en la web por primera vez."),
        ("vuelta", "Vuelta completa", "Visita las seis pantallas."),
        ("piloto", "Piloto curioso", "Mira 5 capturas de Eaglebolt."),
        ("halcon", "Ojo de halcón", "Mira las 19 capturas de Eaglebolt."),
        ("cine", "Palomitas", "Dale al play al tráiler de Eaglebolt."),
        ("viajero", "Viajero", "Mira 10 capturas de Modo Avión y Viajes."),
        ("suerte", "A la suerte", "Gira la ruleta de los 134 juegos."),
        ("explorador", "Explorador", "Descubre 25 juegos con la ruleta."),
        ("coleccionista", "Coleccionista", "Descubre los 134 juegos con la ruleta."),
        ("sincables", "Sin cables", "Descubre cómo se juega en red sin internet."),
        ("podio", "En el podio", "Mira la clasificación mundial en directo."),
        ("trotamundos", "Trotamundos", "Visita la web en los dos idiomas."),
        ("mando", "Mando en mano", "Muévete por la web con el teclado o con un mando."),
        ("secreto", "Código secreto", "↑ ↑ ↓ ↓ ← → ← → B A"),
    ],
    "en": [
        ("despegue", "Take-off", "Visit the site for the first time."),
        ("vuelta", "Full lap", "Visit all six screens."),
        ("piloto", "Curious pilot", "View 5 Eaglebolt screenshots."),
        ("halcon", "Hawk eye", "View all 19 Eaglebolt screenshots."),
        ("cine", "Popcorn", "Press play on the Eaglebolt trailer."),
        ("viajero", "Traveller", "View 10 Airplane Mode & Travel screenshots."),
        ("suerte", "Lucky spin", "Spin the wheel of 134 games."),
        ("explorador", "Explorer", "Discover 25 games with the wheel."),
        ("coleccionista", "Collector", "Discover all 134 games with the wheel."),
        ("sincables", "Wireless", "Find out how to play together without internet."),
        ("podio", "On the podium", "Check the live world leaderboard."),
        ("trotamundos", "Globetrotter", "Visit the site in both languages."),
        ("mando", "Hands on", "Get around the site with the keyboard or a controller."),
        ("secreto", "Secret code", "↑ ↑ ↓ ↓ ← → ← → B A"),
    ],
}

AVIONES = [
    ("Ala delta", "Hang glider"), ("Avioneta", "Prop plane"), ("Caza", "Fighter"), ("Furtivo", "Stealth"),
    ("Bombardero", "Bomber"), ("Helicóptero", "Helicopter"), ("Biplano", "Biplane"), ("Espía", "Spy plane"),
    ("Platillo", "Saucer"), ("Caza de hélice", "Prop fighter"), ("Avión de ataque", "Attacker"),
    ("Convertiplano", "Tiltrotor"), ("Prototipo", "Prototype"), ("Autogiro", "Gyrocopter"),
    ("Ala volante", "Flying wing"), ("Nave estelar", "Starship"),
]

# Las capturas de Modo Avión en el móvil (clave, pie es, pie en)
MA_MOVIL = [
    ("portada", "La portada: VECTOR RUNNER, los retos de hoy y las secciones", "Home: VECTOR RUNNER, today’s challenges and the sections"),
    ("poker", "Texas Hold’em, uno de los nueve pókers", "Texas Hold’em, one of the nine poker games"),
    ("red", "Avioneta en competición, por la wifi", "Little Plane, a competition over Wi-Fi"),
    ("carretera", "Carretera, de noche por el pueblo", "Highway, at night through the village"),
    ("parchis", "Parchís contra la máquina", "Ludo against the computer"),
    ("futbolin", "Futbolín", "Table football"),
    ("billar", "Billar", "Billiards"),
    ("mahjong", "Mahjong", "Mahjong"),
    ("sudoku", "Sudoku, también en el reto del día", "Sudoku, also in the daily challenge"),
    ("hockey", "Hockey de mesa", "Air hockey"),
    ("burbujas", "Burbujas", "Bubbles"),
    ("invasores", "Invasores", "Invaders"),
    ("sala", "La sala: cuatro jugadores conectados", "The lobby: four players connected"),
    ("bolos", "Bolos", "Bowling"),
    ("klondike", "Solitario Klondike", "Klondike solitaire"),
    ("brisca", "Brisca, con la baraja española", "Brisca, with the Spanish deck"),
    ("ajedrez", "Ajedrez", "Chess"),
    ("minigolf", "Minigolf", "Mini golf"),
    ("curling", "Curling", "Curling"),
    ("topos", "Topos", "Mole Bash"),
    ("logros", "Logros, y tus récords en la clasificación mundial", "Achievements, and your records on the world leaderboard"),
]

# Las capturas de ChatMule en el móvil (clave, pie es, pie en)
CM_MOVIL = [
    ("1-chats", "Tus chats y tus grupos, con su buscador", "Your chats and groups, with search"),
    ("2-chat", "Fotos, archivos y notas de voz, en la misma conversación", "Photos, files and voice notes, in the same conversation"),
    ("3-videollamada", "Videollamadas entre dos personas, también cifradas", "Video calls between two people, encrypted too"),
    ("4-carpetas", "Una carpeta compartida: se descarga entera o archivo a archivo", "A shared folder: download it whole or file by file"),
    ("5-grupo", "Un grupo, con el modo oscuro", "A group, in dark mode"),
    ("6-contactos", "Tu número de ChatMule: se lo das a quien quieras", "Your ChatMule number: give it to whoever you like"),
    ("7-aspecto", "Siete colores, claro u oscuro, y fondos", "Seven colors, light or dark, and backgrounds"),
    ("8-descargas", "Busca y descarga archivos en la red P2P", "Search and download files on the P2P network"),
]
# …y en el ordenador (clave, título es, texto es, título en, texto en)
CM_PC = [
    ("1-chat", "Chats", "Tus chats y los archivos, en la misma conversación.", "Chats", "Your chats and files, in the same conversation."),
    ("2-videollamada", "Videollamadas", "Entre dos personas y cifradas, como los mensajes.", "Video calls", "Between two people and encrypted, like your messages."),
    ("3-carpetas", "Carpetas compartidas", "Se descargan enteras o archivo a archivo.", "Shared folders", "Download them whole or file by file."),
    ("4-grupo", "Grupos", "Para organizarse, aquí con el modo oscuro.", "Groups", "To get organized, here in dark mode."),
    ("5-contactos", "Tu número y tus contactos", "Nadie te escribe sin que lo aceptes.", "Your number and your contacts", "Nobody can write to you unless you accept."),
    ("6-aspecto", "A tu gusto", "Colores, burbujas, fondos y tamaño del texto.", "Your way", "Colors, bubbles, backgrounds and text size."),
    ("7-descargas", "Descargas", "Busca y descarga en la red P2P, de varias fuentes a la vez.", "Downloads", "Search and download on the P2P network, from several sources at once."),
]

EB = json.load(open(os.path.join(AQUI, "galeria_eb.json"), encoding="utf-8"))
assert len(EB["galeria"]) == 19, "La galería de Eaglebolt no tiene 19 capturas"

# Las doce secciones de Modo Avión con sus 134 juegos (del catálogo del juego)
OCULTOS = {"videopoker", "blackjack", "puntobanca", "craps", "sieteymedia", "numeros"}
ORDEN = [
    ("Recreativos", "Recreativos", "Arcade", "#ec407a"), ("Deportes", "Deportes", "Sports", "#43a047"),
    ("Peques", "Peques", "Kids", "#8e5bd6"), ("Aprender", "Aprender", "Learn", "#f39c12"),
    ("Lapiz", "Lápiz y papel", "Pen & paper", "#2f7fd1"), ("Tablero", "Tablero", "Board", "#e2533d"),
    ("Asiaticos", "Asiáticos", "Asian", "#b8323a"), ("Solitarios", "Solitarios", "Solitaire", "#1e8f5a"),
    ("Cartas", "Cartas", "Cards", "#c08a00"), ("Dados", "Dados", "Dice", "#e67e22"),
    ("Clasicos", "Clásicos", "Classics", "#5468e0"), ("Mente", "Mente", "Brain", "#119c9c"),
]
_CAT = json.load(open(os.path.join(AQUI, "catalogo.json"), encoding="utf-8"))
SECCIONES = {"es": [], "en": []}
for _c, _nes, _nen, _col in ORDEN:
    _v = [x for x in _CAT[_c] if x[0] not in OCULTOS]
    SECCIONES["es"].append({"n": _nes, "c": _col, "j": [x[1] for x in _v]})
    SECCIONES["en"].append({"n": _nen, "c": _col, "j": [x[2] for x in _v]})
assert sum(len(s["j"]) for s in SECCIONES["es"]) == 134, "No salen 134 juegos"


# ---------------------------------------------------------------------------
#  Los bloques
# ---------------------------------------------------------------------------
MENU = [("inicio", "i-casa"), ("eaglebolt", "i-rayo"), ("modo-avion", "i-avion"), ("apps", "i-apps"), ("clasificacion", "i-copa"), ("ayuda", "i-ayuda")]


def b_menu(l, cual="menu"):
    filas = []
    for (pid, icono), nombre in zip(MENU, T[l][cual], strict=True):
        filas.append(f'    <a href="#{pid}" data-ir="{pid}"><svg aria-hidden="true"><use href="#{icono}"/></svg><span>{e(nombre)}</span></a>')
    return "\n".join(filas)


def rutas(l):
    r = "" if l == "es" else "../"
    return r, r + ("img/" if l == "es" else "img/en/"), r + "img/"


def b_tira_eb(l):
    r, ri, rn = rutas(l)
    t = T[l]
    filas = [f'        <a class="tira-item tira-video" href="{r}video/{t["video"]}" data-cat="video" data-video '
             f'data-titulo="{e(t["vid_t"])}" data-texto="{e(t["vid_x"])}">'
             f'<img src="{rn}eb-video-poster.webp" alt="{e(t["vid_t"])}" width="540" height="960" loading="lazy">'
             f'<span class="tira-play"><svg aria-hidden="true"><use href="#i-play"/></svg></span></a>']
    for i, g in enumerate(EB["galeria"]):
        base = rn if g.get("neutra") else ri
        tit, tex = (g["titulo_es"], g["texto_es"]) if l == "es" else (g["titulo_en"], g["texto_en"])
        perezosa = ' loading="lazy"' if i > 5 else ""
        filas.append(f'        <a class="tira-item" href="{base}eb-g-{g["clave"]}-1600.webp" data-cat="{g["cat"]}" data-clave="{g["clave"]}" '
                     f'data-titulo="{e(tit)}" data-texto="{e(tex)}"><img src="{base}eb-g-{g["clave"]}-800.webp" alt="{e(tit)}" width="800" height="450"{perezosa}></a>')
    return "\n".join(filas)


def b_tira_ap(l):
    r, ri, _ = rutas(l)
    t = T[l]
    filas = [f'            <a class="tira-item tira-video" href="{r}video/{t["ap_video"]}" data-cat="video" data-video data-cartel="{ri}cm-video-1600.webp" '
             f'data-titulo="{e(t["ap_vid_t"])}" data-texto="{e(t["ap_vid_x"])}">'
             f'<img src="{ri}cm-video-480.webp" alt="{e(t["ap_vid_t"])}" width="480" height="270" loading="lazy">'
             f'<span class="tira-play"><svg aria-hidden="true"><use href="#i-play"/></svg></span></a>']
    for k, tes, xes, ten, xen in CM_PC:
        tit, tex = (tes, xes) if l == "es" else (ten, xen)
        filas.append(f'            <a class="tira-item" href="{ri}cm-pc-{k}-1920.webp" data-cat="pc" data-titulo="{e(tit)}" data-texto="{e(tex)}">'
                     f'<img src="{ri}cm-pc-{k}-960.webp" alt="{e(tit)}" width="960" height="540" loading="lazy"></a>')
    return "\n".join(filas)


def b_moviles_ap(l):
    _, ri, _ = rutas(l)
    filas = []
    for k, pes, pen in CM_MOVIL:
        pie = pes if l == "es" else pen
        filas.append(f'            <a class="movil" href="{ri}cm-movil-{k}-1080.webp" data-titulo="{e(pie)}">'
                     f'<img src="{ri}cm-movil-{k}-540.webp" alt="{e(pie)}" width="540" height="960" loading="lazy"></a>')
    return "\n".join(filas)


def b_pronto(l, icono, tienda):
    # Una tienda anunciada: aún no hay página a la que ir, así que no es un enlace
    return (f'        <p class="tienda tienda-pronto"><svg aria-hidden="true"><use href="#{icono}"/></svg>'
            f'<span><small>{e(T[l]["t_pronto"])}</small>{tienda}</span></p>\n')


def b_tiendas(l, juego):
    k = ENLACES[l]
    t = T[l]
    return (f'      <div class="tiendas entra">\n'
            f'        <a class="tienda" href="{e(k[juego + "_play"])}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-gplay"/></svg><span><small>{e(t["t_conseguir"])}</small>Google Play</span></a>\n'
            f'        <a class="tienda" href="{e(k[juego + "_ms"])}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-ventanas"/></svg><span><small>{e(t["t_descargar"])}</small>Microsoft Store</span></a>\n'
            + b_pronto(l, "i-manzana", "App Store")
            + '      </div>')


def b_moviles(l):
    _, ri, _ = rutas(l)
    filas = []
    for i, (k, pes, pen) in enumerate(MA_MOVIL):
        pie = pes if l == "es" else pen
        perezosa = ' loading="lazy"' if i > 3 else ""
        filas.append(f'        <a class="movil" href="{ri}ma-m-{k}-900.webp" data-clave="{k}" data-titulo="{e(pie)}">'
                     f'<img src="{ri}ma-m-{k}-420.webp" alt="{e(pie)}" width="420" height="910"{perezosa}></a>')
    return "\n".join(filas)


def b_secciones(l):
    botones, listas = [], []
    for i, s in enumerate(SECCIONES[l]):
        pulsado = "true" if i == 0 else "false"
        botones.append(f'            <button type="button" data-sec="{i}" aria-pressed="{pulsado}" style="--c:{s["c"]}">{e(s["n"])}<small>{len(s["j"])}</small></button>')
        items = "".join(('<li class="destacado">' if j == "VECTOR RUNNER" else "<li>") + e(j) + "</li>" for j in s["j"])
        listas.append(f'            <ul class="juegos-sec" data-sec="{i}" style="--c:{s["c"]}" aria-label="{e(s["n"])}">{items}</ul>')
    return "\n".join(botones), "\n".join(listas)


def jsonld(l):
    t = T[l]
    k = ENLACES[l]
    url = "https://jmagesp.github.io/" + ("" if l == "es" else "en/")
    autor = {"@type": "Person", "name": "jmagesp", "url": "https://github.com/jmagesp"}
    datos = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "WebSite", "name": "jmagesp", "url": url, "inLanguage": l, "description": t["descripcion"]},
            {"@type": "VideoGame", "name": "Eaglebolt", "url": url + "#eaglebolt", "inLanguage": l,
             "description": t["eb_desc"], "image": "https://jmagesp.github.io/img/eb-key.webp",
             "genre": ["Shoot ’em up", "Arcade"], "gamePlatform": ["Android", "Windows"],
             "applicationCategory": "GameApplication", "operatingSystem": "Android, Windows", "author": autor,
             "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"},
             "sameAs": [k["eb_play"], k["eb_ms"]]},
            {"@type": "VideoGame", "name": t["ma_nombre"], "url": url + "#modo-avion", "inLanguage": l,
             "description": t["ma_lema"] + " " + t["ma_desc"], "image": "https://jmagesp.github.io/img/ma-key-960.webp",
             "genre": ["Casual", "Board", "Puzzle", "Arcade"], "gamePlatform": ["Android", "Windows"],
             "applicationCategory": "GameApplication", "operatingSystem": "Android, Windows", "author": autor,
             "sameAs": [k["ma_play"], k["ma_ms"]]},
            {"@type": "SoftwareApplication", "name": "ChatMule", "url": url + "#apps", "inLanguage": l,
             "description": t["ap_lema"] + " " + t["ap_desc"] + " " + t["ap_desc2"], "image": "https://jmagesp.github.io/img/cm-icon.png",
             "applicationCategory": "CommunicationApplication", "operatingSystem": "Android, Windows, Linux", "author": autor,
             "creativeWorkStatus": t["ap_sello"].split(" · ")[0]},
        ],
    }
    return json.dumps(datos, ensure_ascii=False).replace("</", "<\\/")


def datos_js(l):
    d = {
        "lengua": l,
        "t": JS[l],
        "logros": [{"id": i, "n": n, "d": x} for i, n, x in LOGROS[l]],
        "secciones": SECCIONES[l],
        "aviones": [a[0] if l == "es" else a[1] for a in AVIONES],
        "clasifMa": ENLACES[l]["ma_clasif"], "clasifEb": ENLACES[l]["eb_clasif"],
        "raiz": "" if l == "es" else "../",
    }
    return json.dumps(d, ensure_ascii=False).replace("</", "<\\/")


def generar(l):
    plantilla = open(os.path.join(AQUI, "plantilla.html"), encoding="utf-8").read()
    r, ri, rn = rutas(l)
    t = T[l]
    k = ENLACES[l]
    valores = {}
    for clave, valor in t.items():
        if isinstance(valor, str):
            valores[clave] = valor if clave in CON_HTML else e(valor, quote=True)
    for clave, valor in k.items():
        valores[clave] = e(valor, quote=True)
    secb, secl = b_secciones(l)
    valores.update({
        "lang": l, "v": VERSION, "r": r, "ri": ri, "rn": rn,
        "url": "https://jmagesp.github.io/" + ("" if l == "es" else "en/"),
        "og_img": "https://jmagesp.github.io/img/" + ("og.jpg" if l == "es" else "en/og.jpg"),
        "cur_es": ' aria-current="page"' if l == "es" else "", "cur_en": ' aria-current="page"' if l == "en" else "",
        "jsonld": jsonld(l),
        "B_MENU": b_menu(l), "B_ABAJO": b_menu(l, "abajo"),
        "B_TIRA_EB": b_tira_eb(l), "B_TIENDAS_EB": b_tiendas(l, "eb"), "B_TIENDAS_MA": b_tiendas(l, "ma"),
        "B_TIENDAS_AP": (b_pronto(l, "i-gplay", "Google Play") + b_pronto(l, "i-ventanas", "Microsoft Store") + b_pronto(l, "i-manzana", "App Store")).rstrip("\n"),
        "B_TIRA_AP": b_tira_ap(l), "B_MOVILES_AP": b_moviles_ap(l),
        "B_MOVILES": b_moviles(l), "B_SECCIONES_BOTONES": secb, "B_SECCIONES_LISTAS": secl,
        "B_DATOS": datos_js(l),
    })

    def poner(m):
        clave = m.group(1)
        if clave not in valores:
            sys.exit(f"Falta el texto [[{clave}]] ({l})")
        return valores[clave]
    salida = re.sub(r"\[\[([A-Za-z0-9_]+)\]\]", poner, plantilla)
    assert "[[" not in salida, "Queda alguna marca sin poner"
    ruta = os.path.join(WEB, "index.html" if l == "es" else os.path.join("en", "index.html"))
    open(ruta, "w", encoding="utf-8", newline="\n").write(salida)
    print("ok", ruta)


def manifiesto(l):
    d = {
        "id": "/" if l == "es" else "/en/",
        "name": "jmagesp · " + ("Juegos" if l == "es" else "Games"),
        "short_name": "jmagesp",
        "description": T[l]["og_desc"],
        "lang": l,
        "start_url": "./",
        "scope": "/",
        "display": "standalone",
        "background_color": "#0b0620",
        "theme_color": "#0b0620",
        "icons": [
            {"src": "/img/app-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "/img/app-512.png", "sizes": "512x512", "type": "image/png"},
        ],
    }
    ruta = os.path.join(WEB, "manifest.webmanifest" if l == "es" else os.path.join("en", "manifest.webmanifest"))
    open(ruta, "w", encoding="utf-8", newline="\n").write(json.dumps(d, ensure_ascii=False, indent=2) + "\n")


def iconos():
    origen = os.path.join(WEB, "perfil-desarrollador", "icono_512x512.png")
    if not os.path.isfile(origen):
        return  # (los iconos ya están en img/)
    from PIL import Image
    im = Image.open(origen).convert("RGB")
    for lado in (512, 192, 180):
        destino = os.path.join(WEB, "img", f"app-{lado}.png")
        (im if lado == 512 else im.resize((lado, lado), Image.LANCZOS)).save(destino, "PNG", optimize=True)


def versionar_sw():
    p = os.path.join(WEB, "sw.js")
    texto = open(p, encoding="utf-8").read()
    nuevo = re.sub(r"const V = '[^']*';", f"const V = '{VERSION}';", texto, count=1)
    assert "const V = '" in nuevo, "sw.js sin versión"
    open(p, "w", encoding="utf-8", newline="\n").write(nuevo)


def versionar_modulos():
    # Los import de js/*.js llevan el mismo ?v= que la página
    carpeta = os.path.join(WEB, "js")
    for nombre in os.listdir(carpeta):
        if not nombre.endswith(".js"):
            continue
        p = os.path.join(carpeta, nombre)
        texto = open(p, encoding="utf-8").read()
        nuevo = re.sub(r"""(from\s+'\./[a-z0-9-]+\.js)(\?v=[^']*)?'""", lambda m: f"{m.group(1)}?v={VERSION}'", texto)
        if nuevo != texto:
            open(p, "w", encoding="utf-8", newline="\n").write(nuevo)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    iconos()
    versionar_modulos()
    versionar_sw()
    for lengua in ("es", "en"):
        generar(lengua)
        manifiesto(lengua)
