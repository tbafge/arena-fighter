    // ============================================================================
    // 00. LANGUAGE: English / Español (rioplatense, voseo)
    //   The game is written in English; Spanish is applied at DISPLAY time, so no game logic changes:
    //    - DOM: every text node and title / placeholder / aria-label is translated (MutationObserver catches
    //      everything the game writes later); the English original is kept on the node so EN comes back.
    //    - Canvas: fillText / strokeText / measureText translate the string (callouts, labels, signs).
    //   Lookup (tr): numbers become {} (so "+123" matches "+{}"), exact match, then case-insensitive match
    //   (an ALL-CAPS source gets an all-caps translation), then emoji / punctuation affixes are stripped and
    //   "!" gets its "¡", then " · " / " — " / " • " separated parts are translated one by one, then patterns
    //   with names inside. Anything unknown stays as it is (player names, numbers).
    //   Toggle: title top bar (EN / ES), saved in localStorage 'afge_lang'.
    // ============================================================================
    let gameLang = 'en';
    try { if (localStorage.getItem('afge_lang') === 'es') gameLang = 'es'; } catch (e) { /* storage blocked */ }

    const ES = {
      // ---------- menus / title ----------
      'The Best': 'El Mejor Juego de', 'ARENA FIGHTER': 'PELEA EN ARENA', 'GAME': 'DE LA', 'EVER': 'HISTORIA',
      'The Best Arena Fighter Game Ever': 'El Mejor Juego de Pelea en Arena de la Historia',
      'The Best Arena Fighter Game Ever — Isometric Donghua Action PvP': 'El Mejor Juego de Pelea en Arena de la Historia — Acción Donghua Isométrica JcJ',
      'Press any key': 'Presioná cualquier tecla', 'Click to start': 'Hacé clic para empezar',
      'Battle': 'Batalla', '1v1 or 2v2 against random or custom bots': '1v1 o 2v2 contra bots aleatorios o personalizados',
      'Shapes Land': 'Tierra de Formas', 'PvE · farm coins': 'JcE · juntá monedas', 'Solo PvE · farm coins': 'JcE en solitario · juntá monedas',
      'Training': 'Entrenamiento', 'Dummy · Combo Trials': 'Muñeco · Desafíos de Combo', 'Shop': 'Tienda', 'Spend your coins': 'Gastá tus monedas',
      'Gacha': 'Gacha', '{} 🪙 per draw': '{} 🪙 por tirada', 'Customize': 'Personalizar', 'Design your fighter': 'Diseñá tu luchador',
      '← Back': '← Volver', 'Back': 'Volver',
      '🔊 SFX: ON': '🔊 SONIDO: SÍ', '🔇 SFX: OFF': '🔇 SONIDO: NO', '🖥 AUTO': '🖥 AUTO', '🖥 HIGH': '🖥 ALTA', '🖥 MEDIUM': '🖥 MEDIA', '🖥 LOW': '🖥 BAJA',
      'Coins (earned in Shapes Land; the shop is coming)': 'Monedas (ganalas en batallas y en Tierra de Formas)',
      'Graphics quality (also the G key)': 'Calidad gráfica (también con la tecla G)',
      'New version available': 'Hay una versión nueva', 'The game was updated. Reload the page to get the new version (your progress is saved).': 'El juego se actualizó. Recargá la página para tener la versión nueva (tu progreso está guardado).',
      '↻ Reload': '↻ Recargar', 'You have v{}.{} · new: v{}.{}': 'Tenés la v{}.{} · nueva: v{}.{}', 'Desktop only': 'Solo para computadora', 'Window too small': 'Ventana demasiado chica',
      "This game is played with a keyboard and mouse, so phones and tablets aren't supported. Open this link on a computer to play.": 'Este juego se juega con teclado y mouse, así que no funciona en celulares ni tablets. Abrí este link en una computadora para jugar.',
      'This game is made for desktop screens. Make the browser window bigger (at least {} × {}, landscape) to play.': 'Este juego está hecho para pantallas de computadora. Agrandá la ventana del navegador (al menos {} × {}, horizontal) para jugar.',
      'PlayStation / Xbox browser support may come later.': 'Puede que más adelante funcione en el navegador de PlayStation / Xbox.',

      // ---------- match setup ----------
      'BATTLE': 'BATALLA', 'TRAINING': 'ENTRENAMIENTO', 'Fight vs AI · Best of 3': 'Peleá contra la IA · Al mejor de 3',
      '2v2 · Best of 3': '2v2 · Al mejor de 3', '1v1 · Best of 3': '1v1 · Al mejor de 3', 'Infinite-HP dummy, no timer': 'Muñeco con vida infinita, sin tiempo',
      '⚔️ BEGIN 2v2': '⚔️ EMPEZAR 2v2', '⚔️ BEGIN DUEL': '⚔️ EMPEZAR DUELO', '🎯 START TRAINING': '🎯 EMPEZAR ENTRENAMIENTO',
      'Rival 1 · Bot': 'Rival 1 · Bot', 'Rival 2 · Bot': 'Rival 2 · Bot', 'Opponent · Bot': 'Oponente · Bot', 'Opponent · AI Bot': 'Oponente · Bot IA',
      'Training Dummy · Your Bot': 'Muñeco de práctica · Tu bot', 'Your Ally · Bot': 'Tu aliado · Bot', 'You': 'Vos',
      'ARENA': 'ARENA', 'Random stage & time · or pick one': 'Escenario y hora aleatorios · o elegí uno', 'Pick a stage and its time of day': 'Elegí un escenario y su hora del día',
      '🎲 Random': '🎲 Aleatorio', 'Any stage, day or night': 'Cualquier escenario, de día o de noche',
      '🏯 Celestial Shrine': '🏯 Santuario Celestial', 'Floating stone courtyard, torii pillars': 'Patio de piedra flotante, pilares torii',
      '🌿 Spirit Grove': '🌿 Arboleda Espiritual', 'Forest island, river and runestones': 'Isla boscosa, río y piedras rúnicas',
      '🌅 Sunset Tide Cove': '🌅 Cala del Atardecer', 'Sandbar island, palms and tiki torches': 'Isla de arena, palmeras y antorchas tiki',
      '🏙️ Neon Crossing': '🏙️ Cruce de Neón', 'City street, crates and barriers for cover': 'Calle de ciudad, cajas y barreras para cubrirte',
      '☀️ Day': '☀️ Día', '🌙 Night': '🌙 Noche', 'BOT DIFFICULTY': 'DIFICULTAD DE LOS BOTS', 'Novice': 'Novato', 'Adept': 'Hábil', 'Master': 'Maestro',
      'NOVICE': 'NOVATO', 'ADEPT': 'HÁBIL', 'MASTER': 'MAESTRO',
      'Slow to react and rarely blocks. Good for learning combos.': 'Reacciona lento y casi nunca bloquea. Ideal para aprender combos.',
      'Reacts sometimes and parries now and then.': 'Reacciona a veces y desvía de vez en cuando.', 'Reacts sometimes, parries now and then.': 'Reacciona a veces, desvía de vez en cuando.',
      'Aggressive: chases every launch and parries often.': 'Agresivo: persigue cada lanzamiento y desvía seguido.',
      '✎ Edit': '✎ Editar', '✎ Customize': '✎ Personalizar', '🎲 Make random': '🎲 Hacer aleatorio', 'Random bot': 'Bot aleatorio',
      'Generated when the match starts': 'Se genera cuando empieza la partida', '? ? ?': '? ? ?',
      '🎲 New Random Match': '🎲 Nueva partida aleatoria', '⚙ Match Setup': '⚙ Configurar partida',
      'Celestial Verdict': 'Veredicto Celestial', 'CELESTIAL VERDICT': 'VEREDICTO CELESTIAL', '⚔️ Rematch': '⚔️ Revancha', '⌂ Main Menu': '⌂ Menú principal',
      'Supreme Sovereign of the Floating Octagonal Shrine': 'Soberano Supremo del Santuario Octogonal Flotante',
      'YOUR TEAM': 'TU EQUIPO', 'THE RIVALS': 'LOS RIVALES', 'RIVALS': 'RIVALES', 'DUMMY': 'MUÑECO', 'ALLY': 'ALIADO', 'RIVAL': 'RIVAL', 'FIGHTER': 'LUCHADOR', 'YOU': 'VOS',
      'OPPONENT': 'OPONENTE', 'SHAPES': 'FORMAS',
      'victory': 'victoria', 'good fight': 'buena pelea', 'wallet {}': 'billetera {}',
      // match stats
      'Total': 'Total', 'Round {}': 'Ronda {}', '{} rounds': '{} rondas', 'Your team': 'Tu equipo', 'Rivals': 'Rivales', 'Rival': 'Rival',
      'Damage dealt': 'Daño hecho', 'Damage taken': 'Daño recibido', 'Healing done': 'Curación hecha', 'Best combo': 'Mejor combo', 'Ultimates used': 'Definitivas usadas',
      '{} hits': '{} golpes', '2v2 Champions': 'Campeones 2v2',

      // ---------- HUD ----------
      'ROUND {}': 'RONDA {}', 'ROUND {} — FIGHT!': 'RONDA {} — ¡A PELEAR!', 'FIGHT!': '¡A PELEAR!', 'PRACTICE YOUR COMBOS!': '¡PRACTICÁ TUS COMBOS!',
      'ROUND {} COMPLETE': 'RONDA {} TERMINADA', 'HIT CHAIN!': '¡CADENA DE GOLPES!', 'DMG': 'DAÑO', '✕ Quit Match': '✕ Salir de la partida',
      '∞ HP (DMG: {})': '∞ PV (DAÑO: {})', 'PRAYING [Q]: {}s': 'REZANDO [Q]: {}s', 'SKILL [Q]: READY': 'HABILIDAD [Q]: LISTA', 'SKILL [Q]: {}s': 'HABILIDAD [Q]: {}s',
      'DUMMY: AUTO-RESET ({}s)': 'MUÑECO: SE REINICIA ({}s)', 'SKILL: READY': 'HABILIDAD: LISTA', 'SKILL: {}s': 'HABILIDAD: {}s',
      'BREAK [X]: READY': 'ROMPER [X]: LISTO', 'BREAK [X]: {}s': 'ROMPER [X]: {}s', 'HP: INFINITE': 'PV: INFINITA', 'BREAK: READY': 'ROMPER: LISTO', 'BREAK: {}s': 'ROMPER: {}s',
      'ULT [R]: {}%': 'DEFINITIVA [R]: {}%', 'ULT: {}%': 'DEFINITIVA: {}%', 'ULT [R]: READY': 'DEFINITIVA [R]: LISTA', 'ULT: READY': 'DEFINITIVA: LISTA',
      'RECAST [R]: {}s': 'RELANZAR [R]: {}s', 'RECAST: {}s': 'RELANZAR: {}s', 'ASCENDED: {}s': 'ASCENDIDO: {}s', 'ULTIMATE!': '¡DEFINITIVA!',
      'TRAINING · DUMMY RESETS AFTER {}s': 'ENTRENAMIENTO · EL MUÑECO SE REINICIA A LOS {}s', 'Novice bots': 'Bots novatos', 'Adept bots': 'Bots hábiles', 'Master bots': 'Bots maestros',
      'First to {}': 'Gana el primero a {}', 'FIRST TO {}': 'GANA EL PRIMERO A {}', 'Solo': 'Solo',
      'NIGHT': 'NOCHE', 'DAY': 'DÍA', 'SUNSET': 'ATARDECER', 'Sunset': 'Atardecer', 'Night': 'Noche', 'Day': 'Día',
      'Ultimate meter: fills over time and when you land / take hits': 'Medidor de definitiva: se llena con el tiempo y al pegar / recibir golpes',
      '{} FPS · game {}/s': '{} FPS · juego {}/s', 'CPU work {} ms · frame {} ms (browser/GPU {} ms)': 'CPU {} ms · cuadro {} ms (navegador/GPU {} ms)', 'Graphics: {} · [G] change': 'Gráficos: {} · [G] cambiar',
      'HIGH': 'ALTA', 'MEDIUM': 'MEDIA', 'LOW': 'BAJA', 'HIGH (auto)': 'ALTA (auto)', 'MEDIUM (auto)': 'MEDIA (auto)', 'LOW (auto)': 'BAJA (auto)',
      // arena titles
      'HEAVENLY SHRINE DUEL': 'DUELO EN EL SANTUARIO CELESTIAL', 'SUNLIT SHRINE DUEL': 'DUELO EN EL SANTUARIO SOLEADO',
      'VERDANT SPIRIT GROVE DUEL': 'DUELO EN LA ARBOLEDA ESPIRITUAL', 'MOONLIT SPIRIT GROVE DUEL': 'DUELO EN LA ARBOLEDA BAJO LA LUNA',
      'SUNSET TIDE COVE DUEL': 'DUELO EN LA CALA DEL ATARDECER', 'MOONLIT TIDE COVE DUEL': 'DUELO EN LA CALA BAJO LA LUNA',
      'HIGH-NOON CROSSING DUEL': 'DUELO EN EL CRUCE DEL MEDIODÍA', 'NEON CROSSING DUEL': 'DUELO EN EL CRUCE DE NEÓN',
      'HEAVENLY SHRINE': 'SANTUARIO CELESTIAL', 'SUNLIT SHRINE': 'SANTUARIO SOLEADO', 'VERDANT SPIRIT GROVE': 'ARBOLEDA ESPIRITUAL',
      'MOONLIT SPIRIT GROVE': 'ARBOLEDA BAJO LA LUNA', 'SUNSET TIDE COVE': 'CALA DEL ATARDECER', 'MOONLIT TIDE COVE': 'CALA BAJO LA LUNA',
      'HIGH-NOON CROSSING': 'CRUCE DEL MEDIODÍA', 'NEON CROSSING': 'CRUCE DE NEÓN', 'SHAPES LAND': 'TIERRA DE FORMAS', 'CELESTIAL SHRINE': 'SANTUARIO CELESTIAL',

      // ---------- Customize (Forge) ----------
      'Fighter Forge': 'Forja de Luchadores', '⚔️ You (Azure)': '⚔️ Vos (Azul)', '🤝 Your Ally (2v2)': '🤝 Tu aliado (2v2)', '🔥 Rival 1 (2v2)': '🔥 Rival 1 (2v2)',
      '🔥 Rival 2 (2v2)': '🔥 Rival 2 (2v2)', '🔥 Your Bot (Crimson)': '🔥 Tu bot (Carmesí)',
      '⚔️ Build': '⚔️ Base', '👘 Style': '👘 Estilo', '🎨 Colors': '🎨 Colores', '✨ Effects': '✨ Efectos',
      'Name': 'Nombre', 'Body': 'Cuerpo', '♂ Male': '♂ Masculino', '♀ Female': '♀ Femenino', 'Class': 'Clase', 'Weapon Style': 'Estilo de arma', 'Soul Perk': 'Ventaja de alma',
      'Outfit': 'Atuendo', 'Hairstyle': 'Peinado', 'Part': 'Parte', 'Skin': 'Piel', 'Eyes': 'Ojos', 'Hair': 'Pelo', 'Top / Coat': 'Torso / Abrigo', 'Inner Shirt': 'Camisa interior',
      'Pants / Skirt': 'Pantalón / Pollera', 'Legwear': 'Medias', 'Shoes': 'Calzado', 'Trim': 'Ribete', 'Glow': 'Brillo', 'Custom': 'Personalizado',
      '🎲 Randomize': '🎲 Aleatorio', '✓ DONE': '✓ LISTO', '✓ DONE — BACK TO SETUP': '✓ LISTO — VOLVER A LA CONFIGURACIÓN',
      '🔍 CLOSE-UP ZOOM: ON': '🔍 PRIMER PLANO: SÍ', '🔍 CLOSE-UP ZOOM: OFF': '🔍 PRIMER PLANO: NO',
      'IDLE': 'QUIETO', 'STRIDE': 'PASO', 'ATTACK': 'ATAQUE', 'PARRY': 'DESVÍO', 'HURT': 'HERIDO', 'ULTIMATE': 'DEFINITIVA',
      'REACH': 'ALCANCE', 'SPEED': 'VELOCIDAD', 'POWER': 'PODER', 'Reach': 'Alcance', 'Speed': 'Velocidad', 'Power': 'Poder',
      '▸ CONTROLS': '▸ CONTROLES', '▾ CONTROLS': '▾ CONTROLES', 'CONTROLS': 'CONTROLES', 'Controls': 'Controles', 'Default': 'Por defecto', 'Ultimate': 'Definitiva', 'Special': 'Especial',
      'Custom Skin colour': 'Color de piel personalizado', 'Custom Eyes colour': 'Color de ojos personalizado', 'Custom Hair colour': 'Color de pelo personalizado',
      'Custom Top / Coat colour': 'Color de torso personalizado', 'Custom Inner Shirt colour': 'Color de camisa interior personalizado', 'Custom Pants / Skirt colour': 'Color de pantalón personalizado',
      'Custom Legwear colour': 'Color de medias personalizado', 'Custom Shoes colour': 'Color de calzado personalizado', 'Custom Trim colour': 'Color de ribete personalizado', 'Custom Glow colour': 'Color de brillo personalizado',
      'Move': 'Moverse', 'Aim': 'Apuntar', 'Basic combo': 'Combo básico', 'Launch / guard': 'Lanzar / guardia', 'Chase': 'Perseguir', 'Dash': 'Impulso', 'Dodge': 'Esquivar',
      'Skill': 'Habilidad', 'Throw': 'Agarre', 'Combo Break': 'Rompecombos', 'Jump': 'Saltar', 'Guard': 'Guardia', 'Launch': 'Lanzamiento', 'Dunk': 'Clavada', 'Attack': 'Atacar',
      // classes
      'Kensei Ronin': 'Ronin Kensei', 'Onmyo Mystic': 'Místico Onmyo', 'Titan Berserker': 'Berserker Titán', 'Celestial Miko': 'Miko Celestial', 'Astral Archmage': 'Archimago Astral',
      'Divine Cleric': 'Clérigo Divino', 'Serpent Lasher': 'Azotador Serpentino', 'Spirit Gunslinger': 'Pistolero Espiritual', 'Soul Reaper': 'Segador de Almas', 'Tessen Dancer': 'Danzante Tessen',
      'Katana Blade': 'Hoja Katana', 'Floating Spirit Orb': 'Orbe Espiritual Flotante', 'Zanbato Greatsword': 'Gran Espada Zanbato', 'Colossal War-Hammer': 'Martillo de Guerra Colosal',
      'War-Hammer': 'Martillo de Guerra', 'Astral Staff': 'Báculo Astral', 'Sacred Wand': 'Varita Sagrada', 'Segmented Thorn Whip': 'Látigo de Espinas Segmentado', 'Rune Pistol': 'Pistola Rúnica',
      'Soul Scythe': 'Guadaña de Almas', 'War Fan': 'Abanico de Guerra', 'Kensei': 'Kensei', 'Miko': 'Miko',
      'Fast duelist': 'Duelista veloz', 'Ranged controller': 'Controlador a distancia', 'Heavy bruiser': 'Peleador pesado', 'Heavy hitter': 'Pegador pesado',
      'Long-range caster': 'Hechicero de largo alcance', 'Healer / support': 'Sanador / apoyo', 'Mid-range grappler': 'Agarrador de media distancia', 'Ranged shooter': 'Tirador a distancia',
      'Mobile assassin': 'Asesino móvil', 'Mid-range dancer': 'Danzante de media distancia',
      // Q skills
      'Flash Step': 'Paso Relámpago', 'Dash through with a slash, then Chase': 'Atravesá con un tajo y después perseguí', 'Stun Orb': 'Orbe Aturdidor', 'Homing orb that stuns {}s': 'Orbe teledirigido que aturde {}s',
      'Iron Will': 'Voluntad de Hierro', '{}% HP shield for {}s': 'Escudo de {}% de vida por {}s', 'Lift Slam': 'Golpe Elevador', 'Point-blank slam that lifts into a Chase': 'Golpe a quemarropa que eleva para una persecución',
      'Blink': 'Parpadeo', 'Teleport to your cursor': 'Teletransportate a tu cursor', 'Prayer Circle': 'Círculo de Oración',
      'Hold: heal you + allies nearby {}% / {}s (CD {}-{}s by hold time)': 'Mantené: te cura a vos y aliados cercanos {}% / {}s (enfriamiento {}-{}s según cuánto mantengas)',
      'Serpent Pull': 'Tirón de Serpiente', 'Long whip pull with aim assist': 'Tirón de látigo largo con ayuda de apuntado', 'Repulsor': 'Repulsor', 'Blast the enemy far away': 'Mandá al enemigo bien lejos',
      "Reaper's Step": 'Paso del Segador', 'Teleport behind the enemy, strike + Chase': 'Teletransportate detrás del enemigo, golpeá y perseguí',
      'Whirlwind': 'Torbellino', 'Spinning fan circle that knocks enemies back': 'Círculo giratorio de abanico que empuja a los enemigos',
      // ultimates
      'Phantom Crossing': 'Cruce Fantasma', 'Immune dash; on hit: stun, dash back through them, launch + Chase': 'Impulso inmune; si pega: aturde, vuelve atravesándolo, lo lanza y perseguís',
      'Spirit Vortex': 'Vórtice Espiritual', 'Spin out a wave that stuns {}s; recast once within {}s': 'Lanza una onda giratoria que aturde {}s; se puede relanzar una vez en {}s',
      "Titan's Rebirth": 'Renacer del Titán', 'Heal {}% HP, then +{}% over {}s; {}% HP shield for {}s': 'Cura {}% de vida, después +{}% en {}s; escudo de {}% de vida por {}s',
      'Triple Quake': 'Triple Terremoto', '{} slams, unstaggerable; the last one lifts + Chase': '{} golpes, sin poder ser interrumpido; el último eleva y perseguís',
      'Astral Ascension': 'Ascensión Astral', 'Knocks nearby enemies away, then {}s: +{}% speed, +{}% damage, auto-aimed LMB with double range; LMB {} staggers too': 'Aleja a los enemigos cercanos, después {}s: +{}% de velocidad, +{}% de daño, clic izquierdo con apuntado automático y doble alcance; el clic izquierdo {} también tambalea',
      'Cataclysm Round': 'Bala Cataclismo', 'Huge explosive shot: heavy damage + big knockback': 'Disparo explosivo enorme: mucho daño y gran empuje',
      "Serpent's Embrace": 'Abrazo de la Serpiente', 'Homing pull, then LMB for a whip flurry (no Combo Break)': 'Tirón teledirigido, después clic izquierdo para una ráfaga de latigazos (sin rompecombos)',
      'Divine Judgment': 'Juicio Divino', 'Knockback wave + an {}s sanctuary healing you and allies {}%/s; revives a fallen ally in range ({}% HP)': 'Onda de empuje + un santuario de {}s que te cura a vos y aliados {}%/s; revive a un aliado caído en rango ({}% de vida)',
      'Gale Scar': 'Cicatriz de Vendaval', 'Long fan throw: damage + knockback, leaves a {}s trail; recast within {}s for a {}% echo': 'Lanzamiento largo de abanico: daño y empuje, deja un rastro de {}s; relanzalo en {}s para un eco del {}%',
      'Harvest Moon': 'Luna de Cosecha', '{}s: LMB x{} -> RMB fires auto-aimed scythe waves; launches float the enemy (up to {} times)': '{}s: clic izq. x{} -> clic der. dispara ondas de guadaña con apuntado automático; los lanzamientos hacen flotar al enemigo (hasta {} veces)',
      // perks
      'Vanguard Soul': 'Alma de Vanguardia', '+{} Max HP': '+{} de vida máx.', 'Asura Fury': 'Furia Asura', '+{}% Attack DMG': '+{}% de daño de ataque', 'Gale Step': 'Paso de Vendaval', '+{}% Move & Chase': '+{}% de movimiento y persecución',
      // outfits (male)
      'Urban Techwear': 'Ropa Técnica Urbana', 'Cropped Bomber & Cargo Joggers': 'Campera bomber corta y jogger cargo', 'Shirtless Brawler': 'Peleador sin Remera',
      'Bare Sculpted Chest & Black Pants': 'Pecho esculpido al descubierto y pantalón negro', 'Academy Unbuttoned': 'Academia Desabrochado', 'Open Blazer, Knit Vest & Tie': 'Saco abierto, chaleco tejido y corbata',
      'Immortal Hanfu Robe': 'Túnica Hanfu Inmortal', 'Cross-Collar Robe, Wide Sleeves & Jade Pendant': 'Túnica cruzada, mangas anchas y colgante de jade', 'Shinobi Shozoku': 'Shozoku Shinobi',
      'Wrap Jacket, Chain Mail, Shin Wraps & Mask': 'Chaqueta cruzada, cota de malla, vendas en las canillas y máscara', 'Sovereign Silk Haori': 'Haori de Seda Soberano',
      'Open-Chest Kimono & Hakama': 'Kimono abierto y hakama', 'Executive Tailored Suit': 'Traje Ejecutivo a Medida', 'Dress Shirt, Rolled Sleeves, Tie & Watch': 'Camisa, mangas arremangadas, corbata y reloj',
      'Asura Monk Garb': 'Hábito de Monje Asura', 'One-Shoulder Kasaya & Giant Beads': 'Kasaya de un hombro y cuentas gigantes', 'Lamellar War General': 'General de Guerra Lamelar',
      'Scale Armor, Mirror Plate, Lion Belt & Tassets': 'Armadura de escamas, placa espejo, cinturón de león y escarcelas', 'Jianghu Wanderer': 'Errante del Jianghu',
      'Travel Jacket, Long Scarf, Rope Belt & Wine Gourd': 'Chaqueta de viaje, bufanda larga, cinturón de soga y calabaza de vino', 'Imperial Officer Greatcoat': 'Sobretodo de Oficial Imperial',
      'Long Coat, Aiguillette, Epaulettes & Riding Boots': 'Abrigo largo, cordón, charreteras y botas de montar', 'Kung-Fu Tang Vest': 'Chaleco Tang de Kung-Fu',
      'Frog-Button Vest, Silk Sash & Wrist Guards': 'Chaleco con alamares, faja de seda y muñequeras',
      // outfits (female)
      'Street Crop Jacket': 'Campera Corta Urbana', 'Bustier, Bolero & Belted Shorts': 'Bustier, bolero y short con cinturón', 'Academy Uniform': 'Uniforme de Academia',
      'Blazer, Ribbon Tie & Pleated Skirt': 'Saco, moño de cinta y pollera tableada', 'Modern Club Qipao': 'Qipao Moderno de Club', 'High-Slit Cheongsam & Gold Trim': 'Cheongsam con tajo alto y ribete dorado',
      'Astral Valkyrie': 'Valquiria Astral', 'Winged Cuirass & Armored Tassets': 'Coraza alada y escarcelas blindadas', 'Kunoichi Battle Suit': 'Traje de Combate Kunoichi',
      'Mesh Cutout Leotard & Thigh Boots': 'Leotardo de red con aberturas y botas altas', 'Shrine Maiden Haori': 'Haori de Doncella del Santuario', 'Cropped Miko Kosode & Hakama': 'Kosode miko corto y hakama',
      'Classic Maid': 'Mucama Clásica', 'Black Dress, Frilled Apron & Ribbon Bow': 'Vestido negro, delantal con volados y moño de cinta', 'Gothic Rose Corset': 'Corsé de Rosa Gótica',
      'Lace-Up Corset & Bustle Skirt': 'Corsé con cordones y pollera con polisón', 'Phoenix Battle Armor': 'Armadura de Batalla Fénix',
      'Scale Mail, Phoenix Crest, Feather Pauldrons & Tabard': 'Malla de escamas, cresta de fénix, hombreras de plumas y tabardo', 'Celestial Ruqun': 'Ruqun Celestial',
      'Cross-Collar Top, Flowing Skirt, Ribbons & Jade': 'Top cruzado, pollera vaporosa, cintas y jade', 'Officer Greatcoat': 'Sobretodo de Oficial',
      'Fitted Coat, Aiguillette, Gloves & Tall Boots': 'Abrigo entallado, cordón, guantes y botas altas', 'Kung-Fu Tang Top': 'Top Tang de Kung-Fu',
      'Mandarin Collar, Frog Buttons, Sash & Loose Pants': 'Cuello mao, alamares, faja y pantalón suelto',
      // gacha outfits
      "Seraph's Grace": 'Gracia Seráfica', 'Halo, Feathered Wings, Gold Filigree Halter & Chiffon Skirt': 'Aureola, alas de plumas, top halter con filigrana dorada y pollera de gasa',
      'Storm Fist': 'Puño de la Tormenta', 'Long Scarf, Bandage Wraps, Fingerless Gloves & Wide Trousers': 'Bufanda larga, vendas, guantes sin dedos y pantalón ancho',
      // hairstyles
      'Shaggy Wolf-Cut': 'Corte Lobo Desmechado', 'High Warrior Tail': 'Cola de Guerrero Alta', 'Wuxia Half-Up Crown': 'Semirrecogido Wuxia', 'Layered Curtain Fade': 'Cortina en Capas con Degradé',
      'Long Sovereign Mane': 'Melena Larga Soberana', 'Samurai Topknot Bun': 'Rodete Samurái', 'Two-Block Undercut': 'Rapado de Dos Bloques', 'Tousled Street Flow': 'Despeinado Urbano',
      'Slicked Protagonist Flow': 'Peinado de Protagonista Engominado', 'Modern Mullet Wolf-Fade': 'Mullet Moderno con Degradé Lobo',
      'Layered Hime Cut': 'Corte Hime en Capas', 'High Ribbon Ponytail': 'Colita Alta con Cinta', 'Curled Drill Twin-Tails': 'Dos Colitas en Tirabuzón', 'Sleek Bob & Side-Clip': 'Bob Lacio con Hebilla',
      'Empress Waist-Silk': 'Seda de Emperatriz a la Cintura', 'Double Odango Buns': 'Doble Odango', 'Braided Side-Tail': 'Colita Lateral Trenzada', 'Windswept Goddess Curls': 'Rulos de Diosa al Viento',
      'Celestial Fairy Loops': 'Bucles de Hada Celestial', 'Asymmetric Cyber-Pixie': 'Pixie Ciber Asimétrico',
      // weapon styles
      'Spirit Steel': 'Acero Espiritual', 'Crimson Lacquer': 'Laca Carmesí', 'Jade Imperial': 'Jade Imperial', 'Rune Zanbato': 'Zanbato Rúnico', 'Obsidian Cleaver': 'Cuchilla de Obsidiana',
      'Runebone Greatsword': 'Gran Espada de Hueso Rúnico', 'Spirit Orb': 'Orbe Espiritual', 'Lotus Orb': 'Orbe de Loto', 'Caged Star': 'Estrella Enjaulada', 'Shrine Hammer': 'Martillo del Santuario',
      'Bronze Lion': 'León de Bronce', 'Crystal Shard': 'Fragmento de Cristal', 'Astral Crescent': 'Media Luna Astral', 'Dragon Pearl': 'Perla del Dragón', 'Moon Chimes': 'Campanas Lunares',
      'Winged Halo': 'Aureola Alada', 'Sun Disc': 'Disco Solar', 'Sakura Branch': 'Rama de Sakura', 'Thorn Whip': 'Látigo de Espinas', 'Coin Chain': 'Cadena de Monedas', 'Bone Spine': 'Espina de Hueso',
      'Ornate Flintlock': 'Pistola de Chispa Ornamentada', 'White Tech': 'Tecno Blanca', 'Bone Reaper': 'Segador de Hueso', 'Crescent Moon': 'Luna Creciente', 'Sakura Tessen': 'Tessen de Sakura',
      'Iron War Fan': 'Abanico de Guerra de Hierro', 'Phoenix Plume': 'Pluma de Fénix',
      // gacha effects
      'Gacha Effects': 'Efectos Gacha', 'Dash Trail': 'Estela de impulso', 'Hit Sparks': 'Chispas de golpe', 'Title': 'Título', 'None': 'Ninguno',
      'Sakura Drift': 'Deriva de Sakura', 'A pink silk ribbon that sheds petals when you dash': 'Una cinta de seda rosa que suelta pétalos cuando te impulsás',
      'Thunder Streak': 'Estela de Trueno', 'Crackling cyan lightning follows every dash': 'Un rayo celeste chisporroteante sigue cada impulso',
      'Starburst Gold': 'Estallido Dorado', 'Your hits burst into gold and white stars': 'Tus golpes estallan en estrellas doradas y blancas',
      'Void Bloom': 'Flor del Vacío', 'Violet crystal shards and a dark ring on every hit': 'Fragmentos de cristal violeta y un anillo oscuro en cada golpe',
      'Cube Slayer': 'Asesino de Cubos', 'Heavenly Prodigy': 'Prodigio Celestial', 'Shown under your name in matches': 'Se muestra debajo de tu nombre en las partidas',
      'Gacha items are for your fighter only.': 'Los objetos gacha son solo para tu luchador.',
      '👁 Preview · 🎰 win it on the Gacha Wheel (title menu)': '👁 Vista previa · 🎰 ganalo en la Rueda Gacha (menú principal)',

      // ---------- Shop ----------
      'CELESTIAL BAZAAR': 'BAZAR CELESTIAL', 'Cosmetics for your fighter · your bots can wear anything sold here': 'Cosméticos para tu luchador · tus bots pueden usar todo lo que se vende acá',
      'Outfits': 'Atuendos', 'Weapons': 'Armas', 'Colors': 'Colores', '♂ Male': '♂ Masculino', '♀ Female': '♀ Femenino',
      'Equipped': 'Equipado', 'Owned': 'Tuyo', 'Equip': 'Equipar', '✓ Equipped': '✓ Equipado', '✓ Owned': '✓ Tuyo', 'Buy · 🪙 {}': 'Comprar · 🪙 {}', 'Confirm · 🪙 {}': 'Confirmar · 🪙 {}',
      'Need {} more 🪙': 'Te faltan {} 🪙', 'Hairstyle · male fighters': 'Peinado · luchadores masculinos', 'Hairstyle · female fighters': 'Peinado · luchadoras femeninas',
      'For male fighters': 'Para luchadores masculinos', 'For female fighters': 'Para luchadoras femeninas',
      'Custom colours: unlock the Custom Color Picker in the Shop': 'Colores personalizados: desbloqueá el selector en la Tienda', 'Unlocked: use it in Customize → Colors': 'Desbloqueado: usalo en Personalizar → Colores',

      // ---------- Gacha wheel ----------
      'CELESTIAL WHEEL': 'RUEDA CELESTIAL', '{} 🪙 per draw ·': '{} 🪙 por tirada ·', '{}/{} collected': '{}/{} conseguidos',
      'Outfit guaranteed within {} draws': 'Atuendo garantizado en {} tiradas', 'Next draw is a guaranteed outfit!': '¡La próxima tirada es un atuendo garantizado!',
      'Already-owned prizes refund {} 🪙': 'Los premios repetidos devuelven {} 🪙', 'Draw ×{} · 🪙 {}': 'Tirar ×{} · 🪙 {}',
      'Spin to win effects, titles and exclusive outfits. Gacha items are for your fighter only.': 'Girá para ganar efectos, títulos y atuendos exclusivos. Los objetos gacha son solo para tu luchador.',
      'Nothing': 'Nada', 'NOTHING': 'NADA', 'Effect': 'Efecto', 'EFFECT': 'EFECTO', 'Better luck next spin': 'Más suerte en la próxima', 'Male outfit': 'Atuendo masculino', 'Female outfit': 'Atuendo femenino',
      // gacha wave 2: two wheels, picks, new outfits + weapons
      'OUTFIT WHEEL': 'RUEDA DE ATUENDOS', 'WEAPON WHEEL': 'RUEDA DE ARMAS', '👘 Outfit Wheel': '👘 Rueda de atuendos', '⚔️ Weapon Wheel': '⚔️ Rueda de armas',
      'OUTFIT': 'ATUENDO', 'WEAPON': 'ARMA', 'Outfit': 'Atuendo', 'Weapon': 'Arma',
      '👘 An outfit of your choice': '👘 Un atuendo a elección', '⚔️ A weapon of your choice': '⚔️ Un arma a elección',
      'Weapon guaranteed within {} draws': 'Arma garantizada en {} tiradas', 'Next draw is a guaranteed weapon!': '¡La próxima tirada es un arma garantizada!',
      'Weapon guaranteed by the {}th draw · duplicates refund {} 🪙': 'Arma garantizada en la tirada {} · los repetidos devuelven {} 🪙',
      'Spin to win effects, titles and an exclusive outfit or weapon of your choice. Gacha items are for your fighter only.': 'Girá para ganar efectos, títulos y un atuendo o arma exclusivos a elección. Los ítems gacha son solo para tu luchador.',
      'Outfit of your choice!': '¡Atuendo a elección!', 'Weapon of your choice!': '¡Arma a elección!', 'Outfit of your choice': 'Atuendo a elección', 'Weapon of your choice': 'Arma a elección',
      'Choose it after the spin': 'Elegilo después del giro', 'You own them all': 'Ya los tenés todos', 'CHOOSE!': '¡ELEGÍ!',
      'CHOOSE YOUR OUTFIT': 'ELEGÍ TU ATUENDO', 'CHOOSE YOUR WEAPON': 'ELEGÍ TU ARMA', 'Owned': 'Tuyo',
      'You can also close this and choose later: the prize stays saved.': 'También podés cerrar esto y elegir después: el premio queda guardado.',
      '🎁 Choose your outfit ({})': '🎁 Elegí tu atuendo ({})', '🎁 Choose your weapon ({})': '🎁 Elegí tu arma ({})',
      'Abyssal Dragon Sovereign': 'Soberano del Dragón Abisal', 'Open War-Coat, Dragon Sash, Scale Pauldron & Spectral Dragon': 'Abrigo de guerra abierto, faja del dragón, hombrera de escamas y dragón espectral',
      'Starfall Oracle': 'Oráculo de la Lluvia Estelar', 'Starlit Crop Halter, Slit Sheer Skirt, Moon & Orbiting Stars': 'Top halter corto estrellado, pollera transparente con tajos, luna y estrellas en órbita',
      'Heavenfall Edge': 'Filo de la Caída Celestial', 'Worldbreaker': 'Rompemundos', 'Eclipse Sigil Orb': 'Orbe del Sello del Eclipse', 'Thunder God Mallet': 'Mazo del Dios del Trueno',
      'Stormrend Staff': 'Bastón Rompetormentas', 'Seraph Sunwand': 'Varita Solar Seráfica', 'Dragon Lash': 'Látigo del Dragón', 'Nova Revolver': 'Revólver Nova',
      'Abyss Harvester': 'Segador del Abismo', 'Celestial Crane Fan': 'Abanico de la Grulla Celestial',
      'NEW!': '¡NUEVO!', 'Owned · +{} 🪙': 'Repetido · +{} 🪙', 'pity': 'garantía', 'Equip in Customize →': 'Equipar en Personalizar →', 'Drop rates': 'Probabilidades',
      '👊 Storm Fist': '👊 Puño de la Tormenta', "😇 Seraph's Grace": '😇 Gracia Seráfica', '✨ Effect or title': '✨ Efecto o título', '· Nothing': '· Nada',
      'Outfit guaranteed by the {}th draw · duplicates refund {} 🪙': 'Atuendo garantizado en la tirada {} · los repetidos devuelven {} 🪙',

      // ---------- Shapes Land ----------
      'SHAPES LAND': 'TIERRA DE FORMAS', 'Solo · {} waves per stage · sunset forever': 'Solo · {} oleadas por etapa · atardecer eterno',
      'Cubes hop. Circles roll. Both bonk. Smash them all for coins — every shape pays out, clearing a stage adds a bonus, and the first clear pays extra. Spend coins in the Shop and on the Gacha Wheel.': 'Los cubos saltan. Los círculos ruedan. Los dos pegan. Rompelos a todos por monedas: cada forma paga, completar una etapa da un bonus y la primera vez paga extra. Gastá las monedas en la Tienda y en la Rueda Gacha.',
      '🟥 Cube +{}': '🟥 Cubo +{}', '🟢 Circle +{}': '🟢 Círculo +{}', '👑 Big shape +{}': '👑 Forma grande +{}',
      'Square One': 'Desde Cero', 'Going in Circles': 'Dando Vueltas', 'Cube Root': 'Raíz Cúbica', 'Full Circle': 'Círculo Completo', 'The Shape of Things': 'La Forma de las Cosas',
      '{} waves': '{} oleadas', '{} shapes': '{} formas', '{} 👑 big': '{} 👑 grandes', '✓ Cleared': '✓ Superada', '+{} 🪙 clear bonus': '+{} 🪙 de bonus', '+{} 🪙': '+{} 🪙',
      'first clear bonus': 'bonus por primera vez', 'Clear stage {}': 'Superá la etapa {}', 'Stage {}': 'Etapa {}', 'STAGE {}': 'ETAPA {}',
      'KING CUBE': 'REY CUBO', 'QUEEN CIRCLE': 'REINA CÍRCULO', 'Cube': 'Cubo', 'Circle': 'Círculo', 'CUBE': 'CUBO', 'CIRCLE': 'CÍRCULO',
      'WAVE {}': 'OLEADA {}', 'WAVE {}/{}': 'OLEADA {}/{}', 'FINAL WAVE!': '¡OLEADA FINAL!', 'WAVE CLEARED': 'OLEADA SUPERADA', '✨ NICE! ✨': '✨ ¡BIEN! ✨', 'WAVE CLEAR': 'OLEADA SUPERADA',
      'WAVE {} — SMASH!': 'OLEADA {} — ¡A ROMPER!', 'STAGE CLEAR!': '¡ETAPA SUPERADA!', 'Endless': 'Infinito', 'ENDLESS': 'INFINITO', 'Clear every stage': 'Superá todas las etapas',
      'One wave per round · keep going or cash out · slowly harder · ✨ rare Golden Triangle (+{})': 'Una oleada por ronda · seguí o cobrá · cada vez un poco más difícil · ✨ Triángulo Dorado raro (+{})',
      'Farm 🪙': 'Juntá 🪙', 'coins per shape': 'monedas por forma', 'ROUND {} CLEARED': 'RONDA {} SUPERADA', 'ROUND {}': 'RONDA {}', 'Coins this run:': 'Monedas en esta partida:',
      '▶ Round {}': '▶ Ronda {}', '{} shapes': '{} formas', '💰 Cash out': '💰 Cobrar', 'CASHED OUT!': '¡COBRADO!', 'ROUND CLEAR': 'RONDA SUPERADA',
      '✨ Golden Triangles': '✨ Triángulos Dorados', '✨ GOLDEN TRIANGLE! ✨': '✨ ¡TRIÁNGULO DORADO! ✨', 'GOLDEN TRIANGLE': 'TRIÁNGULO DORADO',
      '{} rounds cleared': '{} rondas superadas', '{} round cleared': '{} ronda superada', 'Endless · Solo': 'Infinito · Solo', 'ENDLESS · ROUND {}': 'INFINITO · RONDA {}',
      'SQUASHED!': '¡APLASTADO!', 'SQUASHED BY SHAPES': 'APLASTADO POR FORMAS',
      'BONK!': '¡PUM!', 'BOINK!': '¡BOING!', '💨 DODGED!': '💨 ¡ESQUIVADO!', '{} shapes left': 'quedan {} formas', '{} shape left': 'queda {} forma', '{} LEFT': 'QUEDAN {}',
      '🟥 Cubes smashed': '🟥 Cubos rotos', '🟢 Circles popped': '🟢 Círculos reventados', '👑 Big shapes toppled': '👑 Formas grandes derribadas', '🏁 Stage clear bonus': '🏁 Bonus por superar la etapa',
      '⭐ First clear bonus': '⭐ Bonus por primera vez', '{}s · {} bonks taken': '{}s · {} golpes recibidos', '{}s · {} bonk taken': '{}s · {} golpe recibido',
      'Reached wave {} of {}': 'Llegaste a la oleada {} de {}', 'you keep the coins you earned': 'te quedás con las monedas que ganaste', 'Wallet:': 'Billetera:',
      '▶ Next Stage': '▶ Siguiente etapa', '↻ Replay': '↻ Repetir', '🔷 Stages': '🔷 Etapas', '⌂ Menu': '⌂ Menú',

      // ---------- Combo trials ----------
      'COMBO TRIALS': 'DESAFÍOS DE COMBO', 'Trial {}/{}': 'Desafío {}/{}', 'switch trial': 'cambiar desafío', 'Previous trial ( [ )': 'Desafío anterior ( [ )', 'Next trial ( ] )': 'Desafío siguiente ( ] )',
      'TRIAL CLEAR!': '¡DESAFÍO SUPERADO!', 'CLEARED!': '¡SUPERADO!', 'Cleared before ✓': 'Ya superado ✓', 'You left the field, try again': 'Saliste del área, probá de nuevo', 'Combo dropped, try again': 'Se cortó el combo, probá de nuevo',
      'RMB · Launch': 'Clic der. · Lanzamiento', 'Space · Chase': 'Espacio · Perseguir', 'LMB · Dunk': 'Clic izq. · Clavada', 'Basic Chain': 'Cadena Básica',
      'Four LMB hits in a row. The {}th hit knocks the enemy away.': 'Cuatro golpes de clic izquierdo seguidos. El {}º golpe aleja al enemigo.', 'LMB · Knockback': 'Clic izq. · Empuje',
      'Launch & Dunk': 'Lanzamiento y Clavada', 'LMB ×{}, then RMB to launch. Press Space to Chase, then LMB to Dunk.': 'Clic izq. ×{}, después clic der. para lanzar. Apretá Espacio para perseguir y clic izq. para la clavada.',
      'Air Combo': 'Combo Aéreo', 'Launch, Chase with Space, then RMB ×{} in the air and LMB for the Air Finisher.': 'Lanzá, perseguí con Espacio, después clic der. ×{} en el aire y clic izq. para el remate aéreo.',
      'LMB · Air Finisher': 'Clic izq. · Remate aéreo', 'Ultimate Combo': 'Combo Definitivo', 'Land your Ultimate (R), then LMB ×{} → RMB, Space to Chase and LMB to Dunk.': 'Acertá tu definitiva (R), después clic izq. ×{} → clic der., Espacio para perseguir y clic izq. para la clavada.',
      'R · Ultimate': 'R · Definitiva', 'Flash Step Dunk': 'Clavada con Paso Relámpago', 'Q slashes through and launches. Space to Chase, then LMB to Dunk.': 'Q atraviesa con un tajo y lanza. Espacio para perseguir, después clic izq. para la clavada.',
      'Q · Flash Step': 'Q · Paso Relámpago', 'Your Ultimate ends in a launch: Space to Chase it, LMB to Dunk.': 'Tu definitiva termina en un lanzamiento: Espacio para perseguir, clic izq. para la clavada.',
      'Iron Body': 'Cuerpo de Hierro', 'Press Q to raise your {}% HP Shield.': 'Apretá Q para levantar tu escudo de {}% de vida.', 'Q · Shield': 'Q · Escudo', 'Shield up': 'Escudo arriba',
      'Second Wind': 'Segundo Aire', 'You start at {}% HP. Press R: heal {}% at once with a {}% HP shield ({}s), then regenerate back to full.': 'Empezás con {}% de vida. Apretá R: te curás {}% de golpe con un escudo de {}% de vida ({}s), después regenerás hasta llenarte.', 'You start at {}% HP. Press R: heal {}% at once with a full-HP shield ({}s), then regenerate back to full.': 'Empezás con {}% de vida. Apretá R: te curás {}% de golpe con un escudo de vida completa ({}s) y después regenerás hasta llenarte.',
      'Regenerate to full HP': 'Regenerá hasta la vida completa', 'Stun & Launch': 'Aturdir y Lanzar', 'Stun with the Q orb, walk in, then LMB ×{} → RMB.': 'Aturdí con el orbe de Q, acercate y después clic izq. ×{} → clic der.',
      'Q · Stun Orb': 'Q · Orbe Aturdidor', 'Lift Slam Dunk': 'Clavada con Golpe Elevador', 'Q slam lifts the enemy. Space to Chase, then LMB to Dunk.': 'El golpe de Q eleva al enemigo. Espacio para perseguir, después clic izq. para la clavada.',
      'Q · Lift Slam': 'Q · Golpe Elevador', 'All three Ultimate slams, then Space to Chase the lift and LMB to Dunk.': 'Los tres golpes de la definitiva, después Espacio para perseguir y clic izq. para la clavada.',
      'R · {} slams': 'R · {} golpes', 'Blink Strike': 'Golpe Parpadeo', 'Teleport next to the enemy with Q, then LMB ×{} → RMB.': 'Teletransportate al lado del enemigo con Q, después clic izq. ×{} → clic der.',
      'Q · Teleport': 'Q · Teletransporte', 'Hold Q: a spinning ring heals you every {}s. Keep holding for {} seconds, then let go.': 'Mantené Q: un anillo giratorio te cura cada {}s. Mantenelo {} segundos y después soltá.',
      'Hold Q for {}s': 'Mantené Q {}s', 'Release Q': 'Soltá Q', 'Divine Repel': 'Repulsión Divina',
      'You start at {}% HP. Press R near the enemy so the wave hits them, then stay in your sanctuary until you are back to full.': 'Empezás con {}% de vida. Apretá R cerca del enemigo para que la onda le pegue, y quedate en tu santuario hasta llenarte.',
      'R · Shockwave hits': 'R · La onda pega', 'Healed to full HP': 'Curado por completo', 'Reel In': 'Recoger', 'Pull the enemy in with Q, then LMB ×{} → RMB, Space to Chase and LMB to Dunk.': 'Traé al enemigo con Q, después clic izq. ×{} → clic der., Espacio para perseguir y clic izq. para la clavada.',
      'Q · Whip Pull': 'Q · Tirón de látigo', 'Ultimate Flurry': 'Ráfaga Definitiva', 'Ultimate (R) hooks the enemy, then mash LMB for the flurry.': 'La definitiva (R) engancha al enemigo, después machacá clic izq. para la ráfaga.',
      'R · Hook': 'R · Enganche', 'LMB · Flurry ×{}': 'Clic izq. · Ráfaga ×{}', 'Push Back': 'Empujar', 'Aim at the enemy and press Q: the Repulsor wave must hit and push them back.': 'Apuntá al enemigo y apretá Q: la onda del Repulsor tiene que pegarle y empujarlo.',
      'Q · Repulsor hits': 'Q · El Repulsor pega', 'Q teleports behind the enemy and strikes. Space to Chase, then LMB to Dunk.': 'Q te teletransporta detrás del enemigo y golpea. Espacio para perseguir, después clic izq. para la clavada.',
      "Q · Reaper's Step": 'Q · Paso del Segador', 'Press R, then LMB ×{} → RMB (ranged) to float the enemy. Repeat once more, then LMB ×{} while they float: three crashing finishers.': 'Apretá R, después clic izq. ×{} → clic der. (a distancia) para hacer flotar al enemigo. Repetí una vez más y después clic izq. ×{} mientras flota: tres remates demoledores.',
      'R · Harvest Moon': 'R · Luna de Cosecha', 'Float ×{} → LMB ×{} finishers': 'Flotar ×{} → remates clic izq. ×{}',
      'Get close and press Q: the fan circles you and blows the enemy away.': 'Acercate y apretá Q: el abanico gira a tu alrededor y aleja al enemigo.', 'Q · Whirlwind hits': 'Q · El torbellino pega',
      'Press R to throw the fan through the enemy, then press R again within {}s for the echo throw.': 'Apretá R para tirar el abanico a través del enemigo y apretá R de nuevo en {}s para el eco.',
      'R · Gale Scar hits': 'R · Cicatriz de Vendaval pega', 'R again · echo hits': 'R de nuevo · el eco pega',

      // ---------- combat callouts ----------
      '⚡ NO NEED TO BREAK!': '⚡ ¡NO HACE FALTA ROMPER!', '⚡ COMBO BREAK!': '⚡ ¡ROMPECOMBOS!', '⏳ SKILL CD: {}s': '⏳ HABILIDAD: {}s', '⚡ FLASH STEP!': '⚡ ¡PASO RELÁMPAGO!',
      '🔮 CHARGING STUN ORB ({}s)...': '🔮 CARGANDO ORBE ATURDIDOR ({}s)...', '🛡️ +{} TITAN SHIELD ({}s)!': '🛡️ ¡+{} ESCUDO DE TITÁN ({}s)!', '🔨 SKY-LIFT SLAM!': '🔨 ¡GOLPE ELEVADOR!',
      '✨ ASTRAL TELEPORT!': '✨ ¡TELETRANSPORTE ASTRAL!', '🐍 SERPENT LASH PULL!': '🐍 ¡TIRÓN DE LÁTIGO SERPIENTE!', '⚡ GALE WALL COUNTER!': '⚡ ¡CONTRAATAQUE DE PARED VENDAVAL!',
      '⚡ TELEKINETIC WALL COUNTER!': '⚡ ¡CONTRAATAQUE DE PARED TELEQUINÉTICO!', '🪭 WHIRLWIND HOLD! [LMB = SLAM]': '🪭 ¡AGARRE TORBELLINO! [CLIC IZQ = AZOTE]',
      '🔮 TELEKINETIC AIR HOLD! [LMB = SLAM]': '🔮 ¡AGARRE AÉREO TELEQUINÉTICO! [CLIC IZQ = AZOTE]', '⚡ ASTRAL WALL COUNTER!': '⚡ ¡CONTRAATAQUE DE PARED ASTRAL!',
      '✨ ASTRAL STAR-BIND! [LMB = STARFALL]': '✨ ¡ATADURA ESTELAR! [CLIC IZQ = LLUVIA DE ESTRELLAS]', '⚡ WALL COUNTER CHASE!': '⚡ ¡CONTRAATAQUE DE PARED Y PERSECUCIÓN!', '💨 PURSUIT CHASE!': '💨 ¡PERSECUCIÓN!',
      '⛨ REPULSOR!': '⛨ ¡REPULSOR!', 'GUARDED — PUSHED BACK': 'BLOQUEADO — EMPUJADO', '⛨ REPULSED!': '⛨ ¡REPELIDO!', '⚡ GUNFIRE WALL COUNTER!': '⚡ ¡CONTRAATAQUE DE PARED A LOS TIROS!',
      '🔫 SUPPRESSING FIRE! [LMB = EXPLOSIVE SLAM]': '🔫 ¡FUEGO DE SUPRESIÓN! [CLIC IZQ = AZOTE EXPLOSIVO]', '💨 DODGED! (I-FRAME)': '💨 ¡ESQUIVADO! (INVULNERABLE)', '⏳ ULTIMATE: {}%': '⏳ DEFINITIVA: {}%',
      'HIT': 'GOLPE', 'MISS': 'FALLO', '⚔️ PHANTOM CUT! STUNNED': '⚔️ ¡CORTE FANTASMA! ATURDIDO', '⚔️ PHANTOM CROSSING! [SPACE: CHASE]': '⚔️ ¡CRUCE FANTASMA! [ESPACIO: PERSEGUIR]',
      '🌀 VORTEX RECAST!': '🌀 ¡VÓRTICE RELANZADO!', 'STUN': 'ATURDIDO', '{}% REBIRTH': '{}% RENACER', '🛡️ +{} REBIRTH SHIELD ({}s) · +{}%/s ({}s)': '🛡️ +{} ESCUDO DE RENACER ({}s) · +{}%/s ({}s)',
      '🔨 QUAKE ×{}!': '🔨 ¡TERREMOTO ×{}!', '🌋 TRIPLE QUAKE! SKY-LIFT': '🌋 ¡TRIPLE TERREMOTO! ELEVACIÓN', '✨ +{}% SPEED · +{}% DMG · AUTO-AIM · {}× LMB RANGE ({}s)': '✨ +{}% VELOCIDAD · +{}% DAÑO · AUTOAPUNTADO · {}× ALCANCE CLIC IZQ ({}s)',
      '✨ ASCENSION BURST!': '✨ ¡ESTALLIDO DE ASCENSIÓN!', '✨ ASCENSION FADED': '✨ ASCENSIÓN TERMINADA', '💥 CATACLYSM ROUND! +{}': '💥 ¡BALA CATACLISMO! +{}', '💥 CATACLYSM!': '💥 ¡CATACLISMO!',
      '🐍 EMBRACED! [LMB = FLURRY]': '🐍 ¡ATRAPADO! [CLIC IZQ = RÁFAGA]', '▶ PRESS LMB!': '▶ ¡APRETÁ CLIC IZQ!', "🐍 SERPENT'S EMBRACE! ×{}": '🐍 ¡ABRAZO DE LA SERPIENTE! ×{}',
      '✨ REVIVED! ({}% HP)': '✨ ¡REVIVIDO! ({}% DE VIDA)', '☀️ DIVINE SANCTUARY · {}%/s ({}s)': '☀️ SANTUARIO DIVINO · {}%/s ({}s)', 'REPEL': 'REPULSIÓN', '🌀 VORTEX STUN! ({}s)': '🌀 ¡ATURDIMIENTO DE VÓRTICE! ({}s)',
      '☀️ JUDGMENT! REPELLED': '☀️ ¡JUICIO! REPELIDO', '💪 UNSTOPPABLE!': '💪 ¡IMPARABLE!', 'ALLY ULTIMATE': 'DEFINITIVA ALIADA', 'ENEMY ULTIMATE': 'DEFINITIVA ENEMIGA',
      '✋ WHIFF': '✋ AL AIRE', '✋ NO GUARD TO BREAK': '✋ NO HAY GUARDIA QUE ROMPER', '🤜 GUARD BREAK THROW! [SPACE: CHASE]': '🤜 ¡AGARRE ROMPEGUARDIA! [ESPACIO: PERSEGUIR]',
      '☾ NO TARGET IN REACH': '☾ NO HAY OBJETIVO AL ALCANCE', "☾ REAPER'S STEP…": '☾ PASO DEL SEGADOR…', '☾ TARGET LOST': '☾ OBJETIVO PERDIDO', "☾ REAPER'S STEP": '☾ PASO DEL SEGADOR',
      '✋ MISSED': '✋ FALLASTE', '☾ REAPED!': '☾ ¡COSECHADO!', '[SPACE: CHASE]': '[ESPACIO: PERSEGUIR]', '🌙 FLOATING {}/{}': '🌙 FLOTANDO {}/{}', '☾ HARVEST {}/{}': '☾ COSECHA {}/{}',
      '☾ HARVEST FINISHER!': '☾ ¡REMATE DE COSECHA!', '🌙 HARVEST MOON: RANGED CHAIN · LAUNCHES FLOAT ({}s)': '🌙 LUNA DE COSECHA: CADENA A DISTANCIA · LOS LANZAMIENTOS FLOTAN ({}s)',
      '🌙 HARVEST MOON FADED': '🌙 LUNA DE COSECHA TERMINADA', 'GUARDED': 'BLOQUEADO', '☾ HARVEST': '☾ COSECHA', '☾ CUT DOWN!': '☾ ¡DERRIBADO!',
      '🌀 WHIRLWIND!': '🌀 ¡TORBELLINO!', '🌀 BLOWN AWAY!': '🌀 ¡VOLADO!', '🪭 GALE SCAR · RECAST': '🪭 CICATRIZ DE VENDAVAL · RELANZAR', '🪭 GALE ECHO!': '🪭 ¡ECO DE VENDAVAL!', '🪭 GALE SCAR!': '🪭 ¡CICATRIZ DE VENDAVAL!',
      '✨ PRAYER CIRCLE': '✨ CÍRCULO DE ORACIÓN', 'PRAYER': 'ORACIÓN', '{}% HOLY AOE': '{}% ÁREA SAGRADA', '⛨ OUT OF REACH': '⛨ FUERA DE ALCANCE', '⚡ PERFECT PARRY!': '⚡ ¡DESVÍO PERFECTO!',
      '🌪️ AIR COMBO ×{}! [LMB = FINISHER]': '🌪️ ¡COMBO AÉREO ×{}! [CLIC IZQ = REMATE]', '✈️ AIR HIT ×{}!': '✈️ ¡GOLPE AÉREO ×{}!', '💥 AIR FINISHER! +{}': '💥 ¡REMATE AÉREO! +{}',
      '💥 {}TH BASIC THROW!': '💥 ¡{}º GOLPE BÁSICO, LANZADO!', '⚡ FLASH LAUNCH! [SPACE: CHASE]': '⚡ ¡LANZAMIENTO RELÁMPAGO! [ESPACIO: PERSEGUIR]', '🐍 HOOKED & PULLED!': '🐍 ¡ENGANCHADO Y TRAÍDO!',
      '🐍 UPWARDS WHIP LAUNCH! [SPACE: CHASE]': '🐍 ¡LATIGAZO HACIA ARRIBA! [ESPACIO: PERSEGUIR]', '💥 SKY LAUNCH! [SPACE: CHASE]': '💥 ¡LANZAMIENTO AL CIELO! [ESPACIO: PERSEGUIR]',
      '🌋 VERTICAL SKY-LIFT!': '🌋 ¡ELEVACIÓN VERTICAL!', '⚡ JUST GRAND STARFALL!': '⚡ ¡GRAN LLUVIA DE ESTRELLAS PERFECTA!', '☄️ EXTINCTION COMET SLAM!': '☄️ ¡AZOTE DEL COMETA DE EXTINCIÓN!',
      '⚡ JUST EXPLOSIVE SLAM!': '⚡ ¡AZOTE EXPLOSIVO PERFECTO!', '💥 EXPLOSIVE ROUND!': '💥 ¡BALA EXPLOSIVA!', '⚡ JUST TEMPEST DOWNDRAFT!': '⚡ ¡RÁFAGA DESCENDENTE PERFECTA!',
      '🪭 TEMPEST DOWNDRAFT!': '🪭 ¡RÁFAGA DESCENDENTE!', '⚡ JUST TELEKINETIC SLAM!': '⚡ ¡AZOTE TELEQUINÉTICO PERFECTO!', '🔮 TELEKINETIC ORB CRUSH!': '🔮 ¡APLASTAMIENTO TELEQUINÉTICO!',
      '⚡ JUST DUNK LOCKED!': '⚡ ¡CLAVADA PERFECTA ASEGURADA!', '☄️ METEOR DUNK DIVE!': '☄️ ¡CLAVADA METEORO!', '🛡️ SHIELD BROKEN!': '🛡️ ¡ESCUDO ROTO!', '💀 SOVEREIGN DEFEATED!': '💀 ¡SOBERANO DERROTADO!',
      '📦 COVER SPLAT! [SPACE = COUNTER]': '📦 ¡ESTAMPADO CONTRA LA COBERTURA! [ESPACIO = CONTRAATAQUE]', '⚡ SKY CHASE READY! [SPACE]': '⚡ ¡PERSECUCIÓN AÉREA LISTA! [ESPACIO]',
      '🛡️ SHIELD EXPIRED': '🛡️ ESCUDO TERMINADO', '🎯 DUMMY POSITION RESET': '🎯 MUÑECO DE VUELTA EN SU LUGAR', '🔮 HOMING STUN ORB!': '🔮 ¡ORBE ATURDIDOR TELEDIRIGIDO!', '{}% SANCTUARY BURST': '{}% ESTALLIDO DEL SANTUARIO',
      '⚡ JUST DUNK SLAM! +{}': '⚡ ¡CLAVADA PERFECTA! +{}', '☄️ GROUND SLAM FINISHER! +{}': '☄️ ¡REMATE CONTRA EL SUELO! +{}', '⚡ JUST EXPLOSIVE SLAM! +{}': '⚡ ¡AZOTE EXPLOSIVO PERFECTO! +{}',
      '💥 DETONATION SLAM! +{}': '💥 ¡AZOTE DETONANTE! +{}', '⚡ JUST GALE CRATER! +{}': '⚡ ¡CRÁTER DE VENDAVAL PERFECTO! +{}', '🪭 GALE CRATER! +{}': '🪭 ¡CRÁTER DE VENDAVAL! +{}',
      '⚡ JUST GRAND STARFALL! +{}': '⚡ ¡GRAN LLUVIA DE ESTRELLAS PERFECTA! +{}', '☄️ EXTINCTION STARFALL! +{}': '☄️ ¡LLUVIA DE ESTRELLAS DE EXTINCIÓN! +{}', '⚡ JUST TELEKINETIC SLAM! +{}': '⚡ ¡AZOTE TELEQUINÉTICO PERFECTO! +{}',
      '🔮 ORB CRATER FINISHER! +{}': '🔮 ¡REMATE CRÁTER DE ORBE! +{}', '🧱 WALL SPLAT! [SPACE = COUNTER]': '🧱 ¡ESTAMPADO CONTRA LA PARED! [ESPACIO = CONTRAATAQUE]', '💨 ORB DODGED!': '💨 ¡ORBE ESQUIVADO!',
      '⚡ ORB PARRIED!': '⚡ ¡ORBE DESVIADO!', '💫 STUN LOCKED! ({}s)': '💫 ¡ATURDIDO! ({}s)', '💚 +{} HP/s': '💚 +{} PV/s', 'KO!': '¡KO!', 'HEAL': 'CURA', 'REBIRTH': 'RENACER', 'SANCTUARY': 'SANTUARIO',
      'vs AI · 1v1 or 2v2 against bots': 'contra la IA · 1v1 o 2v2 contra bots', 'Multiplayer · room code · bots fill seats': 'Multijugador · código de sala · bots completan lugares',
      'Best of {}': 'Al mejor de {}', 'BATTLE · MULTIPLAYER': 'BATALLA · MULTIJUGADOR', 'Room {}': 'Sala {}', 'Your room code': 'Tu código de sala', '📋 Copy': '📋 Copiar',
      'Share it with your friends so they can join.': 'Compartilo con tus amigos para que se unan.', "Friend's code": 'Código de un amigo', 'Join room': 'Unirse',
      'Your Ally · Player': 'Tu aliado · Jugador', 'Rival 1 · Player': 'Rival 1 · Jugador', 'Rival 2 · Player': 'Rival 2 · Jugador', 'Opponent · Player': 'Oponente · Jugador',
      'Your Ally · Bot': 'Tu aliado · Bot', 'Waiting for player…': 'Esperando jugador…', 'A friend can join with your room code': 'Un amigo puede unirse con tu código de sala',
      'Share your room code': 'Compartí tu código de sala', '🎲 Add random bot': '🎲 Agregar bot aleatorio', '✕ Remove bot': '✕ Quitar bot',
      '⏳ WAITING FOR PLAYERS…': '⏳ ESPERANDO JUGADORES…', '⏳ Waiting for players to join': '⏳ Esperando que se unan jugadores',
      'Enter a {}-character room code': 'Ingresá un código de sala de {} caracteres', '🌐 Online play is coming soon': '🌐 El juego en línea llega pronto',
      '📋 Room code {} copied': '📋 Código de sala {} copiado',
      // online rooms (16-online.js)
      'WAITING FOR THE HOST…': 'ESPERANDO AL ANFITRIÓN…', 'CONNECTING PLAYERS…': 'CONECTANDO JUGADORES…', 'Connecting…': 'Conectando…',
      'Waiting for players to join': 'Esperando que se unan jugadores', 'Waiting for the host…': 'Esperando al anfitrión…',
      'Connection out of sync': 'Conexión desincronizada', 'Could not reach the online server': 'No se pudo conectar con el servidor en línea',
      'Disconnected from the room': 'Desconectado de la sala', 'Different game version': 'Versión del juego distinta',
      'reload the page to update': 'recargá la página para actualizar', 'Online play works on the game website': 'El juego en línea funciona en el sitio del juego',
      'Only the host can change this': 'Solo el anfitrión puede cambiar esto', 'Too many players for 1v1': 'Demasiados jugadores para 1v1',
      'Room not found': 'No se encontró la sala', 'That room is full': 'Esa sala está llena', 'That room is in a match right now': 'Esa sala está en una partida ahora',
      'That room runs v{}.{}': 'Esa sala usa la v{}.{}', 'you have v{}.{}. Reload the page to update': 'vos tenés la v{}.{}. Recargá la página para actualizar',
      'A player lost connection': 'Un jugador perdió la conexión', 'A player stopped responding': 'Un jugador dejó de responder', 'match ended': 'partida terminada',
      'WAITING FOR THE HOST': 'ESPERANDO AL ANFITRIÓN', 'CONNECTING PLAYERS': 'CONECTANDO JUGADORES', 'Connecting': 'Conectando',
      'Waiting for the host': 'Esperando al anfitrión', 'A {}v{} is for exactly {} players': 'Un {}v{} es para exactamente {} jugadores',
      'That room runs v{}': 'Esa sala usa la v{}', 'you have v{}. Reload the page to update': 'vos tenés la v{}. Recargá la página para actualizar',
      '{}/{} players': '{}/{} jugadores', 'You are the host': 'Sos el anfitrión', 'Online': 'En línea', 'Waiting for a player': 'Esperando a un jugador', 'Sit here': 'Sentarme acá', 'Swap': 'Intercambiar', 'Swap here': 'Intercambiar acá', 'Cancel': 'Cancelar', "I'M READY": 'ESTOY LISTO', 'READY TO FIGHT': 'LISTO PARA PELEAR', 'WAITING FOR EVERYONE TO BE READY': 'ESPERANDO QUE TODOS ESTÉN LISTOS', 'Your Ally · Player': 'Tu aliado · Jugador',
      // ---------- accounts ----------
      'Welcome': 'Bienvenido', 'Your name is your account name': 'Tu nombre es el de tu cuenta',
      'New account': 'Cuenta nueva', 'Log in': 'Entrar', 'NAME': 'NOMBRE', 'Your name': 'Tu nombre', 'PIN (4 to 6 digits)': 'PIN (de 4 a 6 números)',
      'Create account': 'Crear cuenta', 'Write your PIN down.': 'Anotá tu PIN.',
      'Your name + PIN is how you get your progress back on any PC.': 'Con tu nombre + PIN recuperás tu progreso en cualquier PC.',
      "This browser's progress comes with you into the new account.": 'El progreso de este navegador pasa a tu cuenta nueva.',
      "Same name + PIN as on your other PC. Forgot your PIN? Ask the game's owner to reset it.": 'El mismo nombre + PIN que en tu otra PC. ¿Te olvidaste el PIN? Pedile al dueño del juego que lo reinicie.',
      "Can't reach the server. Check your internet": 'No se puede conectar con el servidor. Revisá tu internet', 'Server error, try again': 'Error del servidor, probá de nuevo',
      'Names need 3 to 16 letters or numbers': 'El nombre necesita de 3 a 16 letras o números', 'The PIN must be 4 to 6 digits': 'El PIN tiene que tener de 4 a 6 números',
      'That name is taken. Pick another one (or log in)': 'Ese nombre ya existe. Elegí otro (o entrá)', 'Wrong PIN': 'PIN incorrecto',
      'No account with that name. Create it first': 'No hay una cuenta con ese nombre. Creala primero', 'Too many wrong PINs. Wait a few minutes': 'Demasiados PIN incorrectos. Esperá unos minutos',
      'Too many wrong PINs. Wait {} min': 'Demasiados PIN incorrectos. Esperá {} min',
      'Too many new accounts from here. Try later': 'Demasiadas cuentas nuevas desde acá. Probá más tarde', 'Not enough coins': 'No te alcanzan las monedas',
      'You already own that': 'Ya lo tenés', 'Too fast, try again in a moment': 'Muy rápido, probá en un momento', 'Logged out. Please log in again': 'Se cerró la sesión. Entrá de nuevo',
      'Connecting…': 'Conectando…', 'Retry': 'Reintentar', 'Log out?': '¿Cerrar sesión?', 'Your account (click to log out)': 'Tu cuenta (clic para cerrar sesión)',
      'no coins: match too short': 'sin monedas: partida muy corta', 'daily coin limit reached': 'límite diario de monedas alcanzado', 'coins not saved': 'monedas no guardadas',
      'Rival 1 · Player': 'Rival 1 · Jugador', 'Rival 2 · Player': 'Rival 2 · Jugador', 'Opponent · Player': 'Oponente · Jugador',
      '☢️ Wastelands': '☢️ Tierras Baldías', 'Ruined highway, wrecks and rusted drums': 'Autopista en ruinas, chatarra y tambores oxidados',
      'SCORCHED WASTELANDS DUEL': 'DUELO EN LAS TIERRAS BALDÍAS CALCINADAS', 'ASHEN WASTELANDS DUEL': 'DUELO EN LAS TIERRAS BALDÍAS CENICIENTAS',
      'SCORCHED WASTELANDS': 'TIERRAS BALDÍAS CALCINADAS', 'ASHEN WASTELANDS': 'TIERRAS BALDÍAS CENICIENTAS', 'DANGER': 'PELIGRO', 'NO ENTRY': 'PROHIBIDO PASAR', 'ROUTE 66': 'RUTA 66',
      'FIGHTERS': 'LUCHADORES', 'Max HP': 'de vida máx.', 'Attack DMG': 'de daño de ataque', 'Move & Chase': 'de movimiento y persecución',
      'LMB': 'Clic izq.', 'RMB': 'Clic der.', 'LMB×{} → RMB': 'Clic izq.×{} → Clic der.', 'Guard / Parry': 'Guardia / Desvío', 'Space': 'Espacio', 'Jump / Chase': 'Saltar / Perseguir',
      'Ult': 'Definitiva', 'Mouse': 'Mouse', 'WASD': 'WASD', 'Shift': 'Shift',
      '!': '!', '🧱 ATTACK BLOCKED BY COVER': '🧱 ATAQUE BLOQUEADO POR COBERTURA',

      // ---------- arena signs / props (canvas) ----------
      'GAMES': 'JUEGOS', 'TEA': 'TÉ', 'NOODLE': 'FIDEOS', 'FRAGILE': 'FRÁGIL', '♻ CITY WASTE': '♻ RESIDUOS', 'HOTEL': 'HOTEL', 'ARCADE': 'ARCADE', 'RAMEN': 'RAMEN', 'KARAOKE': 'KARAOKE', 'BAR': 'BAR'
    };

    // name-carrying sentences (the name part is translated too when it is known)
    // ---------- character presets (13l) + spectating (16 / 16c) ----------
    Object.assign(ES, {
      '⭐ Presets': '⭐ Presets', 'Presets': 'Presets', 'Character Presets': 'Presets de personaje',
      "Save your fighter's whole look and build, then load it back any time. Your name never changes.": 'Guardá el look y la build completos de tu luchador y cargalos cuando quieras. Tu nombre nunca cambia.',
      "Save this bot's whole look and build, then load it back any time. Your name never changes.": 'Guardá el look y la build completos de este bot y cargalos cuando quieras. Tu nombre nunca cambia.',
      '⭐ Load': '⭐ Cargar', '💾 Overwrite': '💾 Sobrescribir', 'Save the current character over this preset': 'Guardar el personaje actual sobre este preset',
      'Delete': 'Borrar', 'Rename': 'Renombrar', '＋ Save current character as a new preset': '＋ Guardar el personaje actual como preset nuevo',
      // spectators
      "You'll watch the match 1 s behind live. Take a free seat to play.": 'Vas a ver la partida con 1 s de retraso. Sentate en un lugar libre para jugar.',
      '👁 To spectators': '👁 A espectadores', '👁 Spectate': '👁 Mirar', '👁 Spectating': '👁 Mirando', '🎮 Player': '🎮 Jugador',
      '👁 SPECTATING · THE MATCH STARTS WHEN THE HOST BEGINS': '👁 MIRANDO · LA PARTIDA EMPIEZA CUANDO EL ANFITRIÓN ARRANQUE',
      'You are spectating': 'Estás mirando', '{} s delay': '{} s de retraso', 'Player {}': 'Jugador {}',
      'Blue {} · Player': 'Azul {} · Jugador', 'Only the host can move players': 'Solo el anfitrión puede mover jugadores',
      '👑 Only the host can move players': '👑 Solo el anfitrión puede mover jugadores'
    });
    Object.assign(ES, { // Fan R recast: Gale Vortex
      'Long fan throw: damage + knockback, leaves a {}s trail; recast within {}s: a whirlwind in front of you pulls in everyone it hit and briefly staggers them':
        'Lanzamiento largo de abanico: daño y empuje, deja un rastro de {}s; relanzalo en {}s: un torbellino frente a vos atrae a todos los que golpeó y los aturde un instante',
      'Press R to throw the fan through the enemy, then press R again within {}s: a whirlwind pulls them back in front of you.':
        'Apretá R para lanzar el abanico a través del enemigo y volvé a apretar R en {}s: un torbellino lo trae de vuelta frente a vos.',
      'R again · vortex pulls them in': 'R de nuevo · el torbellino lo atrae', '🌀 GALE VORTEX!': '🌀 ¡VÓRTICE DE VENDAVAL!'
    });
    Object.assign(ES, { 'Atk Spd': 'Vel. atq', 'ATK SPD': 'VEL. ATQ', 'Ultimate': 'Definitiva', 'ULTIMATE': 'DEFINITIVA' }); // class stats card
    Object.assign(ES, { // class stats help (?)
      'How much damage you can take (perk included).': 'Cuánto daño aguantás (con el perk incluido).',
      "Multiplies all the damage you deal. Healing isn't affected.": 'Multiplica todo el daño que hacés. No afecta la curación.',
      'How fast your basic attacks swing, hit and chain into the next one.': 'Qué tan rápido golpean tus ataques básicos y encadenan el siguiente.',
      'How fast you move.': 'Qué tan rápido te movés.', 'How far your basic attacks hit.': 'Hasta dónde llegan tus ataques básicos.',
      'How fast your Ultimate meter fills.': 'Qué tan rápido se llena tu medidor de Definitiva.'
    });
    Object.assign(ES, { // Endless boons (13m)
      'Sharpened Edge': 'Filo Afilado', '+{}% damage': '+{}% de daño', 'Vitality': 'Vitalidad', '+{}% max HP (healed now)': '+{}% de vida máxima (curada ya)',
      'Swift Feet': 'Pies Veloces', '+{}% move speed': '+{}% de velocidad', 'Quick Hands': 'Manos Rápidas', '+{}% attack speed': '+{}% de velocidad de ataque',
      'Spirit Well': 'Pozo de Espíritu', 'Ultimate charges {}% faster': 'La Definitiva carga {}% más rápido', 'Focus': 'Concentración',
      'Skill (Q) recharges {}% faster': 'La habilidad (Q) se recarga {}% más rápido', 'Iron Skin': 'Piel de Hierro', 'Take {}% less damage': 'Recibís {}% menos de daño',
      'Lifesteal': 'Robo de Vida', 'Heal {}% of the damage you deal': 'Te curás el {}% del daño que hacés', 'Second Wind': 'Segundo Aire', 'Heal {}% HP now': 'Curás {}% de vida ya',
      'Pick a boon for round {}': 'Elegí una mejora para la ronda {}', '({} shapes)': '({} formas)', 'Endless': 'Infinito'
    });
    Object.assign(ES, { // free-for-all
      'Free-for-all': 'Todos contra todos', 'FFA': 'TCT', 'Free-for-all: {} fighters, everyone for themselves': 'Todos contra todos: {} luchadores, cada uno por su cuenta',
      '⚔️ BEGIN FREE-FOR-ALL': '⚔️ EMPEZAR TODOS CONTRA TODOS', 'EVERYONE ELSE': 'TODOS LOS DEMÁS', 'Last One Standing': 'El Último en Pie',
      '🔥 Rival {} (FFA)': '🔥 Rival {} (TCT)'
    });
    Object.assign(ES, { // Z skills (08g)
      'Iaido Stance': 'Postura Iaido', 'Sheathe for {}s: the first attack that would hit you is countered with a launching slash (Chase ready)': 'Envainás {}s: el primer ataque que te iba a pegar recibe un corte que lo lanza (Persecución lista)',
      'Shikigami Familiar': 'Shikigami Familiar', 'A paper fox fights beside you for {}s, echoing your basic attacks at half damage': 'Un zorro de papel pelea a tu lado {}s y repite tus ataques básicos con la mitad de daño',
      'Earthbreaker Charge': 'Carga Rompetierra', 'Invulnerable shoulder charge that carries the first enemy and hurls them (wall splat near a wall)': 'Embestida invulnerable que arrastra al primer enemigo y lo arroja (contra la pared si hay una cerca)',
      'Hammer Toss': 'Lanzamiento de Martillo', 'Boomerang hammer that hits going out and coming back; gain a shield equal to the damage dealt for {}s': 'Martillo bumerán que pega a la ida y a la vuelta; ganás un escudo igual al daño hecho por {}s',
      'Gravity': 'Gravedad', 'The enemy nearest your cursor is crushed: damage + {}% slow for {}s. Recast once within {}s': 'El enemigo más cercano a tu cursor es aplastado: daño + {}% de lentitud por {}s. Relanzalo una vez en {}s',
      'Smite': 'Castigo Divino', 'A pillar of light falls on your cursor after {}s: damage + blind (their attacks miss) for {}s': 'Un pilar de luz cae en tu cursor tras {}s: daño + ceguera (sus ataques fallan) por {}s',
      'Thorn Lash Swing': 'Balanceo Espinoso', 'Whip onto a spot and swing there, hitting everyone on the way': 'Enganchás el látigo a un punto y te balanceás hasta ahí, golpeando a todos en el camino',
      'Ricochet Shot': 'Disparo de Rebote', 'A shot that bounces off walls and cover up to {} times, +{}% damage per bounce': 'Un disparo que rebota en paredes y coberturas hasta {} veces, +{}% de daño por rebote',
      'Soul Siphon': 'Sifón de Almas', 'Tether your target for {}s, draining HP to yourself; breaks if they get too far': 'Atás a tu objetivo {}s y le drenás vida; se corta si se aleja demasiado',
      'Mirror Dance': 'Danza del Espejo', 'Hop back and leave a mirror image for {}s that repeats your basic attacks at half damage': 'Saltás hacia atrás y dejás un reflejo por {}s que repite tus ataques básicos con la mitad de daño',
      'SKILL [Z]: READY': 'HABILIDAD [Z]: LISTA', 'SKILL [Z]: {}s': 'HABILIDAD [Z]: {}s', 'RECAST [Z]: {}s': 'RELANZAR [Z]: {}s', 'Skills': 'Habilidades',
      '🗡️ IAIDO': '🗡️ IAIDO', '🗡️ IAIDO COUNTER! [SPACE: CHASE]': '🗡️ ¡CONTRA IAIDO! [ESPACIO: PERSEGUIR]', '🦊 SHIKIGAMI!': '🦊 ¡SHIKIGAMI!', '🐂 EARTHBREAKER!': '🐂 ¡ROMPETIERRA!', '🐂 CAUGHT!': '🐂 ¡ATRAPADO!',
      '🌌 GRAVITY!': '🌌 ¡GRAVEDAD!', '🌌 GRAVITY ×{}!': '🌌 ¡GRAVEDAD ×{}!', '🌌 NO TARGET IN RANGE': '🌌 SIN OBJETIVO EN RANGO', '⚡ SMITE · BLINDED!': '⚡ ¡CASTIGO · CEGADO!', '🌫️ MISS (BLINDED)': '🌫️ FALLO (CEGADO)',
      '🩸 SOUL SIPHON!': '🩸 ¡SIFÓN DE ALMAS!', '🩸 TOO FAR': '🩸 DEMASIADO LEJOS', '🩸 TETHER BROKEN': '🩸 LAZO ROTO', '🪞 MIRROR DANCE!': '🪞 ¡DANZA DEL ESPEJO!', '🎯 RICOCHET ×{}!': '🎯 ¡REBOTE ×{}!', '▼ SLOWED': '▼ RALENTIZADO', '▼ CRUSHED': '▼ APLASTADO'
    });
    Object.assign(ES, { // Z trials (13c)
      'Iaido Counter': 'Contra Iaido', 'The dummy swings at you now. Press Z just before it hits: your stance counters and launches it. Then Space to Chase and LMB to Dunk.': 'Ahora el muñeco te ataca. Apretá Z justo antes de que te pegue: tu postura contraataca y lo lanza. Después Espacio para Perseguir y LMB para Clavar.',
      'Z · Iaido Stance': 'Z · Postura Iaido', 'Counter its attack': 'Contraatacá su golpe',
      'Into the Wall': 'Contra la Pared', 'Line up the dummy between you and the arena wall, then charge with Z: carry it into the wall for a Wall Splat.': 'Poné al muñeco entre vos y la pared de la arena y embestí con Z: llevalo contra la pared para un Golpe de Pared.',
      'Z · Charge catches it': 'Z · La embestida lo atrapa', 'Wall Splat!': '¡Golpe de Pared!',
      'Fox Pack': 'Manada de Zorros', 'Summon the fox with Z, then keep attacking: your fox fires a spirit dart with every swing. Land {} darts.': 'Invocá al zorro con Z y seguí atacando: tu zorro dispara un dardo espiritual con cada golpe. Acertá {} dardos.',
      'Z · Shikigami': 'Z · Shikigami', 'Fox darts ×{}': 'Dardos del zorro ×{}',
      'Hammer Shield': 'Escudo de Martillo', 'Throw the hammer with Z so it hits on the way out AND on the way back. Every hit turns into shield.': 'Lanzá el martillo con Z para que pegue a la ida Y a la vuelta. Cada golpe se convierte en escudo.',
      'Z · Hammer hits out & back': 'Z · El martillo pega ida y vuelta',
      'Double Gravity': 'Doble Gravedad', 'Press Z to crush the enemy nearest your cursor, then press Z again within {}s for the free recast.': 'Apretá Z para aplastar al enemigo más cercano a tu cursor y volvé a apretar Z en {}s para relanzarla gratis.',
      'Z · Gravity': 'Z · Gravedad', 'Z again · Recast': 'Z de nuevo · Relanzar',
      'Smite & Punish': 'Castigo y Remate', 'Drop Smite (Z) on the enemy, then punish while they are blinded: LMB ×{} → RMB.': 'Tirale el Castigo (Z) al enemigo y rematalo mientras está ciego: LMB ×{} → RMB.',
      'Z · Smite hits': 'Z · El Castigo pega',
      'Swing In': 'Entrada Balanceada', 'Aim past the enemy and press Z to swing through them, then LMB ×{} → RMB.': 'Apuntá más allá del enemigo y apretá Z para pasar balanceándote a través de él, después LMB ×{} → RMB.',
      'Z · Swing through': 'Z · Pasá balanceándote',
      'Bank Shot': 'Tiro de Banda', 'Aim Ricochet Shot (Z) at a wall or cover so it bounces into the enemy.': 'Apuntá el Disparo de Rebote (Z) a una pared o cobertura para que rebote hacia el enemigo.',
      'Z · Hit after a bounce': 'Z · Acertá después de un rebote',
      'You start at {}% HP. Tether the enemy with Z and stay close for the whole {}s drain.': 'Empezás con {}% de vida. Atá al enemigo con Z y quedate cerca durante los {}s de drenaje.',
      'Z · Tether': 'Z · Atar', 'Drain ×{}': 'Drenaje ×{}',
      'Mirror Echo': 'Eco del Espejo', 'Press Z near the enemy to hop back and leave your mirror image there, then attack: the mirror repeats your hits. Land {} echoes.': 'Apretá Z cerca del enemigo para saltar hacia atrás y dejar tu reflejo ahí, después atacá: el espejo repite tus golpes. Acertá {} ecos.',
      'Z · Mirror Dance': 'Z · Danza del Espejo', 'Mirror echoes ×{}': 'Ecos del espejo ×{}'
    });
    Object.assign(ES, { // Z skill buffs
      'Throw your hammer like a boomerang: it hits going out and coming back; gain a shield equal to the damage dealt for {}s': 'Lanzás tu martillo como bumerán: pega a la ida y a la vuelta; ganás un escudo igual al daño hecho por {}s',
      'A big shot that bounces off walls, cover and enemies up to {} times, homing on the nearest enemy after each wall bounce; +{}% damage per wall bounce, up to {} hits': 'Un disparo grande que rebota en paredes, coberturas y enemigos hasta {} veces y busca al enemigo más cercano tras cada rebote en pared; +{}% de daño por rebote en pared, hasta {} impactos',
      'Hop back and leave a mirror image for {}s that mirrors everything you do: all your damage hits again for {}%': 'Saltás hacia atrás y dejás un reflejo por {}s que copia todo lo que hacés: todo tu daño vuelve a pegar un {}%',
      'Press Z to hop back and leave your mirror image, then keep hitting the enemy: the mirror copies every hit for +{}%. Land {} mirrored hits.': 'Apretá Z para saltar hacia atrás y dejar tu reflejo, después seguí golpeando al enemigo: el espejo copia cada golpe con +{}%. Acertá {} golpes reflejados.',
      'Mirrored hits ×{}': 'Golpes reflejados ×{}'
    });
    const ES_PATTERNS = [
      [/^(.+) TRIUMPHS?!$/, (m, n) => `¡${tr(n)} ${n === 'THE RIVALS' ? 'TRIUNFAN' : 'TRIUNFA'}!`],
      [/^(.+) WINS?!$/, (m, n) => `¡${n === 'THE RIVALS' ? 'GANAN LOS RIVALES' : 'GANA ' + tr(n)}!`],
      [/^(.+) TAKES? THE ROUND!$/, (m, n) => `¡${tr(n)} ${n === 'THE RIVALS' ? 'SE LLEVAN' : 'SE LLEVA'} LA RONDA!`],
      [/^(.+) Sovereign$/, (m, n) => `Soberano: ${tr(n)}`],
      [/^👑 (.+) DOWN!$/, (m, n) => `👑 ¡CAYÓ ${tr(n)}!`],
      [/^👁 Previewing (.+) · 🎰 win it on the Weapon Wheel$/, (m, n) => `👁 Vista previa: ${tr(n)} · 🎰 ganala en la Rueda de armas`],
      [/^Claim (.+)$/, (m, n) => `Reclamar ${tr(n)}`],
      [/^(.+) weapon$/, (m, n) => `Arma de ${tr(n)}`],
      [/^👁 Previewing (.+) · 🎰 win it on the Gacha Wheel$/, (m, n) => `👁 Vista previa: ${tr(n)} · 🎰 ganalo en la Rueda Gacha`],
      [/^🔒 You don't own (.+): it was only a preview \(win it on the Gacha Wheel\)$/, (m, n) => `🔒 No tenés ${tr(n)}: era solo una vista previa (ganalo en la Rueda Gacha)`],
      [/^Room ([A-Z0-9]{5})$/, (m, c) => `Sala ${c}`],
      [/^Waiting for (.+)$/, (m, n) => `Esperando a ${n}`], // online pause banner: "Waiting for NAME…"
      [/^📋 Room code ([A-Z0-9]{5}) copied$/, (m, c) => `📋 Código de sala ${c} copiado`],
      [/^For (.+)$/, (m, n) => `Para ${tr(n)}`],
      [/^(.+) style$/, (m, n) => `Estilo ${tr(n)}`],
      [/^✨ \+(\d+) HP \((.+)\)$/, (m, a, l) => `✨ +${a} PV (${tr(l)})`],
      [/^Trial (\d+)\/(\d+): (.+)$/, (m, a, b, n) => `Desafío ${a}/${b}: ${tr(n)}`],
      [/^Preset (\d+)$/, (m, n) => `Preset ${n}`],
      [/^💾 Saved as “(.+)”$/, (m, n) => `💾 Guardado como “${n}”`],
      [/^💾 Saved over “(.+)”$/, (m, n) => `💾 Guardado sobre “${n}”`],
      [/^🗑 Deleted “(.+)”$/, (m, n) => `🗑 Borrado “${n}”`],
      [/^⭐ Loaded “(.+)” · 🔒 one item you don’t own was set to default$/, (m, n) => `⭐ Cargado “${n}” · 🔒 un objeto que no tenés volvió al de por defecto`],
      [/^⭐ Loaded “(.+)” · 🔒 (\d+) items you don’t own were set to default$/, (m, n, k) => `⭐ Cargado “${n}” · 🔒 ${k} objetos que no tenés volvieron a los de por defecto`],
      [/^⭐ Loaded “(.+)”$/, (m, n) => `⭐ Cargado “${n}”`],
      [/^👁 Spectators \((\d+)\)$/, (m, k) => `👁 Espectadores (${k})`],
      [/^(.+) \(you\)$/, (m, n) => `${n} (vos)`],
      [/^(.+) (outfit)$/, (m, n) => `Atuendo ${tr(n).toLowerCase()}`]
    ];
    ES_PATTERNS.push([/^(.+) (SHARPENED EDGE|VITALITY|SWIFT FEET|QUICK HANDS|SPIRIT WELL|FOCUS|IRON SKIN|LIFESTEAL|SECOND WIND)$/, (m, i, n) => `${i} ${tr(n.replace(/\b\w+/g, w => w[0] + w.slice(1).toLowerCase())).toUpperCase()}`]);

    // ---------- lookup ----------
    const _esExact = new Map(), _esLower = new Map(), _trCache = new Map();
    const _NUM = /\d+(?:\.\d+)?/g;
    for (const k in ES) { const key = k.replace(_NUM, '{}'), v = ES[k].replace(_NUM, '{}'); _esExact.set(key, v); _esLower.set(key.toLowerCase(), v); }
    function _fill(t, nums) { let i = 0; return t.replace(/\{\}/g, () => (i < nums.length ? nums[i++] : '')); }
    function _lookup(s) {
      const nums = s.match(_NUM) || [], key = s.replace(_NUM, '{}');
      let v = _esExact.get(key);
      if (v !== undefined) return _fill(v, nums);
      v = _esLower.get(key.toLowerCase());
      if (v !== undefined) {
        const letters = s.replace(/[^A-Za-z]/g, '');
        if (letters && letters === letters.toUpperCase()) v = v.toLocaleUpperCase('es');
        return _fill(v, nums);
      }
      return null;
    }
    function _trCore(s) {
      let r = _lookup(s);
      if (r !== null) return r;
      for (const [re, fn] of ES_PATTERNS) { const m = s.match(re); if (m) return fn(...m); }
      // strip emoji / symbol / punctuation affixes, add the Spanish opening ¡ / ¿
      const m = s.match(/^([^A-Za-z]*?)([A-Za-z][\s\S]*?[A-Za-z0-9)\]]|[A-Za-z])([^A-Za-z]*)$/);
      if (m && (m[1] || m[3])) {
        r = _lookup(m[2]);
        if (r === null) for (const [re, fn] of ES_PATTERNS) { const mm = m[2].match(re); if (mm) { r = fn(...mm); break; } }
        if (r !== null) {
          let pre = m[1];
          if (m[3].includes('!') && !pre.includes('¡') && !r.startsWith('¡')) pre = pre + '¡';
          if (m[3].includes('?') && !pre.includes('¿') && !r.startsWith('¿')) pre = pre + '¿';
          return pre + r + m[3];
        }
      }
      // "Name (detail)"
      const pm = s.match(/^(.+?) \((.+)\)$/);
      if (pm) { const a = tr(pm[1]), b = tr(pm[2]); if (a !== pm[1] || b !== pm[2]) return `${a} (${b})`; }
      // separated parts ("A · B", "A — B", "A • B")
      for (const sep of [' · ', ' — ', ' • ', ': ']) {
        if (s.includes(sep)) {
          const parts = s.split(sep), out = parts.map(p => (p.trim() ? tr(p) : p));
          if (out.some((p, i) => p !== parts[i])) return out.join(sep);
        }
      }
      return s;
    }
    function tr(s) {
      if (gameLang !== 'es' || typeof s !== 'string' || !/[A-Za-z]{2}/.test(s)) return s;
      let r = _trCache.get(s);
      if (r !== undefined) return r;
      const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = s.trim();
      r = core ? lead + _trCore(core) + trail : s;
      if (_trCache.size > 6000) _trCache.clear();
      _trCache.set(s, r);
      return r;
    }

    // ---------- canvas ----------
    (function () {
      const P = CanvasRenderingContext2D.prototype;
      for (const fn of ['fillText', 'strokeText', 'measureText']) {
        const orig = P[fn];
        P[fn] = function (text, ...rest) { return orig.call(this, gameLang === 'es' ? tr(String(text)) : text, ...rest); };
      }
    })();

    // ---------- DOM ----------
    const _I18N_ATTRS = ['title', 'placeholder', 'aria-label'];
    function _i18nText(node, force) {
      const p = node.parentNode;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
      const ours = node.__trOut !== undefined && node.data === node.__trOut;
      if (ours && !force) return;              // our own write
      if (!ours) node.__en = node.data;        // the game wrote new (English) text
      const out = gameLang === 'es' ? tr(node.__en) : node.__en;
      node.__trOut = out;
      if (node.data !== out) node.data = out;
    }
    function _i18nAttrs(el) {
      for (const a of _I18N_ATTRS) {
        if (!el.hasAttribute || !el.hasAttribute(a)) continue;
        const key = 'data-en-' + a, cur = el.getAttribute(a);
        if (el.__trAttr && el.__trAttr[a] === cur) { // our own value: re-translate from the stored English
          const en = el.getAttribute(key); const out = gameLang === 'es' ? tr(en) : en;
          if (cur !== out) { el.__trAttr[a] = out; el.setAttribute(a, out); }
          continue;
        }
        el.setAttribute(key, cur);
        const out = gameLang === 'es' ? tr(cur) : cur;
        (el.__trAttr || (el.__trAttr = {}))[a] = out;
        if (out !== cur) el.setAttribute(a, out);
      }
    }
    function _i18nTree(root, force) {
      if (root.nodeType === 3) { _i18nText(root, force); return; }
      if (root.nodeType !== 1) return;
      _i18nAttrs(root);
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let n; while ((n = w.nextNode())) { if (n.nodeType === 3) _i18nText(n, force); else _i18nAttrs(n); }
    }
    const _i18nObs = new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === 'characterData') _i18nText(m.target);
        else if (m.type === 'attributes') _i18nAttrs(m.target);
        else m.addedNodes.forEach(_i18nTree);
      }
    });
    function _i18nTitle() {
      if (!document.__enTitle) document.__enTitle = document.title;
      document.title = gameLang === 'es' ? tr(document.__enTitle) : document.__enTitle;
    }
    function setGameLang(l) {
      gameLang = l === 'es' ? 'es' : 'en';
      try { localStorage.setItem('afge_lang', gameLang); } catch (e) { /* storage blocked */ }
      _trCache.clear();
      document.documentElement.lang = gameLang;
      _i18nTree(document.body, true);
      _i18nTitle();
      document.querySelectorAll('.lang-btn').forEach(b => { b.textContent = gameLang === 'es' ? '🌐 ES' : '🌐 EN'; });
      if (typeof sfx !== 'undefined') sfx.play('ui');
      if (typeof _arenaSnapshots !== 'undefined') for (const k in _arenaSnapshots) delete _arenaSnapshots[k];
    }
    function toggleGameLang() { setGameLang(gameLang === 'es' ? 'en' : 'es'); }
    (function () {
      const start = () => {
        _i18nObs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: _I18N_ATTRS });
        document.documentElement.lang = gameLang;
        _i18nTree(document.body); _i18nTitle();
        document.querySelectorAll('.lang-btn').forEach(b => { b.textContent = gameLang === 'es' ? '🌐 ES' : '🌐 EN'; });
      };
      if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
    })();
