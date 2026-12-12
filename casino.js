/* DST CASINO — Shared persistence, sanitization & preferences (index.html + tap.html) */
(function (global) {
    "use strict";

    const BALANCE_KEY = "dstCasinoBalance";
    const STATS_KEY = "dstCasinoStats";
    const MUTE_KEY = "dstCasinoMuted";
    const START_BALANCE = 50;
    const SPIN_COST = 10;
    const VALID_SYMBOLS = ["🔫", "🎯", "💣", "☠️", "🔪"];
    const VALID_SYMBOL_SET = new Set(VALID_SYMBOLS);

    let storageAvailable = (function detectStorage() {
        try {
            const testKey = "__dst_casino_storage_test__";
            global.localStorage.setItem(testKey, "1");
            global.localStorage.removeItem(testKey);
            return true;
        } catch (_) {
            return false;
        }
    })();

    let memoryBalance = START_BALANCE;
    let memoryMuted = false;
    let memoryStats = createEmptyStats();

    function createEmptyStats() {
        return {
            spins: 0,
            wins: 0,
            almost: 0,
            losses: 0,
            symbolsSeen: new Set(),
            achievements: new Set()
        };
    }

    function cloneStats(src) {
        return {
            spins: src.spins,
            wins: src.wins,
            almost: src.almost,
            losses: src.losses,
            symbolsSeen: new Set(src.symbolsSeen),
            achievements: new Set(src.achievements)
        };
    }

    function sanitizeNonNegativeInt(raw) {
        if (raw === null || raw === undefined) return 0;
        if (typeof raw === "string" && raw.trim() === "") return 0;
        if (typeof raw === "boolean") return 0;
        const num = Number(raw);
        if (!Number.isFinite(num) || num < 0) return 0;
        return Math.min(Math.floor(num), Number.MAX_SAFE_INTEGER);
    }

    function loadBalance() {
        if (storageAvailable) {
            try {
                const saved = global.localStorage.getItem(BALANCE_KEY);
                if (saved === null) {
                    memoryBalance = START_BALANCE;
                    try {
                        global.localStorage.setItem(BALANCE_KEY, String(START_BALANCE));
                    } catch (_) {
                        storageAvailable = false;
                    }
                    return memoryBalance;
                }
                const clean = sanitizeNonNegativeInt(saved);
                memoryBalance = clean;
                if (saved !== String(clean)) {
                    try {
                        global.localStorage.setItem(BALANCE_KEY, String(clean));
                    } catch (_) {
                        storageAvailable = false;
                    }
                }
                return clean;
            } catch (_) {
                storageAvailable = false;
                return memoryBalance;
            }
        }
        return memoryBalance;
    }

    function saveBalance(value) {
        const clean = sanitizeNonNegativeInt(value);
        memoryBalance = clean;
        if (storageAvailable) {
            try {
                global.localStorage.setItem(BALANCE_KEY, String(clean));
            } catch (_) {
                storageAvailable = false;
            }
        }
        return clean;
    }

    function sanitizeStatsObject(parsed, validAchievements) {
        const clean = createEmptyStats();
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return clean;
        }
        clean.spins = sanitizeNonNegativeInt(parsed.spins);
        clean.wins = sanitizeNonNegativeInt(parsed.wins);
        clean.almost = sanitizeNonNegativeInt(parsed.almost);
        clean.losses = sanitizeNonNegativeInt(parsed.losses);

        if (Array.isArray(parsed.symbolsSeen)) {
            parsed.symbolsSeen.forEach(sym => {
                if (typeof sym === "string" && VALID_SYMBOL_SET.has(sym)) {
                    clean.symbolsSeen.add(sym);
                }
            });
        }

        const allowedSet = validAchievements instanceof Set
            ? validAchievements
            : (Array.isArray(validAchievements) ? new Set(validAchievements) : null);

        if (Array.isArray(parsed.achievements)) {
            parsed.achievements.forEach(name => {
                if (typeof name !== "string") return;
                const trimmed = name.trim();
                if (!trimmed || trimmed.length > 140) return;
                if (allowedSet && !allowedSet.has(name)) return;
                clean.achievements.add(name);
            });
        }

        return clean;
    }

    function loadStats(validAchievements) {
        if (storageAvailable) {
            try {
                const raw = global.localStorage.getItem(STATS_KEY);
                if (raw === null) {
                    memoryStats = createEmptyStats();
                    return cloneStats(memoryStats);
                }
                const parsed = JSON.parse(raw);
                memoryStats = sanitizeStatsObject(parsed, validAchievements);
                return cloneStats(memoryStats);
            } catch (_) {
                // Corrupted JSON or blocked storage: keep safe fallback
                return cloneStats(memoryStats);
            }
        }
        return cloneStats(memoryStats);
    }

    function saveStats(stats) {
        const clean = sanitizeStatsObject({
            spins: stats.spins,
            wins: stats.wins,
            almost: stats.almost,
            losses: stats.losses,
            symbolsSeen: Array.from(stats.symbolsSeen || []),
            achievements: Array.from(stats.achievements || [])
        });
        memoryStats = clean;

        if (storageAvailable) {
            try {
                const payload = {
                    spins: clean.spins,
                    wins: clean.wins,
                    almost: clean.almost,
                    losses: clean.losses,
                    symbolsSeen: Array.from(clean.symbolsSeen),
                    achievements: Array.from(clean.achievements)
                };
                global.localStorage.setItem(STATS_KEY, JSON.stringify(payload));
            } catch (_) {
                storageAvailable = false;
            }
        }
        return cloneStats(clean);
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

    function prefersReducedMotion() {
        return Boolean(
            global.matchMedia &&
            global.matchMedia("(prefers-reduced-motion: reduce)").matches
        );
    }

    global.DSTCasino = {
        BALANCE_KEY,
        STATS_KEY,
        MUTE_KEY,
        START_BALANCE,
        SPIN_COST,
        VALID_SYMBOLS,
        isStorageAvailable: function () { return storageAvailable; },
        sanitizeBalance: sanitizeNonNegativeInt,
        loadBalance,
        saveBalance,
        createEmptyStats,
        loadStats,
        saveStats,
        loadMuted,
        saveMuted,
        prefersReducedMotion
    };
})(window);
