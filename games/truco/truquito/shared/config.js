export const config = {
    bot: {
        minDelayMs: 600,
        maxDelayMs: 1400,
        bluffChance: 0.15,
        hardSamples: 40
    },
    pace: {
        play: {
            mine: 250,
            theirs: 650
        },
        speech: {
            mine: 700,
            theirs: 1300
        },
        answer: 2000,
        trick: 1000,
        score: 900,
        roundEnd: 1900,
        deal: 700,
        lesson: 1.8
    },
    room: {
        reconnectGraceMs: 2 * 60_000,
        idleTtlMs: 24 * 60 * 60_000,
        maxNameLength: 20,
        maxMessageBytes: 1024,
        messageBurst: 60,
        messageWindowMs: 10_000,
        createBurst: 10,
        createWindowMs: 60_000
    }
};
