import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * WebGL scene for the scroll-driven product showcase.
 *
 * A 3D piece stands on an octagonal pedestal under a glass dome. Scrolling drives a short film:
 *   1. dome closed, spotlight on
 *   2. the dome lifts away and the piece turns
 *   3. the camera settles and the piece hovers
 *   4. the pedestal sinks, a padded crate rises, the piece tilts onto its back and lowers in, the lid closes
 *   5. the crate lifts, a delivery truck drives in beneath it, the crate lowers onto the bed, and the truck drives away
 *
 * The model is any glTF file (see `modelUrl`); the stand, dome and crate are built procedurally.
 */

export type ShowcaseScene = {
  /** Pause rendering while the section is off screen. */
  setActive(active: boolean): void;
  dispose(): void;
};

type Options = {
  host: HTMLElement;
  modelUrl: string;
  /** Height the model is scaled to, in scene units (the dome and crate are sized around ~2). */
  modelHeight?: number;
  /** Plate text on the pedestal / lid. */
  label?: string;
  /** Raw scroll progress through the section, 0..1. */
  getProgress: () => number;
  /** Called every frame with the smoothed progress, the chapter position (0..4) and the callout pins. */
  onFrame: (progress: number, chapterPos: number, pins: ShowcasePin[]) => void;
};

/** A callout anchored to a point on the 3D piece: screen position in CSS px (relative to the stage) and opacity 0..1. */
export type ShowcasePin = { x: number; y: number; o: number };

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Smooth 0→1 ramp of `u` between a and b. */
const seg = (u: number, a: number, b: number) => smooth(clamp01((u - a) / (b - a)));

/* ---------------------------------------------------------------- textures */

function makeWoodTexture(base: [string, string, string] = ["#35200f", "#56341b", "#391f12"]) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, base[0]);
  grad.addColorStop(0.5, base[1]);
  grad.addColorStop(1, base[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * 512;
    g.strokeStyle = Math.random() < 0.55 ? `rgba(18,8,3,${0.05 + Math.random() * 0.14})` : `rgba(150,100,55,${0.04 + Math.random() * 0.1})`;
    g.lineWidth = 0.5 + Math.random() * 2.2;
    g.beginPath();
    g.moveTo(x, 0);
    for (let y = 64; y <= 1024; y += 64) g.lineTo(x + Math.sin(y * 0.011 + i) * 7 + (Math.random() - 0.5) * 2, y);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.5, 0.5);
  tex.anisotropy = 4;
  return tex;
}

function makePlateTexture(text: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 220;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 1024, 220);
  bg.addColorStop(0, "#b8892f");
  bg.addColorStop(0.45, "#f1d98f");
  bg.addColorStop(1, "#b07f26");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 220);
  g.strokeStyle = "rgba(60,35,5,0.55)";
  g.lineWidth = 6;
  g.strokeRect(14, 14, 996, 192);
  g.fillStyle = "#3a2208";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let size = 92;
  const t = text.toUpperCase().slice(0, 28);
  g.font = `600 ${size}px Georgia, "Times New Roman", serif`;
  while (g.measureText(t).width > 900 && size > 36) {
    size -= 4;
    g.font = `600 ${size}px Georgia, "Times New Roman", serif`;
  }
  g.fillText(t, 512, 116);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Stencilled lid of the shipping crate. */
function makeLidTexture(label: string) {
  const c = document.createElement("canvas");
  c.width = 832;
  c.height = 1112;
  const g = c.getContext("2d")!;
  const wood = g.createLinearGradient(0, 0, 832, 0);
  wood.addColorStop(0, "#8a5a33");
  wood.addColorStop(0.5, "#a06c3f");
  wood.addColorStop(1, "#80522d");
  g.fillStyle = wood;
  g.fillRect(0, 0, 832, 1112);
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = `rgba(40,20,8,${0.05 + Math.random() * 0.12})`;
    g.lineWidth = 0.6 + Math.random() * 1.8;
    const x = Math.random() * 832;
    g.beginPath();
    g.moveTo(x, 0);
    for (let y = 80; y <= 1112; y += 80) g.lineTo(x + Math.sin(y * 0.01 + i) * 6, y);
    g.stroke();
  }
  g.strokeStyle = "rgba(30,14,5,0.55)";
  g.lineWidth = 4;
  for (const y of [278, 556, 834]) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(832, y);
    g.stroke();
  }
  g.fillStyle = "rgba(40,18,8,0.88)";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "800 150px Inter, Arial, sans-serif";
  g.fillText("FRAGILE", 416, 420);
  g.font = "600 38px Inter, Arial, sans-serif";
  g.fillText("HANDLE WITH CARE · THIS WAY UP", 416, 545);
  g.font = "700 46px Georgia, serif";
  g.fillText(label.toUpperCase().slice(0, 26), 416, 690);
  g.lineWidth = 8;
  g.strokeStyle = "rgba(40,18,8,0.88)";
  g.strokeRect(70, 330, 692, 450);
  g.fillStyle = "rgba(40,18,8,0.88)";
  for (const x of [150, 682]) {
    g.beginPath();
    g.moveTo(x, 880);
    g.lineTo(x - 36, 940);
    g.lineTo(x - 12, 940);
    g.lineTo(x - 12, 1010);
    g.lineTo(x + 12, 1010);
    g.lineTo(x + 12, 940);
    g.lineTo(x + 36, 940);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Soft radial sprite (glow / light pool / dust mote). */
function makeSprite(inner: string, outer: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Paper "certificate of provenance" shown beside the piece. */
function makeCertificateTexture() {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 460;
  const g = c.getContext("2d")!;
  const paper = g.createLinearGradient(0, 0, 640, 460);
  paper.addColorStop(0, "#f8f1e2");
  paper.addColorStop(1, "#ecdfc4");
  g.fillStyle = paper;
  g.fillRect(0, 0, 640, 460);
  g.strokeStyle = "#8a2433";
  g.lineWidth = 8;
  g.strokeRect(18, 18, 604, 424);
  g.strokeStyle = "#c9a24e";
  g.lineWidth = 2;
  g.strokeRect(34, 34, 572, 392);
  g.fillStyle = "#3a1f14";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "700 40px Georgia, serif";
  g.fillText("CERTIFICATE", 320, 96);
  g.font = "600 30px Georgia, serif";
  g.fillText("OF PROVENANCE", 320, 142);
  g.fillStyle = "#c9a24e";
  g.fillRect(190, 172, 260, 3);
  g.fillStyle = "#5a4636";
  g.font = "400 24px Georgia, serif";
  g.fillText("Ethically sourced · Honestly described", 320, 214);
  g.fillText("Piece No. 0427", 320, 252);
  g.strokeStyle = "#3a1f14";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(90, 360);
  g.bezierCurveTo(130, 300, 170, 400, 210, 340);
  g.bezierCurveTo(240, 300, 260, 380, 300, 350);
  g.stroke();
  g.fillRect(90, 384, 220, 2);
  g.font = "400 16px Georgia, serif";
  g.fillStyle = "#5a4636";
  g.fillText("AUTHORISED SIGNATURE", 200, 404);
  // wax seal
  const seal = g.createRadialGradient(510, 350, 6, 510, 350, 58);
  seal.addColorStop(0, "#b3354a");
  seal.addColorStop(1, "#6a1624");
  g.fillStyle = seal;
  g.beginPath();
  g.arc(510, 350, 56, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#e6bd78";
  g.lineWidth = 4;
  g.beginPath();
  g.arc(510, 350, 42, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "#e6bd78";
  g.font = "700 40px Georgia, serif";
  g.fillText("ET", 510, 352);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Horizontal fade (transparent at both ends) so the road dissolves into the dark instead of ending abruptly. */
function makeRoadFade() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 4;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, "#000");
  grad.addColorStop(0.28, "#fff");
  grad.addColorStop(0.72, "#fff");
  grad.addColorStop(1, "#000");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 4);
  return new THREE.CanvasTexture(c);
}

/* ------------------------------------------------------------------- scene */

export async function createShowcaseScene({
  host,
  modelUrl,
  modelHeight = 2,
  label = "Exclusively Taxidermy",
  getProgress,
  onFrame,
}: Options): Promise<ShowcaseScene> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const canvas = renderer.domElement;
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y";
  host.appendChild(canvas);

  // load the model first so a failure falls back cleanly before anything is shown
  let gltf;
  try {
    gltf = await new GLTFLoader().loadAsync(modelUrl);
  } catch (error) {
    renderer.dispose();
    canvas.remove();
    throw error;
  }

  const disposables: { dispose(): void }[] = [renderer];
  const track = <T extends { dispose(): void }>(o: T) => {
    disposables.push(o);
    return o;
  };

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x1a0f13, 11, 22);
  const pmrem = track(new THREE.PMREMGenerator(renderer));
  const envTexture = track(pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
  scene.environment = envTexture;
  scene.environmentIntensity = 0.9;

  const keyLight = new THREE.DirectionalLight(0xfff0d8, 2.4);
  keyLight.position.set(3, 4, 6);
  const rim = new THREE.DirectionalLight(0xb23a4d, 3);
  rim.position.set(-5, 2, -4);
  const topLight = new THREE.PointLight(0xffe2b0, 40, 14, 2);
  topLight.position.set(0, 5, 2);
  scene.add(keyLight, rim, topLight, new THREE.AmbientLight(0xffffff, 0.12));

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);

  /* ---------- materials ---------- */
  const woodTex = track(makeWoodTexture());
  const darkWood = track(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.5, metalness: 0.05, envMapIntensity: 0.7 }));
  const crateTex = track(makeWoodTexture(["#7a4f2c", "#9a6a3c", "#744a28"]));
  const crateWood = track(new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.75, metalness: 0, envMapIntensity: 0.35 }));
  const brass = track(new THREE.MeshStandardMaterial({ color: 0xd9ab4f, metalness: 1, roughness: 0.27, envMapIntensity: 1.25 }));
  const felt = track(new THREE.MeshStandardMaterial({ color: 0x6b1a28, roughness: 1, metalness: 0, envMapIntensity: 0.2 }));
  const strapMat = track(new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.8, roughness: 0.45 }));

  /* ---------- layout constants ---------- */
  const PED_BOTTOM = -1.95, PED_H = 0.75, SURFACE = PED_BOTTOM + PED_H + 0.04; // top of the brass trim
  const DOME_R = 1.4, DOME_CYL = 1.25;

  /** Everything that moves as one (stage offset, scale, pointer tilt). */
  const stage = new THREE.Group();
  scene.add(stage);
  /** The piece, its crate and the lid: they travel together once the lid is on. */
  const rig = new THREE.Group();
  stage.add(rig);

  /* ---------- pedestal ---------- */
  const pedestal = new THREE.Group();
  const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(1.86, 1.9, 0.14, 8)), darkWood);
  plinth.position.y = PED_BOTTOM + 0.07;
  const column = new THREE.Mesh(track(new THREE.CylinderGeometry(1.62, 1.74, PED_H - 0.14, 8)), darkWood);
  column.position.y = PED_BOTTOM + 0.14 + (PED_H - 0.14) / 2;
  const trim = new THREE.Mesh(track(new THREE.CylinderGeometry(1.7, 1.7, 0.05, 8)), [brass, darkWood, brass]);
  trim.position.y = PED_BOTTOM + PED_H + 0.015;
  const plateTex = track(makePlateTexture(label));
  const plateMat = track(new THREE.MeshStandardMaterial({ map: plateTex, metalness: 0.85, roughness: 0.32, envMapIntensity: 1.1 }));
  const plate = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.26, 0.03)), [brass, brass, brass, brass, plateMat, brass]);
  // The octagon is turned by π/8 so a flat side faces the camera; put the plate on that side.
  const faceDist = 1.68 * Math.cos(Math.PI / 8) + 0.025;
  plate.position.set(-Math.sin(Math.PI / 8) * faceDist, PED_BOTTOM + 0.4, Math.cos(Math.PI / 8) * faceDist);
  plate.rotation.y = -Math.PI / 8;
  pedestal.add(plinth, column, trim, plate);
  pedestal.rotation.y = Math.PI / 8;
  stage.add(pedestal);

  /* ---------- model ---------- */
  const inner = gltf.scene;
  inner.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      track(mesh.geometry);
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.envMapIntensity = 1;
      track(mat);
    }
  });
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const k = modelHeight / size.y;
  inner.scale.setScalar(k);
  inner.position.copy(center).multiplyScalar(-k);
  const pivot = new THREE.Group(); // rotates about the model's centre
  pivot.rotation.order = "YXZ";
  pivot.add(inner);
  rig.add(pivot);
  const STAND_Y = SURFACE + (size.y * k) / 2;

  /* ---------- glass dome ---------- */
  const glassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.03, metalness: 0.1,
      envMapIntensity: 3, depthWrite: false, side: THREE.DoubleSide,
    }),
  );
  const dome = new THREE.Group();
  const cyl = new THREE.Mesh(track(new THREE.CylinderGeometry(DOME_R, DOME_R, DOME_CYL, 72, 1, true)), glassMat);
  cyl.position.y = DOME_CYL / 2;
  const cap = new THREE.Mesh(track(new THREE.SphereGeometry(DOME_R, 72, 28, 0, TAU, 0, Math.PI / 2)), glassMat);
  cap.position.y = DOME_CYL;
  const baseRing = new THREE.Mesh(track(new THREE.TorusGeometry(DOME_R + 0.02, 0.055, 16, 96)), brass);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.02;
  const knob = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 24, 16)), brass);
  knob.position.y = DOME_CYL + DOME_R + 0.05;
  dome.add(cyl, cap, baseRing, knob);
  dome.position.y = SURFACE;
  stage.add(dome);

  /* ---------- shipping crate ---------- */
  const CW = 2.1, CD = 2.75, CH = 1.15, WALL = 0.08, FLOOR = 0.1;
  const crate = new THREE.Group();
  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    crate.add(m);
  };
  addBox(CW, FLOOR, CD, 0, FLOOR / 2, 0, crateWood);
  addBox(CW, CH, WALL, 0, CH / 2, CD / 2 - WALL / 2, crateWood);
  addBox(CW, CH, WALL, 0, CH / 2, -CD / 2 + WALL / 2, crateWood);
  addBox(WALL, CH, CD, CW / 2 - WALL / 2, CH / 2, 0, crateWood);
  addBox(WALL, CH, CD, -CW / 2 + WALL / 2, CH / 2, 0, crateWood);
  addBox(CW - WALL * 2 - 0.02, 0.04, CD - WALL * 2 - 0.02, 0, FLOOR + 0.02, 0, felt);
  for (const x of [-0.6, 0.6]) addBox(0.1, CH + 0.02, CD + 0.02, x, CH / 2, 0, strapMat);
  rig.add(crate);

  const lidTex = track(makeLidTexture(label));
  const lidTop = track(new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.8, metalness: 0, envMapIntensity: 0.3 }));
  const lid = new THREE.Mesh(track(new THREE.BoxGeometry(CW + 0.1, 0.1, CD + 0.1)), [
    crateWood, crateWood, lidTop, crateWood, crateWood, crateWood,
  ]);
  rig.add(lid);
  const RIM_Y = PED_BOTTOM + CH;

  /* ---------- delivery truck & road (generic low-poly flatbed, facing +x) ---------- */
  const BED_TOP = 0.92;
  const truck = new THREE.Group();
  const paint = track(new THREE.MeshStandardMaterial({ color: 0x6a1624, metalness: 0.3, roughness: 0.42, envMapIntensity: 0.55 }));
  const chassisMat = track(new THREE.MeshStandardMaterial({ color: 0x2a2528, metalness: 0.6, roughness: 0.5 }));
  const glassDark = track(new THREE.MeshStandardMaterial({ color: 0x2a3d4e, metalness: 0.7, roughness: 0.16, envMapIntensity: 1.6 }));
  const tyreMat = track(new THREE.MeshStandardMaterial({ color: 0x151314, roughness: 0.9 }));
  const lightWarm = track(new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: 0xffe29a, emissiveIntensity: 2.2 }));
  const lightRed = track(new THREE.MeshStandardMaterial({ color: 0x7a1010, emissive: 0xff2a2a, emissiveIntensity: 1.4 }));
  const tbox = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    truck.add(m);
  };
  tbox(4.6, 0.22, 2.0, 0.15, 0.66, 0, chassisMat); // chassis
  tbox(4.3, 0.12, 2.4, 0, 0.86, 0, crateWood); // flat bed
  for (const z of [-1.2, 1.2]) tbox(4.3, 0.26, 0.06, 0, 1.05, z, paint); // side boards
  tbox(0.06, 0.26, 2.4, -2.15, 1.05, 0, paint); // tailboard
  tbox(0.06, 0.55, 2.4, 2.12, 1.2, 0, paint); // headboard behind the cab
  tbox(1.35, 1.45, 2.25, 2.88, 1.4, 0, paint); // cab
  tbox(0.05, 0.62, 1.9, 3.57, 1.75, 0, glassDark); // windscreen
  for (const z of [-1.14, 1.14]) tbox(0.95, 0.6, 0.03, 2.95, 1.78, z, glassDark); // side windows
  tbox(0.7, 0.85, 2.2, 3.9, 1.1, 0, paint); // bonnet
  tbox(0.08, 0.3, 1.9, 4.27, 0.8, 0, chassisMat); // bumper
  for (const z of [-0.7, 0.7]) tbox(0.04, 0.2, 0.4, 4.26, 1.15, z, lightWarm); // headlights
  for (const z of [-0.95, 0.95]) tbox(0.04, 0.18, 0.3, -2.17, 0.78, z, lightRed); // tail lights
  const wheels: THREE.Group[] = [];
  const tyreGeo = track(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24));
  const hubGeo = track(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 16));
  const markGeo = track(new THREE.BoxGeometry(0.08, 0.34, 0.32));
  for (const x of [-1.45, -0.3, 3.0]) {
    for (const z of [-1.12, 1.12]) {
      const wheel = new THREE.Group();
      wheel.position.set(x, 0.42, z);
      const tyre = new THREE.Mesh(tyreGeo, tyreMat);
      tyre.rotation.x = Math.PI / 2;
      const hub = new THREE.Mesh(hubGeo, brass);
      hub.rotation.x = Math.PI / 2;
      const mark = new THREE.Mesh(markGeo, brass); // a spoke, so the wheel visibly turns
      mark.rotation.x = Math.PI / 2;
      mark.position.y = 0.05;
      wheel.add(tyre, hub, mark);
      truck.add(wheel);
      wheels.push(wheel);
    }
  }
  truck.position.y = PED_BOTTOM;
  truck.visible = false;
  stage.add(truck);

  const roadFade = track(makeRoadFade());
  const roadMat = track(new THREE.MeshStandardMaterial({ color: 0x1c1517, roughness: 0.95, metalness: 0, transparent: true, opacity: 0, alphaMap: roadFade, depthWrite: false }));
  const road = new THREE.Mesh(track(new THREE.PlaneGeometry(46, 6.6)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.y = PED_BOTTOM - 0.004;
  road.visible = false;
  stage.add(road);
  const dashMat = track(new THREE.MeshBasicMaterial({ color: 0xd9c58a, transparent: true, opacity: 0, fog: false }));
  const dashGeo = track(new THREE.BoxGeometry(1.3, 0.012, 0.14));
  const dashes = new THREE.Group();
  for (let k = -9; k <= 9; k++) for (const z of [-2.7, 2.7]) {
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.position.set(k * 2.4, PED_BOTTOM - 0.002, z);
    dashes.add(d);
  }
  dashes.visible = false;
  stage.add(dashes);

  /* ---------- atmosphere ---------- */
  const glowTex = track(makeSprite("rgba(230,189,120,0.5)", "rgba(230,189,120,0)"));
  const glow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(9, 9)),
    track(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.5 })),
  );
  glow.position.z = -2;
  scene.add(glow);

  const poolTex = track(makeSprite("rgba(255,214,140,0.75)", "rgba(255,214,140,0)"));
  const pool = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7, 7)),
    track(new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.3 })),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = PED_BOTTOM - 0.02;
  stage.add(pool);

  const shadowTex = track(makeSprite("rgba(0,0,0,0.55)", "rgba(0,0,0,0)"));
  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.2, 5.2)),
    track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, fog: false })),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = PED_BOTTOM - 0.01;
  stage.add(shadow);

  // spotlight cone
  const coneMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
  );
  const cone = new THREE.Mesh(track(new THREE.CylinderGeometry(0.25, 2.1, 8, 48, 1, true)), coneMat);
  cone.position.y = SURFACE + 3.6;
  stage.add(cone);

  const ringMat = track(new THREE.MeshBasicMaterial({ color: 0xe6bd78, transparent: true, opacity: 0.25, fog: false }));
  const ringA = new THREE.Mesh(track(new THREE.TorusGeometry(2.7, 0.011, 8, 160)), ringMat);
  const ringB = new THREE.Mesh(track(new THREE.TorusGeometry(3.0, 0.006, 8, 160)), ringMat);
  ringA.position.y = ringB.position.y = -0.2;
  stage.add(ringA, ringB);

  /* ---------- set pieces for the middle of the film ---------- */
  // sparkle burst when the dome lifts
  const BURST = 150;
  const burstDir = new Float32Array(BURST * 3);
  const burstSpd = new Float32Array(BURST);
  for (let i = 0; i < BURST; i++) {
    const th = Math.random() * TAU, ph = Math.acos(1 - Math.random() * 0.95);
    burstDir[i * 3] = Math.sin(ph) * Math.cos(th);
    burstDir[i * 3 + 1] = Math.cos(ph) * 0.85 + 0.15;
    burstDir[i * 3 + 2] = Math.sin(ph) * Math.sin(th);
    burstSpd[i] = 0.45 + Math.random() * 0.9;
  }
  const burstGeo = track(new THREE.BufferGeometry());
  burstGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(BURST * 3), 3));
  const burstTex = track(makeSprite("rgba(255,236,190,1)", "rgba(255,226,170,0)"));
  const burstMat = track(new THREE.PointsMaterial({ map: burstTex, size: 0.2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false }));
  const burst = new THREE.Points(burstGeo, burstMat);
  burst.frustumCulled = false;
  burst.visible = false;
  stage.add(burst);

  // inspection ring that scans up the piece
  const scanMat = track(new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const scan = new THREE.Mesh(track(new THREE.TorusGeometry(1.05, 0.018, 8, 120)), scanMat);
  scan.rotation.x = Math.PI / 2;
  scan.visible = false;
  stage.add(scan);
  const scanDiscMat = track(new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  const scanDisc = new THREE.Mesh(track(new THREE.CircleGeometry(1.05, 64)), scanDiscMat);
  scanDisc.rotation.x = Math.PI / 2;
  scanDisc.visible = false;
  stage.add(scanDisc);

  // certificate of provenance
  const certTex = track(makeCertificateTexture());
  const certMat = track(new THREE.MeshStandardMaterial({ map: certTex, roughness: 0.85, metalness: 0, envMapIntensity: 0.4, side: THREE.DoubleSide }));
  const cert = new THREE.Mesh(track(new THREE.PlaneGeometry(1.3, 0.94)), certMat);
  cert.visible = false;
  stage.add(cert);

  // callout anchors on the piece (local to the turning model, so they stay attached as it rotates)
  const pinDefs = [
    { p: [0.2, 0.28, 0.46], n: [0, 0, 1] }, // face / eyes
    { p: [-0.64, 0.4, 0.2], n: [-1, 0, 0.25] }, // mane edge
    { p: [0.4, -0.86, 0.42], n: [0, 0, 1] }, // base
  ];
  const anchors = pinDefs.map((d) => {
    const o = new THREE.Object3D();
    o.position.set(d.p[0], d.p[1], d.p[2]);
    pivot.add(o);
    return { o, n: new THREE.Vector3(d.n[0], d.n[1], d.n[2]).normalize() };
  });
  const tmpV = new THREE.Vector3(), tmpN = new THREE.Vector3(), tmpC = new THREE.Vector3();

  const DUST = 260;
  const dustPos = new Float32Array(DUST * 3);
  const dustSpd = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 20;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    dustPos[i * 3 + 2] = -6 + Math.random() * 9;
    dustSpd[i] = 0.1 + Math.random() * 0.35;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustTex = track(makeSprite("rgba(255,226,170,1)", "rgba(255,226,170,0)"));
  const dust = new THREE.Points(
    dustGeo,
    track(new THREE.PointsMaterial({ map: dustTex, size: 0.14, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false })),
  );
  scene.add(dust);

  /* ---------- sizing & input ---------- */
  let width = 1, height = 1, aspect = 1;
  const resize = () => {
    width = host.clientWidth || 1;
    height = host.clientHeight || 1;
    aspect = width / height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 700 ? 1.75 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  /* ---------- choreography ---------- */
  // Stage offset / scale / spin per chapter, tweened with a dwell so each chapter holds still for a moment.
  const keys = [
    { x: 0.32, s: 1.0, ry: 0.5 },
    { x: -0.32, s: 1.08, ry: 0.35 + TAU },
    { x: 0.32, s: 1.0, ry: -0.3 + 2 * TAU },
    { x: -0.32, s: 0.96, ry: 3 * TAU }, // a whole number of turns: lines up with the crate
    { x: 0.12, s: 0.8, ry: 3 * TAU }, // delivery scene: pulled back to show the truck and road
  ];
  const rimColors = [new THREE.Color(0xb23a4d), new THREE.Color(0xe6bd78), new THREE.Color(0xc4476a), new THREE.Color(0xe6bd78), new THREE.Color(0xffc27a)];
  const tmpColor = new THREE.Color();

  let current = clamp01(getProgress());
  let previous = current;
  let active = true;
  let disposed = false;
  let raf = 0;
  let last = performance.now();

  const frame = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (!active) {
      last = now;
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    current += (clamp01(getProgress()) - current) * (1 - Math.exp(-dt * 6)); // inertia
    const u = Math.min(4, (current / 0.92) * 4); // 0..4, one unit per chapter step; the last 8% of the scroll holds the finished shot
    const i = Math.min(3, Math.floor(u));
    const t = smooth(clamp01((u - i - 0.14) / 0.72));
    const a = keys[i], b = keys[i + 1];

    // ----- fit to the viewport -----
    const portrait = aspect < 0.95;
    const camZ = 9.4;
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * camZ;
    const halfW = halfH * aspect;
    const fit = Math.min(1, (halfW * 2 * (portrait ? 0.78 : 0.46)) / 3.8);
    const heightFit = Math.min(1, (halfH * 2 * (portrait ? 0.44 : 0.74)) / 4.3);
    const base = Math.min(fit, heightFit);

    // ----- the film -----
    const domeLift = seg(u, 0.18, 0.72);
    const pedSink = seg(u, 2.0, 2.45);
    const crateRise = seg(u, 2.3, 2.75);
    const tilt = seg(u, 2.35, 2.8);
    const lower = seg(u, 2.5, 2.9);
    const lidT = seg(u, 2.85, 2.99);
    const topDown = seg(u, 2.1, 2.75);

    stage.position.x = portrait ? 0 : lerp(a.x, b.x, t) * halfW;
    stage.position.y = portrait ? halfH * 0.3 : 0;
    stage.scale.setScalar(base * lerp(a.s, b.s, t));

    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 4));
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 4));
    // the stage swings gently around the piece between chapters (a camera-orbit feel that keeps the layout)
    const orbit = 0.38 * Math.sin(Math.min(u, 2) * Math.PI) * (1 - seg(u, 1.9, 2.2));
    stage.rotation.y = pointer.x * 0.1 + orbit;
    stage.rotation.x = pointer.y * 0.04;

    pedestal.position.y = -pedSink * 3.4;
    pedestal.visible = pedSink < 0.995;
    pool.scale.setScalar(1 + crateRise * 0.1);

    dome.position.y = SURFACE + domeLift * 5.2;
    dome.rotation.y = domeLift * 1.2;
    glassMat.opacity = 0.08 * (1 - clamp01((domeLift - 0.55) / 0.4));
    dome.visible = domeLift < 0.995;

    const crateY = PED_BOTTOM - (1 - crateRise) * 3.6;
    const lev = clamp01(seg(u, 0.45, 0.95) - seg(u, 1.5, 2.0)); // the piece rises off the pedestal for inspection
    const hover = Math.sin(now / 1100) * 0.06 * (1 - lower) + 0.5 * lev * (1 - lower);
    pivot.rotation.y = lerp(a.ry, b.ry, t);
    pivot.rotation.x = (-Math.PI / 2) * tilt;
    pivot.position.y = lerp(STAND_Y, PED_BOTTOM + FLOOR + 0.06 + (size.z * k) / 2, lower) + hover;

    crate.position.y = crateY;
    crate.visible = crateRise > 0.002;
    lid.position.set(0, crateY + CH + 0.07 + (1 - lidT) * 3.4, 0);
    lid.rotation.z = (1 - lidT) * 0.22;
    lid.visible = crateRise > 0.002 && u > 2.75;
    void RIM_Y;

    cone.visible = pedSink < 0.99;
    coneMat.opacity = 0.075 * (1 - seg(u, 0.9, 1.5));

    // ----- set pieces -----
    const bt = clamp01((u - 0.18) / 0.6);
    burst.visible = bt > 0.001 && bt < 0.999;
    if (burst.visible) {
      const rad = (1 - (1 - bt) ** 2) * 4.4;
      const bp = burstGeo.attributes.position as THREE.BufferAttribute;
      for (let b = 0; b < BURST; b++) {
        bp.setXYZ(b, burstDir[b * 3] * burstSpd[b] * rad, SURFACE + 1.0 + burstDir[b * 3 + 1] * burstSpd[b] * rad, burstDir[b * 3 + 2] * burstSpd[b] * rad);
      }
      bp.needsUpdate = true;
      burstMat.opacity = 0.95 * Math.sin(Math.PI * bt);
    }

    const st = seg(u, 1.3, 1.85);
    scan.visible = scanDisc.visible = st > 0.001 && st < 0.999;
    if (scan.visible) {
      const sy = pivot.position.y - 1.15 + st * 2.3;
      scan.position.set(0, sy, 0);
      scanDisc.position.set(0, sy, 0);
      scanMat.opacity = 0.9 * Math.sin(Math.PI * st);
      scanDiscMat.opacity = 0.1 * Math.sin(Math.PI * st);
    }

    const cin = seg(u, 1.5, 1.85), cout = seg(u, 2.15, 2.5);
    const cs = cin * (1 - cout);
    cert.visible = cs > 0.01;
    if (cert.visible) {
      const sc = portrait ? 0.75 : 1;
      cert.position.set(
        lerp(-1.95 * sc, 0, cout),
        lerp(0.45 + Math.sin(now / 900) * 0.05 - (1 - cin) * 0.7, -1.2, cout),
        lerp(0.95, 0.3, cout),
      );
      cert.rotation.set(-0.06, 0.4 - cin * 0.15 + cout * 0.8, Math.sin(now / 1300) * 0.05 + cout * 0.5);
      cert.scale.setScalar(cs * sc);
    }

    cone.rotation.z = Math.sin(u * Math.PI * 1.4) * 0.1 * (1 - seg(u, 1.8, 2.2));

    // ----- delivery: the closed crate lifts, a truck drives in beneath it, the crate lowers on, the truck leaves -----
    const pull = seg(u, 3.0, 3.35);
    const roadT = seg(u, 2.9, 3.3);
    const liftT = seg(u, 3.0, 3.28);
    const turnT = seg(u, 3.02, 3.3);
    const lowerBed = seg(u, 3.58, 3.78);
    const tIn = clamp01((u - 3.12) / 0.43);
    const tOut = clamp01((u - 3.78) / 0.2);
    const truckX = -15 * (1 - tIn) ** 3 + 18 * tOut * tOut;

    rig.position.set(u >= 3.58 ? truckX : 0, 2.9 * liftT * (1 - lowerBed) + BED_TOP * lowerBed, 0);
    rig.rotation.y = turnT * (Math.PI / 2); // long side of the crate along the road
    truck.visible = u > 3.02;
    truck.position.x = truckX;
    wheels.forEach((w) => (w.rotation.z = -truckX / 0.42));
    road.visible = dashes.visible = roadT > 0.002;
    roadMat.opacity = 0.92 * roadT;
    dashMat.opacity = 0.5 * roadT;

    // ----- camera -----
    camera.position.set(0, lerp(1.0 + topDown * 3.6, 1.6, pull), lerp(camZ - topDown * 0.6, 13.6, pull));
    camera.lookAt(0, lerp(-0.2 - topDown * 1.0, -1.1, pull), 0);

    // ----- lights & atmosphere -----
    const speed = (current - previous) / Math.max(dt, 0.001);
    previous = current;
    keyLight.position.set(Math.cos(current * TAU * 2) * 4, 3.5 + Math.sin(current * TAU * 3), 6);
    rim.color.copy(tmpColor.lerpColors(rimColors[i], rimColors[Math.min(i + 1, rimColors.length - 1)], t));

    ringA.rotation.set(1.25, 0.2, current * TAU * 3 + now / 7000);
    ringB.rotation.set(1.95, 0.5, -current * TAU * 2 - now / 9000);
    ringMat.opacity = (0.2 + Math.min(0.4, Math.abs(speed) * 6)) * (1 - pull * 0.9); // rings fade out for the road scene

    glow.position.set(stage.position.x, stage.position.y, -2);
    glow.scale.setScalar(base * (1.1 + Math.sin(now / 1500) * 0.05));

    const arr = dustGeo.attributes.position as THREE.BufferAttribute;
    for (let d = 0; d < DUST; d++) {
      let y = arr.getY(d) + (dustSpd[d] + speed * 9) * dt;
      if (y > 6) y -= 12;
      else if (y < -6) y += 12;
      arr.setY(d, y);
      arr.setX(d, arr.getX(d) + Math.sin(now / 1800 + d) * 0.0025);
    }
    arr.needsUpdate = true;

    renderer.render(scene, camera);

    // callout pins: project the anchors to the screen and fade them when they turn away from the camera
    const pinWindow = seg(u, 0.7, 0.95) * (1 - seg(u, 1.25, 1.45));
    const pins: ShowcasePin[] = anchors.map((a) => {
      a.o.getWorldPosition(tmpV);
      tmpN.copy(a.n).transformDirection(pivot.matrixWorld);
      tmpC.copy(camera.position).sub(tmpV).normalize();
      const facing = tmpN.dot(tmpC);
      tmpV.project(camera);
      return { x: (tmpV.x * 0.5 + 0.5) * width, y: (-tmpV.y * 0.5 + 0.5) * height, o: clamp01((facing - 0.1) / 0.35) * pinWindow };
    });
    onFrame(current, u, pins);
  };
  raf = requestAnimationFrame(frame);

  return {
    setActive(v) {
      active = v;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          /* already disposed */
        }
      });
      canvas.remove();
    },
  };
}
