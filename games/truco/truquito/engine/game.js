import { createDeck, envidoPoints, florPoints, hasFlor, cardPower, sameCard } from './cards.js';
import { nextRandom, shuffle } from './rng.js';
const TRUCO_CALLS = {
    2: 'truco',
    3: 'retruco',
    4: 'valeCuatro'
};
const ENVIDO_VALUE = {
    envido: 2,
    realEnvido: 3
};
export const nextSeat = (game, seat)=>(seat + 1) % game.seats;
export function createGame(config, seed) {
    const draw = nextRandom(seed >>> 0);
    const seats = 2;
    const state = {
        config,
        seats,
        scores: Array(seats).fill(0),
        seed: draw.seed,
        roundNumber: 1,
        round: undefined,
        previous: null,
        winner: null
    };
    startRound(state, Math.floor(draw.value * seats));
    return state;
}
export function startRound(state, mano, dealt) {
    if (!dealt) {
        const shuffled = shuffle(createDeck(), state.seed);
        state.seed = shuffled.seed;
        dealt = Array.from({
            length: state.seats
        }, (_, s)=>shuffled.items.slice(s * 3, s * 3 + 3));
    }
    state.round = {
        mano,
        dealt,
        tricks: [
            newTrick(state, mano)
        ],
        turn: mano,
        envido: {
            calls: [],
            caller: null,
            status: 'open'
        },
        truco: {
            level: 1,
            holder: null,
            pending: null
        },
        flor: [],
        announced: [],
        winner: null
    };
    const events = [
        {
            type: 'deal',
            round: state.roundNumber,
            mano
        }
    ];
    if (state.config.flor) singFlor(state, events);
    return events;
}
function newTrick(state, lead) {
    return {
        lead,
        cards: Array(state.seats).fill(null),
        winner: null
    };
}
function singFlor(state, events) {
    const r = state.round;
    r.flor = seatsFrom(state, r.mano).filter((s)=>hasFlor(r.dealt[s]));
    if (r.flor.length === 0) return;
    r.envido.status = 'closed';
    for (const seat of r.flor)events.push({
        type: 'flor',
        seat
    });
    if (r.flor.length === 1) return addScore(state, r.flor[0], 3, 'flor', events);
    const winner = compareAloud(state, 'flor', r.flor, (s)=>florPoints(r.dealt[s]), events);
    addScore(state, winner, 6, 'flor', events);
}
function seatsFrom(state, first) {
    return Array.from({
        length: state.seats
    }, (_, i)=>(first + i) % state.seats);
}
function compareAloud(state, kind, seats, pointsOf, events) {
    let best = -1;
    let winner = seats[0];
    for (const seat of seats){
        const points = pointsOf(seat);
        if (points > best) {
            best = points;
            winner = seat;
            state.round.announced.push({
                kind,
                seat,
                points
            });
            events.push({
                type: 'points',
                kind,
                seat,
                points
            });
        } else {
            events.push({
                type: 'sonBuenas',
                seat
            });
        }
    }
    return winner;
}
function addScore(state, seat, points, reason, events) {
    if (state.winner !== null) return;
    state.scores[seat] = Math.min(state.config.target, state.scores[seat] + points);
    events.push({
        type: 'score',
        seat,
        points,
        reason
    });
    if (state.scores[seat] === state.config.target) {
        state.winner = seat;
        events.push({
            type: 'gameEnd',
            winner: seat
        });
    }
}
export function actorOf(game) {
    if (game.winner !== null) return null;
    const { envido, truco, turn } = game.round;
    if (envido.status === 'pending') return (envido.caller + 1) % game.seats;
    if (truco.pending) return (truco.pending.caller + 1) % game.seats;
    return turn;
}
export function handOf(round, seat) {
    const played = round.tricks.map((t)=>t.cards[seat]).filter((c)=>c !== null);
    return (round.dealt[seat] ?? []).filter((card)=>!played.some((p)=>sameCard(p, card)));
}
function nextEnvidoCalls(calls) {
    const last = calls.at(-1);
    if (last === 'faltaEnvido') return [];
    if (last === 'realEnvido') return [
        'faltaEnvido'
    ];
    const envidos = calls.filter((c)=>c === 'envido').length;
    return envidos < 2 ? [
        'envido',
        'realEnvido',
        'faltaEnvido'
    ] : [
        'realEnvido',
        'faltaEnvido'
    ];
}
function canCallEnvido(round, seat) {
    const { envido, truco, tricks } = round;
    return envido.status === 'open' && tricks.length === 1 && tricks[0].cards[seat] === null && truco.level === 1 && (truco.pending === null || truco.pending.level === 2);
}
function facingAFour(round, seat) {
    const trick = round.tricks.at(-1);
    return trick.cards[seat] === null && trick.cards.some((c, s)=>s !== seat && c?.rank === 4);
}
export function trucoWaitsForAFour(game, seat) {
    if (actorOf(game) !== seat) return false;
    const r = game.round;
    if (r.envido.status === 'pending' || !facingAFour(r, seat)) return false;
    if (r.truco.pending) return r.truco.pending.level < 4;
    return r.truco.level === 1 || r.truco.holder === seat && r.truco.level < 4;
}
export function legalActions(game, seat) {
    if (actorOf(game) !== seat) return [];
    const r = game.round;
    const envidoCalls = (calls)=>nextEnvidoCalls(calls).map((call)=>({
                type: 'envido',
                call
            }));
    const actions = [];
    if (r.envido.status === 'pending') {
        actions.push({
            type: 'quiero'
        }, {
            type: 'noQuiero'
        }, ...envidoCalls(r.envido.calls));
    } else if (r.truco.pending) {
        actions.push({
            type: 'quiero'
        }, {
            type: 'noQuiero'
        });
        if (r.truco.pending.level < 4 && !facingAFour(r, seat)) actions.push({
            type: 'truco'
        });
        if (canCallEnvido(r, seat)) actions.push(...envidoCalls([]));
    } else {
        for (const card of handOf(r, seat))actions.push({
            type: 'play',
            card
        });
        if (canCallEnvido(r, seat)) actions.push(...envidoCalls([]));
        const { level, holder } = r.truco;
        if ((level === 1 || holder === seat && level < 4) && !facingAFour(r, seat)) actions.push({
            type: 'truco'
        });
    }
    actions.push({
        type: 'mazo'
    });
    return actions;
}
function sameAction(a, b) {
    if (a.type !== b.type) return false;
    if (a.type === 'play') return b.type === 'play' && sameCard(a.card, b.card);
    if (a.type === 'envido') return b.type === 'envido' && a.call === b.call;
    return true;
}
export function applyAction(game, seat, action) {
    const legal = legalActions(game, seat).find((a)=>sameAction(a, action));
    if (!legal) return {
        ok: false,
        error: 'illegal action'
    };
    const state = structuredClone(game);
    const r = state.round;
    const events = [];
    switch(legal.type){
        case 'play':
            playCard(state, seat, legal.card, events);
            break;
        case 'envido':
            r.envido = {
                calls: [
                    ...r.envido.calls,
                    legal.call
                ],
                caller: seat,
                status: 'pending'
            };
            events.push({
                type: 'call',
                seat,
                call: legal.call
            });
            break;
        case 'truco':
            {
                const { pending } = r.truco;
                if (pending) r.truco = {
                    level: pending.level,
                    holder: seat,
                    pending: null
                };
                const level = r.truco.level + 1;
                r.truco.pending = {
                    level,
                    caller: seat
                };
                events.push({
                    type: 'call',
                    seat,
                    call: TRUCO_CALLS[level]
                });
                break;
            }
        case 'quiero':
            events.push({
                type: 'quiero',
                seat
            });
            if (r.envido.status === 'pending') playEnvido(state, events);
            else r.truco = {
                level: r.truco.pending.level,
                holder: seat,
                pending: null
            };
            break;
        case 'noQuiero':
            events.push({
                type: 'noQuiero',
                seat
            });
            if (r.envido.status === 'pending') declineEnvido(state, events);
            else endRound(state, r.truco.pending.caller, events);
            break;
        case 'mazo':
            events.push({
                type: 'mazo',
                seat
            });
            if (r.envido.status === 'pending') declineEnvido(state, events);
            endRound(state, nextSeat(state, seat), events);
            break;
    }
    return {
        ok: true,
        state,
        events
    };
}
function declineEnvido(state, events) {
    const { calls, caller } = state.round.envido;
    state.round.envido.status = 'closed';
    const before = calls.slice(0, -1);
    const points = before.length === 0 ? 1 : before.reduce((sum, c)=>sum + envidoValue(state, c), 0);
    addScore(state, caller, points, 'envido', events);
}
function envidoValue(state, call) {
    if (call === 'faltaEnvido') return state.config.target - Math.max(...state.scores);
    return ENVIDO_VALUE[call];
}
function playEnvido(state, events) {
    const r = state.round;
    r.envido.status = 'closed';
    const points = r.envido.calls.includes('faltaEnvido') ? envidoValue(state, 'faltaEnvido') : r.envido.calls.reduce((sum, c)=>sum + envidoValue(state, c), 0);
    const winner = compareAloud(state, 'envido', seatsFrom(state, r.mano), (s)=>envidoPoints(r.dealt[s]), events);
    addScore(state, winner, points, 'envido', events);
}
function playCard(state, seat, card, events) {
    const r = state.round;
    const trick = r.tricks.at(-1);
    trick.cards[seat] = card;
    events.push({
        type: 'play',
        seat,
        card
    });
    if (trick.cards.some((c)=>c === null)) {
        r.turn = nextSeat(state, seat);
        return;
    }
    const powers = trick.cards.map((c)=>cardPower(c));
    const best = Math.max(...powers);
    const top = powers.flatMap((p, s)=>p === best ? [
            s
        ] : []);
    trick.winner = top.length === 1 ? top[0] : 'parda';
    events.push({
        type: 'trick',
        winner: trick.winner
    });
    const winner = roundWinner(r);
    if (winner !== null) return endRound(state, winner, events);
    const lead = trick.winner === 'parda' ? r.mano : trick.winner;
    r.tricks.push(newTrick(state, lead));
    r.turn = lead;
}
export function roundWinner(r) {
    const [a, b, c] = r.tricks.map((t)=>t.winner);
    if (c !== undefined) {
        if (c !== 'parda') return c;
        return a !== 'parda' ? a : r.mano;
    }
    if (b === undefined) return null;
    if (a !== 'parda') return a === b || b === 'parda' ? a : null;
    return b !== 'parda' ? b : null;
}
function endRound(state, winner, events) {
    if (state.winner !== null) return;
    const r = state.round;
    addScore(state, winner, r.truco.level, 'round', events);
    r.winner = winner;
    events.push({
        type: 'roundEnd',
        winner
    });
    if (state.winner !== null) return;
    state.previous = r;
    state.roundNumber++;
    events.push(...startRound(state, nextSeat(state, r.mano)));
}
export function viewFor(state, seat) {
    const hide = (round)=>({
            ...round,
            dealt: round.dealt.map((hand, s)=>s === seat ? hand : null)
        });
    const { seed, round, previous, ...rest } = state;
    return {
        ...rest,
        seat,
        round: hide(round),
        previous: previous && hide(previous)
    };
}
