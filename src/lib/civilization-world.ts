import * as THREE from "three";

export type CivItem = {
  id: string;
  name: string;
  url: string;
};

const ERAS: [number, string][] = [
  [0, "Empty land"],
  [1, "Outpost"],
  [3, "Village"],
  [6, "Town"],
  [10, "Citadel"],
  [15, "Kingdom"],
];

const COLORS = ["#c4503a", "#3d6fa8", "#8a5a9e", "#d18a1f", "#2f8a78"];
const G = 2.7;
const STONE = "#cfc5b0";
const WOOD = "#9a6b40";
const GOLD = "#e8a92c";
const PLASTER = "#efe0bb";
const DARK = "#4a2f1d";
const LIT = "#ffd978";

export function eraFor(count: number) {
  let index = 0;
  for (let i = 0; i < ERAS.length; i += 1) {
    if (count >= ERAS[i][0]) index = i;
  }
  const next = ERAS[index + 1];
  return {
    index,
    name: ERAS[index][1],
    nextName: next?.[1] ?? null,
    nextAt: next?.[0] ?? null,
    from: ERAS[index][0],
  };
}

type Tag = {
  el: HTMLAnchorElement;
  point: THREE.Vector3;
};

export class CivilizationWorld {
  private host: HTMLElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private camera: THREE.OrthographicCamera | null = null;
  private scene: THREE.Scene | null = null;
  private group: THREE.Group | null = null;
  private items: CivItem[] = [];
  private query = "";
  private level = 0;
  private extent = 4;
  private zoom = 1;
  private ox = 0;
  private oy = 0;
  private half: [number, number] = [1, 1];
  private tags: Tag[] = [];
  private pics: string[] = [];
  private picsAt = -1;
  private dragged = false;
  private cache = new Map<string, THREE.MeshStandardMaterial>();
  private geo = new Map<string, THREE.BufferGeometry>();
  private resize: ResizeObserver | null = null;
  private pointers = new Map<number, [number, number]>();
  private start: [number, number] | null = null;
  private autoTimer = 0;
  private autoOrder: number[] = [];
  private autoCursor = 0;
  private hoverIndex: number | null = null;
  private disposed = false;

  constructor(host: HTMLElement) {
    this.host = host;
  }

  mount() {
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      this.host.textContent = "This browser cannot show 3D. Your links still work.";
      return;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
    this.camera.position.set(30, 28, 30);
    this.camera.lookAt(0, 0, 0);
    this.host.append(this.renderer.domElement);
    this.bindControls();
    this.resize = new ResizeObserver(() => this.draw());
    this.resize.observe(this.host);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.autoTimer = window.setInterval(() => this.flashName(), 2500);
    }
  }

  setItems(items: CivItem[]) {
    this.items = items;
    this.rebuild();
  }

  setQuery(query: string) {
    this.query = query;
    this.find();
  }

  highlight(index: number | null) {
    this.hoverIndex = index;
    this.tags.forEach((tag, i) => {
      tag.el.classList.toggle("on", index === i);
      if (index !== null) tag.el.classList.remove("auto");
    });
  }

  previewPics() {
    return this.pics;
  }

  dispose() {
    this.disposed = true;
    window.clearInterval(this.autoTimer);
    this.resize?.disconnect();
    this.clearTags();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.host.querySelector(".civ-zoom")?.remove();
  }

  private mat(color: string, kind = "plain") {
    const resolved =
      kind !== "plain"
        ? kind
        : color === STONE
          ? "brick"
          : color === PLASTER
            ? "plaster"
            : color === WOOD || color === DARK
              ? "wood"
              : "plain";
    const key = color + resolved;
    const cached = this.cache.get(key);
    if (cached) return cached;
    const repeat =
      resolved === "brick" || resolved === "tile"
        ? 2
        : resolved === "plaster" || resolved === "wood"
          ? 1.5
          : 1;
    const material = new THREE.MeshStandardMaterial({
      map: this.tex(color, resolved, repeat, repeat),
      roughness: resolved === "tile" ? 0.62 : 0.82,
      metalness: resolved === "plain" && (color === GOLD || color === LIT) ? 0.18 : 0.02,
    });
    this.cache.set(key, material);
    return material;
  }

  private shade(base: string, amount: number) {
    const hex = base.replace("#", "");
    const next = [0, 2, 4].map((i) => {
      const value = Number.parseInt(hex.slice(i, i + 2), 16) + amount;
      return Math.max(0, Math.min(255, value));
    });
    return `rgb(${next[0]},${next[1]},${next[2]})`;
  }

  private tex(base: string, draw: string, rx = 1, ry = 1) {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const g = canvas.getContext("2d");
    if (!g) return new THREE.CanvasTexture(canvas);
    g.fillStyle = base;
    g.fillRect(0, 0, size, size);
    if (draw === "brick") {
      g.fillStyle = this.shade(base, -22);
      g.fillRect(0, 0, size, size);
      const bw = 32;
      const bh = 16;
      for (let y = 0; y < size / bh; y += 1) {
        for (let x = -1; x < size / bw + 1; x += 1) {
          const px = x * bw + (y % 2) * (bw / 2);
          const py = y * bh;
          g.fillStyle = this.shade(base, Math.round((Math.random() - 0.45) * 36));
          g.fillRect(px + 1.5, py + 1.5, bw - 3, bh - 3);
          g.fillStyle = "rgba(255,255,255,0.18)";
          g.fillRect(px + 2, py + 2, bw - 5, 3);
          g.fillStyle = "rgba(0,0,0,0.16)";
          g.fillRect(px + 2, py + bh - 5, bw - 5, 3);
        }
      }
    }
    if (draw === "tile") {
      g.fillStyle = this.shade(base, -18);
      g.fillRect(0, 0, size, size);
      const tw = 28;
      const th = 18;
      for (let y = 0; y < size / th + 1; y += 1) {
        for (let x = -1; x < size / tw + 1; x += 1) {
          const px = x * tw + (y % 2) * (tw / 2);
          const py = y * th;
          g.fillStyle = this.shade(base, Math.round((Math.random() - 0.4) * 28));
          g.beginPath();
          g.moveTo(px + 1, py + 2);
          g.lineTo(px + tw - 1, py + 2);
          g.lineTo(px + tw - 1, py + th - 6);
          g.quadraticCurveTo(px + tw / 2, py + th + 2, px + 1, py + th - 6);
          g.closePath();
          g.fill();
          g.fillStyle = "rgba(255,255,255,0.22)";
          g.fillRect(px + 3, py + 3, tw - 7, 3);
          g.fillStyle = "rgba(0,0,0,0.2)";
          g.fillRect(px + 2, py + th - 5, tw - 4, 3);
        }
      }
    }
    if (draw === "plaster") {
      for (let i = 0; i < 18; i += 1) {
        g.fillStyle = `rgba(${Math.random() < 0.5 ? "90,60,30" : "255,245,220"},${0.05 + Math.random() * 0.08})`;
        g.beginPath();
        g.ellipse(
          Math.random() * size,
          Math.random() * size,
          18 + Math.random() * 36,
          12 + Math.random() * 24,
          Math.random() * Math.PI,
          0,
          Math.PI * 2
        );
        g.fill();
      }
      g.strokeStyle = "rgba(90,60,30,0.12)";
      g.lineWidth = 1;
      for (let i = 0; i < 7; i += 1) {
        g.beginPath();
        g.moveTo(Math.random() * size, Math.random() * size);
        g.lineTo(Math.random() * size, Math.random() * size);
        g.stroke();
      }
    }
    if (draw === "wood") {
      for (let x = 0; x < size; x += 3) {
        g.fillStyle = this.shade(base, Math.round((Math.random() - 0.5) * 28));
        g.fillRect(x, 0, 2, size);
      }
      g.strokeStyle = "rgba(40,22,10,0.28)";
      g.lineWidth = 1.2;
      for (let i = 0; i < 14; i += 1) {
        const x = Math.random() * size;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 8, size * 0.3, x - 8, size * 0.7, x + 4, size);
        g.stroke();
      }
      for (let i = 0; i < 5; i += 1) {
        g.strokeStyle = "rgba(40,22,10,0.22)";
        g.beginPath();
        g.ellipse(
          Math.random() * size,
          Math.random() * size,
          5 + Math.random() * 6,
          3 + Math.random() * 4,
          0.4,
          0,
          Math.PI * 2
        );
        g.stroke();
      }
    }
    const grain = draw === "plain" ? 700 : 500;
    for (let i = 0; i < grain; i += 1) {
      g.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.08)";
      g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(rx, ry);
    texture.anisotropy = this.renderer?.capabilities.getMaxAnisotropy() ?? 1;
    texture.needsUpdate = true;
    return texture;
  }

  private geom(key: string, make: () => THREE.BufferGeometry) {
    const cached = this.geo.get(key);
    if (cached) return cached;
    const next = make();
    this.geo.set(key, next);
    return next;
  }

  private add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number
  ) {
    if (!this.group) throw new Error("World is not ready");
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  private box(
    x: number,
    z: number,
    w: number,
    y: number,
    h: number,
    color: string,
    kind = "plain",
    d = w
  ) {
    return this.add(
      this.geom(`b${[w, h, d]}`, () => new THREE.BoxGeometry(w, h, d)),
      this.mat(color, kind),
      x,
      y + h / 2,
      z
    );
  }

  private cyl(
    x: number,
    z: number,
    r: number,
    y: number,
    h: number,
    color: string,
    kind = "plain",
    top = r,
    n = 16
  ) {
    return this.add(
      this.geom(`c${[r, h, top, n]}`, () => new THREE.CylinderGeometry(top, r, h, n)),
      this.mat(color, kind),
      x,
      y + h / 2,
      z
    );
  }

  private cone(
    x: number,
    z: number,
    r: number,
    y: number,
    h: number,
    color: string,
    n = 16
  ) {
    const mesh = this.cyl(x, z, r, y, h, color, "tile", 0, n);
    if (n === 4) mesh.rotation.y = Math.PI / 4;
    return mesh;
  }

  private flag(x: number, z: number, y: number, color: string) {
    this.cyl(x, z, 0.025, y, 0.55, DARK);
    this.box(x + 0.19, z, 0.34, y + 0.34, 0.2, color, "plain", 0.03);
    this.add(new THREE.SphereGeometry(0.05), this.mat(GOLD), x, y + 0.58, z);
  }

  private win(x: number, z: number, d: number, y: number) {
    this.box(x, z + d, 0.19, y - 0.03, 0.3, DARK, "plain", 0.04);
    this.box(x, z + d + 0.015, 0.11, y, 0.22, LIT, "plain", 0.04);
    this.box(x + d, z, 0.04, y - 0.03, 0.3, DARK, "plain", 0.19);
    this.box(x + d + 0.015, z, 0.04, y, 0.22, LIT, "plain", 0.11);
  }

  private door(x: number, z: number) {
    this.box(x, z, 0.42, 0, 0.4, STONE, "brick", 0.07);
    this.box(x, z + 0.02, 0.28, 0, 0.4, DARK, "plain", 0.08);
    const arch = this.cyl(x, z + 0.02, 0.14, 0.33, 0.08, DARK);
    arch.rotation.x = Math.PI / 2;
    arch.position.y = 0.4;
    this.cyl(x + 0.07, z + 0.07, 0.025, 0.18, 0.04, GOLD);
  }

  private merlons(x: number, z: number, r: number, y: number, n = 8) {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * 6.283;
      this.box(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.14, y, 0.16, STONE, "brick");
    }
  }

  private crown(x: number, z: number, w: number, y: number) {
    this.box(x, z, w + 0.14, y, 0.12, STONE, "brick");
    for (let t = -w / 2; t <= w / 2 + 0.01; t += w / 4) {
      (
        [
          [t, -w / 2],
          [-w / 2, t],
          [t, w / 2],
          [w / 2, t],
        ] as [number, number][]
      ).forEach(([i, j]) => this.box(x + i, z + j, 0.14, y + 0.12, 0.15, STONE, "brick"));
    }
  }

  private gable(
    x: number,
    z: number,
    w: number,
    y: number,
    h: number,
    d: number,
    color: string
  ) {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(0, h);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    geometry.translate(0, 0, -d / 2);
    this.add(geometry, [this.mat(PLASTER), this.mat(color, "tile")], x, y, z);
    const length = Math.hypot(w / 2, h) + 0.12;
    [-1, 1].forEach((k) => {
      this.box(x + (k * w) / 4, z, length, y + h / 2 - 0.03, 0.07, color, "tile", d + 0.18).rotation.z =
        -k * Math.atan2(h, w / 2);
    });
    this.box(x, z, 0.1, y + h, 0.08, DARK, "plain", d + 0.2);
  }

  private tower(x: number, z: number, r: number, h: number, color: string) {
    this.cyl(x, z, r * 1.2, 0, 0.18, STONE, "brick");
    this.cyl(x, z, r, 0, h, STONE, "brick");
    this.cyl(x, z, r * 1.25, h, 0.14, STONE, "brick");
    this.merlons(x, z, r * 1.15, h + 0.12);
    this.cyl(x, z, r * 0.85, h + 0.14, 0.2, PLASTER);
    this.cone(x, z, r * 1.2, h + 0.34, r * 2.4, color);
    this.flag(x, z, h + 0.25 + r * 2.4, color);
    this.win(x, z, r, h * 0.55);
  }

  private tree(x: number, z: number, s: number) {
    this.cyl(x, z, 0.07, 0, 0.3 * s, WOOD);
    [0, 1, 2, 3].forEach((i) =>
      this.cyl(
        x,
        z,
        (0.45 - i * 0.085) * s,
        (0.2 + i * 0.2) * s,
        0.36 * s,
        ["#3d8a3c", "#4c9a42", "#5aab48", "#6cbc52"][i],
        "plain",
        0,
        9
      )
    );
  }

  private house(x: number, z: number, w: number, h: number, color: string) {
    this.box(x, z, w + 0.1, 0, 0.14, STONE, "brick", w + 0.1);
    this.box(x, z, w, 0.14, h, PLASTER);
    [-1, 1].forEach((i) =>
      [-1, 1].forEach((j) => this.box(x + (i * w) / 2, z + (j * w) / 2, 0.08, 0.14, h, DARK))
    );
    this.box(x, z, w + 0.04, 0.14 + h - 0.07, 0.07, DARK);
    this.gable(x, z, w + 0.08, 0.14 + h, w * 0.6, w, color);
    this.door(x - w * 0.2, z + w / 2);
    this.win(x + w * 0.22, z, w / 2, 0.38);
    this.box(x - w * 0.28, z - w * 0.2, 0.17, 0.14 + h, w * 0.6, STONE, "brick");
  }

  private styles(): Array<(x: number, z: number, color: string) => void> {
    return [
      (x, z, color) => {
        this.tower(x, z, 0.42, 1.3, color);
        this.door(x, z + 0.46);
      },
      (x, z, color) => {
        this.house(x, z, 1, 0.65, color);
        [0.45, 0.62].forEach((i) => this.cyl(x + 0.68, z + i - 0.2, 0.11, 0, 0.24, WOOD));
      },
      (x, z, color) => {
        [1.5, 1.34, 1.18].forEach((w, i) => this.box(x, z, w, i * 0.08, 0.08, STONE, "brick"));
        [-1, 1].forEach((i) =>
          [-1, 0, 1].forEach((j) => {
            this.cyl(x + j * 0.45, z + i * 0.45, 0.07, 0.24, 0.6, "#fff6df");
            this.cyl(x + i * 0.45, z + j * 0.45, 0.07, 0.24, 0.6, "#fff6df");
          })
        );
        this.box(x, z, 0.6, 0.24, 0.6, color);
        this.box(x, z, 1.15, 0.84, 0.14, STONE, "brick");
        this.cone(x, z, 0.9, 0.98, 0.6, GOLD, 4);
        this.add(new THREE.SphereGeometry(0.13), this.mat(GOLD), x, 1.65, z);
      },
      (x, z, color) => {
        this.box(x, z, 1.2, 0, 0.7, STONE, "brick", 1);
        this.crown(x, z, 1.05, 0.7);
        this.door(x, z + 0.5);
        [-0.4, 0.4].forEach((i) => this.box(x + i, z + 0.52, 0.18, 0.22, 0.45, color, "plain", 0.03));
        this.tower(x - 0.6, z - 0.45, 0.2, 0.95, color);
      },
      (x, z, color) => {
        this.cyl(x, z, 0.62, 0, 0.18, STONE, "brick");
        this.cyl(x, z, 0.55, 0.18, 0.9, PLASTER, "plain", 0.4);
        this.cone(x, z, 0.55, 1.08, 0.6, color);
        this.door(x, z + 0.54);
        this.win(x, z, 0.45, 0.62);
        [1, -1].forEach((a) => {
          if (!this.group) return;
          const mill = new THREE.Group();
          mill.position.set(x, 1.08, z + 0.6);
          this.box(0, 0, 0.07, 0, 1.5, WOOD);
          const pole = this.group.children.pop();
          if (pole) {
            pole.position.set(0, 0, 0);
            mill.add(pole);
          }
          [-0.45, 0.45].forEach((v) => {
            this.box(0, 0, 0.24, 0, 0.55, "#f5ecd6", "plain", 0.02);
            const sail = this.group?.children.pop();
            if (sail) {
              sail.position.set(0.1, v, 0);
              mill.add(sail);
            }
          });
          mill.rotation.z = a * 0.785;
          this.group.add(mill);
        });
      },
      (x, z, color) => {
        [-0.55, 0.55].forEach((i) =>
          [-0.4, 0.4].forEach((j) => this.cyl(x + i, z + j, 0.05, 0, 0.75, WOOD))
        );
        this.box(x, z, 1.15, 0, 0.35, WOOD, "plain", 0.5);
        this.gable(x, z, 1.35, 0.75, 0.38, 1.05, color);
        ["#e4572e", "#f3a712", "#76b041", "#e4572e"].forEach((q, i) =>
          this.add(new THREE.SphereGeometry(0.1), this.mat(q), x - 0.4 + i * 0.27, 0.45, z + 0.15)
        );
        this.box(x + 0.68, z + 0.45, 0.28, 0, 0.28, WOOD);
      },
      (x, z, color) => {
        this.box(x + 0.15, z, 0.9, 0, 0.75, STONE, "brick", 1.05);
        this.gable(x + 0.15, z, 0.98, 0.75, 0.6, 1.05, color);
        this.door(x + 0.15, z + 0.54);
        this.box(x - 0.48, z, 0.45, 0, 1.35, STONE, "brick");
        this.cone(x - 0.48, z, 0.45, 1.35, 0.8, color, 4);
        this.win(x - 0.48, z, 0.23, 0.95);
        this.box(x - 0.48, z, 0.04, 2.1, 0.35, GOLD);
        this.box(x - 0.48, z, 0.2, 2.3, 0.04, GOLD);
      },
      (x, z) => {
        this.cyl(x, z, 0.5, 0, 0.2, STONE, "brick");
        this.cyl(x, z, 0.32, 0.2, 1.35, STONE, "brick");
        this.cyl(x, z, 0.48, 1.5, 0.45, PLASTER, "plain", 0.48, 8);
        this.win(x, z, 0.45, 1.6);
        this.cone(x, z, 0.62, 1.95, 1.05, "#6b4a9e", 8);
        this.add(new THREE.SphereGeometry(0.13), this.mat("#8ff0ff"), x, 3.2, z);
        this.door(x, z + 0.4);
      },
    ];
  }

  private build(k: number, x: number, z: number, color: string) {
    if (!this.group) return;
    const from = this.group.children.length;
    const thatch = "#c9a24b";
    if (this.level < 2) {
      if (k % 3 === 0) {
        this.cone(x, z, 0.7, 0, 1.05, color, 8);
        this.door(x, z + 0.5);
        this.flag(x, z, 1, color);
      } else if (k % 3 === 1) {
        this.cyl(x, z, 0.5, 0, 0.5, WOOD);
        this.cone(x, z, 0.72, 0.5, 0.65, thatch);
        this.door(x, z + 0.5);
      } else {
        this.box(x, z, 0.9, 0, 0.45, WOOD);
        this.gable(x, z, 1, 0.45, 0.45, 0.95, thatch);
        this.door(x, z + 0.46);
      }
      this.box(x + 0.65, z + 0.4, 0.3, 0, 0.2, WOOD);
      if (this.level > 0) this.cyl(x - 0.65, z + 0.5, 0.12, 0, 0.25, WOOD);
    } else {
      const styles = this.styles();
      styles[k % styles.length](x, z, color);
      if (this.level >= 3) {
        this.cyl(x - 0.8, z + 0.75, 0.035, 0, 0.6, DARK);
        this.add(new THREE.SphereGeometry(0.09), this.mat(LIT), x - 0.8, 0.65, z + 0.75);
      }
      if (this.level >= 4) {
        this.box(x, z, 1.7, 0, 0.04, STONE, "brick");
        this.flag(x + 0.8, z - 0.6, 0.55, color);
        this.cyl(x + 0.8, z - 0.6, 0.04, 0, 0.6, DARK);
      }
      if (this.level >= 5) {
        (
          [
            [0.8, 0.75],
            [-0.8, -0.75],
          ] as [number, number][]
        ).forEach(([i, j]) => {
          this.box(x + i, z + j, 0.18, 0, 0.35, STONE, "brick");
          this.add(new THREE.SphereGeometry(0.12), this.mat(GOLD), x + i, 0.47, z + j);
        });
      }
    }
    const size = [1, 1, 0.95, 1, 1.05, 1.1][this.level];
    const origin = new THREE.Vector3(x, 0, z);
    this.group?.children.slice(from).forEach((object) => {
      object.position.sub(origin).multiplyScalar(size).add(origin);
      object.scale.multiplyScalar(size);
    });
  }

  private castle() {
    if (!this.group) return;
    if (this.level < 2) {
      if (!this.level) {
        this.cone(0, 0, 0.3, 0, 0.5, "#f08a24");
        return;
      }
      this.house(0, 0, 0.95, 0.55, "#c4503a");
      this.flag(0.6, -0.4, 0.9, "#c4503a");
      return;
    }
    if (this.level === 2) {
      this.cyl(0, 0, 1.15, 0, 0.18, STONE, "brick", 1.1, 8);
      this.box(0, 0, 0.95, 0.18, 0.8, STONE, "brick");
      this.crown(0, 0, 0.95, 0.98);
      this.door(0, 0.48);
      this.win(0.2, 0, 0.48, 0.55);
      this.cone(0, 0, 0.7, 1.1, 0.8, "#c4503a", 4);
      this.tower(-0.6, 0.55, 0.22, 1, "#3d6fa8");
      this.tower(0.6, -0.55, 0.22, 1, "#3d6fa8");
      return;
    }
    this.cyl(0, 0, 1.45, 0, 0.12, "#5fa8d8", "plain", 1.45, 8);
    this.cyl(0, 0, 1.22, 0, 0.3, STONE, "brick", 1.18, 8);
    const h = 0.85 + this.level * 0.14;
    this.box(0, 0, 1.15, 0.3, h, STONE, "brick");
    this.crown(0, 0, 1.15, h + 0.3);
    [-0.28, 0.28].forEach((i) => this.win(i, 0, 0.58, h * 0.75));
    this.box(0, 0, 0.7, h + 0.3, 0.6, PLASTER);
    this.win(0, 0, 0.35, h + 0.5);
    this.cone(0, 0, 0.66, h + 0.9, 1.1, GOLD, 4);
    this.flag(0, 0, h + 1.95, "#c4503a");
    (
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as [number, number][]
    ).forEach(([i, j]) =>
      this.tower(
        i * 0.68,
        j * 0.68,
        0.2,
        i < 0 && j < 0 ? h + 0.6 : h * (this.level > 1 ? 0.95 : 0.6),
        i === j ? "#c4503a" : "#3d6fa8"
      )
    );
    this.box(0, 0.72, 0.6, 0.3, 0.55, STONE, "brick", 0.3);
    this.gable(0, 0.72, 0.6, 0.85, 0.3, 0.3, "#c4503a");
    this.door(0, 0.87);
    this.group?.children.slice(-3).forEach((object) => {
      object.position.y += 0.28;
    });
    [-0.42, 0.42].forEach((i) => this.box(i, 0.61, 0.16, h * 0.5, 0.55, "#c4503a", "plain", 0.03));
    this.box(0, 1.25, 0.4, 0.1, 0.06, WOOD, "plain", 0.5);
  }

  private lights(shadows: boolean) {
    const sky = new THREE.HemisphereLight("#f3f8ff", "#7ea04c", 1.18);
    const fill = new THREE.AmbientLight("#fff6e6", 0.36);
    const sun = new THREE.DirectionalLight("#fff4dc", 2.55);
    sun.position.set(-11, 15, 9);
    if (shadows) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(4096, 4096);
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.02;
      sun.shadow.radius = 2.2;
      sun.shadow.intensity = 0.92;
    }
    return [sky, fill, sun];
  }

  private makePics() {
    if (!this.renderer) return;
    this.picsAt = this.level;
    const styles = this.styles();
    styles.forEach((_, k) => {
      const scene = new THREE.Scene();
      this.group = new THREE.Group();
      scene.add(this.group, ...this.lights(false));
      this.build(k, 0, 0, COLORS[k % 5]);
      const bounds = new THREE.Box3().setFromObject(this.group);
      const center = bounds.getCenter(new THREE.Vector3());
      const radius = bounds.getSize(new THREE.Vector3()).length() * 0.42;
      const camera = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 0.1, 100);
      camera.position.set(center.x + 15, center.y + 14, center.z + 15);
      camera.lookAt(center);
      this.renderer?.setSize(96, 96, false);
      this.renderer?.render(scene, camera);
      this.pics[k] = this.renderer?.domElement.toDataURL() || "";
    });
  }

  private rebuild() {
    if (this.disposed || !this.renderer || !this.camera) return;
    const n = this.items.length;
    this.level = eraFor(n).index;
    if (this.picsAt !== this.level) this.makePics();
    this.scene = new THREE.Scene();
    this.group = new THREE.Group();
    const lights = this.lights(true);
    this.scene.add(this.group, ...lights);
    const sun = lights.find((light) => light instanceof THREE.DirectionalLight) as THREE.DirectionalLight;
    const ring = n <= 8 ? 1 : Math.ceil((Math.sqrt(n + 1) - 1) / 2);
    const extent = (this.extent = ring * G + 1.7);
    const slots: [number, number][] = [];
    Object.assign(sun.shadow.camera, {
      left: -extent * 1.6,
      right: extent * 1.6,
      top: extent * 1.6,
      bottom: -extent * 1.6,
      near: 1,
      far: extent * 6 + 20,
    });
    sun.shadow.camera.updateProjectionMatrix();
    for (let i = -ring; i <= ring; i += 1) {
      for (let j = -ring; j <= ring; j += 1) {
        if (i || j) slots.push([i * G, j * G]);
      }
    }
    slots.sort(
      (p, q) =>
        Math.max(...p.map(Math.abs)) - Math.max(...q.map(Math.abs)) ||
        q[0] + q[1] - (p[0] + p[1])
    );
    this.add(
      new THREE.BoxGeometry(extent * 2 + 0.8, 0.6, extent * 2 + 0.8),
      new THREE.MeshStandardMaterial({
        map: this.tex("#8fbf4e", "plain", extent, extent),
        roughness: 0.9,
        metalness: 0,
      }),
      0,
      -0.3,
      0
    );
    for (let i = -ring - 1; i <= ring; i += 1) {
      const k = (i + 0.5) * G;
      this.box(k, 0, 0.36, 0, 0.02, "#d6bd85", "plain", extent * 2);
      this.box(0, k, extent * 2, 0, 0.025, "#d6bd85", "plain", 0.36);
    }
    const castleStart = this.group?.children.length ?? 0;
    this.castle();
    this.group?.children.slice(castleStart).forEach((object) => {
      object.position.multiplyScalar(1.35);
      object.scale.multiplyScalar(1.35);
    });
    this.clearTags();
    slots.forEach(([x, z], k) => {
      const item = this.items[k];
      if (!item) {
        this.tree(x - 0.35, z - 0.25, 1.1);
        this.tree(x + 0.4, z + 0.3, 0.85);
        return;
      }
      const from = this.group?.children.length ?? 0;
      this.build(k, x, z, COLORS[k % 5]);
      this.group?.children.slice(from).forEach((object) =>
        object.traverse((child) => {
          child.userData.url = item.url;
          child.userData.k = k;
        })
      );
      const tag = document.createElement("a");
      tag.className = "civ-tag";
      tag.href = item.url;
      tag.target = "_blank";
      tag.rel = "noopener noreferrer";
      tag.title = item.name;
      const label = document.createElement("span");
      label.textContent = item.name;
      tag.append(label);
      tag.onclick = (event) => {
        if (
          window.matchMedia("(hover:none)").matches &&
          !tag.classList.contains("on")
        ) {
          event.preventDefault();
          this.tags.forEach((entry) => entry.el.classList.remove("on"));
          tag.classList.add("on");
        }
      };
      this.host.append(tag);
      this.tags.push({ el: tag, point: new THREE.Vector3(x + 0.6, 0, z + 0.6) });
    });
    this.reshuffleAuto();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.flashName();
    }
    if (n >= 3) {
      const color = n < 6 ? WOOD : STONE;
      const kind = n < 6 ? "plain" : "brick";
      const h = n < 6 ? 0.35 : n < 10 ? 0.55 : 0.75;
      for (let t = -extent + 0.25; t < extent; t += 0.5) {
        for (const [x, z] of [
          [t, -extent],
          [-extent, t],
          [t, extent],
          [extent, t],
        ] as [number, number][]) {
          if (z === extent && Math.abs(x) < 0.6) continue;
          this.box(x, z, 0.5, 0, h, color, kind);
          if (Math.round((t + extent) * 2) % 2) this.box(x, z, 0.28, h, 0.16, color, kind);
        }
      }
      if (n >= 15) {
        for (let t = -extent + 0.25; t < extent; t += 1) {
          for (const [x, z] of [
            [t, -extent],
            [-extent, t],
            [t, extent],
            [extent, t],
          ] as [number, number][]) {
            if (z === extent && Math.abs(x) < 0.6) continue;
            this.add(new THREE.SphereGeometry(0.09), this.mat(GOLD), x, h + 0.22, z);
          }
        }
      }
      [-0.6, 0.6].forEach((x) => this.tower(x, extent, 0.24, h + 0.45, "#c4503a"));
      this.box(0, extent, 0.9, h + 0.25, 0.3, color, kind, 0.4);
      if (n >= 6) {
        for (const [x, z] of [
          [-extent, -extent],
          [extent, -extent],
          [-extent, extent],
          [extent, extent],
        ] as [number, number][]) {
          this.tower(x, z, 0.33, h + 0.5, "#3d6fa8");
        }
      }
    }
    this.draw();
  }

  private draw() {
    if (!this.renderer || !this.camera || !this.scene) return;
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    const v = Math.max(this.extent * 0.9 + 1.3, (this.extent * 1.45 + 0.3) * (h / w));
    const u = (v * w) / h;
    this.half = [u, v];
    Object.assign(this.camera, {
      left: this.ox - u / this.zoom,
      right: this.ox + u / this.zoom,
      top: this.oy + (v + 0.5) / this.zoom,
      bottom: this.oy + (0.5 - v) / this.zoom,
    });
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    for (const tag of this.tags) {
      const projected = tag.point.clone().project(this.camera);
      tag.el.style.left = `${((projected.x + 1) * w) / 2}px`;
      tag.el.style.top = `${((1 - projected.y) * h) / 2}px`;
    }
    this.find();
  }

  private find() {
    const term = this.query.trim().toLowerCase();
    const hits: HTMLAnchorElement[] = [];
    this.tags.forEach((tag) => {
      const match = !!term && tag.el.textContent?.toLowerCase().includes(term);
      tag.el.classList.toggle("hit", !!match);
      tag.el.classList.remove("on");
      if (match) hits.push(tag.el);
    });
    if (hits.length === 1) hits[0].classList.add("on");
  }

  private reshuffleAuto() {
    this.autoOrder = this.tags.map((_, index) => index);
    for (let i = this.autoOrder.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.autoOrder[i], this.autoOrder[j]] = [this.autoOrder[j], this.autoOrder[i]];
    }
    this.autoCursor = 0;
  }

  private flashName() {
    this.tags.forEach((tag) => tag.el.classList.remove("auto"));
    if (
      document.hidden ||
      this.query.trim() ||
      !this.tags.length ||
      this.hoverIndex !== null ||
      this.host.querySelector(".civ-tag:hover, .civ-tag.on") ||
      document.querySelector(".civ-row:hover")
    ) {
      return;
    }
    if (!this.autoOrder.length || this.autoCursor >= this.autoOrder.length) {
      this.reshuffleAuto();
    }
    const next = this.autoOrder[this.autoCursor];
    this.autoCursor += 1;
    this.tags[next]?.el.classList.add("auto");
  }

  private clearTags() {
    this.tags.forEach((tag) => tag.el.remove());
    this.tags = [];
  }

  private zoomBy(factor: number, nx = 0, ny = 0) {
    const next = Math.min(5, Math.max(0.6, this.zoom * factor));
    this.ox += nx * this.half[0] * (1 / this.zoom - 1 / next);
    this.oy += ny * this.half[1] * (1 / this.zoom - 1 / next);
    this.zoom = next;
    this.draw();
  }

  private bindControls() {
    const canvas = this.renderer?.domElement;
    if (!canvas) return;
    const ray = new THREE.Raycaster();
    const hitAt = (event: MouseEvent) => {
      if (!this.camera || !this.group) return null;
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new THREE.Vector2(
          ((event.clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((event.clientY - rect.top) / rect.height) * 2
        ),
        this.camera
      );
      const hit = ray.intersectObjects(this.group.children, true)[0];
      return (hit?.object.userData || null) as { url?: string; k?: number } | null;
    };
    const touch = window.matchMedia("(hover:none)");
    canvas.onclick = (event) => {
      const data = hitAt(event) || {};
      if (touch.matches) {
        this.highlight(typeof data.k === "number" ? data.k : null);
        return;
      }
      if (data.url) window.open(data.url, "_blank", "noopener");
    };
    canvas.onpointermove = (event) => {
      const data = hitAt(event) || {};
      canvas.style.cursor = data.url ? "pointer" : "default";
      if (!touch.matches) this.highlight(typeof data.k === "number" ? data.k : null);
    };
    canvas.onpointerleave = () => {
      if (!touch.matches) this.highlight(null);
    };

    this.host.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        const rect = this.host.getBoundingClientRect();
        this.zoomBy(
          Math.exp(-event.deltaY * 0.0015),
          ((event.clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((event.clientY - rect.top) / rect.height) * 2
        );
      },
      { passive: false }
    );
    this.host.addEventListener("pointerdown", (event) => {
      if ((event.target as HTMLElement).closest(".civ-zoom")) return;
      if (!this.pointers.size) {
        this.dragged = false;
        this.start = [event.clientX, event.clientY];
      }
      this.pointers.set(event.pointerId, [event.clientX, event.clientY]);
    });
    this.host.addEventListener("pointermove", (event) => {
      const old = this.pointers.get(event.pointerId);
      if (!old || !this.start) return;
      const now: [number, number] = [event.clientX, event.clientY];
      if (
        !this.dragged &&
        this.pointers.size === 1 &&
        Math.hypot(now[0] - this.start[0], now[1] - this.start[1]) < 6
      ) {
        return;
      }
      if (!this.dragged) {
        this.dragged = true;
        this.host.setPointerCapture(event.pointerId);
      }
      const other = [...this.pointers].find((entry) => entry[0] !== event.pointerId);
      this.pointers.set(event.pointerId, now);
      const move = other ? 0.5 : 1;
      const perPx = (2 * this.half[0]) / this.zoom / this.host.clientWidth;
      this.ox -= (now[0] - old[0]) * perPx * move;
      this.oy += (now[1] - old[1]) * perPx * move;
      if (other) {
        const dist = (point: [number, number]) =>
          Math.hypot(point[0] - other[1][0], point[1] - other[1][1]);
        if (dist(old) > 0) {
          this.zoomBy(dist(now) / dist(old));
          return;
        }
      }
      this.draw();
    });
    const end = (event: PointerEvent) => this.pointers.delete(event.pointerId);
    this.host.addEventListener("pointerup", end);
    this.host.addEventListener("pointercancel", end);
    this.host.addEventListener(
      "click",
      (event) => {
        if (!this.dragged) return;
        event.preventDefault();
        event.stopPropagation();
        this.dragged = false;
      },
      true
    );
    this.host.addEventListener("dragstart", (event) => event.preventDefault());

    const bar = document.createElement("div");
    bar.className = "civ-zoom";
    (
      [
        ["+", "Zoom in", () => this.zoomBy(1.3)],
        ["−", "Zoom out", () => this.zoomBy(1 / 1.3)],
        [
          "Reset",
          "Reset view",
          () => {
            this.zoom = 1;
            this.ox = 0;
            this.oy = 0;
            this.draw();
          },
        ],
      ] as [string, string, () => void][]
    ).forEach(([text, label, fn]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.setAttribute("aria-label", label);
      button.onclick = fn;
      bar.append(button);
    });
    this.host.append(bar);
  }
}
