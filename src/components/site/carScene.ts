import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  BOT,
  DY,
  DZ,
  SHEET,
  TOP,
  TOP_VIEW,
  VIEWS,
  W_FRONT,
  W_PLAN,
  W_REAR,
  WHEEL_FACES,
  WHEELS,
  Z0,
} from "./carShape";
import { COVER_IN, LAUNCH } from "./carTimeline";
import { maskSheet, type Rect } from "./sheetMask";

/**
 * The car on its own, on a transparent canvas over the page: clear-coated
 * paint reflecting a studio environment, filmic tone mapping, a soft contact
 * shadow, lamps that glow towards the side they face.
 *
 * The car is a real 3D model when one is supplied (src/assets/car-model.glb),
 * fitted to the reference sheets' dimensions; its paint wears the livery,
 * projected from the five photographed views. Without a model it falls back
 * to a shell lofted from the sheets' silhouettes.
 *
 * Car space follows three.js: y up, the nose towards +z, so +x is the car's
 * LEFT side. Sheet units; U converts them to metres.
 */

/** Metres per sheet unit (roof ≈ 1.45 m). */
const U = 0.0058;
const TYRE_R = WHEELS.r * U;

// ---------------------------------------------------------------- helpers

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const smoothRange = (v: number, a: number, b: number) => smooth((v - a) / (b - a));
const bump = (v: number, a: number, b: number) =>
  v > a && v < b ? Math.sin((Math.PI * (v - a)) / (b - a)) : 0;

function sampleArr(arr: ArrayLike<number>, f: number): number {
  const i = Math.min(arr.length - 1, Math.max(0, f));
  const i0 = Math.floor(i);
  const i1 = Math.min(arr.length - 1, i0 + 1);
  return lerp(arr[i0]!, arr[i1]!, i - i0);
}
function blurred(src: readonly number[], passes: number): number[] {
  let a = [...src];
  for (let pass = 0; pass < passes; pass++) {
    const b = a;
    a = b.map((v, i) => (2 * v + (b[i - 1] ?? v) + (b[i + 1] ?? v)) / 4);
  }
  return a;
}

// ---------------------------------------------------------------- shape

const TOP_S = blurred(TOP, 6);
const PLAN_S = blurred(W_PLAN, 2);
const topAt = (z: number) => sampleArr(TOP_S, (z - Z0) / DZ);
const botAt = (z: number) => sampleArr(BOT, (z - Z0) / DZ);

/** Half-width at height y and station z: front/rear section × plan outline. */
function halfWidth(y: number, z: number): number {
  const wf = sampleArr(W_FRONT, y / DY);
  const wb = sampleArr(W_REAR, y / DY);
  const w = lerp(wb, wf, smoothRange(z, -120, 120));
  return Math.max(3, w * sampleArr(PLAN_S, (z - Z0) / DZ) - 1.5);
}

function buildBody(): THREE.BufferGeometry {
  const K = 18;
  const M = 16;
  const B = 4;
  const slices: number[] = [];
  for (let z = Z0; z <= -Z0 + 0.01; z += DZ) slices.push(z);

  const pos: number[] = [];
  const lim: number[] = [];
  const idx: number[] = [];

  const ringOf = (z: number): [number, number][] => {
    const b = botAt(z);
    const t = topAt(z);
    const c = Math.min(9, (t - b) * 0.18);
    const edge = t - c;
    const pts: [number, number][] = [];
    const ys: number[] = [];
    for (let j = 0; j < K; j++)
      ys.push(b + (edge - b) * (0.5 - 0.5 * Math.cos((Math.PI * j) / (K - 1))));
    for (const y of ys) pts.push([halfWidth(y, z), y]);
    const wT = halfWidth(edge, z);
    for (let i = 1; i < M; i++) {
      const x = lerp(wT, -wT, i / M);
      pts.push([x, t - c * (x / wT) ** 2]);
    }
    for (let j = K - 1; j >= 0; j--) pts.push([-halfWidth(ys[j]!, z), ys[j]!]);
    const wB = halfWidth(b, z);
    for (let i = 1; i < B; i++) pts.push([lerp(-wB, wB, i / B), b]);
    return pts;
  };

  let ring = 0;
  for (const z of slices) {
    const pts = ringOf(z);
    ring = pts.length;
    for (const [x, y] of pts) {
      pos.push(x, y, z);
      lim.push(botAt(z), topAt(z));
    }
  }
  const N = slices.length;
  for (let i = 0; i < N - 1; i++) {
    for (let k = 0; k < ring; k++) {
      const a = i * ring + k;
      const b = i * ring + ((k + 1) % ring);
      const c = (i + 1) * ring + k;
      const d = (i + 1) * ring + ((k + 1) % ring);
      idx.push(a, b, c, b, d, c);
    }
  }
  const cap = (z: number, front: boolean) => {
    const pts = ringOf(z);
    const base = pos.length / 3;
    let cx = 0;
    let cy = 0;
    for (const [x, y] of pts) {
      pos.push(x, y, z);
      lim.push(botAt(z), topAt(z));
      cx += x;
      cy += y;
    }
    pos.push(cx / pts.length, cy / pts.length, z);
    lim.push(botAt(z), topAt(z));
    const centre = base + pts.length;
    for (let k = 0; k < pts.length; k++) {
      const a = base + k;
      const b = base + ((k + 1) % pts.length);
      if (front) idx.push(centre, a, b);
      else idx.push(centre, b, a);
    }
  };
  cap(slices[N - 1]!, true);
  cap(slices[0]!, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aLim", new THREE.Float32BufferAttribute(lim, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------- sheets

/** Runs the sheet masking in a worker when it can, on this thread when it can't. */
function maskInWorker(px: Uint8ClampedArray, width: number, height: number, rects: readonly Rect[]) {
  return new Promise<Uint8ClampedArray>((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./sheetMask.worker.ts", import.meta.url), { type: "module" });
    } catch {
      maskSheet(px, width, height, rects);
      resolve(px);
      return;
    }
    let done = false;
    const fallback = () => {
      if (done) return;
      done = true;
      worker.terminate();
      maskSheet(px, width, height, rects);
      resolve(px);
    };
    // A browser that starts the worker but never runs it must not leave the
    // car waiting: after a few seconds the work is done here instead.
    const timer = setTimeout(fallback, 4000);
    worker.onmessage = (event: MessageEvent<Uint8ClampedArray>) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(event.data);
    };
    const failed = () => {
      clearTimeout(timer);
      fallback();
    };
    worker.onerror = failed;
    worker.onmessageerror = failed;
    // A copy goes to the worker so the original survives if it fails.
    const copy = px.slice();
    worker.postMessage({ px: copy, width, height, rects }, [copy.buffer]);
  });
}

/** A sheet with everything but the cars in `rects` made transparent. */
async function prepareSheet(img: HTMLImageElement, rects: readonly Rect[]): Promise<HTMLCanvasElement> {
  const cv = document.createElement("canvas");
  cv.width = SHEET.w;
  cv.height = SHEET.h;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, SHEET.w, SHEET.h);
  const data = ctx.getImageData(0, 0, SHEET.w, SHEET.h);
  const masked = await maskInWorker(data.data, SHEET.w, SHEET.h, rects);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(masked), SHEET.w, SHEET.h), 0, 0);
  return cv;
}

const TOP_RECT: Rect = [56, 52, 812, 382];

/** Height of the side windows' lower edge (sheet units). */
const BELT = 178;
/** Where the side windows run, rear to front (sheet z). */
const WINDOWS = [-165, 95] as const;

/**
 * The printed door mirrors in the side views (x0, y0, x1, y1) and how far
 * rearwards the panel that replaces them is taken from: the car wears real
 * mirrors instead.
 */
const MIRROR_PATCHES: readonly (readonly [number, number, number, number, number])[] = [
  [806, 146, 856, 190, 54],
  [958, 486, 1008, 534, -54],
];
function eraseMirrors(cv: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = cv.getContext("2d")!;
  for (const [x0, y0, x1, y1, dx] of MIRROR_PATCHES) {
    ctx.drawImage(cv, x0 + dx, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  }
  return cv;
}

// ---------------------------------------------------------------- shaders

/** Paint colour from the five views, by which way the surface faces. */
const PROJECT = /* glsl */ `
  uniform sampler2D uSide;
  uniform sampler2D uTop;
  varying vec3 vObjPos;
  varying vec3 vObjN;
  varying vec2 vLim;
  vec4 tapSheet(sampler2D s, vec2 p) {
    return texture2D(s, vec2(p.x / ${SHEET.w}.0, 1.0 - p.y / ${SHEET.h}.0));
  }
  vec3 projectAlbedo() {
    vec3 n = normalize(vObjN);
    vec3 q = vObjPos;
    float y = vLim.y > vLim.x ? clamp(q.y, vLim.x + 2.0, vLim.y - 2.0) : q.y;
    vec4 sL = tapSheet(uSide, vec2(${VIEWS.left.cx}.0 - q.z, ${VIEWS.left.gy}.0 - y));
    vec4 sR = tapSheet(uSide, vec2(${VIEWS.right.cx}.0 + q.z, ${VIEWS.right.gy}.0 - y));
    vec4 side = mix(sR, sL, smoothstep(-6.0, 6.0, q.x));
    // Above the beltline the side photos show window glass (pale, grey);
    // where the body is solid there, it is black paint instead.
    float luma = dot(side.rgb, vec3(0.299, 0.587, 0.114));
    float sat = max(side.r, max(side.g, side.b)) - min(side.r, min(side.g, side.b));
    float glassy = smoothstep(0.18, 0.35, luma) * (1.0 - smoothstep(0.08, 0.16, sat)) * smoothstep(${BELT - 6}.0, ${BELT}.0, q.y)
      * smoothstep(${WINDOWS[0] - 8}.0, ${WINDOWS[0]}.0, q.z) * (1.0 - smoothstep(${WINDOWS[1]}.0, ${WINDOWS[1] + 8}.0, q.z));
    side.rgb = mix(side.rgb, vec3(0.018), glassy);
    vec4 fr = tapSheet(uSide, vec2(${VIEWS.front.cx} + q.x / ${VIEWS.front.s}, ${VIEWS.front.gy}.0 - q.y / ${VIEWS.front.s}));
    vec4 re = tapSheet(uSide, vec2(${VIEWS.rear.cx}.0 - q.x / ${VIEWS.rear.s}, ${VIEWS.rear.gy}.0 - q.y / ${VIEWS.rear.s}));
    vec4 tp = tapSheet(uTop, vec2(${TOP_VIEW.nose.toFixed(3)} - q.z / ${TOP_VIEW.k.toFixed(5)}, ${TOP_VIEW.cy}.0 + q.x * ${TOP_VIEW.s.toFixed(5)}));

    float level = 1.0 - smoothstep(0.7, 0.95, n.y);
    float ws = pow(abs(n.x), 2.0) * side.a * (1.0 - smoothstep(0.5, 0.85, n.y));
    float wt = pow(max(n.y, 0.0), 2.0) * tp.a * 1.2;
    float wf = pow(max(n.z, 0.0), 2.0) * fr.a * level;
    float wr = pow(max(-n.z, 0.0), 2.0) * re.a * level;
    float sum = ws + wt + wf + wr;
    vec3 alb = sum > 0.0005 ? (side.rgb * ws + tp.rgb * wt + fr.rgb * wf + re.rgb * wr) / sum : vec3(0.02);
    return mix(alb, vec3(0.012), clamp(-n.y * 1.4, 0.0, 1.0));
  }
`;

/**
 * The rear-windscreen lettering: the white type in the rear view, kept only
 * where the glass faces backwards, so it reads as a cut-vinyl decal laid on
 * the glass rather than a print of the photo's window.
 */
const WINDOW_DECAL = /* glsl */ `
  uniform sampler2D uSide;
  varying vec3 vObjPos;
  varying vec3 vObjN;
  float decalMask() {
    vec3 n = normalize(vObjN);
    vec3 q = vObjPos;
    // The model's rear screen is a touch narrower than the photo's, so the
    // lettering is drawn slightly narrower to keep its first and last letters on the glass.
    vec2 p = vec2(${VIEWS.rear.cx}.0 - q.x * 1.08 / ${VIEWS.rear.s}, ${VIEWS.rear.gy}.0 - q.y / ${VIEWS.rear.s});
    // The brightest of five taps half a pixel apart keeps the thin strokes whole.
    float ink = 0.0;
    for (int i = 0; i < 5; i++) {
      vec2 o = i == 0 ? vec2(0.0) : vec2(i == 1 ? 0.5 : i == 2 ? -0.5 : 0.0, i == 3 ? 0.5 : i == 4 ? -0.5 : 0.0);
      vec4 re = texture2D(uSide, vec2((p.x + o.x) / ${SHEET.w}.0, 1.0 - (p.y + o.y) / ${SHEET.h}.0));
      float luma = dot(re.rgb, vec3(0.299, 0.587, 0.114));
      float sat = max(re.r, max(re.g, re.b)) - min(re.r, min(re.g, re.b));
      ink = max(ink, re.a * smoothstep(0.45, 0.65, luma) * (1.0 - smoothstep(0.12, 0.22, sat)));
    }
    return ink * smoothstep(0.02, 0.12, -n.z);
  }
`;

// ---------------------------------------------------------------- textures

/**
 * A dark photo studio for the paint to reflect: black walls, a long softbox
 * overhead, strip lights down both sides and a rim light behind. Black
 * paint then reads deep, with crisp highlights running along its lines.
 */
function studio(): THREE.Scene {
  const s = new THREE.Scene();
  s.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(40, 16, 40),
      new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.BackSide }),
    ),
  );
  const light = (
    w: number,
    h: number,
    i: number,
    pos: [number, number, number],
    look: [number, number, number],
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(...look);
    s.add(m);
  };
  light(5, 12, 5, [0, 7.5, 0], [0, 0, 0]);
  light(1.2, 14, 2.4, [9, 3, 0], [0, 1, 0]);
  light(1.2, 14, 2.4, [-9, 3, 0], [0, 1, 0]);
  light(10, 1.5, 2.5, [0, 3.5, -12], [0, 1, 0]);
  light(10, 1.5, 1.5, [0, 2.5, 12], [0, 1, 0]);
  return s;
}

function glowTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const ctx = cv.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.2, "rgba(255,255,255,0.4)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}

/** The soft contact shadow under the car. */
function shadowTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 256;
  const ctx = cv.getContext("2d")!;
  ctx.filter = "blur(14px)";
  ctx.fillStyle = "rgba(0,0,0,0.9)";
  ctx.beginPath();
  ctx.roundRect(34, 36, 60, 184, 26);
  ctx.fill();
  ctx.filter = "blur(4px)";
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.beginPath();
  ctx.roundRect(42, 52, 44, 152, 16);
  ctx.fill();
  return new THREE.CanvasTexture(cv);
}

// ---------------------------------------------------------------- a real model

/**
 * Turn applied to a supplied model before fitting, if its nose does not
 * already point along +z (three.js / glTF convention).
 */
const MODEL_YAW = 0;
const PAINT =
  /paint|body|carpaint|exterior|shell|livery|wrap|carr?osserie|karosserie|carroceria|carbon|hood|bonnet|trunk|boot/i;
const NOT_PAINT =
  /glass|window|vitre|wind|tire|tyre|rubber|chrome|light|lamp|interior|seat|rim|wheel|brake|caliper|disc|plate|grill|grille|black|plastic|trim|mirror_?glass|logo|badge|exhaust/i;
/** The cabin glass (French-named models call it "vitres"; "glace" is a lamp lens). */
const WINDOW_GLASS = /vitre|window|windshield|windscreen|glass/i;
const WHEEL = /wheel|tire|tyre|rim|visse|lug/i;
const TYRE = /tire|tyre/i;

const matName = (m: THREE.Mesh) =>
  (Array.isArray(m.material) ? m.material[0] : m.material)?.name ?? "";
/** Parts that sit with the tyres (rims, discs, calipers): never paint. */
const inWheel = (m: THREE.Mesh) =>
  !!m.parent?.children.some((c) => c instanceof THREE.Mesh && TYRE.test(matName(c)));

/** Load a glTF model of the car; null when it is missing or unreadable. */
export async function loadCarModel(url: string): Promise<THREE.Object3D | null> {
  try {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import("three/examples/jsm/loaders/GLTFLoader.js"),
      import("three/examples/jsm/libs/meshopt_decoder.module.js"),
    ]);
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(url);
    return gltf.scene;
  } catch {
    return null;
  }
}

/** Largest half-width of the body including its mirrors (sheet units). */
const HALF_WIDTH_WITH_MIRRORS = 170;
const ROOF = Math.max(...TOP);

/**
 * Scale and place a model so its bounding box matches the reference sheets:
 * the livery projection then lands where the photos put it.
 */
function fitModel(model: THREE.Object3D): THREE.Group {
  const inner = new THREE.Group();
  inner.add(model);
  model.rotation.y += MODEL_YAW;
  inner.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  if (size.x > size.z) {
    model.rotation.y += Math.PI / 2;
    inner.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(inner);
    box.getSize(size);
  }
  const mid = box.getCenter(new THREE.Vector3());

  // Line the model up with the photos by its axles and roofline, so the
  // livery's wheel arches and beltline land on the model's.
  const tyres = [0, 1].map(() => new THREE.Box3());
  const roof = new THREE.Box3();
  const v = new THREE.Vector3();
  inner.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const tyre = TYRE.test(matName(o));
    const paint = PAINT.test(matName(o)) && !inWheel(o);
    if (!tyre && !paint) return;
    const pos = o.geometry.attributes["position"]!;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (tyre) tyres[v.z > mid.z ? 0 : 1]!.expandByPoint(v);
      else if (Math.abs(v.x - mid.x) < size.x * 0.2) roof.expandByPoint(v);
    }
  });
  let sy = ROOF / size.y;
  let sz = (-2 * Z0) / size.z;
  let oy = -box.min.y * sy;
  let oz = Z0 - box.min.z * sz;
  const [front, rear] = tyres as [THREE.Box3, THREE.Box3];
  if (!front.isEmpty() && !rear.isEmpty() && !roof.isEmpty()) {
    const zf = front.getCenter(v).z;
    const zr = rear.getCenter(v).z;
    const hub = (front.getCenter(v).y + rear.getCenter(new THREE.Vector3()).y) / 2;
    sz = (WHEELS.front - WHEELS.rear) / (zf - zr);
    oz = WHEELS.rear - zr * sz;
    sy = (ROOF - WHEELS.y) / (roof.max.y - hub);
    oy = WHEELS.y - hub * sy;
  }
  const sx = (2 * HALF_WIDTH_WITH_MIRRORS) / size.x;
  const outer = new THREE.Group();
  outer.add(inner);
  inner.scale.set(sx, sy, sz);
  inner.position.set(-mid.x * sx, oy, oz);
  return outer;
}

// ---------------------------------------------------------------- choreography

/**
 * One unbroken camera move. Ignition: low at the nose, the car rolls the
 * last few metres into place as its lamps flicker on. Then the camera sweeps
 * once round it (left side, tail, up over the roof, round to the right) and
 * settles low at the front-right corner, and the car pulls away past the
 * camera. Keys are joined by a spline with continuous velocity, so the camera
 * never stops between them, and scroll is eased in time on top.
 */
type Key = readonly (readonly [number, number])[];

/** Cubic Hermite through the keys, Catmull-Rom slopes, flat at both ends. */
function spline(track: Key, p: number): number {
  const n = track.length;
  if (p <= track[0]![0]) return track[0]![1];
  if (p >= track[n - 1]![0]) return track[n - 1]![1];
  let i = 1;
  while (track[i]![0] < p) i++;
  const [t0, v0] = track[i - 1]!;
  const [t1, v1] = track[i]!;
  const slope = (k: number) => {
    if (k <= 0 || k >= n - 1) return 0;
    const [ta, va] = track[k - 1]!;
    const [tb, vb] = track[k + 1]!;
    return (vb - va) / (tb - ta);
  };
  const h = t1 - t0;
  const t = (p - t0) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * v0 +
    (t3 - 2 * t2 + t) * h * slope(i - 1) +
    (-2 * t3 + 3 * t2) * v1 +
    (t3 - t2) * h * slope(i)
  );
}

const ARRIVE = 0.14;
const ARRIVE_FROM = -5; // metres behind its spot

/**
 * The exit, as a transition: the car pulls away toward the viewer and drives
 * right under a camera hovering ahead of it, so its top fills the screen
 * (COVER_IN → COVER_OUT) while the page changes section, then passes on. It
 * gathers speed over the first quarter of the exit, then holds it, so it
 * never lurches: metres travelled along its nose.
 */
const EXIT_TO = 10.8;
const EXIT_GATHER = 0.25;
function exitZ(p: number): number {
  const u = clamp01((p - LAUNCH) / (1 - LAUNCH));
  const run = u < EXIT_GATHER ? (u * u) / (2 * EXIT_GATHER) : u - EXIT_GATHER / 2;
  return (EXIT_TO * run) / (1 - EXIT_GATHER / 2);
}
/** Where the camera waits above the road, and the point it looks down at. */
const OVERHEAD = { y: 2.3, z: 7.7, lookZ: 6.6 } as const;
const BASE_FOV = 30;
/** Extra field of view as the car rushes in: a touch of speed, gone before it covers. */
const RUSH_FOV = 12;

/** Camera bearing round the car (degrees; 0 = in front, 90 = its left). */
const CAM_AZ: Key = [
  [0, 16],
  [ARRIVE, 24],
  [0.3, 95],
  [0.46, 178],
  [0.6, 250],
  [0.72, 302],
  [LAUNCH, 330],
  [1, 344],
];
const CAM_EL: Key = [
  [0, 1.5],
  [ARRIVE, 3],
  [0.3, 6],
  [0.46, 14],
  [0.6, 27],
  [0.72, 11],
  [LAUNCH, 4],
  [1, 3],
];
const CAM_DIST: Key = [
  [0, 5],
  [ARRIVE, 6.2],
  [0.3, 7.6],
  [0.46, 7.4],
  [0.6, 8.4],
  [0.72, 7.2],
  [LAUNCH, 6.6],
  [1, 6.8],
];

function carZ(p: number): number {
  if (p < ARRIVE) {
    const t = 1 - p / ARRIVE;
    return ARRIVE_FROM * t * t;
  }
  if (p > LAUNCH) return exitZ(p);
  return 0;
}

// ---------------------------------------------------------------- scene

export type CarScene = {
  update: (p: number, dt: number) => void;
  resize: (w: number, h: number) => void;
  busy: () => boolean;
  dispose: () => void;
};

/** Hands the thread back to the browser for a moment, so a frame can be drawn. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Builds the scene in short steps with pauses between them, warms every
 * shader and texture with an unseen render, and only then resolves: the
 * first frame the visitor sees costs no more than any other, and the page
 * keeps scrolling smoothly while the car is prepared.
 */
export async function createCarScene(
  canvas: HTMLCanvasElement,
  sheets: { side: HTMLImageElement; top: HTMLImageElement },
  model: THREE.Object3D | null,
): Promise<CarScene> {
  // Phones get a lighter pixel budget; any screen steps down further if
  // frames run long (see `adapt` below).
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const sideCanvas = prepareSheet(
    sheets.side,
    Object.values(VIEWS).map((v) => v.rect as Rect),
  );
  const topCanvas = prepareSheet(sheets.top, [TOP_RECT]);
  await breathe();

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  let dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  await breathe();
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = studio();
  const envTex = pmrem.fromScene(envScene, 0.02).texture;
  // The reflections are baked; the generator's working buffers can go.
  pmrem.dispose();
  envScene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  scene.environment = envTex;
  scene.environmentIntensity = 1;

  const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 300);
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(4, 10, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbcd0ff, 0.9);
  rim.position.set(-6, 3, -8);
  scene.add(rim);
  scene.add(new THREE.HemisphereLight(0x9aa6bb, 0x0a0a0c, 0.25));

  await breathe();
  const anis = renderer.capabilities.getMaxAnisotropy();
  const sideTex = new THREE.CanvasTexture(eraseMirrors(await sideCanvas));
  const topTex = new THREE.CanvasTexture(await topCanvas);
  for (const t of [sideTex, topTex]) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anis;
  }

  // ---- car
  const car = new THREE.Group();
  car.rotation.order = "YXZ";
  scene.add(car);
  const shell = new THREE.Group();
  shell.scale.setScalar(U);
  car.add(shell);

  /** Clear-coated paint wearing the livery; `toCar` maps mesh space to sheet space. */
  /** Hands a shader the surface's position and normal in sheet units. */
  const carSpaceVertex = (sh: THREE.WebGLProgramParametersWithUniforms, toCar: THREE.Matrix4) => {
    sh.uniforms["uToCar"] = { value: toCar };
    sh.uniforms["uToCarN"] = { value: new THREE.Matrix3().getNormalMatrix(toCar) };
    sh.vertexShader =
      "varying vec3 vObjPos;\nvarying vec3 vObjN;\nuniform mat4 uToCar;\nuniform mat3 uToCarN;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n  vObjPos = (uToCar * vec4(position, 1.0)).xyz;\n  vObjN = uToCarN * normal;",
      );
  };

  /** Dark tinted cabin glass: see-through, mirror-smooth, with the rear lettering on it. */
  const glassMaterial = (toCar: THREE.Matrix4) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x030405,
      metalness: 0,
      roughness: 0.02,
      specularIntensity: 1,
      envMapIntensity: 1.1,
      transparent: true,
      opacity: 0.86,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms["uSide"] = { value: sideTex };
      carSpaceVertex(sh, toCar);
      sh.fragmentShader = sh.fragmentShader
        .replace("void main() {", `${WINDOW_DECAL}\nvoid main() {\n  float decal = decalMask();`)
        .replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n  diffuseColor = mix(diffuseColor, vec4(0.88, 0.88, 0.86, 1.0), decal);",
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.4, decal);",
        );
    };
    mat.customProgramCacheKey = () => "window-glass";
    return mat;
  };

  const liveryMaterial = (toCar: THREE.Matrix4 | null) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.5,
      metalness: 0,
      specularIntensity: 0.5,
      clearcoat: 1,
      clearcoatRoughness: 0.035,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms["uSide"] = { value: sideTex };
      sh.uniforms["uTop"] = { value: topTex };
      let head = "varying vec3 vObjPos;\nvarying vec3 vObjN;\nvarying vec2 vLim;\n";
      let body: string;
      if (toCar) {
        sh.uniforms["uToCar"] = { value: toCar };
        sh.uniforms["uToCarN"] = { value: new THREE.Matrix3().getNormalMatrix(toCar) };
        head += "uniform mat4 uToCar;\nuniform mat3 uToCarN;\n";
        body =
          "vObjPos = (uToCar * vec4(position, 1.0)).xyz;\n  vObjN = uToCarN * normal;\n  vLim = vec2(0.0);";
      } else {
        head += "attribute vec2 aLim;\n";
        body = "vObjPos = position;\n  vObjN = normal;\n  vLim = aLim;";
      }
      sh.vertexShader =
        head +
        sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n  ${body}`);
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n  diffuseColor.rgb *= projectAlbedo();",
        )
        .replace("void main() {", `${PROJECT}\nvoid main() {`);
    };
    mat.customProgramCacheKey = () => (toCar ? "livery-model" : "livery-hull");
    return mat;
  };

  type Spinner = {
    node: THREE.Object3D;
    base: THREE.Matrix4;
    centre: THREE.Vector3;
    axis: THREE.Vector3;
  };
  const spinners: Spinner[] = [];
  const hullWheels: { spin: THREE.Group }[] = [];
  const glowing: { mat: THREE.MeshStandardMaterial; base: number }[] = [];

  await breathe();
  if (model) {
    const fitted = fitModel(model);
    shell.add(fitted);
    shell.updateMatrixWorld(true);
    const shellInv = shell.matrixWorld.clone().invert();

    // The paint: named paint materials, else the material covering the most.
    const meshes: THREE.Mesh[] = [];
    fitted.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes.push(o);
    });
    const nameOf = (m: THREE.Mesh) => {
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      return `${mat?.name ?? ""} ${m.name} ${m.parent?.name ?? ""}`;
    };
    let paint = meshes.filter(
      (m) => PAINT.test(nameOf(m)) && !NOT_PAINT.test(nameOf(m)) && !inWheel(m),
    );
    if (!paint.length) {
      const area = new Map<THREE.Material, number>();
      for (const m of meshes) {
        const mat = Array.isArray(m.material) ? m.material[0] : m.material;
        if (!mat || NOT_PAINT.test(nameOf(m))) continue;
        const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
        area.set(mat, (area.get(mat) ?? 0) + s.x * s.y + s.y * s.z + s.x * s.z);
      }
      const best = [...area.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      paint = meshes.filter(
        (m) => (Array.isArray(m.material) ? m.material[0] : m.material) === best,
      );
    }
    // Panels in the same paint colour (bumpers, mirrors) wear it too.
    const colourOf = (m: THREE.Mesh) => {
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      return mat && "color" in mat && mat.color instanceof THREE.Color ? mat.color : null;
    };
    const paintColours = paint.map(colourOf).filter((c): c is THREE.Color => !!c);
    for (const m of meshes) {
      const c = colourOf(m);
      if (paint.includes(m) || !c || inWheel(m) || NOT_PAINT.test(nameOf(m))) continue;
      const near = paintColours.some(
        (pc) => Math.abs(pc.r - c.r) + Math.abs(pc.g - c.g) + Math.abs(pc.b - c.b) < 0.02,
      );
      if (near) paint.push(m);
    }
    // The model's own trim in shades of its original paint, and its chrome
    // mirrors, go gloss black to match the car.
    for (const m of meshes) {
      if (paint.includes(m)) continue;
      const c = colourOf(m);
      const mat = (
        Array.isArray(m.material) ? m.material[0] : m.material
      ) as THREE.MeshStandardMaterial;
      const tinted = c && paintColours.some((pc) => c.b > c.r * 2 && Math.abs(pc.b - c.b) < 0.08);
      if (tinted || /miror|mirror/i.test(mat.name)) {
        m.material = new THREE.MeshPhysicalMaterial({
          color: 0x09090b,
          metalness: 0.2,
          roughness: 0.25,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
        });
      }
    }
    for (const m of paint) {
      const toCar = shellInv.clone().multiply(m.matrixWorld);
      m.material = liveryMaterial(toCar);
    }
    for (const m of meshes) {
      if (paint.includes(m) || !WINDOW_GLASS.test(nameOf(m))) continue;
      m.material = glassMaterial(shellInv.clone().multiply(m.matrixWorld));
      m.renderOrder = 1;
    }

    await breathe();
    // Wheels: models often keep all four in shared meshes, so split each
    // wheel mesh by quadrant; every piece then spins round its wheel's hub.
    const boxes = [0, 1, 2, 3].map(() => new THREE.Box3());
    const pieces: { mesh: THREE.Mesh; q: number }[] = [];
    const v = new THREE.Vector3();
    for (const m of meshes) {
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      if (!m.parent || !WHEEL.test(`${mat?.name ?? ""} ${m.name}`)) continue;
      const g = m.geometry;
      const pos = g.attributes["position"]!;
      const index = g.index ? Array.from(g.index.array) : [...Array(pos.count).keys()];
      const toShell = shellInv.clone().multiply(m.matrixWorld);
      const parts: number[][] = [[], [], [], []];
      for (let t = 0; t + 2 < index.length; t += 3) {
        let cx = 0;
        let cz = 0;
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, index[t + k]!).applyMatrix4(toShell);
          cx += v.x;
          cz += v.z;
        }
        const q = (cx > 0 ? 1 : 0) + (cz > 0 ? 2 : 0);
        for (let k = 0; k < 3; k++) {
          parts[q]!.push(index[t + k]!);
          boxes[q]!.expandByPoint(v.fromBufferAttribute(pos, index[t + k]!).applyMatrix4(toShell));
        }
      }
      parts.forEach((tris, q) => {
        if (!tris.length) return;
        const sub = new THREE.BufferGeometry();
        for (const [name, attr] of Object.entries(g.attributes)) sub.setAttribute(name, attr);
        sub.setIndex(tris);
        const piece = new THREE.Mesh(sub, m.material);
        piece.position.copy(m.position);
        piece.quaternion.copy(m.quaternion);
        piece.scale.copy(m.scale);
        m.parent!.add(piece);
        pieces.push({ mesh: piece, q });
      });
      m.parent.remove(m);
    }
    fitted.updateMatrixWorld(true);
    for (const { mesh, q } of pieces) {
      const inv = mesh.matrixWorld.clone().invert();
      const centre = boxes[q]!.getCenter(new THREE.Vector3())
        .applyMatrix4(shell.matrixWorld)
        .applyMatrix4(inv);
      const axis = new THREE.Vector3(1, 0, 0)
        .transformDirection(shell.matrixWorld)
        .transformDirection(inv)
        .normalize();
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      spinners.push({ node: mesh, base: mesh.matrix.clone(), centre, axis });
    }

    // Lamps the model lights itself: brought up at ignition.
    fitted.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        if (
          mat instanceof THREE.MeshStandardMaterial &&
          (mat.emissiveMap || mat.emissive.getHex() !== 0) &&
          !glowing.some((g) => g.mat === mat)
        ) {
          glowing.push({ mat, base: mat.emissiveIntensity });
        }
      }
    });
  } else {
    shell.add(new THREE.Mesh(buildBody(), liveryMaterial(null)));

    const treadMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.9 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: sideTex,
      roughness: 0.4,
      metalness: 0.3,
    });
    const faceGeo = (cx: number, cy: number, rS: number) => {
      const g = new THREE.CircleGeometry(WHEELS.r, 48);
      const p = g.attributes["position"]!;
      const uv = g.attributes["uv"]!;
      for (let i = 0; i < p.count; i++) {
        uv.setXY(
          i,
          (cx + (p.getX(i) * rS) / WHEELS.r) / SHEET.w,
          1 - (cy - (p.getY(i) * rS) / WHEELS.r) / SHEET.h,
        );
      }
      return g;
    };
    for (const front of [true, false]) {
      for (const leftSide of [true, false]) {
        const z = front ? WHEELS.front : WHEELS.rear;
        const xw = halfWidth(WHEELS.y + 10, z) - WHEELS.width / 2 - 1;
        const pivot = new THREE.Group();
        pivot.position.set(leftSide ? xw : -xw, WHEELS.y, z);
        const spin = new THREE.Group();
        pivot.add(spin);
        const tread = new THREE.Mesh(
          new THREE.CylinderGeometry(WHEELS.r, WHEELS.r, WHEELS.width, 40, 1, true),
          treadMat,
        );
        tread.rotation.z = Math.PI / 2;
        spin.add(tread);
        const faces = leftSide ? WHEEL_FACES.left : WHEEL_FACES.right;
        const [fx, fy] = front ? faces.front : faces.rear;
        const outer = new THREE.Mesh(faceGeo(fx, fy, faces.r), faceMat);
        outer.rotation.y = leftSide ? Math.PI / 2 : -Math.PI / 2;
        outer.position.x = (leftSide ? 1 : -1) * (WHEELS.width / 2 + 0.3);
        spin.add(outer);
        const inner = new THREE.Mesh(new THREE.CircleGeometry(WHEELS.r, 32), innerMat);
        inner.rotation.y = leftSide ? -Math.PI / 2 : Math.PI / 2;
        inner.position.x = ((leftSide ? -1 : 1) * WHEELS.width) / 2;
        spin.add(inner);
        shell.add(pivot);
        hullWheels.push({ spin });
      }
    }

    // Door mirrors: gloss-black housings on stalks, glass facing rearwards.
    const mirrorPaint = new THREE.MeshPhysicalMaterial({
      color: 0x0b0b0d,
      roughness: 0.35,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xc4cad4,
      metalness: 1,
      roughness: 0.04,
    });
    const housingGeo = new RoundedBoxGeometry(30, 25, 27, 3, 9);
    const glassGeo = new THREE.PlaneGeometry(23, 17);
    for (const sx of [1, -1]) {
      const head = new THREE.Group();
      head.position.set(sx * 155, 184, 76);
      head.rotation.y = sx * -0.1;
      head.add(new THREE.Mesh(housingGeo, mirrorPaint));
      const glass = new THREE.Mesh(glassGeo, glassMat);
      glass.position.z = -13.7;
      glass.rotation.y = Math.PI;
      head.add(glass);
      shell.add(head);
      const root = halfWidth(176, 80) - 4;
      const len = Math.max(6, 142 - root);
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(len, 8, 14), mirrorPaint);
      stalk.position.set(sx * (root + len / 2), 174, 80);
      shell.add(stalk);
    }
  }

  // Lamps in HDR colours, glowing only towards the side they face.
  const glowTex = glowTexture();
  const lamp = (color: THREE.Color, x: number, y: number, z: number) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    s.position.set(x, y, z);
    shell.add(s);
    return s;
  };
  const heads: THREE.Sprite[] = [];
  const tails: THREE.Sprite[] = [];
  for (const sx of model ? [] : [1, -1]) {
    heads.push(lamp(new THREE.Color(2.2, 2, 1.8), sx * 125, 130, 374));
    heads.push(lamp(new THREE.Color(4, 4, 4), sx * 120, 128, 378));
    tails.push(lamp(new THREE.Color(2.6, 0.1, 0.06), sx * 72, 132, -390));
    tails.push(lamp(new THREE.Color(2.6, 0.1, 0.06), sx * 118, 132, -388));
  }

  // Contact shadow.
  const shadowTex = shadowTexture();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 5.6),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
      toneMapped: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.003;
  car.add(shadow);

  const view = new THREE.Vector3();
  const target = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const spin = new THREE.Matrix4();
  const shift = new THREE.Matrix4();

  const resize = (w: number, h: number) => {
    const width = Math.max(1, w);
    const height = Math.max(1, h);
    size = { w: width, h: height };
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  // Frame budget: when rendered frames keep running long, draw fewer pixels.
  let slowFrames = 0;
  let lastRender = 0;
  let size = { w: 1, h: 1 };
  const adapt = () => {
    const now = performance.now();
    const gap = now - lastRender;
    lastRender = now;
    if (gap > 200) return; // a pause in scrolling, not a slow frame
    slowFrames = gap > 26 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 20 && dpr > 1) {
      slowFrames = 0;
      dpr = Math.max(1, dpr - 0.25);
      renderer.setPixelRatio(dpr);
      renderer.setSize(size.w, size.h, false);
    }
  };

  /** Scroll position eased in time, so the motion glides even on a jumpy wheel. */
  let eased = -1;
  let lastRaw = 0;
  const rad = THREE.MathUtils.degToRad;

  const update = (raw: number, dt: number) => {
    lastRaw = raw;
    // The exit follows the scroll more tightly, so the cover stays on the seam.
    const rate = raw > LAUNCH || eased > LAUNCH ? 10 : 5;
    eased = eased < 0 ? raw : eased + (raw - eased) * (1 - Math.exp(-dt * rate));
    if (Math.abs(raw - eased) < 0.00005) eased = raw;
    const p = eased;

    const z = carZ(p);
    car.position.set(0, 0, z);
    // Nose dips as it settles, squats as it pulls away.
    car.rotation.x =
      0.018 * bump(p, ARRIVE - 0.06, ARRIVE + 0.05) - 0.03 * bump(p, LAUNCH, LAUNCH + 0.1);

    const roll = (z - ARRIVE_FROM) / TYRE_R;
    for (const w of hullWheels) w.spin.rotation.x = roll;
    for (const sp of spinners) {
      sp.node.matrix
        .copy(sp.base)
        .multiply(shift.makeTranslation(sp.centre.x, sp.centre.y, sp.centre.z))
        .multiply(spin.makeRotationAxis(sp.axis, roll))
        .multiply(shift.makeTranslation(-sp.centre.x, -sp.centre.y, -sp.centre.z));
      sp.node.matrixWorldNeedsUpdate = true;
    }

    // Ignition: the lamps flicker, then come up.
    const ignition =
      smoothRange(p, 0.025, 0.09) *
      (1 - 0.7 * bump(p, 0.045, 0.06)) *
      (1 - 0.5 * bump(p, 0.07, 0.08));
    // High beams: the lamps flare as the car charges at the viewer.
    const charge = smoothRange(p, LAUNCH + 0.01, 0.86) * (1 - smoothRange(p, 0.885, COVER_IN));
    for (const g of glowing) g.mat.emissiveIntensity = g.base * (0.05 + 0.95 * ignition) * (1 + 2.5 * charge);

    // Camera: one continuous orbit; leans a little into its own sweep.
    const fit = Math.min(2.2, Math.max(1, 1.2 / camera.aspect));
    const az = rad(spline(CAM_AZ, p));
    const el = rad(spline(CAM_EL, p));
    const dist = spline(CAM_DIST, p) * fit;
    const lean = THREE.MathUtils.clamp(
      (spline(CAM_AZ, p + 0.004) - spline(CAM_AZ, p - 0.004)) * 0.0012,
      -0.035,
      0.035,
    );
    const lookZ = p < LAUNCH ? z * 0.9 + lerp(0.6, 0, smoothRange(p, 0.05, 0.3)) : z * 0.6;
    target.set(0, lerp(0.5, 0.62, smoothRange(p, 0, ARRIVE)), Math.min(4.6, lookZ));
    camPos.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    camPos.multiplyScalar(dist).add(tmp.set(0, 0.62, 0));
    // Exit: the camera leaves its orbit for a spot above the road ahead,
    // looking down at the car as it comes on and passes beneath.
    // It keeps the car centred as it comes on, and only tips its gaze down
    // to the road beneath at the last moment, as the car fills the frame.
    const over = smoothRange(p, LAUNCH + 0.005, COVER_IN);
    if (over > 0) {
      camPos.lerp(tmp.set(0, OVERHEAD.y, OVERHEAD.z), over);
      // Eyes on the hood as it comes; down to the road only as it passes under.
      target.lerp(view.set(0, 0.8, z + 1.2), smoothRange(p, LAUNCH, 0.85));
      target.lerp(view.set(0, 0, OVERHEAD.lookZ), smoothRange(p, COVER_IN - 0.04, COVER_IN));
    }
    const fov = BASE_FOV + RUSH_FOV * smoothRange(p, LAUNCH, 0.86) * (1 - smoothRange(p, 0.875, COVER_IN));
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(camPos);
    camera.lookAt(target);
    camera.rotateZ(lean * (1 - over));

    // Sprite lamps (the fallback shell only) face their way.
    tmp.set(0, 0, 1);
    const facing = tmp.dot(view.copy(camPos).sub(car.position).setY(0).normalize());
    const front = smoothRange(facing, -0.05, 0.35) * ignition;
    const rear = smoothRange(-facing, -0.05, 0.35) * ignition;
    const launch = smoothRange(p, LAUNCH, LAUNCH + 0.04);
    heads.forEach((h, i) => h.scale.setScalar((i % 2 ? 18 : 52) * front + 0.001));
    for (const t of tails) t.scale.setScalar((42 + 30 * launch) * rear + 0.001);

    // Fade in from the page, and away at the very end.
    canvas.style.opacity = String(smoothRange(p, 0, 0.04) * (1 - smoothRange(p, 0.992, 1)));

    renderer.render(scene, camera);
    adapt();
  };

  // Warm-up: compile every shader (in parallel where the browser allows),
  // then draw one unseen frame with the car in view so its geometry and
  // textures are already on the GPU when it first appears.
  await breathe();
  await renderer.compileAsync(scene, camera).catch(() => undefined);
  await breathe();
  update(0.3, 0);
  canvas.style.opacity = "0";
  eased = -1;
  lastRender = 0;

  return {
    update,
    resize,
    busy: () => eased >= 0 && Math.abs(lastRaw - eased) > 0.00005,
    dispose: () => {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
          o.geometry.dispose();
          const m = o.material as THREE.Material | THREE.Material[];
          for (const mm of Array.isArray(m) ? m : [m]) {
            for (const v of Object.values(mm)) if (v instanceof THREE.Texture) v.dispose();
            mm.dispose();
          }
        }
      });
      for (const t of [sideTex, topTex, glowTex, shadowTex, envTex]) t.dispose();
      renderer.dispose();
    },
  };
}
