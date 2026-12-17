// Car lift lab in 3D: the roadside repair garage from the home page story.
// The lab page's own controls drive it (push force F1, piston sizes S1 and S2,
// the load, the push button). Physics as in the 2D view: p = F1 ÷ S1, F2 = p × S2;
// the lift rises 20 × S1 ÷ S2 cm per stroke, up to 20 cm, true to scale.
import { THREE, hasGL, makeStage, backdrop, arrowGeo, connect, ready, kd, garageModel, vehicleModel } from '../kit3d.js';

const host = document.getElementById('s3d');
const lab = document.getElementById('lab');
if (host && hasGL()) {
  try { init(); lab.classList.add('gl'); ready(); }
  catch (e) { console.warn('3D garage off:', e); host.querySelector('canvas')?.remove(); lab.classList.remove('gl'); }
}

function init() {
  const HOME = { pos: new THREE.Vector3(3.2, 3.4, 9.6), target: new THREE.Vector3(1.0, 1.35, 0.3) };
  const st = makeStage(host, {
    home: HOME, look: 'day', shadowBox: 9, shadowCenter: new THREE.Vector3(0, 0, 0), wide: 1.25,
    limits: { minDistance: 3.2, maxDistance: 22, maxPolarAngle: 1.5 }
  });
  const { mesh, group, label } = st;
  backdrop(st, {
    paddies: [[-6, -9, 7, 5, 1], [2, -9, 7, 5, 0], [10, -8, 6, 5, 0], [-11, -3, 6, 5, 0]],
    palms: [[-6, -4.5, 8], [6, -4, 7.5], [-9, 2, 7], [9.5, 3, 8], [3, -12, 8.5], [-13, -10, 9], [14, -9, 8]],
    bushes: [[-4.6, 2.8, 0.8], [4.8, 3.2, 0.7]],
    road: [0, 6.2]
  });

  const garageG = group(0, 0, -0.4);
  const gar = garageModel(garageG);
  const cars = { m: vehicleModel('m'), c: vehicleModel('c'), t: vehicleModel('t') };
  Object.values(cars).forEach(v => { v.visible = false; gar.ride.add(v); });
  const fMat = new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0x5a0000, roughness: 0.5 });
  const f1A = mesh(arrowGeo(0.5, 0.03), fMat, 0, 0, 0, gar.pump, false); f1A.rotation.z = Math.PI;
  const f2A = mesh(arrowGeo(0.5, 0.045), fMat, 0, 0, 0, gar.big, false);
  const handleMat = gar.plunger.children[2].material;
  const pumpMat = gar.plunger.children[0].material;
  const ramMat = gar.big.children[1].material;
  const F1L = label('p'); F1L.obj = gar.plunger; F1L.at.set(0.3, 0.75, 0);
  const pPL = label('rng c'); pPL.obj = garageG; pPL.at.copy(gar.pipe.getPointAt(0.3)).add(new THREE.Vector3(0, 0.2, 0));
  const F2L = label('p r'); F2L.obj = gar.big;
  const WL = label('bi c'); WL.obj = gar.lift;
  const upL = label('h'); upL.obj = gar.lift; upL.at.set(-1.2, 0.1, 1.0);

  let S = null, carKey = '', f1Len = -1, f2Len = -1;
  function apply(s) {
    S = s;
    const P = s.P, m = s.pm;
    gar.setPump(Math.sqrt(m.s1 / Math.PI)); gar.setBig(Math.sqrt(m.s2 / Math.PI));
    if (carKey !== P.load) { carKey = P.load; Object.entries(cars).forEach(([k, v]) => { v.visible = k === P.load; }); }
    const h = 0.8 + P.lift / 100;
    gar.setLift(h, s.pk || 0);
    const l1 = 0.15 + 0.55 * Math.min(1, P.F / 1000);
    if (l1 !== f1Len) { f1Len = l1; f1A.geometry.dispose(); f1A.geometry = arrowGeo(l1, 0.03); }
    f1A.visible = P.F > 0; f1A.position.set(0, gar.plunger.position.y + 0.8 + l1, 0);
    const l2 = 0.12 + 0.3 * Math.min(1, Math.log10(1 + m.F2 / 1000) / Math.log10(51));
    if (l2 !== f2Len) { f2Len = l2; f2A.geometry.dispose(); f2A.geometry = arrowGeo(l2, 0.045); }
    f2A.position.set(Math.sqrt(m.s2 / Math.PI) + 0.12, Math.max(0.02, h - l2 - 0.02), 0);
    F1L.text('F₁ = ' + kd(group3(P.F)) + ' N');
    pPL.text('p = ' + kd(group3(m.p)) + ' Pa');
    F2L.at.set(-Math.sqrt(m.s2 / Math.PI) - 0.1, h * 0.45, 0.3); F2L.text('F₂ = ' + kd(group3(m.F2)) + ' N');
    WL.at.set(0, 0.2 + (P.load === 't' ? 2.35 : P.load === 'c' ? 1.75 : 1.2), 0); WL.text('W = ' + kd(group3(m.W)) + ' N');
    upL.show(P.lift > 0).text('↑ ' + kd(fmt(P.lift)) + ' cm');
    st.kick();
  }

  st.onFrame((dt, t) => {
    if (!S) return;
    // gentle highlight when a word under the picture is tapped
    const pulse = 0.25 + 0.25 * Math.sin(t * 6), hl = S.HL;
    gar.oilMat.emissive.setHex(hl === 'P' || hl === 'p' ? 0xffb300 : 0); gar.oilMat.emissiveIntensity = pulse * 2;
    handleMat.emissive.setHex(hl === 'F' ? 0xffb300 : 0); handleMat.emissiveIntensity = pulse * 3;
    pumpMat.emissive.setHex(hl === 'S' ? 0xffb300 : 0); pumpMat.emissiveIntensity = pulse * 2;
    ramMat.emissive.setHex(hl === 'S' ? 0xffb300 : 0); ramMat.emissiveIntensity = pulse * 2;
  });

  connect(apply);
  document.getElementById('s3r')?.addEventListener('click', () => st.reset());
  document.getElementById('pr')?.addEventListener('click', () => setTimeout(() => st.reset()));
}

function fmt(x) { return String(Math.round(x * 100) / 100); }
function group3(x) { x = Math.round(x); const s = String(x); return s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s; }
