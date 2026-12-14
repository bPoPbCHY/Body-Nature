// 3D 人体：three.js + open-anatomy-3d 模型（CC BY 4.0，见 assets/models/ATTRIBUTION.md）
// 用法：import { mount } from './assets/body/body3d.js'; const v = await mount(el, { sex, onOrgan, onHover })
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from '../vendor/three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from '../vendor/three/addons/libs/meshopt_decoder.module.js';

// 模型里的网格名 → 器官 id（与 organs.js 对应）
const MESH_MAP = [
  [/^eye_/, 'eyes'], [/^teeth$/, 'teeth'], [/^tongue$/, 'tongue'], [/^salivary/, 'tongue'],
  [/^(brain|brainstem|cerebellum|pituitary|cranial_nerves)$/, 'brain'],
  [/^(neck_muscles_|spine_cervical)/, 'neck'], [/^(larynx|pharynx|trachea)$/, 'throat-voice'],
  [/^(deltoid_|rotator_cuff_|shoulder_muscles_|shoulder_[lr]$|clavicle_|scapula_)/, 'shoulders'],
  [/^(upper_arm_muscles_|forearm_muscles_|elbow_|humerus_|forearm_[lr]$)/, 'arms'],
  [/^(hand_muscles_|wrist_|hand_[lr]$)/, 'hands-wrists'],
  [/^(chest_muscles_|intercostals_|sternum|ribs_)/, 'chest'], [/^(abdominal_muscles|diaphragm)$/, 'core'],
  [/^(back_muscles_|trapezius_)/, 'upper-back'], [/^(spine_thoracic|spine_lumbar|spinal_cord)$/, 'spine'],
  [/^(lung_|bronchi$)/, 'lungs'], [/^(heart|coronary_arteries|thymus)$/, 'heart'],
  [/^(aorta|arteries_|veins_|vena_cava|carotid_|pulmonary_vessels)/, 'blood-vessels'],
  [/^liver$/, 'liver'], [/^gallbladder$/, 'gallbladder'], [/^(stomach|esophagus)$/, 'stomach'],
  [/^spleen$/, 'spleen'], [/^pancreas$/, 'pancreas'], [/^(kidney_|adrenal_|ureter_)/, 'kidneys'],
  [/^small_intestine$/, 'small-intestine'], [/^(colon|appendix)$/, 'large-intestine'],
  [/^bladder$/, 'bladder'], [/^pelvic_floor$/, 'pelvic-floor'],
  [/^(reproductive|prostate)$/, 'male-reproductive'],
  [/^(uterus|ovary_|fallopian_tubes|vagina|breast_)/, 'female-reproductive'],
  [/^gluteal_/, 'glutes'], [/^(hip_[lr]$|iliopsoas_|pelvis$)/, 'hips'],
  [/^(quadriceps_|hamstrings_|adductors_|femur_)/, 'thighs'], [/^(knee_|patella_)/, 'knees'],
  [/^(calf_|shin_muscles_|lower_leg_)/, 'calves'], [/^ankle_/, 'ankles'], [/^(foot_muscles_|foot_[lr]$)/, 'feet'],
  [/^(skull|mandible)$/, 'bones']
];
function organOf(name) { for (const [re, id] of MESH_MAP) if (re.test(name)) return id; return null; }

const GROUP_LOOK = {
  skin:     { color: 0xe9c3a6, roughness: 0.75 },
  muscles:  { color: 0xb8473b, roughness: 0.6 },
  skeleton: { color: 0xeee4cf, roughness: 0.55 },
  vessels:  { color: 0xc8323a, roughness: 0.45 },
  nerves:   { color: 0xe8c547, roughness: 0.5 }
};

export async function mount(el, opts = {}) {
  const organs = Object.fromEntries((window.ORGANS || []).map(o => [o.id, o]));
  const sysColor = id => (organs[id] && window.SYSTEMS[organs[id].sys] || {}).color || '#c97c6b';

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
  camera.position.set(0, 0.92, 3.6);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.88, 0); controls.enableDamping = true; controls.enablePan = true;
  controls.minDistance = 0.4; controls.maxDistance = 7; controls.autoRotate = true; controls.autoRotateSpeed = 1.2;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c4c2, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.0); rim.position.set(-3, 2, -2); scene.add(rim);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const cache = {};
  const state = { sex: opts.sex || 'male', layers: { skin: true, muscles: false, skeleton: false, organs: false, vessels: false, nerves: false }, root: null, meshes: [], markers: [], byOrgan: {} };
  const markerGeo = new THREE.SphereGeometry(0.012, 20, 14);
  let focusAnim = null;

  function box(names) {
    const b = new THREE.Box3();
    state.meshes.forEach(m => { if (names.includes(m.name)) b.expandByObject(m); });
    return b;
  }
  function addMarker(id, pos, layer) {
    const mat = new THREE.MeshStandardMaterial({ color: sysColor(id), emissive: sysColor(id), emissiveIntensity: 0.35 });
    const m = new THREE.Mesh(markerGeo, mat); m.position.copy(pos); m.userData = { organ: id, marker: true, layer };
    state.root.add(m); state.markers.push(m); (state.byOrgan[id] = state.byOrgan[id] || []).push(m);
  }

  async function load(sex) {
    focusAnim = null;
    if (state.root) { scene.remove(state.root); }
    state.sex = sex;
    if (cache[sex]) {
      const c = cache[sex];
      state.root = c.root; state.meshes = c.meshes; state.markers = c.markers; state.byOrgan = c.byOrgan;
      scene.add(state.root);
      applyLayers();
      opts.onStatus && opts.onStatus('');
      opts.onLoaded && opts.onLoaded(sex);
      return;
    }
    state.meshes = []; state.markers = []; state.byOrgan = {};
    opts.onStatus && opts.onStatus('正在加载 3D 模型…');
    const g = await loader.loadAsync(new URL('../models/anatomy-' + sex + '.glb', import.meta.url).href);
    state.root = g.scene;
    state.root.traverse(o => {
      if (!o.isMesh) return;
      const group = o.parent && o.parent.name || '';
      const organ = organOf(o.name);
      const look = GROUP_LOOK[group] || { color: new THREE.Color(sysColor(organ)).getHex(), roughness: 0.5 };
      let color = look.color;
      if (group === 'vessels' && /^vein|vena/.test(o.name)) color = 0x3a63b8;
      if (group === 'organs') color = new THREE.Color(sysColor(organ)).getHex();
      o.material = new THREE.MeshStandardMaterial({ color, roughness: look.roughness, metalness: 0.02, transparent: group === 'skin', opacity: 1, side: THREE.FrontSide });
      o.userData = { organ, group, base: color };
      state.meshes.push(o);
      if (organ) (state.byOrgan[organ] = state.byOrgan[organ] || []).push(o);
    });
    // 没有独立网格的部位：用小圆点标出
    const sk = box(['skull']), ey = box(['eye_l', 'eye_r']), te = box(['teeth']), hl = box(['hand_l']), hr = box(['hand_r']);
    const c = sk.getCenter(new THREE.Vector3());
    addMarker('hair', new THREE.Vector3(c.x, sk.max.y + 0.012, c.z - 0.01), 'skin');
    addMarker('scalp', new THREE.Vector3(c.x, sk.max.y - 0.035, sk.min.z - 0.012), 'skin');
    addMarker('face-skin', new THREE.Vector3(c.x + 0.035, ey.min.y - 0.005, ey.max.z + 0.01), 'skin');
    addMarker('ears', new THREE.Vector3(sk.min.x - 0.01, (ey.min.y + ey.max.y) / 2 - 0.01, c.z - 0.01), 'skin');
    addMarker('ears', new THREE.Vector3(sk.max.x + 0.01, (ey.min.y + ey.max.y) / 2 - 0.01, c.z - 0.01), 'skin');
    addMarker('nose', new THREE.Vector3(c.x, ey.min.y - 0.012, ey.max.z + 0.035), 'skin');
    addMarker('lips', new THREE.Vector3(c.x, (te.min.y + te.max.y) / 2 - 0.004, te.max.z + 0.02), 'skin');
    addMarker('gums', new THREE.Vector3(c.x + 0.02, te.max.y - 0.012, te.max.z + 0.004), 'organs');
    addMarker('thyroid', new THREE.Vector3(c.x, sk.min.y - 0.11, (ey.min.z + ey.max.z) / 2 + 0.0), 'organs');
    [hl, hr].forEach(h => addMarker('nails', new THREE.Vector3((h.min.x + h.max.x) / 2, h.min.y + 0.01, h.max.z + 0.005), 'skin'));
    cache[sex] = { root: state.root, meshes: state.meshes, markers: state.markers, byOrgan: state.byOrgan };
    scene.add(state.root);
    applyLayers();
    opts.onStatus && opts.onStatus('');
    opts.onLoaded && opts.onLoaded(sex);
  }

  function applyLayers() {
    const L = state.layers;
    state.meshes.forEach(m => {
      const g = m.userData.group;
      m.visible = !!L[g === 'organs' ? 'organs' : g];
      if (g === 'skin') m.material.opacity = (L.muscles || L.organs || L.skeleton || L.vessels || L.nerves) ? 0.18 : 1;
      if (g === 'skin') m.material.depthWrite = m.material.opacity === 1;
    });
    state.markers.forEach(m => { m.visible = m.userData.layer === 'skin' ? L.skin : L.organs; });
  }

  // 悬停与点击
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let hovered = null, downAt = null;
  function visibleChain(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const targets = state.meshes.concat(state.markers).filter(visibleChain);
    const hits = ray.intersectObjects(targets, false);
    for (const h of hits) {
      const o = h.object;
      if (o.userData.group === 'skin') {
        if (o.material.opacity < 1) continue; // 半透明皮肤不挡住里面
        return nearestExternal(h.point);
      }
      if (o.userData.organ) return o.userData.organ;
    }
    return null;
  }
  // 点到皮肤：找最近的外部部位
  const centers = {};
  function centerOf(id) {
    if (centers[id + state.sex]) return centers[id + state.sex];
    const b = new THREE.Box3(); (state.byOrgan[id] || []).forEach(o => b.expandByObject(o));
    return (centers[id + state.sex] = b.isEmpty() ? null : b.getCenter(new THREE.Vector3()));
  }
  function nearestExternal(p) {
    let best = null, bd = 1e9;
    (window.ORGANS || []).forEach(o => {
      if (o.layer !== 'external') return;
      const pts = (state.byOrgan[o.id] || []).map(n => n.userData.marker ? n.position : null).filter(Boolean);
      const c = centerOf(o.id); if (c) pts.push(c);
      pts.forEach(q => { const d = q.distanceTo(p); if (d < bd) { bd = d; best = o.id; } });
    });
    return best;
  }
  function highlight(id, on) {
    (state.byOrgan[id] || []).forEach(o => {
      if (!o.material) return;
      o.material.emissive = new THREE.Color(on ? sysColor(id) : (o.userData.marker ? sysColor(id) : 0x000000));
      o.material.emissiveIntensity = on ? 0.55 : (o.userData.marker ? 0.35 : 0);
      if (o.userData.marker) o.scale.setScalar(on ? 1.7 : 1);
    });
  }
  renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; controls.autoRotate = false; focusAnim = null; });
  renderer.domElement.addEventListener('pointermove', e => {
    const id = pick(e);
    if (id !== hovered) { if (hovered) highlight(hovered, false); hovered = id; if (id) highlight(id, true); }
    renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
    opts.onHover && opts.onHover(id, e);
  });
  renderer.domElement.addEventListener('pointerleave', () => { if (hovered) highlight(hovered, false); hovered = null; opts.onHover && opts.onHover(null); });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const id = pick(e); if (id && opts.onOrgan) opts.onOrgan(id);
  });

  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(el); resize();
  renderer.setAnimationLoop(() => {
    if (focusAnim) {
      controls.target.lerp(focusAnim.target, 0.14);
      camera.position.lerp(focusAnim.camPos, 0.14);
      if (controls.target.distanceTo(focusAnim.target) < 0.002 && camera.position.distanceTo(focusAnim.camPos) < 0.004) {
        controls.target.copy(focusAnim.target); camera.position.copy(focusAnim.camPos); focusAnim = null;
      }
    }
    controls.update(); renderer.render(scene, camera);
  });

  await load(state.sex);
  return {
    setSex: s => s !== state.sex ? load(s) : null,
    setLayers: l => { Object.assign(state.layers, l); applyLayers(); },
    highlight,
    has: id => !!(state.byOrgan[id] || []).length,
    focus: id => {
      const b = new THREE.Box3(); (state.byOrgan[id] || []).forEach(o => b.expandByObject(o));
      if (b.isEmpty()) return; const c = b.getCenter(new THREE.Vector3());
      const dir = camera.position.clone().sub(controls.target);
      const dist = Math.min(Math.max(dir.length(), 0.9), 1.8);
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
      const camPos = c.clone().add(dir.normalize().multiplyScalar(dist));
      focusAnim = { target: c, camPos }; controls.autoRotate = false;
    },
    reset: () => { focusAnim = null; controls.target.set(0, 0.88, 0); camera.position.set(0, 0.92, 3.6); controls.autoRotate = true; },
    get sex() { return state.sex; }
  };
}
