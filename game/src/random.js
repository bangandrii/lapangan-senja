export function hashString(str) {
    let hash = 0;
    if (!str || str.length === 0) return hash;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash |= 0; // Convert to 32bit integer
    }
    return Math.abs(hash);
}

export function createRNG(seed) {
    let s = typeof seed === 'number' ? seed : hashString(String(seed));
    // Mulberry32 generator
    function nextFloat() {
        s += 0x6D2B79F5;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    return {
        next() {
            return nextFloat();
        },
        range(min, max) {
            return min + nextFloat() * (max - min);
        },
        int(min, max) {
            return Math.floor(min + nextFloat() * (max - min + 1));
        },
        pick(array) {
            if (!array || array.length === 0) return undefined;
            const idx = Math.floor(nextFloat() * array.length);
            return array[idx];
        }
    };
}
