/**
 * Escena 3D de la tienda. Se carga solo en el navegador (import dinámico),
 * así three.js no pesa en el resto de la web.
 */
import * as THREE from "three";
import { SCENE_THEME as T } from "./sceneTheme";
import type { CategoryId } from "@/types";

export interface SceneProduct {
  id: string;
  name: string;
  category: CategoryId;
  image: string;
  price: string;
  isExample: boolean;
}

export interface SceneOptions {
  canvas: HTMLCanvasElement;
  labels: HTMLElement;
  products: SceneProduct[];
  onSelect: (id: string) => void;
  onWall: (cat: CategoryId, focus: number | null, total: number) => void;
  onProgress: (p: number) => void;
  onReady: () => void;
  onFail: () => void;
}

export interface SceneApi {
  goto: (cat: CategoryId) => void;
  step: (dir: 1 | -1) => void;
  focusProduct: (id: string) => void;
  overview: () => void;
  dispose: () => void;
}

const R = 5; // medio ancho de la sala (m)
const H = 4.2; // altura
const RING: CategoryId[] = ["tartas", "cookies", "salado", "pan"]; // giro hacia la derecha
const YAW: Record<CategoryId, number> = { tartas: 0, cookies: -Math.PI / 2, salado: Math.PI, pan: Math.PI / 2 };
const UP = new THREE.Vector3(0, 1, 0);

function wall(cat: CategoryId) {
  const yaw = YAW[cat];
  const n = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); // normal hacia dentro de la sala
  const center = n.clone().multiplyScalar(-R); // centro del muro a ras de suelo
  const u = new THREE.Vector3().crossVectors(UP, n); // derecha del espectador
  const at = (x: number, y: number, d: number) =>
    center.clone().addScaledVector(u, x).addScaledVector(UP, y).addScaledVector(n, d);
  return { yaw, n, u, at };
}

interface Item {
  id: string;
  cat: CategoryId;
  mesh: THREE.Mesh;
  base: THREE.Vector3;
  w: number;
  h: number;
  hover: number;
  label?: HTMLElement;
  interactive: boolean;
}

/* Huecos de cada mueble, en metros relativos al centro del muro (x, y-suelo, ancho) */
const SLOTS: Record<Exclude<CategoryId, "tartas">, { x: number; y: number; w: number }[]> = {
  pan: [
    { x: -0.4, y: 1.69, w: 0.62 },
    { x: 0.4, y: 1.69, w: 0.62 },
    { x: -0.4, y: 1.05, w: 0.6 },
    { x: 0.4, y: 1.05, w: 0.6 },    { x: -0.4, y: 0.4, w: 0.58 },
    { x: 0.4, y: 0.4, w: 0.58 },
  ],
  cookies: [
    { x: -1.28, y: 1.69, w: 0.56 },
    { x: -0.48, y: 1.69, w: 0.56 },
    { x: 0.48, y: 1.69, w: 0.56 },
    { x: 1.28, y: 1.69, w: 0.56 },
    { x: -1.28, y: 1.05, w: 0.56 },
    { x: -0.48, y: 1.05, w: 0.56 },
    { x: 0.48, y: 1.05, w: 0.56 },
    { x: 1.28, y: 1.05, w: 0.56 },
    { x: -1.28, y: 0.4, w: 0.56 },
    { x: -0.48, y: 0.4, w: 0.56 },
    { x: 0.48, y: 0.4, w: 0.56 },
    { x: 1.28, y: 0.4, w: 0.56 },
  ],
  // misma estantería negra y madera que el pan (la del local), de frente
  salado: [
    { x: -0.4, y: 1.69, w: 0.62 },
    { x: 0.4, y: 1.69, w: 0.62 },
    { x: -0.4, y: 1.05, w: 0.6 },
    { x: 0.4, y: 1.05, w: 0.6 },
    { x: -0.4, y: 0.4, w: 0.58 },
    { x: 0.4, y: 0.4, w: 0.58 },
  ],
};
/* copias decorativas (no clicables) para que los muebles no se vean vacíos */
const DECOR: Partial<Record<CategoryId, { slot: { x: number; y: number; w: number }; from: number }[]>> = {
  // la estantería de salado se completa con más empanadas (solo decorativas)
  salado: [
    { slot: { x: 0.4, y: 1.05, w: 0.6 }, from: 0 },
    { slot: { x: -0.4, y: 0.4, w: 0.58 }, from: 1 },
    { slot: { x: 0.4, y: 0.4, w: 0.58 }, from: 2 },
  ],
};

const TART_GAP = 0.92;
const TART_W = 0.64;
const SHELF_Y = 1.02;

export async function createStoreScene(o: SceneOptions): Promise<SceneApi> {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch {
    o.onFail();
    return { goto() {}, step() {}, focusProduct() {}, overview() {}, dispose() {} };
  }
  const isTouch = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  let needsRender = true; // declarado al principio: lo usan cargas que terminan en cualquier momento
  scene.background = new THREE.Color(T.ceiling);
  scene.fog = new THREE.Fog(new THREE.Color("#efe3d0"), 9, 18);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 40);
  camera.rotation.order = "YXZ";

  scene.add(new THREE.HemisphereLight(0xfff6e8, 0xd9c2a0, 1.6));
  const sun = new THREE.DirectionalLight(0xffe7c4, 1.4);
  sun.position.set(1.5, 4, 3);
  scene.add(sun);

  const manager = new THREE.LoadingManager();
  manager.onProgress = (_u, loaded, total) => o.onProgress(loaded / total);
  const loader = new THREE.TextureLoader(manager);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (url: string) =>
    new Promise<THREE.Texture>((res, rej) =>
      loader.load(
        url,
        (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = Math.min(8, maxAniso);
          res(t);
        },
        undefined,
        rej,
      ),
    );

  const disposables: { dispose: () => void }[] = [];
  const track = <X extends { dispose: () => void }>(x: X) => (disposables.push(x), x);

  /* ───── sala ───── */
  const [woodTex, panTex, ckTex, salTex] = await Promise.all([
    tex(T.floorTexture),
    tex(T.furniture.pan),
    tex(T.furniture.cookies),
    tex(T.furniture.salado),
  ]).catch(() => {
    o.onFail();
    return [] as THREE.Texture[];
  });
  if (!woodTex) return { goto() {}, step() {}, focusProduct() {}, overview() {}, dispose() {} };

  // suelo
  const floorT = woodTex.clone();
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping;
  floorT.repeat.set(2.5, 6);
  floorT.rotation = Math.PI / 2;
  floorT.needsUpdate = true;
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2 * R, 2 * R)),
    track(new THREE.MeshStandardMaterial({ map: floorT, color: T.floorTint, roughness: 0.85 })),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // techo
  const ceil = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2 * R, 2 * R)),
    track(new THREE.MeshBasicMaterial({ color: T.ceiling })),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  scene.add(ceil);

  // paredes: mármol blanco con vetas grises (como el local) + rodapié de madera clara
  const wallCanvas = document.createElement("canvas");
  wallCanvas.width = 2048;
  wallCanvas.height = Math.round((2048 * H) / (2 * R));
  {
    const g = wallCanvas.getContext("2d")!;
    const W = wallCanvas.width,
      Hh = wallCanvas.height;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const grd = g.createLinearGradient(0, 0, 0, Hh);
    grd.addColorStop(0, T.wallTop);
    grd.addColorStop(1, T.wallBottom);
    g.fillStyle = grd;
    g.fillRect(0, 0, W, Hh);
    // nubes muy suaves del mármol
    for (let i = 0; i < 60; i++) {
      const x = rnd() * W,
        y = rnd() * Hh,
        r = 80 + rnd() * 260;
      const cg = g.createRadialGradient(x, y, 0, x, y, r);
      cg.addColorStop(0, `rgba(205,205,210,${0.05 + rnd() * 0.05})`);
      cg.addColorStop(1, "rgba(205,205,210,0)");
      g.fillStyle = cg;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    // vetas diagonales: una principal y ramas finas
    const vein = (x0: number, y0: number, len: number, w: number, a: number) => {
      let x = x0,
        y = y0,
        ang = -0.9 + rnd() * 0.5;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < len; k++) {
        ang += (rnd() - 0.5) * 0.5;
        x += Math.cos(ang) * 14;
        y -= Math.sin(ang) * 14 * -1;
        g.lineTo(x, y);
        if (rnd() < 0.05 && w > 1.2) {
          g.stroke();
          vein(x, y, len * 0.35, w * 0.5, a * 0.8);
          g.beginPath();
          g.moveTo(x, y);
        }
      }
      g.strokeStyle = `rgba(120,122,130,${a})`;
      g.lineWidth = w;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.shadowColor = "rgba(120,122,130,.35)";
      g.shadowBlur = w * 3;
      g.stroke();
      g.shadowBlur = 0;
    };
    for (let i = 0; i < 16; i++) vein(rnd() * W, rnd() * Hh * 0.6 - 60, 40 + rnd() * 70, 1.4 + rnd() * 2.6, 0.18 + rnd() * 0.22);
    for (let i = 0; i < 40; i++) vein(rnd() * W, rnd() * Hh, 10 + rnd() * 30, 0.6 + rnd() * 0.8, 0.12 + rnd() * 0.12);
    // juntas de las placas de mármol
    const slab = W / 6;
    for (let x = slab; x < W; x += slab) {
      g.fillStyle = "rgba(150,150,158,.22)";
      g.fillRect(x, 0, 1.5, Hh);
      g.fillStyle = "rgba(255,255,255,.6)";
      g.fillRect(x + 1.5, 0, 1, Hh);
    }
    // rodapié de madera clara
    const zh = Math.max(14, (0.09 / H) * Hh);
    const zg = g.createLinearGradient(0, Hh - zh, 0, Hh);
    zg.addColorStop(0, "#e2c39c");
    zg.addColorStop(1, "#c9a274");
    g.fillStyle = zg;
    g.fillRect(0, Hh - zh, W, zh);
    g.fillStyle = "rgba(255,255,255,.55)";
    g.fillRect(0, Hh - zh, W, 2);
  }
  const wallTex = track(new THREE.CanvasTexture(wallCanvas));
  wallTex.colorSpace = THREE.SRGBColorSpace;
  wallTex.anisotropy = Math.min(8, maxAniso);
  const wallMat = track(new THREE.MeshBasicMaterial({ map: wallTex }));
  const wallGeo = track(new THREE.PlaneGeometry(2 * R, H));
  for (const cat of RING) {
    const w = wall(cat);
    const m = new THREE.Mesh(wallGeo, wallMat);
    m.position.copy(w.at(0, H / 2, 0));
    m.rotation.y = w.yaw;
    scene.add(m);
  }

  // guirnalda de flores del local, colgando en lo alto de cada muro (si la imagen no carga, se omite)
  if (T.garland)
    tex(T.garland)
      .then((gt) => {
        const img = gt.image as { width: number; height: number };
        const N = 4; // varias guirnaldas seguidas por muro, como en el local
        const gw = (2 * R * 1.04) / N;
        const gh = (gw * img.height) / img.width;
        const geo = track(new THREE.PlaneGeometry(gw, gh));
        const mat = track(new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, alphaTest: 0.02 }));
        for (const cat of RING) {
          const w = wall(cat);
          for (let k = 0; k < N; k++) {
            const m = new THREE.Mesh(geo, mat);
            const x = -R * 1.04 + gw * (k + 0.5);
            m.position.copy(w.at(x, H - gh / 2 - 0.04 - (k % 2) * 0.06, 0.06 + k * 0.002));
            m.rotation.y = w.yaw;
            if (k % 2) m.scale.x = -1; // espejo alterno para que no se note la repetición
            m.renderOrder = 2;
            scene.add(m);
          }
        }
      })
      .catch(() => {});

  /* ───── utilidades de dibujo ───── */
  const radial = (inner: string, outer: string) => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, inner);
    grd.addColorStop(1, outer);
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const t = track(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const shadowTex = radial("rgba(40,22,8,.55)", "rgba(40,22,8,0)");
  const glowTex = radial("rgba(255,244,222,.9)", "rgba(255,244,222,0)");

  const plane = (w: number, h: number, mat: THREE.Material) => new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), mat);

  const addGlow = (cat: CategoryId, x: number, y: number, w: number, h: number) => {
    const wl = wall(cat);
    const m = plane(w, h, track(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0.85 })));
    m.position.copy(wl.at(x, y, 0.01));
    m.rotation.y = wl.yaw;
    scene.add(m);
  };
  const addFloorShadow = (cat: CategoryId, x: number, d: number, w: number, depth: number, op = 0.6) => {
    const wl = wall(cat);
    const m = plane(w, depth, track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: op })));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = wl.yaw;
    m.position.copy(wl.at(x, 0.005, d));
    scene.add(m);
  };

  const textPlane = (draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, cw: number, ch: number, w: number) => {
    const c = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    draw(c.getContext("2d")!, cw, ch);
    const t = track(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    return plane(w, (w * ch) / cw, track(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })));
  };
  const FONT = '"Inter Variable", Inter, -apple-system, "Segoe UI", sans-serif';

  /* ───── rótulo de marca (muro de tartas) ───── */
  {
    const wl = wall("tartas");
    const sign = textPlane(
      (g, w, h) => {
        g.textBaseline = "alphabetic";
        g.font = `900 210px ${FONT}`;
        const txt = "Millo Rebelde";
        const ringR = 74;
        const tw = g.measureText(txt).width;
        const total = ringR * 2 + 40 + tw;
        let x = (w - total) / 2;
        const base = 250;
        g.strokeStyle = T.accent;
        g.lineWidth = 34;
        g.beginPath();
        g.arc(x + ringR, base - 76, ringR - 17, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = T.accent2;
        g.beginPath();
        g.arc(x + ringR * 1.75, base - 76 - ringR * 0.8, 18, 0, Math.PI * 2);
        g.fill();
        x += ringR * 2 + 40;
        g.fillStyle = T.ink;
        g.letterSpacing = "-10px";
        g.fillText(txt, x, base);
        g.letterSpacing = "6px";
        g.font = `600 44px ${FONT}`;
        g.fillStyle = "rgba(22,16,12,.6)";
        const sub = T.signSub.toUpperCase();
        g.fillText(sub, (w - g.measureText(sub).width) / 2, 350);
      },
      2048,
      400,
      4.2,
    );
    sign.position.copy(wl.at(0, 2.62, 0.02));
    sign.rotation.y = wl.yaw;
    scene.add(sign);
    // logo oficial como rótulo; si no carga, se queda el rótulo de texto
    tex("/img/logo-full.webp")
      .then((lt) => {
        const img = lt.image as { width: number; height: number };
        const lh = 1.3; // cartel con el logo de siempre, como el del local
        const lw = (lh * img.width) / img.height;
        const m = new THREE.Mesh(
          track(new THREE.PlaneGeometry(lw, lh)),
          track(new THREE.MeshBasicMaterial({ map: lt, transparent: true, alphaTest: 0.02 })),
        );
        m.position.copy(wl.at(0, 2.5, 0.03));
        m.rotation.y = wl.yaw;
        sign.visible = false;
        scene.add(m);
        needsRender = true;
      })
      .catch(() => {});
  }

  /* ───── muebles ───── */
  const FURN_H = 2.3;
  const furn = (cat: CategoryId, t: THREE.Texture, x = 0) => {
    const wl = wall(cat);
    const img = t.image as HTMLImageElement;
    const w = (FURN_H * img.width) / img.height;
    const m = plane(w, FURN_H, track(new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.02 })));
    m.position.copy(wl.at(x, FURN_H / 2, 0.06));
    m.rotation.y = wl.yaw;
    scene.add(m);
    addGlow(cat, x, 1.4, 4.2, 3.2);
    addFloorShadow(cat, x, 0.35, w * 1.25, 0.9, 0.55);
  };
  furn("pan", panTex);
  // cookies: dos estanterías seguidas, como la pared larga del local
  if (o.products.some((p) => p.category === "cookies")) {
    furn("cookies", panTex, -0.88);
    furn("cookies", panTex, 0.88);
  }
  void ckTex;
  furn("salado", salTex);

  /* ───── ambiente del local: reloj, lámparas de mimbre, sofá rosa y mesas (decorativo, no clicable) ───── */
  const decor = (url: string, cat: CategoryId, x: number, yBottom: number, height: number, d: number, shadow = true) =>
    tex(url)
      .then((t) => {
        const img = t.image as { width: number; height: number };
        const w = (height * img.width) / img.height;
        const wl = wall(cat);
        const m = plane(w, height, track(new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.03 })));
        m.position.copy(wl.at(x, yBottom + height / 2, d));
        m.rotation.y = wl.yaw;
        m.renderOrder = 1;
        scene.add(m);
        if (shadow && yBottom < 0.05) addFloorShadow(cat, x, d, w * 1.1, 0.7, 0.4);
        needsRender = true;
      })
      .catch(() => {});
  const D = T.decor;
  if (D) {
    // junto a cada mueble, dentro del encuadre de la cámara
    decor(D.sofa, "pan", -1.85, 0, 0.78, 0.4);
    decor(D.clock, "pan", -1.6, 1.3, 0.66, 0.04, false);
    decor(D.table, "pan", 1.75, 0, 0.82, 0.6);
    decor(D.lamps, "pan", 1.6, 1.45, 1.3, 0.45, false);
    decor(D.lamps, "cookies", -1.6, 1.45, 1.3, 0.45, false);
    decor(D.sofa, "salado", -1.85, 0, 0.78, 0.4);
    decor(D.lamps, "salado", -1.6, 1.45, 1.3, 0.45, false);
    decor(D.table, "salado", 1.75, 0, 0.82, 0.6);
    decor(D.clock, "salado", 1.6, 1.3, 0.66, 0.04, false);
    decor(D.lamps, "tartas", -2.95, 1.75, 1.5, 0.45, false);
    decor(D.lamps, "tartas", 2.95, 1.75, 1.5, 0.45, false);
  }

  /* ───── balda de tartas ───── */
  const tartas = o.products.filter((p) => p.category === "tartas");
  const shelfW = Math.max(3, tartas.length * TART_GAP + 0.6);
  {
    const wl = wall("tartas");
    const wood = track(new THREE.MeshStandardMaterial({ color: T.shelfWood, roughness: 0.6 }));
    const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(shelfW, 0.07, 0.46)), wood);
    shelf.position.copy(wl.at(0, SHELF_Y - 0.035, 0.24));
    shelf.rotation.y = wl.yaw;
    scene.add(shelf);
    const edge = new THREE.Mesh(
      track(new THREE.BoxGeometry(shelfW, 0.012, 0.012)),
      track(new THREE.MeshBasicMaterial({ color: "#fff4e0" })),
    );
    edge.position.copy(wl.at(0, SHELF_Y, 0.47));
    edge.rotation.y = wl.yaw;
    scene.add(edge);
    // sombra bajo la balda
    const sh = plane(shelfW * 1.02, 0.5, track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })));
    sh.position.copy(wl.at(0, SHELF_Y - 0.2, 0.012));
    sh.rotation.y = wl.yaw;
    sh.scale.set(1, 0.6, 1);
    scene.add(sh);
    for (let i = 0; i < tartas.length; i++) addGlow("tartas", (i - (tartas.length - 1) / 2) * TART_GAP, SHELF_Y + 0.45, 1.3, 1.4);
  }

  /* ───── productos ───── */
  const items: Item[] = [];
  const labelFor = (p: SceneProduct) => {
    const el = document.createElement("div");
    el.className = "s3-label";
    el.innerHTML = `<b></b><span></span>`;
    (el.firstChild as HTMLElement).textContent = p.name;
    (el.lastChild as HTMLElement).textContent = p.isExample ? "Ejemplo · " + p.price : p.price;
    if (p.isExample) el.classList.add("is-ex");
    o.labels.appendChild(el);
    return el;
  };

  const productTextures = await Promise.all(
    o.products.map((p) => tex(p.image).catch(() => null)),
  );
  const texById = new Map(o.products.map((p, i) => [p.id, productTextures[i]] as const));

  const addItem = (p: SceneProduct, cat: CategoryId, x: number, y: number, w: number, d: number, interactive = true) => {
    const t = texById.get(p.id);
    if (!t) return;
    const wl = wall(cat);
    const img = t.image as HTMLImageElement;
    // las fotos anchas (tarta baja con plato) se amplían para que no queden pequeñas junto a las altas
    if (cat === "tartas") w = Math.min(0.86, Math.max(w, 0.5 * (img.width / img.height)));
    const h = (w * img.height) / img.width;
    const mat = track(new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04 }));
    const m = plane(w, h, mat);
    const base = wl.at(x, y + h / 2, d);
    m.position.copy(base);
    m.rotation.y = wl.yaw;
    m.renderOrder = 2;
    scene.add(m);
    const it: Item = { id: p.id, cat, mesh: m, base, w, h, hover: 0, interactive };
    if (interactive) {
      it.label = labelFor(p);
      m.userData.item = it;
    }
    items.push(it);
    // sombra de contacto
    const s = plane(w * 0.95, w * 0.22, track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })));
    s.rotation.x = -Math.PI / 2;
    s.rotation.z = wl.yaw;
    s.position.copy(wl.at(x, y + 0.004, d - 0.02));
    scene.add(s);
  };

  tartas.forEach((p, i) => addItem(p, "tartas", (i - (tartas.length - 1) / 2) * TART_GAP, SHELF_Y, TART_W, 0.26));
  for (const cat of ["pan", "cookies", "salado"] as const) {
    const list = o.products.filter((p) => p.category === cat);
    SLOTS[cat].forEach((slot, i) => list[i] && addItem(list[i], cat, slot.x, slot.y, slot.w, 0.16));
    DECOR[cat]?.forEach((d) => list[d.from] && addItem(list[d.from], cat, d.slot.x, d.slot.y, d.slot.w, 0.14, false));
  }

  /* ───── cámara ───── */
  const view = { cat: "tartas" as CategoryId, focus: null as number | null };
  const cam = { pos: new THREE.Vector3(), yaw: 0 };
  const from = { pos: new THREE.Vector3(), yaw: 0 };
  const to = { pos: new THREE.Vector3(), yaw: 0 };
  let tStart = 0,
    tDur = 0;

  const portrait = () => camera.aspect < 0.9;
  const fit = (w: number, h: number) => {
    const vf = THREE.MathUtils.degToRad(camera.fov) / 2;
    return Math.max(h / 2 / Math.tan(vf), w / 2 / (Math.tan(vf) * camera.aspect));
  };

  const targetFor = (cat: CategoryId, focus: number | null) => {
    const wl = wall(cat);
    let x = 0,
      y = 1.45,
      dist: number;
    if (cat === "tartas") {
      if (focus == null) {
        dist = fit(shelfW + 0.6, 2.5);
        y = 1.6;
      } else {
        x = (focus - (tartas.length - 1) / 2) * TART_GAP;
        y = SHELF_Y + 0.42;
        dist = portrait() ? fit(1.25, 1.25) : fit(2.9, 1.5);
      }
    } else {
      y = cat === "salado" ? 1.5 : 1.3;
      dist = portrait() ? fit(2.0, 2.5) : fit(2.4, 2.55);
    }
    dist = Math.min(dist, 2 * R - 0.4);
    const pos = wl.at(x, y, dist);
    return { pos, yaw: wl.yaw };
  };

  const shortest = (a: number, b: number) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d;
  };

  const go = (cat: CategoryId, focus: number | null, dur = 1100) => {
    view.cat = cat;
    view.focus = focus;
    const t = targetFor(cat, focus);
    from.pos.copy(cam.pos);
    from.yaw = cam.yaw;
    to.pos.copy(t.pos);
    to.yaw = shortest(cam.yaw, t.yaw);
    tStart = performance.now();
    tDur = dur;
    o.onWall(cat, focus, cat === "tartas" ? tartas.length : 0);
  };
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ───── tamaño ───── */
  const resize = () => {
    const parent = o.canvas.parentElement!;
    const w = parent.clientWidth,
      h = parent.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.9 ? 58 : 48;
    camera.updateProjectionMatrix();
    const t = targetFor(view.cat, view.cat === "tartas" && view.focus == null && portrait() ? 0 : view.focus);
    if (view.cat === "tartas" && view.focus == null && portrait()) view.focus = 0;
    cam.pos.copy(t.pos);
    cam.yaw = shortest(cam.yaw, t.yaw);
    to.pos.copy(t.pos);
    to.yaw = cam.yaw;
    tDur = 0;
    needsRender = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(o.canvas.parentElement!);
  resize();
  {
    // posición inicial: entrada desde atrás para un pequeño "travelling"
    const start = targetFor("tartas", portrait() ? 0 : null);
    cam.pos.copy(start.pos).add(new THREE.Vector3(0, 0.25, 1.6));
    cam.yaw = 0;
    go("tartas", portrait() ? 0 : null, 1800);
  }

  /* ───── interacción ───── */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered: Item | null = null;
  const pick = (cx: number, cy: number): Item | null => {
    const r = o.canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(
      items.filter((i) => i.interactive && i.cat === view.cat).map((i) => i.mesh),
      false,
    );
    return (hits[0]?.object.userData.item as Item) ?? null;
  };

  let down: { x: number; y: number; t: number } | null = null;
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "mouse") {
      const r = o.canvas.getBoundingClientRect();
      par.tx = (e.clientX - r.left) / r.width - 0.5;
      par.ty = (e.clientY - r.top) / r.height - 0.5;
      hovered = pick(e.clientX, e.clientY);
      o.canvas.style.cursor = hovered ? "pointer" : "grab";
    }
  };
  const onUp = (e: PointerEvent) => {
    if (!down) return;
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y;
    const fast = performance.now() - down.t < 700;
    down = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2 && fast) {
      api.step(dx < 0 ? 1 : -1);
      return;
    }
    if (Math.hypot(dx, dy) < 10) {
      const it = pick(e.clientX, e.clientY);
      if (it) {
        if (it.cat === "tartas") {
          const idx = tartas.findIndex((p) => p.id === it.id);
          if (view.focus !== idx) go("tartas", idx, 900);
        }
        o.onSelect(it.id);
      }
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.closest?.("input,textarea,select,[role=dialog]")) return;
    if (e.key === "ArrowRight") api.step(1);
    if (e.key === "ArrowLeft") api.step(-1);
  };
  o.canvas.addEventListener("pointerdown", onDown);
  o.canvas.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("keydown", onKey);
  o.canvas.addEventListener("pointerleave", () => {
    hovered = null;
    par.tx = par.ty = 0;
  });

  const onLost = (e: Event) => {
    e.preventDefault();
    o.onFail();
  };
  o.canvas.addEventListener("webglcontextlost", onLost);

  /* ───── bucle ───── */
  const v3 = new THREE.Vector3();
  let raf = 0;
  let last = performance.now();
  let readySent = false;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (tDur > 0) {
      const k = Math.min(1, (now - tStart) / tDur);
      const e = ease(k);
      cam.pos.lerpVectors(from.pos, to.pos, e);
      cam.yaw = from.yaw + (to.yaw - from.yaw) * e;
      if (k >= 1) tDur = 0;
    }
    par.x += (par.tx - par.x) * Math.min(1, dt * 3);
    par.y += (par.ty - par.y) * Math.min(1, dt * 3);
    const breathe = 0;
    camera.position.copy(cam.pos);
    camera.position.x += Math.cos(cam.yaw) * par.x * 0.18;
    camera.position.z -= Math.sin(cam.yaw) * par.x * 0.18;
    camera.position.y += -par.y * 0.1 + breathe;
    camera.rotation.set(-par.y * 0.02, cam.yaw - par.x * 0.025, 0);

    // ¿hay algo moviéndose? si no, no se redibuja (ahorra batería y CPU)
    let busy = tDur > 0 || !readySent || needsRender || Math.abs(par.tx - par.x) > 0.0005 || Math.abs(par.ty - par.y) > 0.0005;
    for (const it of items) if (Math.abs((it === hovered ? 1 : 0) - it.hover) > 0.002) busy = true;
    if (!busy) return;
    needsRender = false;
    for (const it of items) {
      const target = it === hovered ? 1 : 0;
      it.hover += (target - it.hover) * Math.min(1, dt * 10);
      const s = 1 + it.hover * 0.05;
      it.mesh.scale.setScalar(s);
      it.mesh.position.copy(it.base);
      it.mesh.position.y += (s - 1) * it.h * 0.5;
    }
    renderer.render(scene, camera);

    // etiquetas HTML proyectadas
    const rect = o.canvas.getBoundingClientRect();
    const focusId = view.cat === "tartas" && view.focus != null ? tartas[view.focus]?.id : null;
    for (const it of items) {
      if (!it.label) continue;
      const onWall = it.cat === view.cat && tDur === 0;
      const visible =
        onWall && (it.cat === "tartas" ? !focusId || focusId === it.id || !portrait() : it === hovered);
      if (!visible) {
        it.label.classList.remove("on");
        continue;
      }
      v3.copy(it.base);
      v3.y -= it.h / 2 + 0.02;
      v3.project(camera);
      const x = ((v3.x + 1) / 2) * rect.width;
      const y = ((1 - v3.y) / 2) * rect.height;
      it.label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, 8px)`;
      it.label.classList.add("on");
      it.label.classList.toggle("is-focus", focusId === it.id);
    }

    if (!readySent) {
      readySent = true;
      o.onReady();
    }
  };
  raf = requestAnimationFrame(frame);

  const api: SceneApi = {
    goto: (cat) => go(cat, cat === "tartas" && portrait() ? 0 : null),
    step: (dir) => {
      if (view.cat === "tartas" && (view.focus != null || portrait())) {
        const next = (view.focus ?? -1) + dir;
        if (next >= 0 && next < tartas.length) return go("tartas", next, 850);
      }
      // se saltan las paredes sin productos
      const ring = RING.filter((c) => o.products.some((p) => p.category === c));
      const i = Math.max(0, ring.indexOf(view.cat));
      const next = ring[(i + dir + ring.length) % ring.length] ?? "tartas";
      go(next, next === "tartas" && portrait() ? (dir > 0 ? 0 : tartas.length - 1) : null);
    },
    focusProduct: (id) => {
      const idx = tartas.findIndex((p) => p.id === id);
      if (idx >= 0) go("tartas", idx, 900);
    },
    overview: () => go(view.cat, view.cat === "tartas" && portrait() ? 0 : null),
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", onKey);
      o.canvas.removeEventListener("pointerdown", onDown);
      o.canvas.removeEventListener("pointermove", onMove);
      o.canvas.removeEventListener("webglcontextlost", onLost);
      items.forEach((i) => i.label?.remove());
      disposables.forEach((d) => d.dispose());
      productTextures.forEach((t) => t?.dispose());
      [woodTex, panTex, ckTex, salTex].forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
  return api;
}
