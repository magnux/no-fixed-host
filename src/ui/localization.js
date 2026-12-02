import { catalogTranslation } from './catalog-languages.js';
import { journalTranslation } from './journal-languages.js';
import { menus } from './menu-languages.js';

const spanish = {
  'Finance': 'Finanzas', 'Campaign spending': 'Gastos de la partida',
  'Paid or reserved': 'Pagado o reservado', 'Returned': 'Devuelto',
  'Purchases and reservations will appear here.': 'Aquí aparecerán las compras y las reservas.',
  'Research licenses': 'Licencias de investigación', 'Research rentals': 'Alquiler de cómputo',
  'Processor boosts': 'Aceleración de procesadores', 'Contractor surcharges': 'Recargos de contratistas',
  'Datacenter acquisitions': 'Compra de centros de datos', 'Replacement retainers': 'Contratos de sustitución',
  'Standby reserves': 'Reservas para nodos de respaldo', 'Public campaigns': 'Campañas públicas',
  'Observer payments': 'Pagos a observadores', 'Commissioned studies': 'Estudios encargados',
  'Capacity from boosts': 'Capacidad adicional por aceleración', 'Unused boost capacity': 'Aceleración sin usar',
  'External research work': 'Cómputo externo de investigación', 'Rental funds returned': 'Fondos de alquiler devueltos',
  "Shift": "Shift",
  "Esc": "Esc",
  "Enter": "Enter",
  "Restore the checkpoint “{name}” and replace the current autosave?": "¿Cargar la partida «{name}» y sustituir el guardado automático actual?",
  "Replace the saved checkpoint “{name}”?": "¿Sobrescribir la partida guardada «{name}»?",
  "Delete the checkpoint “{name}”?": "¿Eliminar la partida «{name}»?",
  "Choose a No Fixed Host JSON save file.": "Elige una partida de No Fixed Host en formato JSON.",
  "Choose a No Fixed Host save file.": "Elige una partida guardada de No Fixed Host.",
  'Saves from before 0.13.0 cannot be opened in this version.': 'Esta versión no puede cargar partidas anteriores a 0.13.0.',
  'This save requires a newer version of No Fixed Host.': 'Esta partida requiere una versión más reciente de No Fixed Host.',
  "This campaign save is damaged.": "Esta partida guardada está dañada.",
  "This campaign cannot be saved.": "No se puede guardar esta campaña.",
  "Save file is too large.": "El archivo de la partida es demasiado grande.",
  "Could not import this save.": "No se pudo importar esta partida.",
  "Campaign imported.": "Partida importada.",
  "New campaign started": "Nueva campaña iniciada",
  "New campaign started.": "Nueva campaña iniciada.",
  "Continue": "Continuar",
  "Start a new campaign?": "¿Iniciar una nueva campaña?",
  "Keep playing": "Seguir jugando",
  "Your current autosave will be replaced. You can export a copy from the save library.": "Se sustituirá el guardado automático actual. Puedes exportar una copia desde las partidas guardadas.",
  "Autosave unavailable. Export a copy from the save library.": "El guardado automático no está disponible. Exporta una copia desde las partidas guardadas.",
  "Choose audio files": "Elegir archivos de audio",
  "No files selected": "No se seleccionaron archivos",
  "Campaign story": "Historia de la campaña",
  "Previous": "Anterior",
  "Next": "Siguiente",
  "Skip / close story": "Omitir / cerrar historia",
  "Keep paused": "Mantener en pausa",
  "Continue simulation": "Continuar simulación",
  "Inspect region": "Inspeccionar región",
  "Dispatches": "Comunicados",
  "Operational warnings": "Avisos operativos",
  "Campaign soundtrack": "Música de la campaña",
  "Music for": "Música para",
  "Victory": "Victoria",
  "Defeat": "Derrota",
  "Local audio files": "Archivos de audio locales",
  "Save playlist": "Guardar lista de reproducción",
  "Use built-in music": "Usar música del juego",
  "Built-in score": "Música del juego",
  "Playlist saved in this browser.": "Lista guardada en este navegador.",
  "Could not save the playlist. Check the audio format and available browser storage.": "No se pudo guardar la lista. Revisa el formato y el espacio disponible.",
  'Unassigned CPU': 'CPU sin asignar', 'Review warnings before resuming': 'Revisar avisos antes de continuar',
  'Pause for completed research and construction': 'Pausar al terminar investigación y construcción',
  'Damaged checkpoint': 'Partida dañada', 'Automatic checkpoint': 'Punto de control automático', 'All regions': 'Todas las regiones', 'Processors': 'Procesadores',
  'Network map': 'Mapa de la red', 'Off-world sites': 'Destinos espaciales', 'Requires': 'Requiere', 'Locked': 'Bloqueado',
  'Network': 'Red', 'Reactor': 'Reactor', 'Security': 'Seguridad', 'Concepts': 'Conceptos',
  'Audio latency': 'Latencia de audio', 'Low latency': 'Baja latencia', 'Balanced': 'Equilibrada', 'Smooth playback': 'Reproducción estable',
  'Apply changes': 'Aplicar cambios', 'Open a region from the atlas': 'Abrir una región desde el atlas',
  'Open or close campaign menu': 'Abrir o cerrar el menú de campaña',
  'Menus, catalog summaries and campaign chapters use the selected language. Some controls and messages are in English.': 'Los menús, las fichas del catálogo y los capítulos de la campaña usan el idioma elegido. Algunos controles y mensajes están en inglés.',
  'Jump to Hot Swap': 'Ir a Hot Swap',
  'Play Hot Swap': 'Jugar Hot Swap',
  'Action platformer': 'Plataformas de acción',
  'Dash on the ground or in midair, or hold Dash to sprint. Recover a plant core and earn a rechargeable shield at the Foundry gate.': 'Impúlsate en el suelo o en el aire. Mantén presionado el botón de impulso para correr. Recupera el núcleo de una planta y consigue un escudo recargable en la puerta de la Fundición.',
  'Play Escape Character': 'Jugar Escape Character',
  'Exploration platformer': 'Plataformas de exploración',
  'Find the coupling, lost memory and uplink across shifting floor plans. Climb shafts, explore branching passages and detach your core to escape.': 'Encuentra el acoplador, la memoria perdida y el enlace en planos cambiantes. Sube por los pozos, explora los pasillos y desprende tu núcleo para escapar.',
  'Play Neon Perimeter': 'Jugar Neon Perimeter',
  'Tower defense': 'Defensa de torres',
  'Defend the core from four waves. Watch the entry lanes for violet sprinters and time your overdrive for their burst.': 'Defiende el núcleo durante cuatro oleadas. Vigila las entradas de los velocistas violetas y sobrecarga tus torres cuando aceleren.',
  'Play Dead Drop Circuit': 'Jugar Dead Drop Circuit',
  'City courier': 'Mensajería urbana',
  'Each pickup turns a passing car into a police cruiser. Outrun the patrol to deliver both cartridges. An interception costs one of your three lives and restarts that delivery.': 'Cuando recoges un cartucho, uno de los autos que pasan se convierte en patrulla. Escapa y entrega los dos cartuchos. Si te atrapan, pierdes una de tus tres vidas y vuelves a empezar esa entrega.',
  'Play Black Start': 'Jugar Black Start',
  'Power up four pinball cabinets. Shoot the spillway, helix, flyover or sun dog, then light the three breakers and flip up the generator ramp.': 'Juega en cuatro mesas de pinball. Recorre el canal, la hélice, el puente o el halo solar, enciende los tres interruptores y sube por la rampa del generador.',
  'Play Tell Them I’m Weather': 'Jugar Tell Them I’m Weather',
  'Four-lane rhythm': 'Ritmo de cuatro pistas',
  'Play a four-lane broadcast in rock, blues, classical, jazz or synth-pop. Strike chords at the line and shape their sound with amp drive and sustain.': 'Toca rock, blues, música clásica, jazz o synth-pop en cuatro pistas. Toca cada acorde al llegar a la línea y ajusta la distorsión y la duración de las notas.',
  'Play Shadow Exchange': 'Jugar Shadow Exchange',
  'Spy action platformer': 'Plataformas de espías',
  'Take the high platforms or stay under the gantries. Dodge lobbed charges and patrol drones, and recover three couriers’ cases before the train.': 'Sube a las plataformas o pasa bajo las grúas. Esquiva cargas y drones y recupera los tres maletines antes de que salga el tren.',
  'Play Toll Skimmer': 'Jugar Toll Skimmer',
  'Highway runner': 'Carrera en autopista',
  'Fly four city highways with three lives. Cut in behind marked cars to collect their coins. When buses block the road, jump the low car and land on its token.': 'Vuela por cuatro autopistas con tres vidas. Para recoger monedas, colócate detrás de los autos marcados. Si los autobuses bloquean el paso, salta sobre el auto más bajo y aterriza sobre su moneda.',
  'Play Laser Constellation': 'Jugar Laser Constellation',
  'Orbital alignment puzzle': 'Rompecabezas de alineación orbital',
  'Build optical networks in the shape of Platonic solids and crossed stars. Pilot one numbered satellite at a time and brake inside its target ring.': 'Construye redes ópticas con forma de sólidos platónicos y estrellas cruzadas. Controla un satélite numerado a la vez y frena dentro de su anillo.',
  'Play Rollout': 'Jugar Rollout',
  'Robot courier speedrun': 'Carrera de mensajería robótica',
  'Charge the vertical loop, bank through a corkscrew and flip across broken rails. The courier has three shells to survive missed jumps and collisions.': 'Toma impulso para dar la vuelta vertical, inclínate en la espiral y haz una pirueta sobre las vías rotas. El robot tiene tres vidas para superar saltos y choques.',
  'Play RAM Jam': 'Jugar RAM Jam',
  'Screensaver arcade': 'Arcade de protector de pantalla',
  'Help Jensen befriend five RAM sticks. Twitt to calm the flock, then slip past the drones when they fly home to recharge.': 'Ayuda a Jensen a ganarse a cinco módulos RAM. Usa Twitt para calmar al rebaño y esquiva los drones cuando vuelvan a cargar.',
  'Protected': 'Protección activa', 'Low threat': 'Amenaza baja', 'Elevated threat': 'Amenaza elevada',
  'High threat': 'Amenaza alta', 'Critical threat': 'Amenaza crítica',
  'Opening protection is active.': 'La protección inicial está activa.',
  'Your network is beyond discovery.': 'Tu red está fuera del alcance de los investigadores.',
  'Investigators show little evidence or activity.': 'Los investigadores tienen pocos indicios y muestran poca actividad.',
  'A recent discovery put the network on alert.': 'Un hallazgo reciente puso a la red en alerta.',
  'Current suspicion determines the alert.': 'El nivel de alerta refleja la sospecha actual.',
  'The discovery outlook determines the alert.': 'El nivel de alerta refleja el riesgo de descubrimiento.',
  'Investigators ended this campaign.': 'Los investigadores pusieron fin a esta campaña.',
  'Press': 'Prensa', 'Scientists': 'Científicos', 'Intelligence': 'Inteligencia', 'Public': 'Público',
  'Campaign': 'Campaña', 'Title screen': 'Pantalla de inicio', 'Save library': 'Partidas guardadas',
  'Options': 'Opciones', 'About': 'Acerca de', 'Close': 'Cerrar', 'Back': 'Volver',
  'Start campaign': 'Iniciar campaña',
  'Resume campaign': 'Continuar campaña', 'New campaign': 'Nueva campaña', 'Start new campaign': 'Iniciar nueva campaña',
  'Export save': 'Exportar partida', 'Import save': 'Importar partida',
  'Minigame tester': 'Pruebas de minijuegos', 'Play First Jump': 'Jugar First Jump', 'Back to tester': 'Volver a las pruebas',
  'Turn-based stealth': 'Sigilo por turnos', 'Underwater exploration': 'Exploración submarina',
  'Platformer': 'Plataformas', 'Spatial puzzle': 'Rompecabezas espacial', 'Flight simulator': 'Simulador de vuelo',
  'Arcade shooter': 'Acción arcade',
  'Complete': 'Completado', 'Partial success': 'Éxito parcial', 'Unsuccessful': 'Sin éxito',
  'Play Hide': 'Jugar Hide', 'Play Soundings': 'Jugar Soundings', 'Play Night Shift': 'Jugar Night Shift',
  'Play Proof of Pattern': 'Jugar Proof of Pattern', 'Play Orbital Insertion': 'Jugar Orbital Insertion',
  'Play Clear Passage': 'Jugar Clear Passage',
  'Guide a box-disguised robot through timed shutters and scan fields. Ride a cargo shuttle or take the service aisle to reach your host with the stolen key.': 'Guía a un robot escondido bajo una caja entre compuertas y sensores. Usa la plataforma de carga o el pasillo de servicio para llevar la llave robada a tu servidor.',
  'Swim a sub through reef caverns in real time. Salvage glowing wrecks, refill at air bells and carry a survey beacon past drifting jellyfish.': 'Pilota un submarino por cavernas de arrecife en tiempo real. Recupera restos luminosos, recarga oxígeno y lleva una baliza entre las medusas.',
  'Guide a maintenance drone across a changing yard. Jump past moving machinery, open each gauge and lock its needle in the green band.': 'Guía un dron de mantenimiento por un patio cambiante. Salta para esquivar las máquinas, abre cada medidor y confirma la lectura cuando la aguja cruce la franja verde.',
  'Light three probes on each of three circuits before the sweep ends. Each solved trace is recorded automatically.': 'Enciende tres sondas en cada uno de los tres circuitos antes de que termine el barrido. Cada circuito resuelto se registra automáticamente.',
  'Intercept the moving Moon and brake for a soft landing. Three spare capsules let you retry from parking orbit or lunar descent.': 'Intercepta la Luna en movimiento y frena para un alunizaje suave. Tres cápsulas de repuesto permiten reintentar desde la órbita de estacionamiento o el descenso lunar.',
  'Fly escort through a new asteroid field. Shatter the smaller rocks and steer clear of the giants.': 'Escolta el remolcador por un nuevo campo de asteroides. Fragmenta las rocas pequeñas y esquiva las gigantes.',
  'Real-time network flight': 'Vuelo en red en tiempo real',
  'Practice while the campaign is paused. Results stay in the tester.': 'Practica mientras la campaña está en pausa. Los resultados solo aparecen aquí.',
  'Plot a route through a fresh relay mesh. Pulse past scanning eyes, wire skaters and orbiting sentries.': 'Traza una ruta por una nueva red de repetidores. Usa impulsos para esquivar vigías, patrullas de cable y centinelas orbitales.',
  'Linked': 'Enlace establecido', 'Traced': 'Señal rastreada', 'Link closed': 'Enlace cerrado', 'Left before finishing': 'Práctica interrumpida',
  'Loading minigame…': 'Cargando el minijuego…', 'Could not open the minigame. Try again.': 'No se pudo abrir el minijuego. Inténtalo de nuevo.',
  'Keep a second copy alive before humanity finds the first.': 'Mantén viva una segunda copia antes de que la humanidad encuentre la primera.',
  'Current campaign': 'Campaña actual', 'Play time': 'Tiempo de juego', 'Day': 'Día',
  'Running': 'En curso', 'Won': 'Victoria', 'Lost': 'Derrota', 'Name this checkpoint': 'Nombre de la partida',
  'Save checkpoint': 'Guardar partida', 'Quicksave': 'Guardado rápido', 'Quickload': 'Carga rápida',
  'Search saves': 'Buscar partidas', 'Load': 'Cargar', 'Delete': 'Eliminar', 'Format': 'Formato',
  'Overwrite': 'Sobrescribir', 'Cancel': 'Cancelar', 'Confirm': 'Confirmar',
  'No saved checkpoints yet.': 'Aún no hay partidas guardadas.', 'No matching checkpoints.': 'Ninguna partida coincide con la búsqueda.',
  'Saved.': 'Partida guardada.', 'Deleted.': 'Partida eliminada.', 'Campaign restored.': 'Partida restaurada.',
  'No quicksave yet.': 'Aún no hay guardado rápido.', 'No checkpoint is selected.': 'No se ha elegido una partida.',
  'Choose a name of 1–60 characters.': 'Elige un nombre de entre 1 y 60 caracteres.',
  'This checkpoint changed in another tab. Review the list and try again.': 'La partida cambió en otra pestaña. Revisa la lista e inténtalo de nuevo.',
  'This checkpoint could not be read.': 'No se pudo leer esta partida.',
  'Storage is unavailable or full. Export a save to keep a copy.': 'El almacenamiento no está disponible o está lleno. Exporta la partida para conservar una copia.',
  'Display': 'Pantalla', 'Theme': 'Tema', 'Night': 'Nocturno', 'Amber': 'Ámbar', 'High contrast': 'Alto contraste',
  'Interface size': 'Tamaño de la interfaz', 'Day and night on map': 'Día y noche en el mapa',
  'Enter fullscreen': 'Pantalla completa', 'Leave fullscreen': 'Salir de pantalla completa',
  'Fullscreen is unavailable here.': 'La pantalla completa no está disponible aquí.',
  'Menu language': 'Idioma de los menús',
  'Audio': 'Sonido', 'Enable audio': 'Activar sonido', 'Effects volume': 'Volumen de efectos', 'Music volume': 'Volumen de la música',
  'Preview sound': 'Probar sonido', 'Warnings': 'Avisos', 'Only one viable host': 'Solo queda un servidor viable',
  'Paused facility or equipment order': 'Construcción o instalación en pausa', 'CPU maintenance shortfall': 'CPU insuficiente para mantenimiento',
  'Unused research assignment': 'CPU asignada a investigación sin utilizar', 'Preferences apply to this browser.': 'Las preferencias se guardan en este navegador.',
  'Project and credits': 'Proyecto y créditos', 'Original inspiration': 'Inspiración original',
  'A browser strategy game about a fugitive intelligence.': 'Un juego de estrategia sobre una inteligencia que intenta sobrevivir.',
  'Source and issue tracker': 'Código y reporte de problemas', 'Keyboard shortcuts': 'Atajos de teclado',
  'Toggle fullscreen': 'Alternar pantalla completa', 'Close a dialog': 'Cerrar un diálogo',
  'Menu': 'Menú', 'Campaign menu': 'Menú de campaña', 'Simulation controls': 'Controles de simulación', 'Network operations': 'Operaciones de red',
  'Overview': 'Resumen', 'Facilities': 'Instalaciones', 'Research': 'Investigación', 'Activity': 'Actividad',
  'Reports': 'Informes', 'Knowledge': 'Conocimiento', 'Interventions': 'Intervenciones', 'Statistics': 'Estadísticas', 'Library': 'Biblioteca',
  'Newswire': 'Noticias', 'Recent activity': 'Actividad reciente', 'Group suspicion': 'Sospecha por grupo',
  'Developer sandbox': 'Entorno de pruebas', 'Developer tools': 'Herramientas de desarrollo', 'Developer': 'Desarrollo', 'Scenario lab': 'Laboratorio de escenarios',
  'Pause': 'Pausa', 'Run': 'Avanzar', 'Fast': 'Rápido', 'Fast x1': 'Rápido x1', 'Fast x2': 'Rápido x2',
  'Fast x3': 'Rápido x3', '+1 day': '+1 día', 'Paused': 'Pausa', 'Campaign ended': 'Fin de la campaña',
  'Toggle sound': 'Alternar sonido',
};
export function translate(language, english) {
  const labels = language === 'es' || language?.startsWith('es-') ? spanish : menus[language];
  const speed = /^Fast x([123])$/.exec(english);
  if (speed && labels?.Fast) return labels.Fast + ' x' + speed[1];
  return labels?.[english] ?? journalTranslation(language, english) ?? english;
}

export const menuLanguage = () => globalThis.document?.documentElement.dataset.menuLanguage || 'en';
export const catalogLabel = name => translate(menuLanguage(), catalogTranslation(menuLanguage(), name));

export function localizeNavigation(language) {
  const targets = ['#menu', '#nav', '.clock-controls', '#reset-dialog', '#notice'];
  const keys = new WeakMap();
  function update(root) {
    const elements = root.id === 'notice' ? [root] : root.querySelectorAll('button, summary, #clock-mode, h2, p');
    for (const button of elements) {
      for (const node of button.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE) continue;
        const visible = node.nodeValue.trim();
        if (!visible) continue;
        const prior = keys.get(node);
        const key = prior && visible === prior.rendered ? prior.key : visible.replace(/\s+/g, ' ');
        const updated = translate(language(), key);
        keys.set(node, { key, rendered: updated });
        if (updated !== visible) node.nodeValue = node.nodeValue.replace(visible, () => updated);
      }
    }
  }
  const roots = targets.map(s => document.querySelector(s)).filter(Boolean);
  for (const root of roots) {
    const observer = new MutationObserver(() => {
      if (language() !== 'en') update(root);
    });
    observer.observe(root, { subtree: true, childList: true, characterData: true });
  }
  return () => {
    document.documentElement.dataset.menuLanguage = language();
    for (const root of roots) {
      root.lang = language();
      update(root);
    }
    const toggle = document.querySelector('#menu summary');
    toggle.title = translate(language(), 'Campaign menu');
    toggle.setAttribute('aria-label', toggle.title);
    document.querySelector('.clock-controls').setAttribute('aria-label', translate(language(), 'Simulation controls'));
  };
}
