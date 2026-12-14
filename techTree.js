// Complete 30-vehicle Tech Tree database across USA, Germany, and USSR (Ranks I–V)

export const BRANCHES = ['light', 'medium', 'heavy', 'spaa', 'fighter', 'strike'];

export const VEHICLES = [
  // ===================== USA (10 Vehicles) =====================
  {
    id: 'us_m3_stuart',
    nation: 'USA',
    branch: 'light',
    rank: 1,
    br: 1.3,
    name: 'M3 Stuart',
    role: 'Light Tank',
    domain: 'ground',
    prereq: null,
    rpCost: 0,
    slCost: 0,
    hp: 320,
    speed: 58,
    hpPerTon: 19.5,
    turretSpeed: 28,
    armor: { front: 38, side: 25, rear: 25, slope: 20 },
    gun: { caliber: 37, reload: 3.4, velocity: 884, pen: 78 },
    shells: [
      { code: 'M74B1', type: 'AP', pen: 78, vel: 884, dmg: 95 },
      { code: 'M51B1', type: 'APCBC', pen: 86, vel: 884, dmg: 105 },
      { code: 'M63', type: 'HE', pen: 10, vel: 792, dmg: 140 }
    ]
  },
  {
    id: 'us_m24_chaffee',
    nation: 'USA',
    branch: 'light',
    rank: 3,
    br: 3.7,
    name: 'M24 Chaffee',
    role: 'Light Tank',
    domain: 'ground',
    prereq: 'us_m3_stuart',
    rpCost: 4200,
    slCost: 14000,
    hp: 400,
    speed: 56,
    hpPerTon: 18.0,
    turretSpeed: 30,
    armor: { front: 25, side: 25, rear: 19, slope: 45 },
    gun: { caliber: 75, reload: 5.5, velocity: 619, pen: 104 },
    shells: [
      { code: 'M61', type: 'APHE', pen: 104, vel: 619, dmg: 175 },
      { code: 'M72', type: 'AP', pen: 92, vel: 619, dmg: 135 },
      { code: 'M48', type: 'HE', pen: 14, vel: 463, dmg: 210 }
    ]
  },
  {
    id: 'us_m4a1',
    nation: 'USA',
    branch: 'medium',
    rank: 2,
    br: 3.3,
    name: 'M4A1 Sherman',
    role: 'Medium Tank',
    domain: 'ground',
    prereq: null,
    rpCost: 2200,
    slCost: 8500,
    hp: 520,
    speed: 42,
    hpPerTon: 14.8,
    turretSpeed: 24,
    armor: { front: 51, side: 38, rear: 38, slope: 47 },
    gun: { caliber: 75, reload: 5.2, velocity: 619, pen: 104 },
    shells: [
      { code: 'M61', type: 'APHE', pen: 104, vel: 619, dmg: 180 },
      { code: 'M72', type: 'AP', pen: 93, vel: 619, dmg: 140 },
      { code: 'M48', type: 'HE', pen: 15, vel: 463, dmg: 220 }
    ]
  },
  {
    id: 'us_m26_pershing',
    nation: 'USA',
    branch: 'medium',
    rank: 4,
    br: 6.3,
    name: 'M26 Pershing',
    role: 'Medium Tank',
    domain: 'ground',
    prereq: 'us_m4a1',
    rpCost: 14000,
    slCost: 48000,
    hp: 720,
    speed: 44,
    hpPerTon: 13.5,
    turretSpeed: 22,
    armor: { front: 102, side: 76, rear: 51, slope: 46 },
    gun: { caliber: 90, reload: 7.4, velocity: 853, pen: 185 },
    shells: [
      { code: 'M82', type: 'APHE', pen: 185, vel: 853, dmg: 270 },
      { code: 'M304', type: 'APCR', pen: 245, vel: 1021, dmg: 190 },
      { code: 'M71', type: 'HE', pen: 22, vel: 823, dmg: 310 }
    ]
  },
  {
    id: 'us_m6a1',
    nation: 'USA',
    branch: 'heavy',
    rank: 3,
    br: 5.0,
    name: 'M6A1 Heavy',
    role: 'Heavy Tank',
    domain: 'ground',
    prereq: 'us_m4a1',
    rpCost: 8500,
    slCost: 28000,
    hp: 860,
    speed: 35,
    hpPerTon: 15.1,
    turretSpeed: 18,
    armor: { front: 102, side: 64, rear: 44, slope: 25 },
    gun: { caliber: 76, reload: 5.8, velocity: 792, pen: 149 },
    shells: [
      { code: 'M62', type: 'APHE', pen: 149, vel: 792, dmg: 210 },
      { code: 'M93', type: 'APCR', pen: 190, vel: 1036, dmg: 155 }
    ]
  },
  {
    id: 'us_m60',
    nation: 'USA',
    branch: 'medium',
    rank: 5,
    br: 8.0,
    name: 'M60 Patton',
    role: 'Main Battle Tank',
    domain: 'ground',
    prereq: 'us_m26_pershing',
    rpCost: 32000,
    slCost: 110000,
    hp: 950,
    speed: 48,
    hpPerTon: 16.2,
    turretSpeed: 28,
    armor: { front: 109, side: 74, rear: 40, slope: 65 },
    gun: { caliber: 105, reload: 6.7, velocity: 1478, pen: 305 },
    shells: [
      { code: 'M392A2', type: 'APDS', pen: 305, vel: 1478, dmg: 285 },
      { code: 'M456', type: 'HEATFS', pen: 400, vel: 1173, dmg: 340 }
    ]
  },
  {
    id: 'us_m16_mgmc',
    nation: 'USA',
    branch: 'spaa',
    rank: 2,
    br: 2.7,
    name: 'M16 MGMC',
    role: 'SPAA Quad .50',
    domain: 'ground',
    prereq: null,
    rpCost: 1800,
    slCost: 6500,
    hp: 280,
    speed: 62,
    hpPerTon: 16.0,
    turretSpeed: 55,
    armor: { front: 12, side: 6, rear: 6, slope: 10 },
    gun: { caliber: 12.7, reload: 0.16, velocity: 890, pen: 29 },
    shells: [
      { code: 'M20 API-T', type: 'API', pen: 29, vel: 890, dmg: 28 }
    ]
  },
  {
    id: 'us_p51d',
    nation: 'USA',
    branch: 'fighter',
    rank: 3,
    br: 4.3,
    name: 'P-51D-5 Mustang',
    role: 'Fighter',
    domain: 'air',
    prereq: null,
    rpCost: 6500,
    slCost: 22000,
    hp: 360,
    speed: 703,
    climbRate: 18,
    turnTime: 21,
    gun: { caliber: 12.7, reload: 0.11, velocity: 890, pen: 30 },
    shells: [
      { code: '6x .50cal API-T', type: 'API', pen: 30, vel: 890, dmg: 32 }
    ],
    ordnance: { bombs: 2, bombDmg: 650 }
  },
  {
    id: 'us_f86f',
    nation: 'USA',
    branch: 'fighter',
    rank: 5,
    br: 8.0,
    name: 'F-86F-25 Sabre',
    role: 'Jet Fighter',
    domain: 'air',
    prereq: 'us_p51d',
    rpCost: 34000,
    slCost: 120000,
    hp: 440,
    speed: 1105,
    climbRate: 46,
    turnTime: 19,
    gun: { caliber: 12.7, reload: 0.08, velocity: 910, pen: 31 },
    shells: [
      { code: '6x M3 .50cal', type: 'API', pen: 31, vel: 910, dmg: 36 }
    ],
    ordnance: { bombs: 2, bombDmg: 750 }
  },
  {
    id: 'us_p47d',
    nation: 'USA',
    branch: 'strike',
    rank: 3,
    br: 4.0,
    name: 'P-47D-25 Thunderbolt',
    role: 'Strike Fighter',
    domain: 'air',
    prereq: null,
    rpCost: 5800,
    slCost: 19000,
    hp: 450,
    speed: 685,
    climbRate: 16,
    turnTime: 24,
    gun: { caliber: 12.7, reload: 0.1, velocity: 890, pen: 30 },
    shells: [
      { code: '8x .50cal API-T', type: 'API', pen: 30, vel: 890, dmg: 38 }
    ],
    ordnance: { bombs: 3, bombDmg: 850 }
  },

  // ===================== GERMANY (10 Vehicles) =====================
  {
    id: 'ger_pz2c',
    nation: 'GER',
    branch: 'light',
    rank: 1,
    br: 1.3,
    name: 'Pz.Kpfw. II Ausf. C',
    role: 'Light Tank',
    domain: 'ground',
    prereq: null,
    rpCost: 0,
    slCost: 0,
    hp: 310,
    speed: 45,
    hpPerTon: 15.8,
    turretSpeed: 26,
    armor: { front: 30, side: 15, rear: 15, slope: 15 },
    gun: { caliber: 20, reload: 0.35, velocity: 830, pen: 48 },
    shells: [
      { code: 'PzGr 40', type: 'APCR', pen: 48, vel: 1050, dmg: 34 },
      { code: 'Sprgr.', type: 'HE', pen: 6, vel: 830, dmg: 45 }
    ]
  },
  {
    id: 'ger_puma',
    nation: 'GER',
    branch: 'light',
    rank: 2,
    br: 3.3,
    name: 'Sd.Kfz.234/2 Puma',
    role: 'Armored Car',
    domain: 'ground',
    prereq: 'ger_pz2c',
    rpCost: 3100,
    slCost: 10500,
    hp: 360,
    speed: 85,
    hpPerTon: 18.2,
    turretSpeed: 26,
    armor: { front: 30, side: 10, rear: 10, slope: 35 },
    gun: { caliber: 50, reload: 3.9, velocity: 835, pen: 106 },
    shells: [
      { code: 'PzGr 39', type: 'APHE', pen: 106, vel: 835, dmg: 120 },
      { code: 'PzGr 40', type: 'APCR', pen: 135, vel: 1180, dmg: 90 }
    ]
  },
  {
    id: 'ger_pz4f2',
    nation: 'GER',
    branch: 'medium',
    rank: 2,
    br: 3.3,
    name: 'Pz.Kpfw. IV Ausf. F2',
    role: 'Medium Tank',
    domain: 'ground',
    prereq: null,
    rpCost: 2400,
    slCost: 9000,
    hp: 500,
    speed: 42,
    hpPerTon: 13.4,
    turretSpeed: 20,
    armor: { front: 50, side: 30, rear: 20, slope: 12 },
    gun: { caliber: 75, reload: 5.6, velocity: 750, pen: 137 },
    shells: [
      { code: 'PzGr 39', type: 'APHE', pen: 137, vel: 750, dmg: 185 },
      { code: 'PzGr 40', type: 'APCR', pen: 174, vel: 990, dmg: 130 },
      { code: 'Sprgr. 34', type: 'HE', pen: 15, vel: 550, dmg: 215 }
    ]
  },
  {
    id: 'ger_panther_a',
    nation: 'GER',
    branch: 'medium',
    rank: 4,
    br: 6.0,
    name: 'Pz.Kpfw. V Panther A',
    role: 'Medium Tank',
    domain: 'ground',
    prereq: 'ger_pz4f2',
    rpCost: 13500,
    slCost: 45000,
    hp: 740,
    speed: 55,
    hpPerTon: 15.6,
    turretSpeed: 24,
    armor: { front: 80, side: 50, rear: 40, slope: 55 },
    gun: { caliber: 75, reload: 6.4, velocity: 935, pen: 192 },
    shells: [
      { code: 'PzGr 39/42', type: 'APHE', pen: 192, vel: 935, dmg: 225 },
      { code: 'PzGr 40/42', type: 'APCR', pen: 232, vel: 1120, dmg: 165 }
    ]
  },
  {
    id: 'ger_tiger_h1',
    nation: 'GER',
    branch: 'heavy',
    rank: 3,
    br: 5.7,
    name: 'Tiger H1',
    role: 'Heavy Tank',
    domain: 'ground',
    prereq: 'ger_pz4f2',
    rpCost: 11000,
    slCost: 36000,
    hp: 900,
    speed: 45,
    hpPerTon: 12.3,
    turretSpeed: 15,
    armor: { front: 102, side: 82, rear: 82, slope: 10 },
    gun: { caliber: 88, reload: 7.4, velocity: 773, pen: 165 },
    shells: [
      { code: 'PzGr 39', type: 'APHE', pen: 165, vel: 773, dmg: 280 },
      { code: 'Hl.Gr 39', type: 'HEAT', pen: 110, vel: 600, dmg: 260 }
    ]
  },
  {
    id: 'ger_leopard1',
    nation: 'GER',
    branch: 'medium',
    rank: 5,
    br: 8.0,
    name: 'Leopard 1',
    role: 'Main Battle Tank',
    domain: 'ground',
    prereq: 'ger_panther_a',
    rpCost: 33000,
    slCost: 115000,
    hp: 880,
    speed: 65,
    hpPerTon: 20.8,
    turretSpeed: 34,
    armor: { front: 70, side: 35, rear: 25, slope: 60 },
    gun: { caliber: 105, reload: 6.7, velocity: 1478, pen: 305 },
    shells: [
      { code: 'DM13', type: 'APDS', pen: 305, vel: 1478, dmg: 285 },
      { code: 'DM12', type: 'HEATFS', pen: 400, vel: 1173, dmg: 345 }
    ]
  },
  {
    id: 'ger_wirbelwind',
    nation: 'GER',
    branch: 'spaa',
    rank: 3,
    br: 3.7,
    name: 'Flakpanzer IV Wirbelwind',
    role: 'SPAA Quad 20mm',
    domain: 'ground',
    prereq: null,
    rpCost: 3900,
    slCost: 12500,
    hp: 420,
    speed: 40,
    hpPerTon: 13.6,
    turretSpeed: 50,
    armor: { front: 50, side: 30, rear: 20, slope: 12 },
    gun: { caliber: 20, reload: 0.14, velocity: 900, pen: 48 },
    shells: [
      { code: 'PzGr 40', type: 'APCR', pen: 48, vel: 1050, dmg: 32 }
    ]
  },
  {
    id: 'ger_bf109f4',
    nation: 'GER',
    branch: 'fighter',
    rank: 3,
    br: 4.0,
    name: 'Bf 109 F-4',
    role: 'Fighter',
    domain: 'air',
    prereq: null,
    rpCost: 6000,
    slCost: 20000,
    hp: 340,
    speed: 670,
    climbRate: 22,
    turnTime: 18,
    gun: { caliber: 20, reload: 0.14, velocity: 800, pen: 34 },
    shells: [
      { code: '20mm Minengeschoß', type: 'HEI', pen: 34, vel: 800, dmg: 52 }
    ],
    ordnance: { bombs: 1, bombDmg: 600 }
  },
  {
    id: 'ger_me262',
    nation: 'GER',
    branch: 'fighter',
    rank: 5,
    br: 7.0,
    name: 'Me 262 A-1a Schwalbe',
    role: 'Jet Fighter',
    domain: 'air',
    prereq: 'ger_bf109f4',
    rpCost: 28000,
    slCost: 98000,
    hp: 430,
    speed: 870,
    climbRate: 20,
    turnTime: 24,
    gun: { caliber: 30, reload: 0.18, velocity: 540, pen: 45 },
    shells: [
      { code: '4x 30mm MK 108', type: 'HEI', pen: 45, vel: 540, dmg: 85 }
    ],
    ordnance: { bombs: 2, bombDmg: 600 }
  },
  {
    id: 'ger_ju87d',
    nation: 'GER',
    branch: 'strike',
    rank: 2,
    br: 2.3,
    name: 'Ju 87 D-3 Stuka',
    role: 'Dive Bomber',
    domain: 'air',
    prereq: null,
    rpCost: 2100,
    slCost: 7500,
    hp: 380,
    speed: 410,
    climbRate: 9,
    turnTime: 25,
    gun: { caliber: 7.92, reload: 0.12, velocity: 850, pen: 15 },
    shells: [
      { code: 'MG 17 AP-T', type: 'AP', pen: 15, vel: 850, dmg: 22 }
    ],
    ordnance: { bombs: 3, bombDmg: 1000 }
  },

  // ===================== USSR (10 Vehicles) =====================
  {
    id: 'ussr_bt5',
    nation: 'USSR',
    branch: 'light',
    rank: 1,
    br: 1.3,
    name: 'BT-5',
    role: 'Light Tank',
    domain: 'ground',
    prereq: null,
    rpCost: 0,
    slCost: 0,
    hp: 310,
    speed: 68,
    hpPerTon: 34.8,
    turretSpeed: 22,
    armor: { front: 13, side: 13, rear: 13, slope: 30 },
    gun: { caliber: 45, reload: 3.6, velocity: 760, pen: 70 },
    shells: [
      { code: 'BR-240', type: 'APHE', pen: 70, vel: 760, dmg: 115 },
      { code: 'O-240', type: 'HE', pen: 8, vel: 335, dmg: 135 }
    ]
  },
  {
    id: 'ussr_pt76b',
    nation: 'USSR',
    branch: 'light',
    rank: 4,
    br: 5.3,
    name: 'PT-76B',
    role: 'Amphibious Light',
    domain: 'ground',
    prereq: 'ussr_bt5',
    rpCost: 9800,
    slCost: 32000,
    hp: 430,
    speed: 44,
    hpPerTon: 16.4,
    turretSpeed: 24,
    armor: { front: 14, side: 14, rear: 7, slope: 80 },
    gun: { caliber: 76, reload: 5.8, velocity: 680, pen: 200 },
    shells: [
      { code: 'BK-354M', type: 'HEATFS', pen: 200, vel: 740, dmg: 210 },
      { code: 'BR-354N', type: 'APCR', pen: 152, vel: 950, dmg: 145 }
    ]
  },
  {
    id: 'ussr_t34_1942',
    nation: 'USSR',
    branch: 'medium',
    rank: 2,
    br: 3.7,
    name: 'T-34 (1942)',
    role: 'Medium Tank',
    domain: 'ground',
    prereq: null,
    rpCost: 2600,
    slCost: 9500,
    hp: 540,
    speed: 49,
    hpPerTon: 17.5,
    turretSpeed: 25,
    armor: { front: 45, side: 45, rear: 40, slope: 60 },
    gun: { caliber: 76, reload: 5.9, velocity: 662, pen: 98 },
    shells: [
      { code: 'BR-350B', type: 'APHE', pen: 98, vel: 662, dmg: 195 },
      { code: 'BR-350P', type: 'APCR', pen: 125, vel: 950, dmg: 135 }
    ]
  },
  {
    id: 'ussr_t44',
    nation: 'USSR',
    branch: 'medium',
    rank: 4,
    br: 6.7,
    name: 'T-44',
    role: 'Medium Tank',
    domain: 'ground',
    prereq: 'ussr_t34_1942',
    rpCost: 16500,
    slCost: 54000,
    hp: 730,
    speed: 60,
    hpPerTon: 16.3,
    turretSpeed: 24,
    armor: { front: 90, side: 75, rear: 45, slope: 60 },
    gun: { caliber: 85, reload: 7.2, velocity: 792, pen: 148 },
    shells: [
      { code: 'BR-365A', type: 'APHE', pen: 148, vel: 792, dmg: 255 },
      { code: 'BR-367P', type: 'APCR', pen: 195, vel: 1030, dmg: 170 }
    ]
  },
  {
    id: 'ussr_is2',
    nation: 'USSR',
    branch: 'heavy',
    rank: 4,
    br: 6.3,
    name: 'IS-2 (1944)',
    role: 'Heavy Tank',
    domain: 'ground',
    prereq: 'ussr_t34_1942',
    rpCost: 15000,
    slCost: 49000,
    hp: 920,
    speed: 37,
    hpPerTon: 13.0,
    turretSpeed: 14,
    armor: { front: 120, side: 90, rear: 60, slope: 60 },
    gun: { caliber: 122, reload: 13.5, velocity: 781, pen: 205 },
    shells: [
      { code: 'BR-471B', type: 'APHE', pen: 205, vel: 781, dmg: 410 },
      { code: 'OF-471', type: 'HE', pen: 37, vel: 795, dmg: 450 }
    ]
  },
  {
    id: 'ussr_t54',
    nation: 'USSR',
    branch: 'medium',
    rank: 5,
    br: 8.0,
    name: 'T-54 (1949)',
    role: 'Main Battle Tank',
    domain: 'ground',
    prereq: 'ussr_t44',
    rpCost: 32500,
    slCost: 112000,
    hp: 940,
    speed: 50,
    hpPerTon: 14.4,
    turretSpeed: 20,
    armor: { front: 120, side: 80, rear: 45, slope: 60 },
    gun: { caliber: 100, reload: 7.8, velocity: 887, pen: 239 },
    shells: [
      { code: 'BR-412D', type: 'APCBC', pen: 239, vel: 887, dmg: 295 },
      { code: '3BK5', type: 'HEATFS', pen: 380, vel: 900, dmg: 340 }
    ]
  },
  {
    id: 'ussr_zsu37',
    nation: 'USSR',
    branch: 'spaa',
    rank: 3,
    br: 3.7,
    name: 'ZSU-37',
    role: 'SPAA 37mm',
    domain: 'ground',
    prereq: null,
    rpCost: 3800,
    slCost: 12000,
    hp: 340,
    speed: 45,
    hpPerTon: 13.3,
    turretSpeed: 36,
    armor: { front: 15, side: 10, rear: 10, slope: 20 },
    gun: { caliber: 37, reload: 0.35, velocity: 880, pen: 64 },
    shells: [
      { code: 'BR-167', type: 'AP', pen: 64, vel: 880, dmg: 52 }
    ]
  },
  {
    id: 'ussr_yak3',
    nation: 'USSR',
    branch: 'fighter',
    rank: 3,
    br: 4.3,
    name: 'Yak-3',
    role: 'Fighter',
    domain: 'air',
    prereq: null,
    rpCost: 6200,
    slCost: 21000,
    hp: 335,
    speed: 655,
    climbRate: 21,
    turnTime: 17,
    gun: { caliber: 20, reload: 0.14, velocity: 820, pen: 32 },
    shells: [
      { code: '20mm ShVAK FI-T', type: 'HEI', pen: 32, vel: 820, dmg: 48 }
    ],
    ordnance: { bombs: 0, bombDmg: 0 }
  },
  {
    id: 'ussr_mig15',
    nation: 'USSR',
    branch: 'fighter',
    rank: 5,
    br: 8.0,
    name: 'MiG-15bis',
    role: 'Jet Fighter',
    domain: 'air',
    prereq: 'ussr_yak3',
    rpCost: 34500,
    slCost: 122000,
    hp: 435,
    speed: 1076,
    climbRate: 50,
    turnTime: 20,
    gun: { caliber: 37, reload: 0.22, velocity: 690, pen: 48 },
    shells: [
      { code: '37mm N-37D + 23mm', type: 'HEI', pen: 48, vel: 690, dmg: 92 }
    ],
    ordnance: { bombs: 2, bombDmg: 550 }
  },
  {
    id: 'ussr_il2',
    nation: 'USSR',
    branch: 'strike',
    rank: 2,
    br: 3.0,
    name: 'IL-2 (1942) Sturmovik',
    role: 'Attack Aircraft',
    domain: 'air',
    prereq: null,
    rpCost: 2900,
    slCost: 10000,
    hp: 490,
    speed: 425,
    climbRate: 10,
    turnTime: 23,
    gun: { caliber: 23, reload: 0.16, velocity: 905, pen: 42 },
    shells: [
      { code: '23mm VYa-23 API', type: 'API', pen: 42, vel: 905, dmg: 60 }
    ],
    ordnance: { bombs: 4, bombDmg: 650 }
  }
];

export function getVehicleById(id) {
  return VEHICLES.find(v => v.id === id) || VEHICLES[0];
}

export function getVehiclesByNation(nation) {
  return VEHICLES.filter(v => v.nation === nation);
}
