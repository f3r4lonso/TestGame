import { cardPower, envidoPoints } from '../engine/cards.js';
import { handOf, nextSeat } from '../engine/game.js';
import { config } from '../shared/config.js';
import { find } from './bot.js';
import { pickCard, winChance } from './estimate.js';
export function handStrength(view) {
    const r = view.round;
    const me = view.seat;
    const done = r.tricks.filter((t)=>t.winner !== null);
    const won = done.filter((t)=>t.winner === me).length;
    const lost = done.filter((t)=>t.winner !== me && t.winner !== 'parda').length;
    const powers = handOf(r, me).map(cardPower).sort((a, b)=>b - a);
    const top = (powers[0] ?? 0) / 14;
    const second = (powers[1] ?? powers[0] ?? 0) / 14;
    const base = powers.length > 1 ? 0.6 * top + 0.4 * second : top;
    return Math.min(1, Math.max(0, base + 0.25 * won - 0.25 * lost));
}
export function chooseCard(view) {
    const me = view.seat;
    return pickCard(handOf(view.round, me), view.round.tricks, me, nextSeat(view, me));
}
const createMediumBot = (estimate)=>(view, legal, random)=>{
        const r = view.round;
        const points = envidoPoints(r.dealt[view.seat]);
        const bluff = ()=>random() < config.bot.bluffChance;
        if (r.envido.status === 'pending') {
            const last = r.envido.calls.at(-1);
            if (points >= 33) return find(legal, 'envido', 'faltaEnvido') ?? find(legal, 'quiero');
            if (points >= 31) return find(legal, 'envido', 'realEnvido') ?? find(legal, 'quiero');
            const needed = last === 'faltaEnvido' ? 31 : last === 'realEnvido' ? 29 : 27;
            return points >= needed ? find(legal, 'quiero') : find(legal, 'noQuiero');
        }
        const envido = ()=>{
            if (points >= 30) return find(legal, 'envido', 'realEnvido');
            if (points >= 26 || bluff()) return find(legal, 'envido', 'envido');
        };
        let known;
        const strength = ()=>known ??= estimate(view, random);
        if (r.truco.pending) {
            const answer = envido();
            if (answer) return answer;
            if (strength() > 0.85) return find(legal, 'truco') ?? find(legal, 'quiero');
            if (strength() > 0.5 || strength() > 0.35 && bluff()) return find(legal, 'quiero');
            return find(legal, 'noQuiero');
        }
        const call = envido();
        if (call) return call;
        if (find(legal, 'truco') && (strength() > 0.7 || bluff())) return find(legal, 'truco');
        return {
            type: 'play',
            card: chooseCard(view)
        };
    };
export const mediumBot = createMediumBot(winChance);
export const quickMediumBot = createMediumBot(handStrength);
