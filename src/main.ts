import * as THREE from 'three';
import { DISCOVERIES, type DiscoveryInfo } from './content';
import { LocalNarrator } from './narrator';
import { VisionController, type PoseControls } from './vision';
import './style.css';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <main class="experience">
    <canvas id="ocean" aria-label="Interactive deep sea simulation"></canvas>
    <div class="vignette"></div><div class="noise"></div>
    <header class="topbar">
      <a class="brand" href="#"><span class="brand-mark">DS</span><span>DEEP SEA <b>EXPLORER</b></span></a>
      <div class="mission"><span class="pulse"></span> EXPEDITION 01 <i></i> MIDNIGHT ZONE</div>
      <button class="icon-btn" id="audio-toggle" aria-label="Toggle narration audio">SOUND ON</button>
    </header>
    <aside class="telemetry glass">
      <p class="eyebrow">LIVE TELEMETRY</p>
      <div class="depth"><strong id="depth">1,742</strong><span>METRES</span></div>
      <div class="metric"><span>PRESSURE</span><b id="pressure">175.1 ATM</b></div>
      <div class="metric"><span>WATER TEMP</span><b>3.4 C</b></div>
      <div class="metric"><span>HEADING</span><b id="heading">042 NE</b></div>
      <div class="energy-label"><span>ROV ENERGY</span><b id="energy-text">98%</b></div>
      <div class="energy"><i id="energy-bar"></i></div>
    </aside>
    <section class="target-panel glass" id="target-panel">
      <span class="target-icon">+</span>
      <div><p class="eyebrow">SONAR CONTACT</p><strong id="target-name">Searching the abyss</strong><small id="target-range">No target in range</small></div>
    </section>
    <div class="reticle" id="reticle"><i></i><b></b><span>SCANNER READY</span></div>
    <aside class="camera-panel glass">
      <div class="camera-head"><span><i></i> NEURAL CAMERA</span><b id="vision-status">OFFLINE</b></div>
      <div class="camera-feed">
        <video id="webcam" muted playsinline></video><canvas id="pose-overlay"></canvas>
        <div class="camera-empty" id="camera-empty"><span>BODY CONTROL</span><small>Your camera stays on this device</small></div>
      </div>
      <div class="detections" id="detections">No visual objects detected</div>
      <button class="control-btn" id="camera-toggle">ENABLE MOVENET + DETECTION</button>
    </aside>
    <section class="narrator glass" aria-live="polite">
      <div class="narrator-orb"><i></i><span>N</span></div>
      <div class="narrator-copy"><p class="eyebrow">NERIS / SCIENCE NARRATOR <b id="narrator-mode">INSTANT LOCAL</b></p>
        <p id="narration">Welcome to the midnight zone. Move gently: down here, every point of light may be alive.</p>
        <div class="model-progress" id="model-progress"><i></i></div>
      </div>
      <button class="text-btn" id="load-ai">LOAD LOCAL AI</button>
    </section>
    <aside class="log glass">
      <div class="log-head"><p class="eyebrow">EXPEDITION LOG</p><b><span id="found-count">0</span> / ${DISCOVERIES.length} FOUND</b></div>
      <div id="log-items" class="log-items"><p class="empty-log">No discoveries logged yet.<br>Follow a sonar contact and scan it.</p></div>
    </aside>
    <footer class="controls">
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> PILOT</span><span><kbd>Q</kbd><kbd>E</kbd> DEPTH</span><span><kbd>SPACE</kbd> SCAN</span>
    </footer>
    <div class="toast" id="toast"></div>
  </main>`;

const canvas = document.querySelector<HTMLCanvasElement>('#ocean')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03131b);
scene.fog = new THREE.FogExp2(0x061b24, 0.018);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 260);
camera.position.set(0, 12, 28);
camera.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight(0x3c8da0, 0x02090c, 1.6));
const rovLight = new THREE.SpotLight(0xc8fff4, 90, 65, Math.PI / 7, 0.55, 1.4);
rovLight.position.set(0, 1, 0);
rovLight.target.position.set(0, -2, -20);
camera.add(rovLight, rovLight.target);
scene.add(camera);

const seabedGeometry = new THREE.PlaneGeometry(260, 260, 80, 80);
const positions = seabedGeometry.attributes.position;
for (let i = 0; i < positions.count; i++) {
  const x = positions.getX(i); const y = positions.getY(i);
  positions.setZ(i, Math.sin(x * 0.12) * 1.2 + Math.cos(y * 0.08) * 1.8 + Math.sin((x + y) * 0.04) * 2.2 + Math.random() * 0.35);
}
seabedGeometry.computeVertexNormals();
const seabed = new THREE.Mesh(seabedGeometry, new THREE.MeshStandardMaterial({ color: 0x12343a, roughness: 0.96, metalness: 0.05 }));
seabed.rotation.x = -Math.PI / 2; seabed.position.y = -12; scene.add(seabed);

const particlesGeometry = new THREE.BufferGeometry();
const particlePositions = new Float32Array(1800 * 3);
for (let i = 0; i < particlePositions.length; i += 3) {
  particlePositions[i] = (Math.random() - 0.5) * 160; particlePositions[i + 1] = Math.random() * 50 - 14; particlePositions[i + 2] = (Math.random() - 0.5) * 180;
}
particlesGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
const particles = new THREE.Points(particlesGeometry, new THREE.PointsMaterial({ color: 0x9de4dc, size: 0.07, transparent: true, opacity: 0.46 }));
scene.add(particles);

const discoveries: THREE.Group[] = [];
const locations = [[-14, -5, -18], [17, -2, -36], [-26, 1, -58], [11, -8, -78], [-18, -10, -96], [28, -6, -112]];
function makeDiscovery(info: DiscoveryInfo, index: number): THREE.Group {
  const group = new THREE.Group(); group.position.fromArray(locations[index]); group.userData.info = info;
  const material = new THREE.MeshStandardMaterial({ color: info.color, emissive: info.color, emissiveIntensity: 0.25, roughness: 0.55 });
  if (info.kind === 'wreck') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(11, 3, 4), material); hull.rotation.z = -0.16; group.add(hull);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2, 2.2), material); tower.position.set(-1, 2, 0); group.add(tower);
  } else if (info.id === 'vent') {
    for (let i = 0; i < 5; i++) { const vent = new THREE.Mesh(new THREE.ConeGeometry(1.3, 6 + i, 7), material); vent.position.set((i - 2) * 1.7, 0, Math.random() * 2); group.add(vent); }
  } else if (info.kind === 'anomaly') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.12, 12, 40), material); group.add(ring);
    const core = new THREE.PointLight(info.color, 5, 16); group.add(core);
  } else {
    const body = new THREE.Mesh(new THREE.SphereGeometry(info.id === 'jelly' ? 2.2 : 1.4, 18, 12), material); body.scale.z = info.id === 'squid' ? 2.3 : 1; group.add(body);
    for (let i = 0; i < 6; i++) { const tentacle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.08, 3, 5), material); tentacle.position.set((i - 2.5) * 0.45, -2, 0); group.add(tentacle); }
  }
  const beacon = new THREE.PointLight(info.color, 4, 14); beacon.position.y = 1; group.add(beacon); scene.add(group); discoveries.push(group); return group;
}
DISCOVERIES.forEach(makeDiscovery);

for (let i = 0; i < 46; i++) {
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + Math.random() * 2.4, 0), new THREE.MeshStandardMaterial({ color: 0x1d4144, roughness: 1 }));
  rock.position.set((Math.random() - 0.5) * 120, -10.8 + Math.random() * 2, -Math.random() * 140 + 20); rock.scale.y = 0.5 + Math.random(); scene.add(rock);
}

const narrator = new LocalNarrator();
const keys = new Set<string>(); let pose: PoseControls = { steer: 0, lift: 0, scan: false }; let poseEnabled = false;
let yaw = 0; let pitch = -0.08; let energy = 98; let scanning = false; let scanCooldown = 0; let sound = true;
const found = new Set<string>(); const raycaster = new THREE.Raycaster(); const clock = new THREE.Clock();
const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;

addEventListener('keydown', (event) => { keys.add(event.code); if (event.code === 'Space') { event.preventDefault(); void scan(); } });
addEventListener('keyup', (event) => keys.delete(event.code));
addEventListener('mousemove', (event) => { if (event.buttons === 1) { yaw -= event.movementX * 0.002; pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.002, -0.55, 0.4); } });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

function nearestTarget(): { object: THREE.Group; distance: number; alignment: number } | null {
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); let best = null as { object: THREE.Group; distance: number; alignment: number } | null;
  for (const object of discoveries) {
    const delta = object.position.clone().sub(camera.position); const distance = delta.length(); const alignment = delta.normalize().dot(forward);
    if (distance < 44 && alignment > 0.72 && (!best || alignment / distance > best.alignment / best.distance)) best = { object, distance, alignment };
  }
  return best;
}

async function scan(): Promise<void> {
  if (scanning || scanCooldown > 0 || energy < 2) return;
  scanning = true; scanCooldown = 2.4; energy -= 2; $('#reticle').classList.add('scanning');
  await new Promise((resolve) => setTimeout(resolve, 720));
  const target = nearestTarget();
  if (target && target.distance < 32 && target.alignment > 0.86) {
    const info = target.object.userData.info as DiscoveryInfo; const isNew = !found.has(info.id); found.add(info.id);
    $('#narration').textContent = `Analysing ${info.name}...`; const narration = await narrator.narrate(info); $('#narration').textContent = narration;
    if (sound && 'speechSynthesis' in window) { speechSynthesis.cancel(); const utterance = new SpeechSynthesisUtterance(narration); utterance.rate = 0.92; utterance.pitch = 0.94; speechSynthesis.speak(utterance); }
    if (isNew) addLog(info); showToast(`DISCOVERY LOGGED / ${info.name}`); target.object.userData.found = true;
  } else showToast('SCAN INCONCLUSIVE / MOVE CLOSER');
  scanning = false; $('#reticle').classList.remove('scanning');
}

function addLog(info: DiscoveryInfo): void {
  const log = $('#log-items'); if (found.size === 1) log.innerHTML = '';
  const item = document.createElement('button'); item.className = 'log-item'; item.innerHTML = `<i style="--c:#${info.color.toString(16).padStart(6, '0')}"></i><span><b>${info.name}</b><small>${info.kind.toUpperCase()} / ${info.depth} M</small></span><em>VIEW</em>`;
  item.onclick = () => { $('#narration').textContent = `${info.summary} ${info.fact}`; }; log.prepend(item); $('#found-count').textContent = String(found.size);
}

function showToast(message: string): void { const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2800); }

const vision = new VisionController($('#webcam'), $('#pose-overlay'), {
  onPose: (controls) => { pose = controls; if (controls.scan && !scanning) void scan(); },
  onObjects: (labels) => { $('#detections').textContent = labels.length ? labels.join(' / ') : 'Scene clear'; },
  onStatus: (message) => { $('#vision-status').textContent = message.toUpperCase(); },
});
$('#camera-toggle').addEventListener('click', async () => {
  const button = $('#camera-toggle') as HTMLButtonElement;
  if (poseEnabled) { vision.stop(); poseEnabled = false; button.textContent = 'ENABLE MOVENET + DETECTION'; $('#camera-empty').classList.remove('hidden'); return; }
  try { button.disabled = true; await vision.start(); poseEnabled = true; button.textContent = 'DISABLE CAMERA'; $('#camera-empty').classList.add('hidden'); }
  catch { showToast('CAMERA UNAVAILABLE / KEYBOARD READY'); $('#vision-status').textContent = 'UNAVAILABLE'; }
  finally { button.disabled = false; }
});
$('#load-ai').addEventListener('click', async () => {
  const button = $('#load-ai') as HTMLButtonElement; button.disabled = true;
  try { await narrator.load((message, progress = 0) => { button.textContent = message; ($('#model-progress i') as HTMLElement).style.width = `${progress}%`; }); $('#narrator-mode').textContent = 'GEMMA 3 / LOCAL'; button.textContent = 'AI READY'; showToast('LOCAL NARRATOR ONLINE'); }
  catch { button.disabled = false; button.textContent = 'RETRY LOCAL AI'; showToast('MODEL LOAD FAILED / INSTANT NARRATOR ACTIVE'); }
});
$('#audio-toggle').addEventListener('click', () => { sound = !sound; $('#audio-toggle').textContent = sound ? 'SOUND ON' : 'SOUND OFF'; if (!sound) speechSynthesis?.cancel(); });

function animate(): void {
  requestAnimationFrame(animate); const delta = Math.min(clock.getDelta(), 0.05); const speed = keys.has('ShiftLeft') ? 10 : 6;
  const turn = (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0) - (poseEnabled ? pose.steer : 0); yaw += turn * delta * 0.75;
  pitch += ((keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyE') ? 1 : 0) + (poseEnabled ? pose.lift : 0)) * delta * 0.35; pitch = THREE.MathUtils.clamp(pitch, -0.55, 0.4);
  camera.rotation.set(pitch, yaw, Math.sin(clock.elapsedTime * 0.35) * 0.012);
  const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); direction.y *= 0.35;
  if (keys.has('KeyW')) camera.position.addScaledVector(direction, speed * delta);
  if (keys.has('KeyS')) camera.position.addScaledVector(direction, -speed * 0.7 * delta);
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, -7, 20); camera.position.x = THREE.MathUtils.clamp(camera.position.x, -58, 58); camera.position.z = THREE.MathUtils.clamp(camera.position.z, -128, 35);
  particles.rotation.y += delta * 0.006; particles.position.x = Math.sin(clock.elapsedTime * 0.08) * 2;
  discoveries.forEach((object, index) => { if ((object.userData.info as DiscoveryInfo).kind === 'species') { object.position.y += Math.sin(clock.elapsedTime * 0.7 + index) * delta * 0.18; object.rotation.y += delta * 0.15; } if ((object.userData.info as DiscoveryInfo).kind === 'anomaly') object.rotation.z += delta * 0.4; });
  scanCooldown = Math.max(0, scanCooldown - delta); energy = Math.max(0, energy - (keys.has('KeyW') ? delta * 0.018 : 0));
  const depth = Math.round(1742 - camera.position.y * 5.3); $('#depth').textContent = depth.toLocaleString(); $('#pressure').textContent = `${(depth / 9.94).toFixed(1)} ATM`;
  const heading = ((THREE.MathUtils.radToDeg(-yaw) % 360) + 360) % 360; $('#heading').textContent = `${String(Math.round(heading)).padStart(3, '0')} DEG`; $('#energy-text').textContent = `${Math.round(energy)}%`; ($('#energy-bar') as HTMLElement).style.width = `${energy}%`;
  const target = nearestTarget(); if (target) { const info = target.object.userData.info as DiscoveryInfo; $('#target-name').textContent = found.has(info.id) ? info.name : `Unknown ${info.kind}`; $('#target-range').textContent = `${target.distance.toFixed(1)} M / ${target.alignment > 0.86 ? 'LOCK POSSIBLE' : 'ALIGN SCANNER'}`; $('#target-panel').classList.add('active'); } else { $('#target-name').textContent = 'Searching the abyss'; $('#target-range').textContent = 'No target in range'; $('#target-panel').classList.remove('active'); }
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera); renderer.render(scene, camera);
}
animate();
addEventListener('beforeunload', () => { vision.stop(); void narrator.dispose(); });
