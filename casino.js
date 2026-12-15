/* DST CASINO — Unified Clicker, Slots & CS2 Upgrader Engine (v4) */
(function (global) {
    "use strict";

    const SAVE_KEY = "dstCasinoSaveV3";
    const LEGACY_BALANCE_KEY = "dstCasinoBalance";
    const LEGACY_STATS_KEY = "dstCasinoStats";
    const MUTE_KEY = "dstCasinoMuted";

    const START_BALANCE = 50;
    const MIN_BET = 10;
    const MAX_COINS = 1e15;
    const MAX_OFFLINE_SECONDS = 7200;
    const MAX_INVENTORY = 60;
    const MIN_UPGRADE_CHANCE = 1;
    const MAX_UPGRADE_CHANCE = 85;

    const BASE_SYMBOLS = [
        { id: "rifle",  icon: "rifle",     name: "Винтовка", weight: 28, tripleMult: 6 },
        { id: "target", icon: "crosshair", name: "Прицел",   weight: 28, tripleMult: 6 },
        { id: "c4",     icon: "c4",        name: "C4",       weight: 22, tripleMult: 10 },
        { id: "skull",  icon: "skull",     name: "Череп",    weight: 17, tripleMult: 18 },
        { id: "knife",  icon: "knife",     name: "Нож",      weight: 5,  tripleMult: 100, rare: true }
    ];
    const LEGACY_SYMBOL_MAP = {
        "🔫": "rifle",
        "🎯": "target",
        "💣": "c4",
        "☠️": "skull",
        "🔪": "knife"
    };
    const VALID_SYMBOLS = BASE_SYMBOLS.map(s => s.id);
    const VALID_SYMBOL_SET = new Set(VALID_SYMBOLS);
    const SYMBOL_MAP = Object.create(null);
    BASE_SYMBOLS.forEach(s => { SYMBOL_MAP[s.id] = s; });

    function normalizeSymbolId(raw) {
        if (typeof raw !== "string") return null;
        if (VALID_SYMBOL_SET.has(raw)) return raw;
        if (LEGACY_SYMBOL_MAP[raw]) return LEGACY_SYMBOL_MAP[raw];
        return null;
    }

    const BET_PRESETS = [10, 50, 250, 1000, 10000, 100000, 1000000];

    const UPGRADES = [
        {
            id: "tapPower",
            name: "Сила тапа",
            icon: "zap",
            desc: "Увеличивает базовый доход за каждый клик в тапалке",
            baseCost: 15,
            growth: 1.42,
            maxLevel: Infinity
        },
        {
            id: "autoTap",
            name: "Боты-кликеры",
            icon: "cpu",
            desc: "Пассивный доход D1LDOCOIN каждую секунду на всех вкладках",
            baseCost: 40,
            growth: 1.46,
            maxLevel: Infinity
        },
        {
            id: "crit",
            name: "Хедшот-крит",
            icon: "crosshair",
            desc: "Шанс и сила критического клика (от ×5 до ×10)",
            baseCost: 120,
            growth: 1.72,
            maxLevel: 15
        },
        {
            id: "slotLuck",
            name: "Удача слота и апгрейда",
            icon: "percent",
            desc: "Повышает шанс редких символов, выплаты слота (+5% за ур.) и RTP апгрейдера",
            baseCost: 200,
            growth: 1.88,
            maxLevel: 10
        },
        {
            id: "turbo",
            name: "Турбо-барабаны",
            icon: "fast-forward",
            desc: "Ускоряет вращение слота; на 3 ур. открывает авто-спин",
            baseCost: 350,
            growth: 2.25,
            maxLevel: 5
        },
        {
            id: "combo",
            name: "Комбо-разгон",
            icon: "activity",
            desc: "Повышает максимум множителя Fever за быстрые клики (до ×5)",
            baseCost: 450,
            growth: 1.95,
            maxLevel: 6
        }
    ];

    const PERKS = [
        {
            id: "startCash",
            name: "Стартовый капитал",
            icon: "briefcase",
            desc: "Монеты сразу после каждого Ребитха (500 → 1.5K → 4.5K → 13.5K → 40.5K)",
            cost: 1,
            maxLevel: 5
        },
        {
            id: "extraSlot",
            name: "+1 слот скинов",
            icon: "layers",
            desc: "Позволяет экипировать больше CS2-скинов одновременно (до 5)",
            cost: 2,
            maxLevel: 2
        },
        {
            id: "offlineBoost",
            name: "Офлайн-ферма",
            icon: "moon",
            desc: "Повышает доход во время отсутствия с 25% до 100%",
            cost: 1,
            maxLevel: 4
        }
    ];

    const RARITIES = {
        common:    { label: "Common",    rank: 1 },
        rare:      { label: "Rare",      rank: 2 },
        epic:      { label: "Epic",      rank: 3 },
        legendary: { label: "Legendary", rank: 4 },
        mythic:    { label: "Mythic",    rank: 5 }
    };

    // Full 18-skin CS2 progression catalog (buy directly in Shop OR roll up in Upgrader)
    // Preserves all 12 legacy v3 skinIds for lossless save migration.
    const SKIN_LIST = [
        { id: "p250_sand",         weapon: "P250",           skin: "Песчаная буря",    icon: "pistol", rarity: "common",    price: 250,      mult: 1.15 },
        { id: "mp9_phosphor",      weapon: "MP9",            skin: "Фосфор",           icon: "smg",    rarity: "common",    price: 500,      mult: 1.28 },
        { id: "glock_steel",       weapon: "Glock-18",       skin: "Воронёная сталь",  icon: "pistol", rarity: "rare",      price: 1000,     mult: 1.45 },
        { id: "usp_orion",         weapon: "USP-S",          skin: "Орион",            icon: "pistol", rarity: "rare",      price: 2200,     mult: 1.75 },
        { id: "ak_redline",        weapon: "AK-47",          skin: "Красная линия",    icon: "rifle",  rarity: "epic",      price: 4500,     mult: 2.15 },
        { id: "deagle_blaze",      weapon: "Desert Eagle",   skin: "Пламя",            icon: "pistol", rarity: "epic",      price: 9000,     mult: 2.65 },
        { id: "awp_asiimov",       weapon: "AWP",            skin: "Азимов",           icon: "sniper", rarity: "legendary", price: 18000,    mult: 3.30 },
        { id: "m4_howl",           weapon: "M4A4",           skin: "Вой",              icon: "rifle",  rarity: "legendary", price: 38000,    mult: 4.20 },
        { id: "stiletto_urban",    weapon: "Stiletto Knife", skin: "Городская маска",  icon: "knife",  rarity: "legendary", price: 75000,    mult: 5.50 },
        { id: "karambit_fade",     weapon: "Karambit",       skin: "Градиент",         icon: "knife",  rarity: "mythic",    price: 150000,   mult: 7.20 },
        { id: "ak_wildlotus",      weapon: "AK-47",          skin: "Дикий лотос",      icon: "rifle",  rarity: "legendary", price: 320000,   mult: 9.50 },
        { id: "awp_dlore",         weapon: "AWP",            skin: "Dragon Lore",      icon: "sniper", rarity: "mythic",    price: 680000,   mult: 12.5 },
        { id: "gloves_vice",       weapon: "Sport Gloves",   skin: "Vice",             icon: "gloves", rarity: "epic",      price: 1400000,  mult: 16.0 },
        { id: "m9_doppler",        weapon: "M9 Bayonet",     skin: "Doppler Black P.", icon: "knife",  rarity: "mythic",    price: 2800000,  mult: 21.0 },
        { id: "gloves_pandora",    weapon: "Sport Gloves",   skin: "Pandora's Box",    icon: "gloves", rarity: "legendary", price: 6000000,  mult: 28.0 },
        { id: "butterfly_emerald", weapon: "Butterfly",      skin: "Изумруд",          icon: "knife",  rarity: "mythic",    price: 13000000, mult: 36.0 },
        { id: "gloves_hedgemaze",  weapon: "Sport Gloves",   skin: "Hedge Maze FN",    icon: "gloves", rarity: "mythic",    price: 26000000, mult: 48.0 },
        { id: "karambit_bluegem",  weapon: "Karambit",       skin: "Blue Gem #387",    icon: "knife",  rarity: "mythic",    price: 55000000, mult: 65.0 }
    ];

    const SKINS = Object.create(null);
    SKIN_LIST.forEach(s => {
        s.name = s.weapon + " | " + s.skin;
        s.sell = Math.floor(s.price * 0.7);
        SKINS[s.id] = s;
    });

    const ACHIEVEMENTS = [
        { id: "Начало лудоприключения",                                     label: "Начало лудоприключения",                                     reward: 50,     check: st => st.stats.spins >= 1 },
        { id: "Ебать ты пень🪵 (5 прокруток — случайности не случайны)",    label: "Ебать ты пень (5 прокруток — случайности не случайны)",      reward: 150,    check: st => st.stats.spins >= 5 },
        { id: "Сделать 10 прокруток",                                       label: "Сделать 10 прокруток",                                       reward: 300,    check: st => st.stats.spins >= 10 },
        { id: "Игроман 😄 (50 прокруток)",                                  label: "Игроман (50 прокруток)",                                     reward: 2000,   check: st => st.stats.spins >= 50 },
        { id: "Квартира админа в центре москвы♿ (10000 прокруток)",        label: "Квартира админа в центре Москвы (10 000 прокруток)",         reward: 500000, check: st => st.stats.spins >= 10000 },
        { id: "еееесть блять (1 победа)",                                   label: "Есть победа (1 джекпот)",                                    reward: 200,    check: st => st.stats.wins >= 1 },
        { id: "Везунчик! (5 побед)",                                        label: "Везунчик (5 побед)",                                         reward: 1500,   check: st => st.stats.wins >= 5 },
        { id: "ъэ 67 хэхъэ (67 побед 👀)",                                  label: "ъэ 67 хэхъэ (67 побед)",                                     reward: 67000,  check: st => st.stats.wins >= 67 },
        { id: "Почти-ДОДЕП... (5 пар в слоте)",                             label: "Почти-додеп (5 пар в слоте)",                                reward: 250,    check: st => st.stats.almost >= 5 },
        { id: "Король додэпа (1000 промахов)",                              label: "Король додепа (1 000 промахов)",                             reward: 50000,  check: st => st.stats.losses >= 1000 },
        { id: "Коллекционер арсенала 🔫",                                   label: "Коллекционер арсенала (все 5 символов)",                     reward: 500,    check: st => st.stats.symbolsSeen.size === VALID_SYMBOLS.length },
        { id: "Спидранер тапов (100 кликов)",                               label: "Спидранер тапов (100 кликов)",                               reward: 200,    check: st => st.stats.taps >= 100 },
        { id: "Первый апгрейд ⏫",                                          label: "Первый апгрейд",                                             reward: 400,    check: st => st.stats.upgradesWon >= 1 },
        { id: "Снайпер апгрейдера (победа при шансе <15%)",                 label: "Снайпер апгрейдера (победа при шансе <15%)",                 reward: 5000,   check: st => st.stats.lowChanceWin >= 1 },
        { id: "Первое перерождение ♻️",                                     label: "Первый Ребитх",                                              reward: 1000,   check: st => st.rebirths >= 1 },
        { id: "Легендарный дроп 🔪",                                        label: "Легендарный дроп",                                           reward: 5000,   check: st => st.inventory.some(it => { const s = SKINS[it.skinId]; return s && (s.rarity === "legendary" || s.rarity === "mythic"); }) },
        { id: "Миллионер D1LDOCOIN (1M за всё время)",                      label: "Миллионер D1LDOCOIN (1M за всё время)",                      reward: 25000,  check: st => st.lifetimeCoins >= 1000000 }
    ];
    const ACHIEVEMENT_MAP = Object.create(null);
    ACHIEVEMENTS.forEach(a => { ACHIEVEMENT_MAP[a.id] = a; });
    const VALID_ACHIEVEMENT_SET = new Set(ACHIEVEMENTS.map(a => a.id));

    // ---------- Storage detection ----------
    let storageAvailable = (function detectStorage() {
        try {
            const k = "__dst_casino_v4_test__";
            global.localStorage.setItem(k, "1");
            global.localStorage.removeItem(k);
            return true;
        } catch (_) {
            return false;
        }
    })();

    let memoryState = null;
    let memoryMuted = false;

    function sanitizeInt(raw, max) {
        const cap = typeof max === "number" ? max : MAX_COINS;
        if (raw === null || raw === undefined || typeof raw === "boolean") return 0;
        if (typeof raw === "string" && raw.trim() === "") return 0;
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0) return 0;
        return Math.min(Math.floor(n), cap);
    }

    function makeUid() {
        return "sk_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    }

    function createDefaultState() {
        return {
            version: 4,
            balance: START_BALANCE,
            lifetimeCoins: START_BALANCE,
            bet: MIN_BET,
            upgrades: {
                tapPower: 0,
                autoTap: 0,
                crit: 0,
                slotLuck: 0,
                turbo: 0,
                combo: 0
            },
            rebirths: 0,
            tokens: 0,
            perks: {
                startCash: 0,
                extraSlot: 0,
                offlineBoost: 0
            },
            inventory: [],
            equipped: [],
            upgradeHistory: [],
            stats: {
                spins: 0,
                wins: 0,
                almost: 0,
                losses: 0,
                taps: 0,
                upgradesTried: 0,
                upgradesWon: 0,
                lowChanceWin: 0,
                missStreak: 0,
                symbolsSeen: new Set(),
                achievements: new Set()
            },
            lastSavedAt: Date.now()
        };
    }

    function sanitizeState(raw) {
        const st = createDefaultState();
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return st;

        st.balance = sanitizeInt(raw.balance);
        st.lifetimeCoins = Math.max(st.balance, sanitizeInt(raw.lifetimeCoins));
        st.bet = Math.max(MIN_BET, sanitizeInt(raw.bet) || MIN_BET);
        st.rebirths = sanitizeInt(raw.rebirths, 100);
        st.tokens = sanitizeInt(raw.tokens, 10000);

        if (raw.upgrades && typeof raw.upgrades === "object") {
            UPGRADES.forEach(u => {
                const cap = Number.isFinite(u.maxLevel) ? u.maxLevel : 500;
                st.upgrades[u.id] = sanitizeInt(raw.upgrades[u.id], cap);
            });
        }

        if (raw.perks && typeof raw.perks === "object") {
            PERKS.forEach(p => {
                st.perks[p.id] = sanitizeInt(raw.perks[p.id], p.maxLevel);
            });
        }

        if (Array.isArray(raw.inventory)) {
            const seenUid = new Set();
            raw.inventory.slice(0, MAX_INVENTORY).forEach(it => {
                if (!it || typeof it !== "object") return;
                if (typeof it.skinId !== "string" || !SKINS[it.skinId]) return;
                const uid = (typeof it.uid === "string" && it.uid.trim() && !seenUid.has(it.uid))
                    ? it.uid.trim().slice(0, 40)
                    : makeUid();
                seenUid.add(uid);
                st.inventory.push({ uid, skinId: it.skinId });
            });
        }

        const invUidSet = new Set(st.inventory.map(it => it.uid));
        const maxSlots = getMaxEquipSlots(st);
        if (Array.isArray(raw.equipped)) {
            const eqSet = new Set();
            raw.equipped.forEach(uid => {
                if (st.equipped.length >= maxSlots) return;
                if (typeof uid === "string" && invUidSet.has(uid) && !eqSet.has(uid)) {
                    eqSet.add(uid);
                    st.equipped.push(uid);
                }
            });
        }

        if (Array.isArray(raw.upgradeHistory)) {
            raw.upgradeHistory.slice(0, 12).forEach(entry => {
                if (!entry || typeof entry !== "object") return;
                if (typeof entry.skinId !== "string" || !SKINS[entry.skinId]) return;
                const ch = Number(entry.chance);
                st.upgradeHistory.push({
                    skinId: entry.skinId,
                    won: Boolean(entry.won),
                    chance: Number.isFinite(ch) ? Math.max(0, Math.min(100, ch)) : 0
                });
            });
        }

        if (raw.stats && typeof raw.stats === "object") {
            st.stats.spins = sanitizeInt(raw.stats.spins);
            st.stats.wins = sanitizeInt(raw.stats.wins);
            st.stats.almost = sanitizeInt(raw.stats.almost);
            st.stats.losses = sanitizeInt(raw.stats.losses);
            st.stats.taps = sanitizeInt(raw.stats.taps);
            st.stats.upgradesTried = sanitizeInt(raw.stats.upgradesTried);
            st.stats.upgradesWon = sanitizeInt(raw.stats.upgradesWon);
            st.stats.lowChanceWin = sanitizeInt(raw.stats.lowChanceWin);
            st.stats.missStreak = sanitizeInt(raw.stats.missStreak, 100);

            if (Array.isArray(raw.stats.symbolsSeen)) {
                raw.stats.symbolsSeen.forEach(sym => {
                    const norm = normalizeSymbolId(sym);
                    if (norm) st.stats.symbolsSeen.add(norm);
                });
            }
            if (Array.isArray(raw.stats.achievements)) {
                raw.stats.achievements.forEach(id => {
                    if (typeof id === "string" && VALID_ACHIEVEMENT_SET.has(id)) {
                        st.stats.achievements.add(id);
                    }
                });
            }
        }

        const savedTs = Number(raw.lastSavedAt);
        st.lastSavedAt = (Number.isFinite(savedTs) && savedTs > 0 && savedTs <= Date.now() + 60000)
            ? savedTs
            : Date.now();

        return st;
    }

    function serializeState(st) {
        return {
            version: 4,
            balance: st.balance,
            lifetimeCoins: st.lifetimeCoins,
            bet: st.bet,
            upgrades: st.upgrades,
            rebirths: st.rebirths,
            tokens: st.tokens,
            perks: st.perks,
            inventory: st.inventory,
            equipped: st.equipped,
            upgradeHistory: st.upgradeHistory.slice(0, 12),
            stats: {
                spins: st.stats.spins,
                wins: st.stats.wins,
                almost: st.stats.almost,
                losses: st.stats.losses,
                taps: st.stats.taps,
                upgradesTried: st.stats.upgradesTried,
                upgradesWon: st.stats.upgradesWon,
                lowChanceWin: st.stats.lowChanceWin,
                missStreak: st.stats.missStreak,
                symbolsSeen: Array.from(st.stats.symbolsSeen),
                achievements: Array.from(st.stats.achievements)
            },
            lastSavedAt: Date.now()
        };
    }

    function migrateLegacyIfPresent() {
        if (!storageAvailable) return null;
        try {
            const oldBal = global.localStorage.getItem(LEGACY_BALANCE_KEY);
            const oldStatsRaw = global.localStorage.getItem(LEGACY_STATS_KEY);
            if (oldBal === null && oldStatsRaw === null) return null;
            const st = createDefaultState();
            if (oldBal !== null) {
                st.balance = sanitizeInt(oldBal);
                st.lifetimeCoins = Math.max(START_BALANCE, st.balance);
            }
            if (oldStatsRaw !== null) {
                try {
                    const parsed = JSON.parse(oldStatsRaw);
                    if (parsed && typeof parsed === "object") {
                        st.stats.spins = sanitizeInt(parsed.spins);
                        st.stats.wins = sanitizeInt(parsed.wins);
                        st.stats.almost = sanitizeInt(parsed.almost);
                        st.stats.losses = sanitizeInt(parsed.losses);
                        if (Array.isArray(parsed.symbolsSeen)) {
                            parsed.symbolsSeen.forEach(s => {
                                const norm = normalizeSymbolId(s);
                                if (norm) st.stats.symbolsSeen.add(norm);
                            });
                        }
                        if (Array.isArray(parsed.achievements)) {
                            parsed.achievements.forEach(a => { if (VALID_ACHIEVEMENT_SET.has(a)) st.stats.achievements.add(a); });
                        }
                    }
                } catch (_) {}
            }
            return st;
        } catch (_) {
            return null;
        }
    }

    function loadState() {
        if (storageAvailable) {
            try {
                const raw = global.localStorage.getItem(SAVE_KEY);
                if (raw !== null) {
                    const parsed = JSON.parse(raw);
                    memoryState = sanitizeState(parsed);
                    return memoryState;
                }
                const migrated = migrateLegacyIfPresent();
                memoryState = migrated || createDefaultState();
                saveState(memoryState);
                return memoryState;
            } catch (_) {
                if (!memoryState) memoryState = createDefaultState();
                return memoryState;
            }
        }
        if (!memoryState) memoryState = createDefaultState();
        return memoryState;
    }

    function saveState(st) {
        st.balance = sanitizeInt(st.balance);
        st.lifetimeCoins = Math.max(st.balance, sanitizeInt(st.lifetimeCoins));
        st.lastSavedAt = Date.now();
        memoryState = st;
        if (storageAvailable) {
            try {
                const payload = serializeState(st);
                global.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
                global.localStorage.setItem(LEGACY_BALANCE_KEY, String(st.balance));
            } catch (_) {
                storageAvailable = false;
            }
        }
        return st;
    }

    function hardResetState() {
        const fresh = createDefaultState();
        memoryState = fresh;
        if (storageAvailable) {
            try {
                global.localStorage.removeItem(SAVE_KEY);
                global.localStorage.removeItem(LEGACY_BALANCE_KEY);
                global.localStorage.removeItem(LEGACY_STATS_KEY);
            } catch (_) {
                storageAvailable = false;
            }
        }
        saveState(fresh);
        return fresh;
    }

    function loadMuted() {
        if (storageAvailable) {
            try {
                const raw = global.localStorage.getItem(MUTE_KEY);
                if (raw === null) return memoryMuted;
                memoryMuted = raw === "1" || raw === "true";
                return memoryMuted;
            } catch (_) {
                storageAvailable = false;
                return memoryMuted;
            }
        }
        return memoryMuted;
    }

    function saveMuted(flag) {
        memoryMuted = Boolean(flag);
        if (storageAvailable) {
            try {
                global.localStorage.setItem(MUTE_KEY, memoryMuted ? "1" : "0");
            } catch (_) {
                storageAvailable = false;
            }
        }
        return memoryMuted;
    }

    // ---------- Economy & Formatting Formulas ----------
    function formatCoins(num) {
        const n = Math.floor(Number(num) || 0);
        const abs = Math.abs(n);
        const sign = n < 0 ? "-" : "";
        if (abs < 10000) {
            return sign + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
        }
        const units = [
            { v: 1e12, s: "T" },
            { v: 1e9,  s: "B" },
            { v: 1e6,  s: "M" },
            { v: 1e3,  s: "K" }
        ];
        for (let i = 0; i < units.length; i++) {
            if (abs >= units[i].v) {
                const val = abs / units[i].v;
                const digits = val >= 100 ? 0 : (val >= 10 ? 1 : 2);
                const formatted = val.toFixed(digits).replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
                return sign + formatted + units[i].s;
            }
        }
        return sign + String(abs);
    }

    function formatExact(num) {
        return Math.floor(Number(num) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
    }

    function getMaxEquipSlots(st) {
        return 3 + (st.perks ? (st.perks.extraSlot || 0) : 0);
    }

    function getSkinMultiplier(st) {
        let bonus = 0;
        const map = Object.create(null);
        st.inventory.forEach(it => { map[it.uid] = it.skinId; });
        st.equipped.forEach(uid => {
            const skin = SKINS[map[uid]];
            if (skin) bonus += (skin.mult - 1);
        });
        return 1 + bonus;
    }

    function getRebirthIncomeMult(st) {
        return Math.pow(2, st.rebirths || 0);
    }

    function getTotalMultiplier(st) {
        return getRebirthIncomeMult(st) * getSkinMultiplier(st);
    }

    function getBaseTapPower(st) {
        const lvl = st.upgrades.tapPower || 0;
        return 1 + lvl + Math.floor(lvl * lvl * 0.35);
    }

    function getTapGain(st, comboMult, feverBoost) {
        const c = comboMult || 1;
        const f = feverBoost || 1;
        return Math.max(1, Math.floor(getBaseTapPower(st) * getTotalMultiplier(st) * c * f));
    }

    function getBaseAutoCps(st) {
        const lvl = st.upgrades.autoTap || 0;
        if (lvl <= 0) return 0;
        return Math.floor(lvl * 1.5 + lvl * lvl * 0.4);
    }

    function getPassivePerSec(st, feverBoost) {
        const base = getBaseAutoCps(st);
        if (base <= 0) return 0;
        return Math.floor(base * getTotalMultiplier(st) * (feverBoost || 1));
    }

    function getCritChance(st) {
        const lvl = st.upgrades.crit || 0;
        return Math.min(0.50, 0.05 + lvl * 0.03);
    }

    function getCritMultiplier(st) {
        const lvl = st.upgrades.crit || 0;
        return 5 + Math.floor(lvl / 3);
    }

    function getMaxCombo(st) {
        const lvl = st.upgrades.combo || 0;
        return 2.0 + lvl * 0.5;
    }

    function getSlotSpinDurationMs(st) {
        const table = [1950, 1500, 1100, 820, 580, 420];
        const lvl = Math.min(table.length - 1, st.upgrades.turbo || 0);
        return table[lvl];
    }

    function isAutoSpinUnlocked(st) {
        return (st.upgrades.turbo || 0) >= 3;
    }

    function getPityThreshold(st) {
        const luck = st.upgrades.slotLuck || 0;
        return Math.max(5, 10 - Math.floor(luck / 2));
    }

    function getSlotPayoutMult(st) {
        return Number((1 + (st.rebirths || 0) * 0.15 + (st.upgrades.slotLuck || 0) * 0.05).toFixed(2));
    }

    function getSymbolPool(st) {
        const luck = st.upgrades.slotLuck || 0;
        return [
            { id: "rifle",  icon: "rifle",     weight: Math.max(18, 28 - luck * 0.7), tripleMult: 6 },
            { id: "target", icon: "crosshair", weight: Math.max(18, 28 - luck * 0.7), tripleMult: 6 },
            { id: "c4",     icon: "c4",        weight: 22 + luck * 0.4,               tripleMult: 10 },
            { id: "skull",  icon: "skull",     weight: 17 + luck * 0.4,               tripleMult: 18 },
            { id: "knife",  icon: "knife",     weight: 5  + luck * 0.6,               tripleMult: 100, rare: true }
        ];
    }

    // ---------- Upgrader Math ----------
    function getUpgraderEfficiency(st) {
        // 0.95 base RTP, up to 1.00 (0% edge) at slotLuck lvl 10
        const luck = Math.min(10, st.upgrades.slotLuck || 0);
        return 0.95 + luck * 0.005;
    }

    function calcUpgradeChance(st, inputValue, targetPrice) {
        const inp = Math.max(0, Number(inputValue) || 0);
        const tgt = Math.max(0, Number(targetPrice) || 0);
        if (inp <= 0 || tgt <= 0) {
            return { valid: false, chance: 0, multiplier: 0, reason: "select" };
        }
        if (tgt <= inp) {
            return { valid: false, chance: 0, multiplier: tgt / inp, reason: "target_too_cheap" };
        }
        const eff = getUpgraderEfficiency(st);
        const raw = (inp / tgt) * 100 * eff;
        if (raw < MIN_UPGRADE_CHANCE) {
            return { valid: false, chance: Number(raw.toFixed(2)), multiplier: tgt / inp, reason: "too_low" };
        }
        if (raw > MAX_UPGRADE_CHANCE) {
            return { valid: false, chance: Number(raw.toFixed(2)), multiplier: tgt / inp, reason: "too_high" };
        }
        return {
            valid: true,
            chance: Number(raw.toFixed(2)),
            multiplier: Number((tgt / inp).toFixed(2)),
            reason: "ok"
        };
    }

    function getUpgradeSingleCost(upg, level) {
        return Math.floor(upg.baseCost * Math.pow(upg.growth, level));
    }

    function getUpgradeBulkQuote(upg, currentLevel, mode, balance) {
        const maxBuyableByCap = Number.isFinite(upg.maxLevel)
            ? Math.max(0, upg.maxLevel - currentLevel)
            : 100;
        if (maxBuyableByCap <= 0) {
            return { count: 0, cost: 0, maxed: true };
        }
        const target = mode === "max"
            ? maxBuyableByCap
            : Math.min(Number(mode) || 1, maxBuyableByCap);

        if (mode === "max") {
            let count = 0;
            let total = 0;
            while (count < maxBuyableByCap) {
                const nextCost = getUpgradeSingleCost(upg, currentLevel + count);
                if (total + nextCost > balance) break;
                total += nextCost;
                count++;
            }
            if (count === 0) {
                return { count: 1, cost: getUpgradeSingleCost(upg, currentLevel), maxed: false, canAfford: false };
            }
            return { count, cost: total, maxed: false, canAfford: true };
        }

        let total = 0;
        for (let i = 0; i < target; i++) {
            total += getUpgradeSingleCost(upg, currentLevel + i);
        }
        return { count: target, cost: total, maxed: false, canAfford: balance >= total };
    }

    function getRebirthCost(rebirths) {
        return Math.floor(5000 * Math.pow(6, rebirths || 0));
    }

    function getRebirthStartCash(st) {
        const lvl = st.perks.startCash || 0;
        if (lvl <= 0) return START_BALANCE;
        return Math.floor(500 * Math.pow(3, lvl - 1));
    }

    function getOfflineRate(st) {
        const lvl = st.perks.offlineBoost || 0;
        return Math.min(1.0, 0.25 + lvl * 0.1875);
    }

    function claimOfflineEarnings(st) {
        const cps = getPassivePerSec(st, 1);
        if (cps <= 0) return null;
        const now = Date.now();
        const elapsedSec = Math.floor((now - st.lastSavedAt) / 1000);
        if (elapsedSec < 60) return null;
        const cappedSec = Math.min(elapsedSec, MAX_OFFLINE_SECONDS);
        const earned = Math.floor(cps * cappedSec * getOfflineRate(st));
        if (earned <= 0) return null;
        st.balance = sanitizeInt(st.balance + earned);
        st.lifetimeCoins = sanitizeInt(st.lifetimeCoins + earned);
        saveState(st);
        return { seconds: cappedSec, earned };
    }

    function equipBestSkins(st) {
        const maxSlots = getMaxEquipSlots(st);
        const sorted = st.inventory.slice().sort((a, b) => {
            const sa = SKINS[a.skinId];
            const sb = SKINS[b.skinId];
            return (sb ? sb.mult : 0) - (sa ? sa.mult : 0);
        });
        st.equipped = sorted.slice(0, maxSlots).map(it => it.uid);
        return st.equipped;
    }

    function sellUnequippedSkins(st) {
        const eqSet = new Set(st.equipped);
        let soldCount = 0;
        let revenue = 0;
        const kept = [];
        st.inventory.forEach(it => {
            if (eqSet.has(it.uid)) {
                kept.push(it);
            } else {
                const skin = SKINS[it.skinId];
                soldCount++;
                revenue += skin ? skin.sell : 0;
            }
        });
        st.inventory = kept;
        if (revenue > 0) {
            st.balance = sanitizeInt(st.balance + revenue);
            st.lifetimeCoins = sanitizeInt(st.lifetimeCoins + revenue);
        }
        return { soldCount, revenue };
    }

    function prefersReducedMotion() {
        return Boolean(
            global.matchMedia &&
            global.matchMedia("(prefers-reduced-motion: reduce)").matches
        );
    }

    global.DSTCasino = {
        SAVE_KEY,
        MUTE_KEY,
        START_BALANCE,
        MIN_BET,
        MAX_INVENTORY,
        MIN_UPGRADE_CHANCE,
        MAX_UPGRADE_CHANCE,
        BASE_SYMBOLS,
        VALID_SYMBOLS,
        SYMBOL_MAP,
        BET_PRESETS,
        UPGRADES,
        PERKS,
        RARITIES,
        SKIN_LIST,
        SKINS,
        ACHIEVEMENTS,
        ACHIEVEMENT_MAP,
        isStorageAvailable: function () { return storageAvailable; },
        sanitizeInt,
        makeUid,
        loadState,
        saveState,
        hardResetState,
        loadMuted,
        saveMuted,
        formatCoins,
        formatExact,
        getMaxEquipSlots,
        getSkinMultiplier,
        getRebirthIncomeMult,
        getTotalMultiplier,
        getBaseTapPower,
        getTapGain,
        getBaseAutoCps,
        getPassivePerSec,
        getCritChance,
        getCritMultiplier,
        getMaxCombo,
        getSlotSpinDurationMs,
        isAutoSpinUnlocked,
        getPityThreshold,
        getSlotPayoutMult,
        getSymbolPool,
        getUpgraderEfficiency,
        calcUpgradeChance,
        getUpgradeSingleCost,
        getUpgradeBulkQuote,
        getRebirthCost,
        getRebirthStartCash,
        getOfflineRate,
        claimOfflineEarnings,
        equipBestSkins,
        sellUnequippedSkins,
        prefersReducedMotion
    };
})(window);
