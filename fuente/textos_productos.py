# -*- coding: utf-8 -*-
"""Los textos de las páginas de cada producto, en español y en inglés. Se leen desde productos.py.

Lo que ya está en textos.py (precios, idiomas, enlaces, jefes, aviones, juegos) se coge de allí: aquí
va solo lo que esas páginas tienen de más.
"""
from textos import DEB

# Dirección de cada página, sin la barra del principio
RUTAS = {
    "eb": {"es": "juegos/eaglebolt/", "en": "en/games/eaglebolt/"},
    "ma": {"es": "juegos/modo-avion/", "en": "en/games/airplane-mode/"},
    "cm": {"es": "apps/chatmule/", "en": "en/apps/chatmule/"},
}

ES = {
    "productos": "Juegos y apps", "ayuda": "Ayuda", "ficha": "Ficha técnica", "preguntas": "Preguntas frecuentes", "otros": "También de jmagesp",
    "bajar": "Descargar {}", "ampliar": "Ver la captura en grande: {}", "ver_mas": "Más preguntas, en la página de ayuda", "sistemas": "Sistemas", "internet": "Internet", "controles": "Controles",

    # Eaglebolt
    "eb_titulo": "Eaglebolt, matamarcianos en 3D para Android y Windows | jmagesp",
    "eb_descripcion": "Pilota 19 aviones por 17 mundos y derrota a sus 17 jefes. Matamarcianos en 3D gratis, sin anuncios y sin conexión, para Android y Windows.",
    "eb_pronto": "En iPhone y iPad, próximamente.",
    "eb_video_h": "Tráiler", "eb_video_p": "59 segundos, con música. Está grabado con la versión 3.4.0 del juego.",
    "eb_partida_h": "Así es una partida",
    "eb_pasos": [
        ("Diez oleadas", "Enemigos de aire, tierra y mar. La última es siempre la grande."),
        ("Un objetivo", "Cada fase pide algo más: derribar aviones, alcanzar una racha, no recibir daños o no usar bombas."),
        ("El jefe", "Cuando pierde la mitad de la vida se enfurece: vuela más rápido y ataca mucho más seguido."),
        ("Una mejora", "Eliges una de tres cartas y te dura toda la partida. Se acumulan, así que tu avión acaba siendo otro."),
    ],
    "eb_partida_p": "Los mundos salen en un orden distinto cada vez, y la partida sigue mientras aguantes. Aparte hay una campaña, con una misión por mundo, y un reto nuevo cada día.",
    "eb_mundos_h": "17 mundos y 17 jefes", "eb_mundos_p": "Cada mundo se juega a una hora del día y con su tiempo: lluvia, viento, niebla o tormenta. Al final espera su jefe, que se rompe pieza a pieza.",
    "eb_hangar_h": "19 aviones, cada uno con su arma", "eb_hangar_p": "Se compran en orden, con las monedas que ganas jugando, y cada uno se mejora tres veces.",
    "eb_dos_h": "Dos jugadores, sin internet", "eb_dos_p": "Los dos contra las mismas oleadas. Cuando caéis, gana quien tenga más puntos.",
    "eb_dos_l": [
        ("En el mismo aparato", "Con el teclado o con dos mandos en el ordenador, o cada uno en una mitad de la pantalla del móvil."),
        ("Por wifi", "Cada uno en su móvil o su ordenador. Vale la wifi de casa o la zona wifi de un móvil."),
    ],
    "eb_dos_alt": "Partida de dos jugadores sobre un desierto: arriba van los puntos de Ana y de Leo",
    "eb_f_sis": "Android 7 o posterior, y Windows 10 y 11",
    "eb_f_jug": "1 o 2, en el mismo aparato o por wifi sin internet",
    "eb_f_con": "Los dedos en el móvil. Teclado, ratón o mando en el ordenador",
    "eb_f_dif_t": "Dificultad", "eb_f_dif": "Fácil, normal y difícil",
    "eb_f_int": "Solo para comprar monedas y para la clasificación mundial",
    "eb_preguntas": [
        ("¿Hay que pagar algo?", "No. Los aviones, las mejoras y los vinilos se compran con las monedas que ganas jugando. Si quieres ir más rápido, hay paquetes de monedas de pago, y son opcionales."),
        ("¿Funciona sin internet?", "Sí. Solo se conecta para comprar monedas, para valorar el juego y para mandar tus puntos a la clasificación mundial, si te das de alta."),
        ("¿Dónde se guarda la partida?", "En el propio aparato. Cada uno tiene la suya, y si desinstalas el juego se pierde."),
        ("¿Qué datos recoge?", "Si no entras en la clasificación mundial, el juego no nos manda nada. Si te das de alta, manda tu nombre de piloto, tu país y, de cada partida, los puntos, la fase, el avión, la fecha y la versión del juego. Te puedes borrar cuando quieras. El detalle está en la página de privacidad."),
    ],
    "eb_ayuda": "Ayuda",

    # Modo Avión y Viajes
    "ma_titulo": "Modo Avión y Viajes, 134 juegos sin internet | jmagesp",
    "ma_descripcion": "Sudoku, cartas, ajedrez, parchís, mahjong y recreativos sin conexión, sin anuncios y sin cuentas. Con 24 juegos gratis, para Android y Windows.",
    "ma_pronto": "En iPhone y iPad, próximamente.",
    "ma_capturas_h": "Los juegos, por dentro", "ma_capturas_p": "Siete de los 134. Las mesas se pueden ver en 3D o planas, con el aspecto claro o el oscuro.",
    "ma_cat_h": "134 juegos en doce secciones", "ma_cat_p": "En cada sección hay dos juegos abiertos. De todos los demás puedes jugar una partida de prueba.",
    "ma_precio_h": "Gratis para probar, y una sola compra",
    "ma_gratis_t": "Gratis", "ma_gratis": ["24 juegos, dos de cada sección", "Una partida de prueba de cada uno de los otros 110", "Lo que juegas en la prueba también cuenta para tus récords"],
    "ma_todo_t": "Juego completo", "ma_todo": ["Los 134 juegos, para siempre", "Un solo pago, sin suscripción", "Vale en tus otros dispositivos con la misma cuenta de la tienda", "El precio aparece en la tienda"],
    "ma_red_h": "Hasta cuatro jugadores en la misma wifi",
    "ma_red_l": [
        ("Por turnos", "Todos en la misma mesa: parchís, ajedrez, mus, póker, dados, bolos o billar."),
        ("En competición", "La misma partida para todos y a la vez, con los puntos de cada uno a la vista."),
    ],
    "ma_red_movil_alt": "La misma partida en el móvil, con los puntos de los cuatro jugadores",
    "ma_solo_h": "Y para jugar en solitario",
    "ma_solo": [
        ("Tres retos cada día", "Un sudoku, un mahjong y un puzle de lápiz y papel nuevos, los mismos para todos."),
        ("Niveles con estrellas", "Cada nivel se abre al pasar el anterior y da hasta tres estrellas."),
        ("Partidas a medias", "Se guardan solas: al volver, sigues donde lo dejaste."),
        ("El copiloto", "Un avión de papel que te echa una mano cuando te atascas. Se puede apagar."),
    ],
    "ma_f_sis": "Android 7 o posterior, y Windows 10 y 11",
    "ma_f_int": "Solo para comprar y para la clasificación mundial",
    "ma_preguntas": [
        ("¿Funciona de verdad en modo avión?", "Sí. Los 134 juegos funcionan sin conexión, y lo que compras sigue abierto sin internet."),
        ("¿Qué hace falta para jugar juntos?", "Estar en la misma wifi, aunque no tenga internet, y tener la misma versión del juego. Cada uno juega en su móvil, su tableta o su ordenador."),
        ("He cambiado de móvil. ¿Pierdo la compra?", "No. Con la misma cuenta de la tienda, toca «Restaurar compra» y se vuelve a abrir todo."),
        ("¿Qué datos recoge?", "Los de la clasificación mundial: tu nombre, tu país y tus puntos. Viene encendida, el juego te lo dice al empezar y la quitas en los ajustes. No hay cuentas ni rastreo. El detalle está en la página de privacidad."),
    ],

    # ChatMule
    "cm_titulo": "ChatMule, mensajes privados sin dar el teléfono | jmagesp",
    "cm_descripcion": "Chats, grupos, videollamadas y archivos de cualquier tamaño, cifrados de extremo a extremo. Gratis, sin anuncios y sin cuenta, para Windows y Linux.",
    "cm_pronto": "En Android, iPhone y iPad, próximamente.",
    "cm_video_h": "ChatMule en un minuto", "cm_video_p": "Las personas, los mensajes y los archivos del vídeo y de las capturas son inventados.",
    "cm_usos_h": "Qué se puede hacer",
    "cm_vias_h": "Solo lo lee quien lo recibe", "cm_tu": "Tu equipo", "cm_su": "El suyo", "cm_serv": "Servidor", "cm_sin": "sin las claves",
    "cm_ve_h": "Qué sabe el servidor de ti",
    "cm_no_t": "No puede ver", "cm_no": [
        "Lo que escribes, tus archivos, cómo se llaman y tus videollamadas. Solo se lee lo que alguien adjunte a una denuncia.",
        "Con quién hablas. No lo guarda.",
        "Tu teléfono, tu correo, tu agenda o tu ubicación. ChatMule no los pide."],
    "cm_si_t": "Sí guarda", "cm_si": [
        "Tu nombre en ChatMule, un identificador sacado de tu número y la versión de la app.",
        "Las direcciones IP desde las que te conectas, con su país y su operador.",
        "La huella, el tamaño y la fecha de cada archivo que compartes. De la huella no se puede sacar el archivo.",
        "Cuántas llamadas y mensajes recibes al día.",
        "Los mensajes que te esperan, cifrados, hasta que los recoges."],
    "cm_ve_p": "En los ajustes de ChatMule puedes ver tus datos y borrarlos. Para qué sirve cada uno y cuánto tiempo se guarda está en la", "cm_ve_l": "página de privacidad",
    "cm_linux_h": "Instalarlo en Linux", "cm_linux": ["Descarga el paquete .deb.", "Abre la terminal en la carpeta donde se ha guardado.", "Escribe esta orden:"],
    "cm_linux_orden": "sudo apt install ./" + DEB,
    "cm_linux_p": "Necesita Ubuntu 24.04 o posterior, de 64 bits. En las videollamadas, la imagen de tu cámara todavía no se envía desde Linux.",
    "cm_f_sis": "Windows 10 y 11, y Linux (Ubuntu 24.04 o posterior, de 64 bits)", "cm_f_movil_t": "Móviles", "cm_f_movil": "Android, iPhone y iPad, próximamente",
    "cm_f_grupo_t": "Grupos", "cm_f_grupo": "Hasta 20 personas", "cm_f_arch_t": "Archivos", "cm_f_arch": "De cualquier tamaño",
    "cm_preguntas": [
        ("¿Qué hace falta para empezar?", "Solo la app. Te da un número propio: lo compartes con quien quieras y decides quién puede escribirte."),
        ("¿Dónde se guardan mis chats?", "En tu dispositivo, no en la nube. Puedes hacer copias de seguridad, que van cifradas con la contraseña que elijas."),
        ("¿Es anónimo?", "No del todo. El servidor guarda datos como tu nombre y tus direcciones IP. Tu dirección IP también la ven tus contactos, cuando os conectáis directamente, y la red pública Kad, que ChatMule usa para encontrarlos y que se puede quitar en los ajustes."),
        ("¿Funciona sin internet?", "Solo con alguien que esté en tu misma wifi. Para todo lo demás necesita conexión."),
    ],
}

EN = {
    "productos": "Games and apps", "ayuda": "Help", "ficha": "At a glance", "preguntas": "Frequently asked questions", "otros": "Also from jmagesp",
    "bajar": "Download {}", "ampliar": "See the full-size screenshot: {}", "ver_mas": "More questions on the help page", "sistemas": "Systems", "internet": "Internet", "controles": "Controls",

    # Eaglebolt
    "eb_titulo": "Eaglebolt, a 3D shoot ’em up for Android and Windows | jmagesp",
    "eb_descripcion": "Fly 19 planes across 17 worlds and take down their 17 bosses. A free 3D shoot ’em up with no ads that plays offline, for Android and Windows.",
    "eb_pronto": "Coming soon to iPhone and iPad.",
    "eb_video_h": "Trailer", "eb_video_p": "59 seconds, with music. Recorded with version 3.4.0 of the game.",
    "eb_partida_h": "How a run goes",
    "eb_pasos": [
        ("Ten waves", "Enemies in the air, on land and at sea. The last wave is always the big one."),
        ("One objective", "Each stage asks for something more: shoot down planes, reach a streak, take no damage or use no bombs."),
        ("The boss", "When it loses half its life it gets angry: it flies faster and attacks far more often."),
        ("One upgrade", "You pick one of three cards and it lasts for the whole run. They stack, so your plane ends up a different one."),
    ],
    "eb_partida_p": "The worlds come in a different order every time, and the run goes on for as long as you survive. There’s also a campaign, with one mission per world, and a new challenge every day.",
    "eb_mundos_h": "17 worlds and 17 bosses", "eb_mundos_p": "Each world has its own time of day and its own weather: rain, wind, fog or a thunderstorm. Its boss waits at the end, and falls apart piece by piece.",
    "eb_hangar_h": "19 planes, each with its own weapon", "eb_hangar_p": "You buy them in order, with the coins you earn playing, and each one can be upgraded three times.",
    "eb_dos_h": "Two players, no internet", "eb_dos_p": "Both of you against the same waves. When you’re both down, whoever has more points wins.",
    "eb_dos_l": [
        ("On the same device", "With the keyboard or two gamepads on a computer, or each player on one half of a phone screen."),
        ("Over Wi-Fi", "Each on their own phone or computer. Your home Wi-Fi or a phone’s hotspot will do."),
    ],
    "eb_dos_alt": "A two-player game over a desert, with each player’s score at the top",
    "eb_f_sis": "Android 7 or later, and Windows 10 and 11",
    "eb_f_jug": "1 or 2, on the same device or over Wi-Fi with no internet",
    "eb_f_con": "Your fingers on a phone. Keyboard, mouse or gamepad on a computer",
    "eb_f_dif_t": "Difficulty", "eb_f_dif": "Easy, normal and hard",
    "eb_f_int": "Only to buy coins and for the world leaderboard",
    "eb_preguntas": [
        ("Do I have to pay for anything?", "No. Planes, upgrades and liveries are bought with the coins you earn playing. If you want to go faster you can buy coin packs, and they’re optional."),
        ("Does it work with no internet?", "Yes. It only goes online to buy coins, to rate the game and to send your scores to the world leaderboard, if you join it."),
        ("Where is my progress saved?", "On the device itself. Each device has its own, and it’s lost if you uninstall the game."),
        ("What data does it collect?", "If you don’t join the world leaderboard, the game sends us nothing. If you do, it sends your pilot name, your country and, for each game, the score, the stage, the plane, the date and the version of the game. You can remove yourself whenever you like. The details are on the privacy page."),
    ],
    "eb_ayuda": "Help",

    # Airplane Mode & Travel
    "ma_titulo": "Airplane Mode & Travel, 134 offline games | jmagesp",
    "ma_descripcion": "Sudoku, cards, chess, ludo, mahjong and arcade games with no connection, no ads and no accounts. 24 games are free, for Android and Windows.",
    "ma_pronto": "Coming soon to iPhone and iPad.",
    "ma_capturas_h": "A look at the games", "ma_capturas_p": "Seven of the 134. Tables can be shown in 3D or flat, with a light or a dark theme.",
    "ma_cat_h": "134 games in twelve sections", "ma_cat_p": "Every section has two unlocked games. You can play one trial game of all the others.",
    "ma_precio_h": "Free to try, and a single purchase",
    "ma_gratis_t": "Free", "ma_gratis": ["24 games, two from every section", "One trial game of each of the other 110", "What you play in the trial also counts towards your records"],
    "ma_todo_t": "Full game", "ma_todo": ["All 134 games, forever", "One payment, no subscription", "Works on your other devices with the same store account", "The store shows the price"],
    "ma_red_h": "Up to four players on the same Wi-Fi",
    "ma_red_l": [
        ("Taking turns", "Everyone at the same table: ludo, chess, mus, poker, dice, bowling or billiards."),
        ("Competition", "The same game for everyone at the same time, with everyone’s points in view."),
    ],
    "ma_red_movil_alt": "The same game on a phone, with the four players’ scores",
    "ma_solo_h": "And for playing solo",
    "ma_solo": [
        ("Three challenges a day", "A new sudoku, mahjong and pen and paper puzzle, the same for everyone."),
        ("Levels with stars", "Each level opens when you pass the one before and gives up to three stars."),
        ("Games in progress", "They save themselves: when you come back, you carry on where you left off."),
        ("The co-pilot", "A paper plane that gives you a hand when you get stuck. You can turn it off."),
    ],
    "ma_f_sis": "Android 7 or later, and Windows 10 and 11",
    "ma_f_int": "Only for purchases and for the world leaderboard",
    "ma_preguntas": [
        ("Does it really work in airplane mode?", "Yes. All 134 games work with no connection, and what you buy stays unlocked offline."),
        ("What do we need to play together?", "To be on the same Wi-Fi, even one with no internet, and to have the same version of the game. Each person plays on their own phone, tablet or computer."),
        ("I have a new phone. Do I lose my purchase?", "No. With the same store account, tap “Restore purchase” and everything unlocks again."),
        ("What data does it collect?", "What the world leaderboard needs: your name, your country and your scores. It’s on from the start, the game tells you so and you can turn it off in the settings. There are no accounts and no tracking. The details are on the privacy page."),
    ],

    # ChatMule
    "cm_titulo": "ChatMule, private messages with no phone number | jmagesp",
    "cm_descripcion": "Chats, groups, video calls and files of any size, end-to-end encrypted. Free, with no ads and no account, for Windows and Linux.",
    "cm_pronto": "Coming soon to Android, iPhone and iPad.",
    "cm_video_h": "ChatMule in a minute", "cm_video_p": "The people, messages and files in the video and screenshots are made up.",
    "cm_usos_h": "What it can do",
    "cm_vias_h": "Only the recipient can read it", "cm_tu": "Your device", "cm_su": "Theirs", "cm_serv": "Server", "cm_sin": "without the keys",
    "cm_ve_h": "What the server knows about you",
    "cm_no_t": "It can’t see", "cm_no": [
        "What you write, your files, what they’re called and your video calls. Only what someone attaches to a report can be read.",
        "Who you talk to. It doesn’t store it.",
        "Your phone number, email, address book or location. ChatMule doesn’t ask for them."],
    "cm_si_t": "It does store", "cm_si": [
        "Your name in ChatMule, an identifier calculated from your number and the version of the app.",
        "The IP addresses you connect from, with their country and operator.",
        "The fingerprint, size and date of each file you share. A file can’t be recovered from its fingerprint.",
        "How many calls and messages you receive a day.",
        "The messages waiting for you, encrypted, until you collect them."],
    "cm_ve_p": "In ChatMule’s settings you can see your data and delete it. What each item is for and how long it’s kept is on the", "cm_ve_l": "privacy page",
    "cm_linux_h": "Installing it on Linux", "cm_linux": ["Download the .deb package.", "Open a terminal in the folder where it was saved.", "Type this command:"],
    "cm_linux_orden": "sudo apt install ./" + DEB,
    "cm_linux_p": "It needs 64-bit Ubuntu 24.04 or later. On video calls, Linux doesn’t send your camera picture yet.",
    "cm_f_sis": "Windows 10 and 11, and Linux (64-bit Ubuntu 24.04 or later)", "cm_f_movil_t": "Phones", "cm_f_movil": "Coming soon to Android, iPhone and iPad",
    "cm_f_grupo_t": "Groups", "cm_f_grupo": "Up to 20 people", "cm_f_arch_t": "Files", "cm_f_arch": "Any size",
    "cm_preguntas": [
        ("What do I need to get started?", "Just the app. It gives you a number of your own: you share it with whoever you like and decide who can write to you."),
        ("Where are my chats stored?", "On your device, not in the cloud. You can make backups, which are encrypted with the password you choose."),
        ("Is it anonymous?", "Not entirely. The server keeps data such as your name and your IP addresses. Your IP address can also be seen by your contacts, when you connect directly, and by the public Kad network, which ChatMule uses to find them and which you can turn off in the settings."),
        ("Does it work with no internet?", "Only with someone on the same Wi-Fi. For everything else it needs a connection."),
    ],
}
