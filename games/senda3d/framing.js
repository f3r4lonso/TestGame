// Encuadre de la cámara fija: calcula la distancia mínima a la que todo el mapa cabe
// en pantalla (dejando sitio a las barras de la interfaz). Matemática pura, sin Three.js.

const RAD = Math.PI / 180;

// En móvil vertical se mira el mapa desde el lado para que su lado largo (32) use el
// alto de la pantalla y el corto (20) se ajuste a lo ancho.
export function chooseYaw(aspect) {
  return aspect < 0.85 ? 90 : 0;
}

function basis(tiltDeg, yawDeg) {
  const t = tiltDeg * RAD;
  const y = yawDeg * RAD;
  // dirección objetivo -> cámara
  const dir = [Math.sin(y) * Math.cos(t), Math.sin(t), Math.cos(y) * Math.cos(t)];
  const f = [-dir[0], -dir[1], -dir[2]];
  // right = f × up(0,1,0)
  let r = [-f[2], 0, f[0]];
  const rl = Math.hypot(r[0], r[1], r[2]);
  r = r.map((v) => v / rl);
  // up = r × f
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { dir, f, r, u };
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Devuelve { distance, position:[x,y,z], target:[x,y,z], offsetY, yaw }.
// offsetY (píxeles) es el desplazamiento vertical de la vista (camera.setViewOffset) para
// centrar el mapa en el hueco libre entre barra superior e inferior.
export function fitCamera({
  aspect,
  viewHeight = 800,
  fovDeg = 35,
  tiltDeg = 55,
  yawDeg,
  width,
  height,
  margin = 1,
  topHeight = 1.2,
  padTop = 0,
  padBottom = 0,
}) {
  const yaw = yawDeg ?? chooseYaw(aspect);
  const { dir, f, r, u } = basis(tiltDeg, yaw);
  const target = [width / 2, 0, height / 2];
  const tanH = Math.tan((fovDeg * RAD) / 2);
  const corners = [];
  for (const x of [-margin, width + margin]) {
    for (const z of [-margin, height + margin]) {
      for (const y of [0, topHeight]) corners.push([x - target[0], y, z - target[2]]);
    }
  }
  const availSpan = Math.max(0.2, 2 - (2 * (padTop + padBottom)) / viewHeight);
  const extents = (d) => {
    let xmax = 0;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const p of corners) {
      const zc = dot(p, f) + d;
      if (zc <= 0.01) return null;
      const nx = dot(p, r) / (zc * tanH * aspect);
      const ny = dot(p, u) / (zc * tanH);
      xmax = Math.max(xmax, Math.abs(nx));
      ymin = Math.min(ymin, ny);
      ymax = Math.max(ymax, ny);
    }
    return { xmax, ymin, ymax };
  };
  let lo = 1;
  let hi = 2000;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const e = extents(mid);
    if (e && e.xmax <= 1 && e.ymax - e.ymin <= availSpan) hi = mid;
    else lo = mid;
  }
  const distance = hi;
  const e = extents(distance);
  const center = (e.ymin + e.ymax) / 2;
  const desired = (padBottom - padTop) / viewHeight;
  return {
    distance,
    yaw,
    target,
    position: [
      target[0] + dir[0] * distance,
      target[1] + dir[1] * distance,
      target[2] + dir[2] * distance,
    ],
    offsetY: ((desired - center) * viewHeight) / 2,
  };
}
