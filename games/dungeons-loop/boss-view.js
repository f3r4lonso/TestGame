// Jefes, invocaciones y poderes en pantalla. La pose se calcula cada fotograma a partir del estado
// de la simulación (lo que le queda de aviso, de recuperación o hasta el próximo golpe), así el
// impacto coincide siempre con el contacto del clip, también a ×10 o tras una pausa.
import * as THREE from './lib/three/three.module.js';
import { buildRigModel } from './rig/rig-model.js';
import { vertexMaterial } from './models.js';
import { BOSS } from './sim/boss-data.js';
import { TICK_SECONDS } from './sim/data.js';
import { blockCenter } from './layout.js';
import { BOSS_LOOKS, ADD_LOOKS } from './boss-models.js';
import { POWER_FX, KIND_FX, KIND_COLOR } from './boss-fx.js';

const CONTACT = 0.3; // segundo del clip `atacar` en que toca al héroe
const FADE = 0.45; // s que tarda en desvanecerse el cuerpo tras la caída
const ARRIVE = 0.8; // s que tarda en llegar corriendo una criatura del mapa
const MAX_PLAYBACK = 4; // las caídas no se aceleran más, para que se vean a ×10
const ADD_DISTANCE = 1.9;
// Sitio de cada invocación alrededor del héroe, en ángulos desde la dirección del jefe
const ADD_ANGLES = [1.25, -1.25, Math.PI];
const RING = { fisico: 1.5, magico: 2.4, invocacion: 2.4 }; // radio final del aro de aviso
const SHAKE = 0.22;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const powerFx = (id, kind) => POWER_FX[id] ?? KIND_FX[kind];

// hooks: { ground, scale(), heroChest(), makeBar(ancho), dropBar(barra),
//   drawBar(barra, x, y, z, fracción), shake(fuerza), title(x, y, z, texto),
//   creatureModel(tipo, material) -> { root, info, setPose, duracion, dispose } }
export function createBossView({ group, fx, hooks, reducedMotion = false }) {
  let boss = null;
  const adds = new Map(); // id -> entidad
  const fallen = []; // cuerpos que terminan de caer
  const spawned = new Map(); // id -> { x, z } | null: invocados en este fotograma
  let time = 0;

  const ringGeo = new THREE.RingGeometry(0.88, 1, 48).rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.visible = false;
  ring.renderOrder = 8;
  group.add(ring);

  function create(id, look) {
    const mat = vertexMaterial();
    const model = look.rig ? buildRigModel(look.rig, mat) : look.model(mat);
    const info = look.rig ? { size: look.size, bar: model.height, barW: look.barW } : model.info;
    const mats = new Set([mat]);
    model.root.traverse((o) => {
      if (!o.isMesh) return;
      mats.add(o.material);
      if (look.shadow === false) o.castShadow = false;
    });
    group.add(model.root);
    return {
      id,
      look,
      model,
      info,
      mat,
      mats,
      color: look.color,
      bar: hooks.makeBar(info.barW),
      pos: new THREE.Vector3(),
      yaw: null,
      clip: 'idle',
      t: 0,
      age: 0,
      swing: Infinity, // s desde su último golpe normal
      power: 0, // último poder, para su recuperación
      flash: 0,
      dying: false,
      deadT: 0,
    };
  }

  function remove(e) {
    group.remove(e.model.root);
    if (e.bar) hooks.dropBar(e.bar);
    e.model.dispose();
    for (const m of e.mats) m.dispose();
  }

  function kill(e) {
    e.dying = true;
    hooks.dropBar(e.bar);
    e.bar = null;
    fallen.push(e);
    fx.burst(e.pos.x, e.pos.y + (e.info.bar * scaleOf(e)) / 2, e.pos.z, {
      n: 14, color: e.color, speed: 2.4, size: 0.12, life: 0.7, g: 5,
    });
  }

  const scaleOf = (e) => hooks.scale() * e.info.size;

  function context() {
    const s = scaleOf(boss);
    const h = hooks.ground + boss.info.bar * s;
    return {
      fx,
      boss: { x: boss.pos.x, y: hooks.ground + boss.info.bar * s * 0.5, z: boss.pos.z, h },
      hero: hooks.heroChest(),
      ground: hooks.ground,
      color: boss.color,
    };
  }

  function onEvent(ev) {
    if (ev.type === 'bossSummon') {
      for (const a of ev.adds) spawned.set(a.id, a.x === undefined ? null : blockCenter(a.x, a.y));
    } else if (ev.type === 'addDeath') {
      const e = adds.get(ev.id);
      adds.delete(ev.id);
      spawned.delete(ev.id);
      if (e) kill(e);
    } else if (ev.type === 'hit' && !ev.power) {
      const e = ev.from === 'boss' ? boss : adds.get(ev.from);
      if (e) e.swing = 0;
    } else if (!boss) {
      return; // empezó y acabó dentro del mismo fotograma
    } else if (ev.type === 'bossCast') {
      boss.cast = { ...ev, beat: 0 };
      if (ev.power === 3) {
        hooks.title(boss.pos.x, hooks.ground + boss.info.bar * scaleOf(boss) * 0.7, boss.pos.z, ev.name);
      }
    } else if (ev.type === 'hit') {
      // Golpe escalonado: el primero llega con el impacto, que ya tiene su efecto
      if (ev.reflect || !boss.powerId) return;
      const { golpe, salida } = powerFx(boss.powerId) ?? {};
      if (salida) salida(context());
      else if (boss.landed++) golpe?.(context());
    } else if (ev.type === 'bossPower') {
      boss.power = ev.power;
      boss.powerId = ev.id;
      boss.landed = 0;
      const kind = boss.cast?.kind;
      boss.cast = null;
      powerFx(ev.id, kind)?.impacto?.(context());
      if (ev.power === 3 && !reducedMotion) hooks.shake(SHAKE);
    } else if (ev.type === 'bossArmor') {
      const { boss: at } = context();
      fx.burst(at.x, at.y, at.z, { n: ev.change < 0 ? 10 : 24, color: boss.color, speed: 3, size: 0.12, life: 0.6, g: 6 });
    } else if (ev.type === 'bossDefeated') {
      kill(boss);
      boss = null;
    }
  }

  function setClip(e, clip, t, loop = false) {
    e.clip = clip;
    e.t = t;
    e.model.setPose(clip, t, loop);
  }

  // Golpe normal, aparición o reposo. `left`: s hasta su próximo golpe (Infinity si no toca)
  function calmPose(e, left) {
    if (left < CONTACT) setClip(e, 'atacar', CONTACT - left);
    else if (e.swing < e.model.duracion('atacar') - CONTACT) setClip(e, 'atacar', CONTACT + e.swing);
    else if (e.age < e.model.duracion('aparecer')) setClip(e, 'aparecer', e.age);
    else setClip(e, 'idle', reducedMotion ? 0 : time, true);
  }

  // `lag`: s que el dibujo va por detrás del último tick
  function bossPose(e, b, lag) {
    if (b.cast > 0) {
      e.power = b.castPower;
      setClip(e, `poder_${b.castPower}`, Math.max(0, BOSS.casts[b.castPower - 1] - b.cast - lag));
      return;
    }
    const left = Math.max(b.cd, b.rest) + lag;
    const plain =
      (b.hits + 1) % BOSS.every !== 0 && b.cd2 > left && (b.used3 || b.hp >= b.maxHp * BOSS.below);
    if (b.rest > 0 && e.power && !(plain && left < CONTACT)) {
      const i = e.power - 1;
      setClip(e, `poder_${e.power}`, BOSS.casts[i] + Math.max(0, BOSS.rests[i] - b.rest - lag));
    } else calmPose(e, plain ? left : Infinity);
  }

  function castEffects(b) {
    const cast = b.cast > 0 ? boss.cast : null;
    ring.visible = !!cast;
    if (!cast) return;
    const t = cast.duration - b.cast;
    const beats = powerFx(cast.id, cast.kind)?.beats ?? [];
    while (cast.beat < beats.length && t >= beats[cast.beat][0]) beats[cast.beat++][1](context());
    // Aro que se cierra sobre su tamaño final: en el héroe si pega, en el jefe si no
    const at = cast.kind === 'fisico' ? hooks.heroChest() : boss.pos;
    const k = clamp01(t / cast.duration);
    ring.position.set(at.x, hooks.ground + 0.06, at.z);
    ring.scale.setScalar(RING[cast.kind] * (0.35 + 0.65 * k));
    ringMat.color.set(KIND_COLOR[cast.kind]);
    ringMat.opacity = 0.35 + 0.6 * k;
  }

  // Bajo la arena: un bulto de polvo da vueltas al héroe
  function burrow(step) {
    boss.dig = (boss.dig ?? 0) + step;
    if (boss.dig < 0.08) return;
    boss.dig = 0;
    const { x, z } = hooks.heroChest();
    const a = time * 5;
    fx.burst(x + Math.cos(a) * 1.4, hooks.ground + 0.1, z + Math.sin(a) * 1.4, {
      n: 5, color: boss.color, speed: 1.4, size: 0.15, life: 0.5, g: 5,
    });
  }

  function place(e, dt, sx, sz, target, ratio) {
    e.pos.set(sx, hooks.ground, sz);
    const yaw = Math.atan2(target.x - sx, target.z - sz);
    e.yaw ??= yaw;
    const turn = Math.atan2(Math.sin(yaw - e.yaw), Math.cos(yaw - e.yaw));
    e.yaw += turn * (1 - Math.exp(-8 * dt));
    const { root } = e.model;
    root.position.copy(e.pos);
    root.rotation.y = e.yaw;
    root.scale.setScalar(scaleOf(e));
    e.flash = Math.max(0, e.flash - dt * 6);
    e.mat.emissive.setScalar(e.flash * 0.07);
    const top = hooks.ground + e.info.bar * scaleOf(e) + 0.15;
    hooks.drawBar(e.bar, sx, top, sz, ratio);
  }

  function updateAdds(dt, step, lag, fight) {
    const { boss: b, x, z, dirX, dirZ } = fight;
    const live = new Set(b.adds.map((a) => a.id));
    for (const [id, e] of adds) {
      if (live.has(id)) continue;
      adds.delete(id);
      remove(e);
    }
    const base = Math.atan2(dirX, dirZ);
    const hero = { x, z };
    for (const a of b.adds) {
      let e = adds.get(a.id);
      if (!e) {
        const look = ADD_LOOKS[a.kind] ?? { model: (mat) => hooks.creatureModel(a.kind, mat), color: 0x7b7f88 };
        e = create(a.id, look);
        const used = new Set([...adds.values()].map((o) => o.slot));
        e.slot = [0, 1, 2].find((i) => !used.has(i)) ?? 0;
        e.from = spawned.get(a.id) ?? null; // casillas del mundo: viene corriendo desde ahí
        if (!spawned.has(a.id)) e.age = Infinity;
        adds.set(a.id, e);
        e.fresh = spawned.has(a.id) && !e.from;
      }
      const angle = base + ADD_ANGLES[e.slot];
      let sx = x + Math.sin(angle) * ADD_DISTANCE;
      let sz = z + Math.cos(angle) * ADD_DISTANCE;
      if (e.fresh) {
        e.fresh = false;
        const c = context().boss;
        fx.stream(c, { x: sx, y: hooks.ground + 0.2, z: sz }, { n: 10, color: KIND_COLOR.invocacion, size: 0.12 });
        fx.burst(sx, hooks.ground + 0.2, sz, { n: 12, color: e.color, speed: 2.4, size: 0.12, life: 0.6, g: 5 });
      }
      if (e.from && e.age < ARRIVE) {
        const k = clamp01(e.age / ARRIVE);
        sx = e.from.x + (sx - e.from.x) * k;
        sz = e.from.z + (sz - e.from.z) * k;
      }
      place(e, dt, sx, sz, hero, a.hp / a.maxHp);
      calmPose(e, a.cd + lag);
      e.age += step;
      e.swing += step;
    }
    spawned.clear();
  }

  function updateFallen(dt, speed) {
    const step = dt * Math.min(speed, MAX_PLAYBACK);
    for (let i = fallen.length - 1; i >= 0; i--) {
      const e = fallen[i];
      e.deadT += step;
      const length = e.model.duracion('morir');
      setClip(e, 'morir', Math.min(length, e.deadT));
      e.mat.emissive.setScalar(0);
      const fade = clamp01((e.deadT - length) / FADE);
      if (fade > 0) {
        for (const m of e.mats) {
          if (!m.transparent) {
            m.transparent = true;
            m.needsUpdate = true;
          }
          m.opacity = 1 - fade;
        }
      }
      if (fade >= 1) {
        remove(e);
        fallen.splice(i, 1);
      }
    }
  }

  // Coloca al jefe junto al héroe; lo crea si aún no está
  function placeBoss(dt, fight) {
    const b = fight.boss;
    if (boss && boss.look !== BOSS_LOOKS[b.id]) {
      remove(boss);
      boss = null;
    }
    if (!boss) {
      boss = create('boss', BOSS_LOOKS[b.id]);
      if (b.hp < b.maxHp) boss.age = Infinity; // pelea ya empezada: sin aparición
    }
    const gap = scaleOf(boss) * boss.look.gap;
    const hero = { x: fight.x, z: fight.z };
    place(boss, dt, fight.x + fight.dirX * gap, fight.z + fight.dirZ * gap, hero, b.hp / b.maxHp);
    boss.bar.visible = !b.buried;
  }

  // Antes de los eventos en que empieza un duelo: sus primeros golpes ya tienen a quién señalar
  function begin(fight) {
    if (!fight || boss) return;
    placeBoss(0, fight);
    boss.age = 0;
  }

  // fight: null | { boss (estado), x, z (héroe, en casillas del mundo), dirX, dirZ (hacia el jefe) }
  function update(dt, { fight, alpha = 1, speed = 1 }) {
    time += dt;
    const step = dt * speed;
    const lag = (1 - alpha) * TICK_SECONDS;
    updateFallen(dt, speed);
    if (!fight) {
      if (boss) remove(boss);
      boss = null;
      for (const e of adds.values()) remove(e);
      adds.clear();
      spawned.clear();
      ring.visible = false;
      return;
    }
    const b = fight.boss;
    placeBoss(dt, fight);
    if (b.ward) boss.mat.emissive.r += 0.09; // al rojo
    if (b.haste) boss.mat.emissive.g += 0.035 + (reducedMotion ? 0 : 0.015 * Math.sin(time * 9));
    bossPose(boss, b, lag);
    boss.age += step;
    boss.swing += step;
    castEffects(b);
    if (b.buried) burrow(step);
    updateAdds(dt, step, lag, fight);
  }

  function clear() {
    for (const e of [boss, ...adds.values(), ...fallen]) if (e) remove(e);
    boss = null;
    adds.clear();
    fallen.length = 0;
    spawned.clear();
    ring.visible = false;
  }

  return {
    begin,
    onEvent,
    update,
    clear,
    entity: (id) => (id === 'boss' ? (boss ?? undefined) : adds.get(id)),
    count: () => (boss ? 1 : 0) + adds.size + fallen.length,
    dispose() {
      clear();
      group.remove(ring);
      ringGeo.dispose();
      ringMat.dispose();
    },
  };
}
