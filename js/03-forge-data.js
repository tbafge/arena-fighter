    // ============================================================================
    // 3. FIGHTER FORGE DATA: CLASSES, OUTFITS, HAIRSTYLES, PERKS & SWATCHES
    // ============================================================================
    // Per-class stats (one place to balance):
    //   hpMult   max HP = 2000 x hpMult (+ perk)            speedMult  move speed (x 5.4)
    //   dmgMult  damage dealt                              atkSpeed   basic-attack speed: the whole swing plays faster/slower
    //   range    basic-attack reach                        ultCharge  how fast the Ultimate meter fills (hits, parries, passive)
    const CLASSES = [
      { id: 'KENSEI', name: 'Kensei Ronin', weapon: 'Katana Blade', range: 118, hpMult: 1.00, speedMult: 1.06, dmgMult: 1.0, atkSpeed: 1.16, ultCharge: 1.00 },
      { id: 'ONMYO', name: 'Onmyo Mystic', weapon: 'Floating Spirit Orb', range: 150, hpMult: 0.95, speedMult: 1.02, dmgMult: 0.96, atkSpeed: 1.00, ultCharge: 0.95 },
      { id: 'TITAN', name: 'Titan Berserker', weapon: 'Zanbato Greatsword', range: 132, hpMult: 1.15, speedMult: 0.92, dmgMult: 1.14, atkSpeed: 0.76, ultCharge: 0.65 },
      { id: 'MIKO', name: 'Celestial Miko', weapon: 'Colossal War-Hammer', range: 128, hpMult: 1.10, speedMult: 0.96, dmgMult: 1.10, atkSpeed: 0.84, ultCharge: 0.95 },
      { id: 'MAGE', name: 'Astral Archmage', weapon: 'Astral Staff', range: 235, hpMult: 0.90, speedMult: 1.00, dmgMult: 1.02, atkSpeed: 1.04, ultCharge: 1.00 },
      { id: 'CLERIC', name: 'Divine Cleric', weapon: 'Sacred Wand', range: 220, hpMult: 0.95, speedMult: 1.00, dmgMult: 0.98, atkSpeed: 0.96, ultCharge: 0.65 },
      { id: 'WHIPPER', name: 'Serpent Lasher', weapon: 'Segmented Thorn Whip', range: 150, hpMult: 0.95, speedMult: 1.04, dmgMult: 1.00, atkSpeed: 1.08, ultCharge: 0.90 },
      { id: 'GUNNER', name: 'Spirit Gunslinger', weapon: 'Rune Pistol', range: 300, hpMult: 0.90, speedMult: 1.00, dmgMult: 0.98, atkSpeed: 1.12, ultCharge: 1.03 },
      { id: 'REAPER', name: 'Soul Reaper', weapon: 'Soul Scythe', range: 140, hpMult: 1.05, speedMult: 1.00, dmgMult: 1.04, atkSpeed: 0.92, ultCharge: 0.90 },
      { id: 'FAN', name: 'Tessen Dancer', weapon: 'War Fan', range: 150, hpMult: 0.92, speedMult: 1.04, dmgMult: 0.97, atkSpeed: 1.20, ultCharge: 1.05 }
    ];

    const OUTFITS = {
      MALE: [
        { id: 0, name: 'Urban Techwear', desc: 'Cropped Bomber & Cargo Joggers' },
        { id: 1, name: 'Shirtless Brawler', desc: 'Bare Sculpted Chest & Black Pants' },
        { id: 2, name: 'Academy Unbuttoned', desc: 'Open Blazer, Knit Vest & Tie' },
        { id: 3, name: 'Immortal Hanfu Robe', desc: 'Cross-Collar Robe, Wide Sleeves & Jade Pendant' },
        { id: 4, name: 'Shinobi Shozoku', desc: 'Wrap Jacket, Chain Mail, Shin Wraps & Mask' },
        { id: 5, name: 'Sovereign Silk Haori', desc: 'Open-Chest Kimono & Hakama' },
        { id: 6, name: 'Executive Tailored Suit', desc: 'Dress Shirt, Rolled Sleeves, Tie & Watch' },
        { id: 7, name: 'Asura Monk Garb', desc: 'One-Shoulder Kasaya & Giant Beads' },
        { id: 8, name: 'Lamellar War General', desc: 'Scale Armor, Mirror Plate, Lion Belt & Tassets' },
        { id: 9, name: 'Jianghu Wanderer', desc: 'Travel Jacket, Long Scarf, Rope Belt & Wine Gourd' },
        { id: 10, name: 'Imperial Officer Greatcoat', desc: 'Long Coat, Aiguillette, Epaulettes & Riding Boots' },
        { id: 11, name: 'Kung-Fu Tang Vest', desc: 'Frog-Button Vest, Silk Sash & Wrist Guards' }
      ],
      FEMALE: [
        { id: 0, name: 'Street Crop Jacket', desc: 'Bustier, Bolero & Belted Shorts' },
        { id: 1, name: 'Academy Uniform', desc: 'Blazer, Ribbon Tie & Pleated Skirt' },
        { id: 2, name: 'Modern Club Qipao', desc: 'High-Slit Cheongsam & Gold Trim' },
        { id: 3, name: 'Astral Valkyrie', desc: 'Winged Cuirass & Armored Tassets' },
        { id: 4, name: 'Kunoichi Battle Suit', desc: 'Mesh Cutout Leotard & Thigh Boots' },
        { id: 5, name: 'Shrine Maiden Haori', desc: 'Cropped Miko Kosode & Hakama' },
        { id: 6, name: 'Classic Maid', desc: 'Black Dress, Frilled Apron & Ribbon Bow' },
        { id: 7, name: 'Gothic Rose Corset', desc: 'Lace-Up Corset & Bustle Skirt' },
        { id: 8, name: 'Phoenix Battle Armor', desc: 'Scale Mail, Phoenix Crest, Feather Pauldrons & Tabard' },
        { id: 9, name: 'Celestial Ruqun', desc: 'Cross-Collar Top, Flowing Skirt, Ribbons & Jade' },
        { id: 10, name: 'Officer Greatcoat', desc: 'Fitted Coat, Aiguillette, Gloves & Tall Boots' },
        { id: 11, name: 'Kung-Fu Tang Top', desc: 'Mandarin Collar, Frog Buttons, Sash & Loose Pants' }
      ]
    };

    const HAIRSTYLES = {
      MALE: [
        { id: 0, name: 'Shaggy Wolf-Cut' },
        { id: 1, name: 'High Warrior Tail' },
        { id: 2, name: 'Wuxia Half-Up Crown' },
        { id: 3, name: 'Layered Curtain Fade' },
        { id: 4, name: 'Long Sovereign Mane' },
        { id: 5, name: 'Samurai Topknot Bun' },
        { id: 6, name: 'Two-Block Undercut' },
        { id: 7, name: 'Tousled Street Flow' },
        { id: 8, name: 'Slicked Protagonist Flow' },
        { id: 9, name: 'Modern Mullet Wolf-Fade' }
      ],
      FEMALE: [
        { id: 0, name: 'Layered Hime Cut' },
        { id: 1, name: 'High Ribbon Ponytail' },
        { id: 2, name: 'Curled Drill Twin-Tails' },
        { id: 3, name: 'Sleek Bob & Side-Clip' },
        { id: 4, name: 'Empress Waist-Silk' },
        { id: 5, name: 'Double Odango Buns' },
        { id: 6, name: 'Braided Side-Tail' },
        { id: 7, name: 'Windswept Goddess Curls' },
        { id: 8, name: 'Celestial Fairy Loops' },
        { id: 9, name: 'Asymmetric Cyber-Pixie' }
      ]
    };

    const PERKS = [
      { id: 'VANGUARD', name: 'Vanguard Soul', desc: '+200 Max HP', hpBonus: 200, dmgBonus: 1.0, spdBonus: 1.0 },
      { id: 'ASURA', name: 'Asura Fury', desc: '+15% Attack DMG', hpBonus: 0, dmgBonus: 1.15, spdBonus: 1.0 },
      { id: 'GALE', name: 'Gale Step', desc: '+14% Move & Chase', hpBonus: 0, dmgBonus: 1.0, spdBonus: 1.14 }
    ];

    const SWATCHES = {
      skinColor: ['#fff3ed', '#ffefe8', '#f7dac8', '#edbfa4', '#d69c78', '#b07452', '#825034', '#5c3824'],
      eyeColor: ['#38bdf8', '#e11d48', '#10b981', '#f5c542', '#a855f7', '#f97316', '#f472b6', '#e2e8f0'],
      hairColor: ['#181524', '#f8fafc', '#f472b6', '#e11d48', '#38bdf8', '#f5c542', '#a855f7', '#fb923c', '#34d399', '#64748b'],
      outfitColor: ['#1e1b2e', '#0f172a', '#991b1b', '#f8fafc', '#1e3a8a', '#3b0764', '#064e3b', '#374151', '#701a75', '#451a03'],
      underShirtColor: ['#12101b', '#f8fafc', '#1e293b', '#7f1d1d', '#1e3a8a', '#3b0764', '#064e3b', '#f5c542'],
      secondaryColor: ['#0f172a', '#1e293b', '#334155', '#f8fafc', '#7f1d1d', '#1e3a8a', '#4c1d95', '#111827', '#422006', '#be185d'],
      legwearColor: ['#14121f', '#ffffff', '#1e293b', '#334155', '#7f1d1d', '#3b0764', '#064e3b', '#f5c542'],
      footwearColor: ['#181422', '#0c0c12', '#3b231e', '#b91c1c', '#f8fafc', '#1e293b', '#422006', '#312e81'],
      trimColor: ['#f5c542', '#e2e8f0', '#38bdf8', '#fb7185', '#a855f7', '#34d399', '#f97316', '#facc15'],
      glowColor: ['#38bdf8', '#e11d48', '#a855f7', '#10b981', '#f5c542', '#fb923c', '#f43f5e', '#2dd4bf']
    };

    const fighterConfigs = [
      {
        name: 'LONG CHEN',
        gender: 'MALE',
        classId: 'KENSEI',
        outfitId: 0,
        weaponSkin: 0,
        hairId: 0,
        perkId: 'VANGUARD',
        trailId: 0, sparkId: 0, titleId: 0, poseId: 0, // gacha effects (your fighter only, 13i)
        skinColor: '#f7dac8',
        eyeColor: '#38bdf8',
        hairColor: '#181524',
        outfitColor: '#1e1b2e',
        underShirtColor: '#12101b',
        secondaryColor: '#0f172a',
        legwearColor: '#14121f',
        footwearColor: '#181422',
        trimColor: '#f5c542',
        glowColor: '#38bdf8'
      },
      {
        name: 'YUE CHAN',
        gender: 'FEMALE',
        classId: 'MIKO',
        outfitId: 1,
        weaponSkin: 0,
        hairId: 2,
        perkId: 'ASURA',
        trailId: 0, sparkId: 0, titleId: 0, poseId: 0, // gacha effects (your fighter only, 13i)
        skinColor: '#ffefe8',
        eyeColor: '#e11d48',
        hairColor: '#f472b6',
        outfitColor: '#1e293b',
        underShirtColor: '#f8fafc',
        secondaryColor: '#0f172a',
        legwearColor: '#1e293b',
        footwearColor: '#3b231e',
        trimColor: '#f5c542',
        glowColor: '#e11d48'
      },
      { // 2v2: your ally
        name: 'MEI LIN',
        gender: 'FEMALE',
        classId: 'CLERIC',
        outfitId: 5,
        weaponSkin: 0,
        hairId: 1,
        perkId: 'VANGUARD',
        trailId: 0, sparkId: 0, titleId: 0, poseId: 0, // gacha effects (your fighter only, 13i)
        skinColor: '#f7dac8',
        eyeColor: '#34d399',
        hairColor: '#2a1f1a',
        outfitColor: '#f8fafc',
        underShirtColor: '#e2e8f0',
        secondaryColor: '#b91c1c',
        legwearColor: '#b91c1c',
        footwearColor: '#3b231e',
        trimColor: '#f5c542',
        glowColor: '#34d399'
      },
      { // 2v2: second opponent
        name: 'KAGE',
        gender: 'MALE',
        classId: 'GUNNER',
        outfitId: 4,
        weaponSkin: 0,
        hairId: 3,
        perkId: 'ASURA',
        trailId: 0, sparkId: 0, titleId: 0, poseId: 0, // gacha effects (your fighter only, 13i)
        skinColor: '#e8c4a8',
        eyeColor: '#fb923c',
        hairColor: '#111018',
        outfitColor: '#1f1d2b',
        underShirtColor: '#111018',
        secondaryColor: '#3f3a52',
        legwearColor: '#1f1d2b',
        footwearColor: '#111018',
        trimColor: '#f5c542',
        glowColor: '#fb923c'
      }
    ];

