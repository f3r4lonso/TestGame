export function nextRandom(seed) {
    const next = seed + 0x6d2b79f5 >>> 0;
    let t = next;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return {
        value: ((t ^ t >>> 14) >>> 0) / 4294967296,
        seed: next
    };
}
export function shuffle(input, seed) {
    const items = [
        ...input
    ];
    for(let i = items.length - 1; i > 0; i--){
        const r = nextRandom(seed);
        seed = r.seed;
        const j = Math.floor(r.value * (i + 1));
        [items[i], items[j]] = [
            items[j],
            items[i]
        ];
    }
    return {
        items,
        seed
    };
}
