// Circuit lab in 3D: the stilt house from the home page story, at dusk.
// A storm cut the power line, so the family lights the three rooms with
// battery cells, a switch K, an ammeter A and small bulbs. The lab page's own
// controls drive it (cells, bulbs, series or parallel, switch); tap a bulb to
// take it out or put it back, tap the switch to close or open it.
// Numbers come from the page's model: I = U ÷ R, every bulb R = 3 Ω, cell 1.5 V.
import { THREE, hasGL, makeStage, backdrop, connect, act, ready, kd } from '../kit3d.js';

const host = document.getElementById('s3d');
const lab = document.getElementById('lab');
if (host && hasGL()) {
  try { init(); lab.classList.add('gl'); ready(); }
  catch (e) { console.warn('3D house off:', e); host.querySelector('canvas')?.remove(); lab.classList.remove('gl'); }
}

function init() {
  const FL = 2.3, WALL = 2.25, TOPW = FL + WALL; // floor top and wall top
  const ZB = -1.72; // wires run on the inside of the back wall
  const BX = [-1.87, 0, 1.87], BZ = -0.55, BY = 3.72; // bulbs hang in the middle of each room
  const RT = 4.3, RB = 4.12, RS = 4.21; // + rail, − rail, series links (heights on the back wall)
  const TT = FL + 0.55; // top of the kitchen table that holds the battery, switch and ammeter
  const HOME = { pos: new THREE.Vector3(0.4, 6.7, 7.0), target: new THREE.Vector3(-0.45, 3.0, -0.15) };
  const st = makeStage(host, {
    home: HOME, look: 'blackout', shadowBox: 10, fov: 42, wide: 1.4,
    limits: { minDistance: 3, maxDistance: 20, minAzimuthAngle: -0.9, maxAzimuthAngle: 0.9, maxPolarAngle: 1.5 }
  });
  const { scene, mats, mesh, group, label, pick } = st;
  backdrop(st, {
    paddies: [[-10, -9, 7, 5, 0], [-2.5, -9.5, 7, 5, 1], [5, -9, 7, 5, 0], [-11, -3, 6, 5, 0], [10, 5, 6, 5, 1]],
    palms: [[-5.5, -4, 8.5], [6.5, -4.5, 7.5], [-12, -14, 9], [2, -14, 8], [13, -10, 8.5], [-8, 5, 7], [-14, 1, 8]],
    bushes: [[-4, 2.2, 0.8], [4.6, 2.6, 0.7]],
    road: [0, 8]
  });

  // ---------- the stilt house, open at the front ----------
  const house = group(0, 0, 0);
  [-2.6, -0.9, 0.9, 2.6].forEach(x => [-1.6, 1.6].forEach(z => mesh(new THREE.CylinderGeometry(0.13, 0.15, FL, 6), mats.wood, x, FL / 2, z, house)));
  mesh(new THREE.BoxGeometry(6.2, 0.22, 4), mats.woodDark, 0, FL - 0.11, 0, house);
  const wallMat = mats.wood2;
  mesh(new THREE.BoxGeometry(5.7, WALL, 0.1), wallMat, 0, FL + WALL / 2, -1.8, house);
  [-2.83, 2.83].forEach(x => mesh(new THREE.BoxGeometry(0.1, WALL, 3.7), wallMat, x, FL + WALL / 2, 0, house));
  [-0.94, 0.94].forEach(x => { mesh(new THREE.BoxGeometry(0.06, WALL, 2.4), wallMat, x, FL + WALL / 2, -0.6, house); });
  [FL + 0.6, FL + 1.25, FL + 1.9].forEach(y => mesh(new THREE.BoxGeometry(5.72, 0.03, 0.03), mats.wood, 0, y, -1.74, house, false));
  // low front rail and corner posts
  mesh(new THREE.BoxGeometry(5.7, 0.08, 0.08), mats.wood, 0, FL + 0.55, 1.8, house);
  for (let x = -2.8; x <= 2.81; x += 0.4) mesh(new THREE.BoxGeometry(0.05, 0.55, 0.05), mats.wood, x, FL + 0.27, 1.8, house, false);
  [-2.83, 2.83].forEach(x => mesh(new THREE.BoxGeometry(0.14, WALL, 0.14), mats.wood, x, FL + WALL / 2, 1.8, house));
  // roof: only the back slope, so we can look into the rooms like a doll's house
  const slope = Math.atan2(2.6, 2.75), sl = Math.hypot(2.6, 2.75);
  const roofB = mesh(new THREE.BoxGeometry(6.8, 0.1, sl), mats.roof, 0, TOPW + 0.05 + 1.3, -1.375, house);
  roofB.rotation.x = -slope;
  const gable = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-1.8, 0), new THREE.Vector2(0, 0), new THREE.Vector2(0, 1.7)]));
  [-2.83, 2.83].forEach((x, k) => { const gm = mesh(gable, mats.roofDark, x, TOPW, 0, house, false); gm.rotation.y = k ? Math.PI / 2 : -Math.PI / 2; gm.material = mats.roofDark.clone(); gm.material.side = THREE.DoubleSide; });
  mesh(new THREE.BoxGeometry(5.7, 0.1, 0.1), mats.woodDark, 0, TOPW - 0.05, BZ, house, false);
  const ladder = group(1.6, 0, 2.5, house); ladder.rotation.x = -0.32;
  [-0.38, 0.38].forEach(x => mesh(new THREE.BoxGeometry(0.08, 2.5, 0.08), mats.wood, x, 1.2, 0, ladder));
  for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.76, 0.06, 0.08), mats.wood, 0, 0.3 + i * 0.45, 0, ladder);
  // furniture: kitchen stove and pot, living room mat, bedroom mattress
  mesh(new THREE.BoxGeometry(0.6, 0.35, 0.5), mats.clay, -1.45, FL + 0.17, -1.35, house);
  mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.22, 10), mats.black, -1.45, FL + 0.46, -1.35, house);
  mesh(new THREE.BoxGeometry(1.4, 0.03, 1.0), mats.M(0xcaa24a), 0, FL + 0.015, 0.35, house);
  mesh(new THREE.BoxGeometry(0.5, 0.25, 0.5), mats.woodDark, 0, FL + 0.13, 0.35, house);
  mesh(new THREE.BoxGeometry(1.3, 0.2, 1.9), mats.M(0xdfe6f2), 1.9, FL + 0.1, 0.25, house);
  mesh(new THREE.BoxGeometry(0.5, 0.1, 0.3), mats.white, 1.9, FL + 0.25, -0.5, house);
  ['ផ្ទះបាយ', 'បន្ទប់ភ្ញៀវ', 'បន្ទប់គេង'].forEach((n, i) => { const L = label('room c'); L.at.set(BX[i], FL + 0.15, 1.45); L.text(n); });

  // power pole outside with the line cut by the storm
  const pole = group(5.2, 0, 1.6);
  mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.8, 6), mats.wood, 0, 3.9, 0, pole);
  mesh(new THREE.BoxGeometry(1.7, 0.12, 0.12), mats.wood, 0, 7.4, 0, pole);
  const cut1 = new THREE.CatmullRomCurve3([new THREE.Vector3(4.5, 7.4, 1.6), new THREE.Vector3(4.2, 5.0, 1.7), new THREE.Vector3(4.15, 2.2, 1.9), new THREE.Vector3(4.6, 0.05, 2.4)]);
  mesh(new THREE.TubeGeometry(cut1, 20, 0.025, 4), mats.wire, 0, 0, 0, scene, false);
  const cut2 = new THREE.CatmullRomCurve3([new THREE.Vector3(2.9, 4.3, 1.0), new THREE.Vector3(3.3, 3.0, 1.3), new THREE.Vector3(3.5, 1.6, 1.5)]);
  mesh(new THREE.TubeGeometry(cut2, 12, 0.025, 4), mats.wire, 0, 0, 0, scene, false);

  // ---------- kitchen table with the battery, switch K and ammeter A ----------
  const table = group(-2.05, 0, 0.72, house);
  mesh(new THREE.BoxGeometry(1.25, 0.06, 0.8), mats.wood, 0, TT - 0.03, 0, table);
  [[-0.55, -0.33], [0.55, -0.33], [-0.55, 0.33], [0.55, 0.33]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(0.06, 0.52, 0.06), mats.woodDark, x, FL + 0.26, z, table));
  const holder = group(-2.05, TT, 0.5, house);
  const holderMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.6, emissive: 0x000000 });
  mesh(new THREE.BoxGeometry(0.9, 0.05, 0.24), holderMat, 0, 0.025, 0, holder);
  [-0.44, 0.44].forEach(x => mesh(new THREE.BoxGeometry(0.03, 0.3, 0.24), holderMat, x, 0.15, 0, holder));
  const cellBody = new THREE.MeshStandardMaterial({ color: 0x1f8a3a, roughness: 0.5 });
  const cells = [0, 1, 2, 3].map(i => { // cells lie end to end, + to the right
    const g = group(-0.3 + i * 0.2, 0.13, 0, holder);
    const c = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.17, 12), cellBody, 0, 0, 0, g); c.rotation.z = Math.PI / 2;
    const n = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 8), mats.metal, 0.095, 0, 0, g, false); n.rotation.z = Math.PI / 2;
    const b = mesh(new THREE.CylinderGeometry(0.081, 0.081, 0.04, 12), mats.black, -0.065, 0, 0, g, false); b.rotation.z = Math.PI / 2;
    return g;
  });
  const batL = label('bat r'); batL.obj = holder; batL.at.set(-0.3, 0.36, 0);
  // ammeter standing at the front right of the table
  const amp = group(-1.72, TT, 0.98, house);
  amp.rotation.y = 0.12;
  const ampRim = new THREE.MeshStandardMaterial({ color: 0x3d4450, metalness: 0.4, roughness: 0.4, emissive: 0x000000 });
  const ampBox = group(0, 0.2, 0, amp); ampBox.rotation.x = -0.35;
  mesh(new THREE.BoxGeometry(0.44, 0.36, 0.1), ampRim, 0, 0, 0, ampBox);
  const face = document.createElement('canvas'); face.width = 256; face.height = 200;
  const fx = face.getContext('2d');
  fx.fillStyle = '#fbfaf5'; fx.fillRect(0, 0, 256, 200);
  fx.strokeStyle = '#333'; fx.lineWidth = 5;
  for (let i = 0; i <= 12; i++) { const a = (-60 + 10 * i) * Math.PI / 180, r1 = i % 2 ? 98 : 88; fx.beginPath(); fx.moveTo(128 + r1 * Math.sin(a), 170 - r1 * Math.cos(a)); fx.lineTo(128 + 112 * Math.sin(a), 170 - 112 * Math.cos(a)); fx.stroke(); }
  fx.fillStyle = '#333'; fx.font = 'bold 44px sans-serif'; fx.textAlign = 'center'; fx.fillText('A', 128, 150);
  const faceTex = new THREE.CanvasTexture(face); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.minFilter = THREE.LinearFilter;
  mesh(new THREE.PlaneGeometry(0.38, 0.3), new THREE.MeshBasicMaterial({ map: faceTex }), 0, 0, 0.052, ampBox, false);
  const needle = group(0, -0.11, 0.058, ampBox);
  mesh(new THREE.BoxGeometry(0.014, 0.22, 0.008), mats.red, 0, 0.11, 0, needle, false);
  const ampL = label('amp'); ampL.obj = amp; ampL.at.set(0.2, 0.5, 0);
  // switch K lying at the front left: a lever between two brass contacts
  const sw = group(-2.35, TT, 0.98, house);
  const swBoard = new THREE.MeshStandardMaterial({ color: 0xf1ead9, roughness: 0.7, emissive: 0x000000 });
  mesh(new THREE.BoxGeometry(0.42, 0.04, 0.2), swBoard, 0, 0.02, 0, sw);
  [-0.15, 0.15].forEach(x => mesh(new THREE.BoxGeometry(0.05, 0.07, 0.07), mats.M(0xd4a640, { metalness: 0.5, roughness: 0.4 }), x, 0.07, 0, sw, false));
  const lever = group(-0.15, 0.09, 0, sw);
  mesh(new THREE.BoxGeometry(0.32, 0.025, 0.04), mats.metal, 0.16, 0, 0, lever, false);
  mesh(new THREE.SphereGeometry(0.035, 8, 6), mats.red, 0.33, 0.01, 0, lever, false);
  mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), new THREE.MeshBasicMaterial({ visible: false }), 0, 0.1, 0, sw, false);
  const kL = label('amp r'); kL.obj = sw; kL.at.set(-0.24, 0.06, 0); kL.text('K');
  pick(sw, () => act({ a: 'sw' }));

  // ---------- bulbs ----------
  const bulbs = BX.map((x, i) => {
    const g = group(x, BY, BZ, house);
    mesh(new THREE.CylinderGeometry(0.008, 0.008, TOPW - 0.05 - BY - 0.14, 4), mats.wire, 0, (TOPW - 0.05 - BY) / 2 + 0.07, 0, g, false);
    mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10), mats.metal, 0, 0.12, 0, g, false);
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xfff6d8, roughness: 0.2, transparent: true, opacity: 0.85, emissive: 0xffd45a, emissiveIntensity: 0 });
    const glass = mesh(new THREE.SphereGeometry(0.12, 14, 10), glassMat, 0, -0.02, 0, g, false);
    glass.scale.set(1, 1.15, 1);
    const hole = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 10), mats.black, 0, 0.055, 0, g, false);
    const light = new THREE.PointLight(0xffc860, 0, 5, 1.2);
    light.position.set(0, -0.1, 0.1); g.add(light);
    const hit = mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, g, false);
    pick(g, () => act({ a: 'b', k: i }));
    const L = label('bi c'); L.obj = g; L.at.set(0, -0.32, 0);
    return { g, glass, glassMat, hole, light, L, hit };
  });

  // ---------- wires (rebuilt when the circuit changes) ----------
  const wireMat = { r: new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.6 }), b: new THREE.MeshStandardMaterial({ color: 0x1e63d6, roughness: 0.6 }), o: new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.6 }) };
  const wires = group(0, 0, 0, house);
  const MAXD = 260;
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe04a }), MAXD);
  dots.count = 0; dots.frustumCulled = false; house.add(dots);
  let segs = [];
  const P = (x, y, z = ZB) => new THREE.Vector3(x, y, z);
  // a branch through bulb i, from height yin on the wall to height yout on the wall
  const via = (i, yin, yout) => { const x = BX[i]; return [P(x + 0.07, yin), P(x + 0.07, yin, BZ), P(x + 0.03, BY + 0.18, BZ), P(x - 0.03, BY + 0.18, BZ), P(x - 0.07, yout, BZ), P(x - 0.07, yout)]; };
  function seg(pts, color, I) {
    const path = new THREE.CurvePath();
    for (let k = 0; k < pts.length - 1; k++) path.add(new THREE.LineCurve3(pts[k], pts[k + 1]));
    const tube = mesh(new THREE.TubeGeometry(path, pts.length * 6, 0.022, 5, false), wireMat[color], 0, 0, 0, wires, false);
    segs.push({ path, len: path.getLength(), I });
    return tube;
  }
  function buildWires(S, m) {
    wires.children.forEach(c => c.geometry.dispose()); wires.clear(); segs = [];
    const n = m.n, I = m.I, F = FL + 0.03, XR = -2.66, XB = -2.52;
    // + end of the battery, through the ammeter and the switch, off the table and up the corner of the wall
    seg([P(-1.6, TT + 0.13, 0.5), P(-1.55, TT + 0.04, 0.7), P(-1.55, TT + 0.04, 0.98), P(-1.6, TT + 0.12, 0.98),
      P(-1.84, TT + 0.12, 0.98), P(-1.95, TT + 0.04, 0.98), P(-2.2, TT + 0.04, 0.98), P(-2.2, TT + 0.09, 0.98)], 'r', I);
    seg([P(-2.5, TT + 0.09, 0.98), P(-2.5, TT + 0.04, 0.98), P(XR, TT + 0.04, 0.98), P(XR, F, 0.98), P(XR, F, ZB + 0.06), P(XR, RT)], 'r', I);
    // − rail back down the wall, along the floor and up the table leg to the − end of the battery
    const back = [P(XB, RB), P(XB, F, ZB + 0.06), P(XB, F, 0.38), P(XB, TT + 0.04, 0.38), P(-2.5, TT + 0.13, 0.5)];
    if (S.mode === 's') {
      let prev = [P(XR, RT)];
      for (let i = 0; i < n; i++) {
        const b = via(i, i ? RS : RT, i === n - 1 ? RB : RS);
        seg([...prev, ...b], i ? 'o' : 'r', I);
        prev = [b[b.length - 1]];
      }
      seg([prev[0], ...back], 'b', I);
    } else {
      // two rails along the wall, each bulb on its own branch between them
      const share = i => m.br.slice(i).reduce((a, b) => a + b, 0);
      for (let i = 0; i < n; i++) {
        seg([i ? P(BX[i - 1] + 0.07, RT) : P(XR, RT), P(BX[i] + 0.07, RT)], 'r', share(i));
        seg(via(i, RT, RB), 'r', m.br[i]);
        seg([P(BX[i] - 0.07, RB), i ? P(BX[i - 1] - 0.07, RB) : P(XB, RB)], 'b', share(i));
      }
      seg(back, 'b', I);
    }
  }

  // ---------- state from the lab page ----------
  let S = null, key = '';
  function apply(s) {
    S = s;
    const m = s.m, k = [s.S.mode, m.n, s.S.closed, m.ins.join()].join('|');
    if (k !== key) { key = k; buildWires(s.S, m); }
    cells.forEach((c, i) => { c.visible = i < s.S.cells; });
    batL.text('U = ' + kd(fmt(m.U)) + ' V');
    ampL.text('I = ' + kd(fmt(m.I)) + ' A');
    lever.rotation.z = s.S.closed ? 0 : 0.95;
    bulbs.forEach((b, i) => {
      const there = i < m.n, inS = there && m.ins[i], g = there ? m.g[i] : 0;
      b.g.visible = there;
      b.glass.visible = inS; b.hole.visible = there && !inS;
      b.base = 0.15 + 3.2 * g; b.glassMat.emissiveIntensity = b.base;
      b.glassMat.color.setHex(g > 0 ? 0xfff2c0 : 0xd8d4c8);
      b.light.intensity = 14 * g;
      b.L.show(there).text(inS ? kd(fmt(m.br[i])) + ' A' : '×');
    });
    st.kick();
  }

  // ---------- animation ----------
  const tmp = new THREE.Object3D(), pnt = new THREE.Vector3();
  let needleA = -60, phase = 0;
  st.onFrame((dt, t, still) => {
    if (!S) return;
    const target = -60 + 120 * Math.min(1, S.m.I / 6);
    needleA += (target - needleA) * (still ? 1 : Math.min(1, dt * 6));
    needle.rotation.z = -needleA * Math.PI / 180;
    phase += dt;
    let c = 0;
    if (S.m.on) for (const sg of segs) {
      if (sg.I <= 0) continue;
      const gap = 0.16, nD = Math.floor(sg.len / gap), off = still ? 0 : (phase * Math.min(1.6, 0.35 * sg.I)) % gap;
      for (let j = 0; j < nD && c < MAXD; j++) {
        sg.path.getPointAt(Math.min(1, (j * gap + off) / sg.len), pnt);
        tmp.position.copy(pnt); tmp.updateMatrix(); dots.setMatrixAt(c++, tmp.matrix);
      }
    }
    dots.count = c; dots.instanceMatrix.needsUpdate = true;
    const pulse = 0.25 + 0.25 * Math.sin(t * 6), hl = S.HL;
    holderMat.emissive.setHex(hl === 'U' ? 0xffb300 : 0); holderMat.emissiveIntensity = pulse * 3;
    ampRim.emissive.setHex(hl === 'I' ? 0xffb300 : 0); ampRim.emissiveIntensity = pulse * 3;
    swBoard.emissive.setHex(hl === 'K' ? 0xffb300 : 0); swBoard.emissiveIntensity = pulse;
    bulbs.forEach(b => { b.glassMat.emissiveIntensity = hl === 'R' ? Math.max(b.base || 0, 1.5 * pulse) : (b.base || 0); });
  });

  connect(apply);
  document.getElementById('s3r')?.addEventListener('click', () => st.reset());
}

function fmt(x) { return isFinite(x) ? String(Math.round(x * 100) / 100) : '—'; }
