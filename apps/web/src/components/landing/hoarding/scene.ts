import {
  AmbientLight,
  BoxGeometry,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  type BufferGeometry,
  type Material,
  MathUtils,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  WebGLRenderer,
} from "three";

/*
 * A small bazaar street under a tri-vision hoarding: the roadside billboard made of
 * three-sided slats that turn to show the next advert. Each hero slide is one advert.
 *
 * Nothing loops. Frames are drawn only during the opening, a slide change or a pointer
 * move, so an idle page costs no GPU time. Colours come from the CSS tokens.
 */

const BOARD = { width: 8.4, height: 6.3, bottom: 2.75, z: -1.35 };
const SLATS = 21;
const THIRD = (Math.PI * 2) / 3;
const SLAT_TURN_S = 0.95;
const SLAT_STAGGER_S = 0.045;
const TURN_S = SLAT_TURN_S + SLAT_STAGGER_S * SLATS;
const RISE_S = 0.75;
const WALK_S = 1.9;

type Token =
  | "--accent"
  | "--border"
  | "--border-strong"
  | "--brand-panel-from"
  | "--card"
  | "--destructive"
  | "--info"
  | "--muted-foreground"
  | "--primary"
  | "--primary-border"
  | "--primary-foreground"
  | "--primary-soft"
  | "--success"
  | "--warning";

export interface HoardingScene {
  show: (index: number) => void;
  dispose: () => void;
}

interface Walker {
  body: Group;
  fromX: number;
  toX: number;
  offset: number;
  delay: number;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** Overshoots slightly, like a shutter being pushed up. */
const easeOutBack = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const progress = (now: number, start: number, duration: number) =>
  MathUtils.clamp((now - start) / duration, 0, 1);

/** Token-coloured materials that can be repainted when the theme changes. */
function createPalette() {
  const materials = new Map<Token, MeshLambertMaterial>();
  const read = (token: Token) =>
    getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return {
    get(token: Token): MeshLambertMaterial {
      let material = materials.get(token);
      if (!material) {
        material = new MeshLambertMaterial({ color: new Color(read(token)) });
        materials.set(token, material);
      }
      return material;
    },
    repaint() {
      for (const [token, material] of materials) material.color.set(read(token));
    },
  };
}

type Palette = ReturnType<typeof createPalette>;

const unitBox = () => new BoxGeometry(1, 1, 1);

function createKit(palette: Palette) {
  const box = unitBox();
  const wheel = new CylinderGeometry(0.17, 0.17, 0.1, 18).rotateX(Math.PI / 2);
  const add = (parent: Object3D, geometry: BufferGeometry, token: Token) => {
    const mesh = new Mesh(geometry, palette.get(token));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  return {
    add,
    wheel,
    box(
      parent: Object3D,
      token: Token,
      size: [number, number, number],
      at: [number, number, number],
    ) {
      const mesh = add(parent, box, token);
      mesh.scale.set(...size);
      mesh.position.set(...at);
      return mesh;
    },
  };
}

type Kit = ReturnType<typeof createKit>;

interface ShopSpec {
  x: number;
  width: number;
  height: number;
  awning: Token;
  sign: Token;
  goods: Token[];
}

const SHOPS: ShopSpec[] = [
  {
    x: -4.45,
    width: 1.95,
    height: 2.1,
    awning: "--success",
    sign: "--warning",
    goods: ["--warning", "--success", "--destructive"],
  },
  {
    x: -2.25,
    width: 2.05,
    height: 2.55,
    awning: "--accent",
    sign: "--primary",
    goods: ["--destructive", "--info", "--accent"],
  },
  {
    x: 0,
    width: 2.05,
    height: 2.2,
    awning: "--primary",
    sign: "--accent",
    goods: ["--accent", "--primary-border", "--warning"],
  },
  {
    x: 2.25,
    width: 2.05,
    height: 2.65,
    awning: "--destructive",
    sign: "--success",
    goods: ["--info", "--warning", "--success"],
  },
  {
    x: 4.45,
    width: 1.95,
    height: 2.05,
    awning: "--info",
    sign: "--destructive",
    goods: ["--primary", "--accent", "--info"],
  },
];

function buildShop(kit: Kit, spec: ShopSpec): Group {
  const shop = new Group();
  shop.position.set(spec.x, 0, 0);
  const { width, height } = spec;
  const depth = 1.5;
  const front = depth / 2;

  kit.box(shop, "--card", [width, height, depth], [0, height / 2, 0]);
  kit.box(shop, "--border-strong", [width + 0.1, 0.1, depth + 0.1], [0, height + 0.05, 0]);
  kit.box(shop, "--brand-panel-from", [width - 0.35, 1.2, 0.06], [0, 0.62, front]);
  kit.box(shop, spec.sign, [width - 0.2, 0.34, 0.1], [0, height - 0.28, front + 0.04]);

  // Striped cloth awning.
  const stripes = 7;
  const stripe = width / stripes;
  for (let i = 0; i < stripes; i += 1) {
    const cloth = kit.box(
      shop,
      i % 2 ? "--primary-foreground" : spec.awning,
      [stripe, 0.05, 0.78],
      [-width / 2 + stripe * (i + 0.5), 1.38, front + 0.32],
    );
    cloth.rotation.x = 0.48;
  }

  // Counter with stacked goods.
  kit.box(shop, "--border-strong", [width - 0.5, 0.42, 0.34], [0, 0.21, front + 0.2]);
  spec.goods.forEach((token, i) => {
    const size = 0.3 + (i % 2) * 0.06;
    kit.box(shop, token, [0.4, size, 0.28], [(i - 1) * 0.47, 0.42 + size / 2, front + 0.2]);
  });
  return shop;
}

function buildAuto(kit: Kit): Group {
  const auto = new Group();
  kit.box(auto, "--success", [1.25, 0.42, 0.72], [0, 0.42, 0]);
  kit.box(auto, "--success", [0.3, 0.34, 0.5], [0.72, 0.38, 0]);
  kit.box(auto, "--brand-panel-from", [0.86, 0.36, 0.62], [-0.08, 0.8, 0]);
  kit.box(auto, "--warning", [1.16, 0.16, 0.78], [-0.04, 1.04, 0]);
  for (const [x, z] of [
    [-0.4, 0.34],
    [-0.4, -0.34],
    [0.66, 0],
  ] as const) {
    kit.add(auto, kit.wheel, "--muted-foreground").position.set(x, 0.17, z);
  }
  return auto;
}

function buildGround(kit: Kit): Group {
  const ground = new Group();
  const [w, d, r] = [12.4, 6, 0.7];
  const shape = new Shape();
  shape.moveTo(-w / 2 + r, -d / 2);
  shape.lineTo(w / 2 - r, -d / 2);
  shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  shape.lineTo(w / 2, d / 2 - r);
  shape.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  shape.lineTo(-w / 2 + r, d / 2);
  shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  shape.lineTo(-w / 2, -d / 2 + r);
  shape.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  const slab = new ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false });
  slab.rotateX(Math.PI / 2);
  kit.add(ground, slab, "--primary-border").position.z = 1;
  kit.box(ground, "--border-strong", [12.4, 0.03, 1.5], [0, 0.015, 2.85]);
  for (let x = -5.4; x <= 5.4; x += 1.2) {
    kit.box(ground, "--primary-foreground", [0.55, 0.02, 0.07], [x, 0.04, 2.85]);
  }
  return ground;
}

/** Two sagging lines of paper flags from the hoarding's posts down to the end shops. */
function buildBunting(kit: Kit): Group {
  const bunting = new Group();
  const flag = new ConeGeometry(0.13, 0.28, 3).rotateX(Math.PI);
  const tokens: Token[] = ["--accent", "--primary", "--warning", "--success", "--destructive"];
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 9; i += 1) {
      const t = i / 9;
      const mesh = kit.add(bunting, flag, tokens[i % tokens.length] ?? "--accent");
      mesh.scale.z = 0.2;
      mesh.position.set(
        side * MathUtils.lerp(4.3, 5.5, t),
        MathUtils.lerp(6.6, 2.2, t) - Math.sin(t * Math.PI) * 0.55,
        MathUtils.lerp(BOARD.z + 0.3, 0.7, t),
      );
    }
  }
  return bunting;
}

function buildBoard(kit: Kit) {
  const board = new Group();
  const { width, height, bottom, z } = BOARD;
  const middle = bottom + height / 2;
  kit.box(board, "--brand-panel-from", [width, height, 0.1], [0, middle, z - 0.4]);
  for (const side of [-1, 1]) {
    kit.box(
      board,
      "--primary",
      [0.2, height + 0.4, 0.62],
      [side * (width / 2 + 0.1), middle, z - 0.1],
    );
    kit.box(board, "--muted-foreground", [0.24, bottom, 0.24], [side * 2.9, bottom / 2, z - 0.1]);
    kit.box(
      board,
      "--primary",
      [width + 0.2, 0.2, 0.62],
      [0, middle + side * (height / 2 + 0.1), z - 0.1],
    );
  }
  // Lamps that light the advert from above.
  for (const x of [-2.8, 0, 2.8]) {
    kit.box(board, "--muted-foreground", [0.06, 0.06, 0.8], [x, bottom + height + 0.14, z + 0.4]);
    kit.box(board, "--warning", [0.5, 0.12, 0.2], [x, bottom + height + 0.1, z + 0.8]);
  }

  const faces = [0, 1, 2].map(() => new MeshLambertMaterial());
  const slatWidth = width / SLATS;
  const slats = Array.from({ length: SLATS }, (_, i) => {
    const geometry = new PlaneGeometry(slatWidth, height);
    geometry.translate(0, 0, slatWidth / (2 * Math.sqrt(3)));
    const uv = geometry.getAttribute("uv");
    for (let v = 0; v < uv.count; v += 1) uv.setX(v, (i + uv.getX(v)) / SLATS);
    const slat = new Group();
    slat.position.set(-width / 2 + slatWidth * (i + 0.5), middle, z);
    faces.forEach((material, face) => {
      const mesh = new Mesh(geometry, material);
      mesh.rotation.y = face * THIRD;
      slat.add(mesh);
    });
    board.add(slat);
    return { slat, from: 0 };
  });
  return { board, faces, slats };
}

function buildPeople(kit: Kit, parent: Object3D): Walker[] {
  const torso = new CapsuleGeometry(0.14, 0.3, 4, 12);
  const head = new SphereGeometry(0.12, 16, 12);
  const clothes: Token[] = [
    "--accent",
    "--info",
    "--destructive",
    "--primary",
    "--success",
    "--warning",
  ];
  return clothes.map((token, i) => {
    const body = new Group();
    kit.add(body, torso, token).position.y = 0.3;
    kit.add(body, head, "--muted-foreground").position.y = 0.7;
    body.position.z = 1.5 + (i % 2) * 0.42;
    parent.add(body);
    return { body, fromX: 0, toX: 0, offset: (i - 2.5) * 0.4, delay: i * 0.09 };
  });
}

/** Which shop the crowd gathers at for each advert. */
const CROWD_SHOP = [1, 3, 0, 4];
const crowdX = (slide: number) => SHOPS[CROWD_SHOP[slide % CROWD_SHOP.length] ?? 0]?.x ?? 0;

/** Throws when WebGL is unavailable or the first photo cannot load. */
export async function createHoarding(
  container: HTMLElement,
  photos: string[],
  initial: number,
  onLost: () => void,
): Promise<HoardingScene> {
  const loader = new TextureLoader();
  const textures = new Map<number, Promise<Texture>>();
  const loadPhoto = (index: number): Promise<Texture> => {
    let texture = textures.get(index);
    if (!texture) {
      texture = loader.loadAsync(photos[index] ?? "").then((loaded) => {
        loaded.colorSpace = SRGBColorSpace;
        loaded.anisotropy = 4;
        return loaded;
      });
      textures.set(index, texture);
    }
    return texture;
  };
  const firstPhoto = await loadPhoto(initial);

  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  // At least 1.5x: thin edges and the photo look soft at 1x, and idle frames are free anyway.
  renderer.setPixelRatio(MathUtils.clamp(window.devicePixelRatio, 1.5, 2));
  renderer.shadowMap.enabled = true;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  container.append(renderer.domElement);

  const palette = createPalette();
  const kit = createKit(palette);
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 1, 80);
  const street = new Group();
  scene.add(street);

  // Balanced so a surface facing the camera shows its true colour (photos included).
  scene.add(new AmbientLight(0xffffff, Math.PI * 0.62));
  const sun = new DirectionalLight(0xffffff, Math.PI * 0.62);
  sun.position.set(-6, 12, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -7, near: 1, far: 40 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const { board, faces, slats } = buildBoard(kit);
  const shops = SHOPS.map((spec) => buildShop(kit, spec));
  const auto = buildAuto(kit);
  auto.position.z = 2.85;
  street.add(buildGround(kit), board, buildBunting(kit), auto, ...shops);
  const people = buildPeople(kit, street);

  const paintFace = (face: number, texture: Texture) => {
    const material = faces[face];
    if (!material) return;
    material.map = texture;
    material.needsUpdate = true;
  };
  for (const face of [0, 1, 2]) paintFace(face, firstPhoto);

  const seconds = () => performance.now() / 1000;
  const opened = seconds();
  let turnStart = -Infinity;
  let turns = 0;
  let requested = initial;
  let autoFrom = -4.9;
  let autoTo = 4.4;
  let walkStart = opened + 0.5;
  for (const walker of people) {
    walker.fromX = walker.offset * 4;
    walker.toX = crowdX(initial) + walker.offset;
  }

  const pointer = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  let frame = 0;
  let onScreen = true;
  let disposed = false;

  const slatAngle = (index: number, from: number, now: number) =>
    MathUtils.lerp(
      from,
      -turns * THIRD,
      easeInOut(progress(now, turnStart + index * SLAT_STAGGER_S, SLAT_TURN_S)),
    );

  const draw = () => {
    frame = 0;
    if (disposed || !onScreen) return;
    const now = seconds();

    slats.forEach(({ slat, from }, i) => {
      slat.rotation.y = slatAngle(i, from, now);
    });
    shops.forEach((shop, i) => {
      shop.scale.y = Math.max(0.001, easeOutBack(progress(now, opened + i * 0.1, RISE_S)));
    });
    for (const { body, fromX, toX, delay } of people) {
      const t = progress(now, walkStart + delay, WALK_S);
      body.position.x = MathUtils.lerp(fromX, toX, easeInOut(t));
      body.position.y = t > 0 && t < 1 ? Math.abs(Math.sin(t * Math.PI * 7)) * 0.09 : 0;
    }
    auto.position.x = MathUtils.lerp(autoFrom, autoTo, easeInOut(progress(now, walkStart, 2.6)));
    auto.rotation.y = autoTo > autoFrom ? 0 : Math.PI;

    tilt.x += (pointer.x - tilt.x) * 0.07;
    tilt.y += (pointer.y - tilt.y) * 0.07;
    street.rotation.set(tilt.y * 0.035, -0.2 + tilt.x * 0.1, 0);
    renderer.render(scene, camera);

    const busyUntil = Math.max(opened + 2, turnStart + TURN_S, walkStart + 2.7);
    const tilting = Math.abs(pointer.x - tilt.x) + Math.abs(pointer.y - tilt.y) > 0.002;
    if (now < busyUntil || tilting) invalidate();
  };
  function invalidate() {
    if (!frame && !disposed) frame = requestAnimationFrame(draw);
  }

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Keep the whole street in view whatever the column's shape.
    const halfFov = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(5.6 / halfFov, 7.75 / (halfFov * camera.aspect));
    camera.position.set(0, 7.4, distance);
    camera.lookAt(0, 4.35, 0);
    camera.updateProjectionMatrix();
    invalidate();
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    if (onScreen) invalidate();
  };
  const onContextLost = (event: Event) => {
    event.preventDefault();
    onLost();
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true;
    if (onScreen) invalidate();
  });
  visibility.observe(container);
  const theme = new MutationObserver(() => {
    palette.repaint();
    invalidate();
  });
  theme.observe(document.documentElement, { attributeFilter: ["class"] });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);
  resize();

  // Fetch the other adverts now, so the first turn never waits on the network.
  photos.forEach((_, index) => void loadPhoto(index).catch(() => undefined));

  return {
    show(index) {
      if (index === requested) return;
      requested = index;
      void loadPhoto(index)
        .then((texture) => {
          if (disposed || requested !== index) return;
          const now = seconds();
          slats.forEach((slat, i) => {
            slat.from = slatAngle(i, slat.from, now);
          });
          turns += 1;
          turnStart = now;
          paintFace(turns % 3, texture);

          for (const walker of people) {
            walker.fromX = walker.body.position.x;
            walker.toX = crowdX(index) + walker.offset;
          }
          autoFrom = auto.position.x;
          autoTo = autoTo > 0 ? -4.4 : 4.4;
          walkStart = now;
          invalidate();
        })
        .catch(() => undefined);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      theme.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        const mesh = object as Mesh<BufferGeometry, Material>;
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      for (const texture of textures.values()) {
        void texture
          .then((loaded) => {
            loaded.dispose();
          })
          .catch(() => undefined);
      }
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
