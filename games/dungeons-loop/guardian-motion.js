// Poses solo de dibujo. En coordenadas del modelo, +Z mira al héroe.
import { Euler, Matrix4, Quaternion, Vector3 } from './lib/three/three.module.js';
import { GUARDIAN } from './sim/data.js';

export const GUARD_CONTACT = { hammer: 0.24, slam: 0.12 };
export const GUARD_RECOVERY = { hammer: 0.55, slam: 0.53 };
export const GUARD_DUEL_GAP = 1.18; // distancia entre centros, en unidades del modelo
export const guardianPlayback = (speed) => Math.min(speed, 4);
export function crossedContact(mode, previousAge, age) {
  const contact = GUARD_CONTACT[mode];
  return previousAge < contact && age >= contact;
}

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;

// [bajada, avance, inclinación, giro, hombro izq., codo izq., hombro der.,
// codo der., brazo derecho hacia el centro, piernas, ángulo del martillo]
const guard = [0, 0, 0.05, 0, -0.5, -0.85, 0.08, -0.65, 0, 0, 1.14];
const loaded = [-0.05, -0.07, 0, -0.3, -0.46, -0.86, -1.08, -2.04, -0.25, 0.12, 1.75];
const downswing = [-0.16, -0.18, 0.13, 0.17, -0.33, -0.99, -0.44, -0.63, 0.20, -0.06, 1.67];
const hammer = [-0.2, -0.035, 0.17, 0.31, -0.29, -1.02, -0.26, -0.24, 0.31, -0.12, 1.65];
const brace = [-0.22, -0.12, 0.15, 0.15, -0.44, -0.9, 0.22, -0.78, 0, 0.18, 0.66];
const slam = [-0.2, 0.015, 0.19, -0.12, -0.94, -0.35, 0.12, -0.62, 0, -0.22, 0.66];

const tracks = {
  hammer: [
    [0, guard], [0.105, loaded], [0.202, downswing], [GUARD_CONTACT.hammer, hammer],
    [0.29, hammer], [GUARD_RECOVERY.hammer, guard],
  ],
  slamWindup: [[0, guard], [GUARDIAN.castTime, brace]],
  slam: [[0, brace], [GUARD_CONTACT.slam, slam], [0.17, slam], [GUARD_RECOVERY.slam, guard]],
};

const q = new Quaternion();
const angle = new Euler();
const shoe = new Matrix4();
const joint = new Matrix4();
const up = new Vector3();
const shieldOffset = new Vector3();

function bottomY(mesh, matrix) {
  const { min, max } = mesh.geometry.boundingBox;
  const v = matrix.elements;
  return v[13] + v[1] * (v[1] > 0 ? min.x : max.x)
    + v[5] * (v[5] > 0 ? min.y : max.y) + v[9] * (v[9] > 0 ? min.z : max.z);
}

function plantLeg(m, leg, side) {
  leg.position.set(side * 0.19, 0.7, 0);
  leg.updateMatrix();
  shoe.multiplyMatrices(m.body.matrix, leg.matrix);
  // Extremo inferior de la bota en el marco raíz, sin medir los vértices cada fotograma.
  leg.position.addScaledVector(up, 0.005 - bottomY(leg, shoe));
}

export function poseGuardian(m, mode, age) {
  const keys = tracks[mode];
  const i = keys?.findIndex(([at]) => at > age) ?? -1;
  const [start, a] = i > 0 ? keys[i - 1] : [0, i === 0 ? keys[0][1] : keys?.at(-1)[1] ?? guard];
  const [end, b] = i > 0 ? keys[i] : [1, a];
  const k = smooth(clamp((age - start) / (end - start)));
  const value = (j) => mix(a[j], b[j], k);
  m.body.position.set(0, value(0), value(1));
  m.body.rotation.set(value(2), value(3), 0);
  m.head.rotation.set(-value(2) * 0.65, -value(3) * 0.68, 0);
  m.armL.rotation.set(value(4), 0, -0.17);
  m.forearmL.rotation.set(value(5), 0, -0.26);
  m.armR.rotation.set(value(6), -value(3) * 0.5, value(8));
  m.forearmR.rotation.set(value(7), 0, 0);
  m.hammer.rotation.set(value(10), 0, 0.12);
  m.legL.rotation.set(value(9), 0, 0.05);
  m.legR.rotation.set(-value(9), 0, -0.05);
  m.tabard.rotation.set(0.06 + value(2) * 0.45, 0, 0);
  m.body.updateMatrix();
  up.set(0, 1, 0).applyQuaternion(q.copy(m.body.quaternion).invert());
  plantLeg(m, m.legL, 1);
  plantLeg(m, m.legR, -1);
  // La correa acompaña el antebrazo; el giro de muñeca conserva el frente del escudo
  // orientado al rival en vez de tumbarlo al subir el codo.
  m.shield.quaternion.copy(m.body.quaternion).multiply(m.armL.quaternion)
    .multiply(m.forearmL.quaternion).invert()
    .multiply(q.setFromEuler(angle.set(-0.2, -0.16, -0.12)));
  m.shield.position.set(-0.076, -0.255, 0.2)
    .add(shieldOffset.set(0.13, -0.105, 0.17).applyQuaternion(m.shield.quaternion));
}

export function poseGuardianFall(m, buckle, fall) {
  poseGuardian(m, 'idle', 0);
  m.body.position.y = -0.27 * buckle * (1 - fall) + 0.22 * fall;
  m.body.rotation.x = mix(0.05 + 0.13 * buckle, Math.PI / 2, fall);
  m.head.rotation.x = mix(0.26 * buckle, 0.05, fall);
  m.armL.rotation.set(mix(-0.5, 0.48, fall), 0, mix(-0.17, 0.54, fall));
  m.armR.rotation.set(mix(0.08, 0.5, fall), 0, -0.35 * fall);
  m.forearmL.rotation.x = mix(-0.85, -0.25, fall);
  m.forearmR.rotation.x = mix(-0.65, -0.35, fall);
  m.hammer.rotation.x = mix(1.14, -0.5, fall);
  m.legL.rotation.x = m.legR.rotation.x = -0.7 * buckle * (1 - fall);
  m.tabard.rotation.x = 0.05 + 0.35 * fall;
  if (!fall) return;

  // El escudo vuelca hacia un costado; la montura no atraviesa el camino al apoyar.
  m.shield.quaternion.slerp(
    q.setFromEuler(angle.set(-0.3, 0, -0.22)),
    fall,
  );
  for (const piece of [m.body, m.armL, m.forearmL, m.shield]) piece.updateMatrix();
  joint.copy(m.body.matrix).multiply(m.armL.matrix).multiply(m.forearmL.matrix);
  const floor = bottomY(m.shield, shoe.multiplyMatrices(joint, m.shield.matrix));
  if (floor < 0.015) {
    up.set(0, 1, 0).transformDirection(joint.invert());
    m.shield.position.addScaledVector(up, 0.015 - floor);
  }
}
