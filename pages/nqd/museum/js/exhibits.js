/* ============================================================
   معروضات المعرض: البهو، قاعة المنهج، قاعة الرواد، ولوحات الإرشاد.
   كل اللوحات تُرسم عبر typography.js، والصور من images/*.svg.
   ============================================================ */

import * as THREE from "three";
import { HALLS, PALETTE } from "./config.js";
import { makePanel, makePanelMaterial, TYPOGRAPHY_FONTS } from "./typography.js";

const { sans: FONT_SANS, serif: FONT_SERIF } = TYPOGRAPHY_FONTS;

/* ظلّ الملصق المشترك لكل اللوحات */
const stickerShadowMaterial = new THREE.MeshBasicMaterial({
  color: PALETTE.carbon,
  transparent: true,
  opacity: 0.12,
  depthWrite: false,
  toneMapped: false
});

function framedPanel(texture, widthM, heightM, materials, options = {}) {
  const {
    frame = 0.02,
    reveal = 0.12,
    shadow = true
  } = options;

  const group = new THREE.Group();
  const outerW = widthM + (frame + reveal) * 2;
  const outerH = heightM + (frame + reveal) * 2;

  if (shadow) {
    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(outerW + 0.08, outerH + 0.08),
      stickerShadowMaterial
    );
    shadowMesh.position.set(-0.035, -0.035, 0.002);
    group.add(shadowMesh);
  }

  const revealMesh = new THREE.Mesh(
    new THREE.BoxGeometry(outerW, outerH, reveal),
    materials.wallPlain
  );
  revealMesh.position.z = reveal / 2;
  group.add(revealMesh);

  const borderMesh = new THREE.Mesh(
    new THREE.BoxGeometry(widthM + frame * 2, heightM + frame * 2, 0.022),
    materials.trim
  );
  borderMesh.position.z = reveal + 0.011;
  group.add(borderMesh);

  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(widthM, heightM),
    makePanelMaterial(texture)
  );
  plane.position.z = reveal + 0.023;
  group.add(plane);
  group.userData.panel = plane;
  return group;
}

/* لوحة صغيرة بسيطة: خلفية سوداء + نسيج بحدوده */
function simplePanel(texture, widthM, heightM, materials) {
  const group = new THREE.Group();
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(widthM + 0.035, heightM + 0.035, 0.018),
    materials.trim
  );
  backing.position.z = -0.009;
  group.add(backing);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(widthM, heightM),
    makePanelMaterial(texture)
  );
  plane.position.z = 0.001;
  group.add(plane);
  group.userData.panel = plane;
  return group;
}

/* لوحة مسطّحة (PlaneGeometry FrontSide) بإطار أسود رفيع خلفي اختياري */
function flatPanel(texture, widthM, heightM, materials, { border = 0 } = {}) {
  const group = new THREE.Group();
  if (border > 0) {
    const borderMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(widthM + border * 2, heightM + border * 2),
      materials.trim
    );
    borderMesh.position.z = -0.006;
    group.add(borderMesh);
  }
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(widthM, heightM),
    makePanelMaterial(texture)
  );
  plane.position.z = 0.004;
  group.add(plane);
  group.userData.panel = plane;
  return group;
}

/* غلاف كتاب «الأيام» (LAYOUT §4): ورقية + شريط mint علوي 0.10 + عنوان 170px + اسم 60px + سطر 34px */
function makeBookCoverTexture() {
  const widthM = 2.1;
  const heightM = 2.85;
  const W = 1024;
  const H = Math.round((W * heightM) / widthM);
  const scale = W / widthM;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  const barH = 0.10 * scale;
  ctx.fillStyle = PALETTE.mint;
  ctx.fillRect(0, 0, W, barH);

  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  ctx.font = `900 170px ${FONT_SERIF}`;
  ctx.fillStyle = "#000000";
  const titleY = barH + (H - barH) * 0.42;
  ctx.fillText("الأيام", W / 2, titleY);

  ctx.font = `500 60px ${FONT_SANS}`;
  ctx.fillText("طه حسين", W / 2, titleY + 60 * 1.5);

  ctx.font = `400 34px ${FONT_SANS}`;
  ctx.fillStyle = "rgba(0,0,0,0.72)";
  ctx.fillText("سيرةٌ تقرأ عصرها", W / 2, titleY + 60 * 1.5 + 34 * 1.7);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/* لوحة متحفية صغيرة (wall label): 0.42×0.24، ورقية، حدّ أسود، سطران */
function makeWallLabel(title, line, materials) {
  const texture = makePanel({
    text: title,
    sub: line,
    tone: "paper",
    font: "sans",
    widthM: 0.42,
    heightM: 0.24,
    padding: 0.02,
    pixelWidth: 512,
    titlePx: 26,
    subPx: 20,
    borderPx: 2
  });
  return flatPanel(texture, 0.42, 0.24, materials, { border: 0.015 });
}

function addContactShadow(group, materials, x, z, width, depth, opacity = 0.2) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      map: materials.radialTexture,
      color: PALETTE.carbon,
      transparent: true,
      opacity: Math.min(0.2, opacity),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      toneMapped: false
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.006, z);
  mesh.renderOrder = 1;
  group.add(mesh);
  return mesh;
}

function roundedRectShape(width, depth, radius) {
  const x = -width / 2;
  const y = -depth / 2;
  const r = Math.min(radius, width / 2, depth / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + depth - r);
  shape.quadraticCurveTo(x + width, y + depth, x + width - r, y + depth);
  shape.lineTo(x + r, y + depth);
  shape.quadraticCurveTo(x, y + depth, x, y + depth - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  shape.closePath();
  return shape;
}

function roundedBoxGeometry(width, depth, height, radius) {
  const geometry = new THREE.ExtrudeGeometry(
    roundedRectShape(width, depth, radius),
    { depth: height, bevelEnabled: false, curveSegments: 12 }
  );
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function instancedBoxes(group, material, specs, colors = null) {
  if (!specs.length) return null;
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(geometry, material, specs.length);
  const dummy = new THREE.Object3D();
  specs.forEach((spec, index) => {
    dummy.position.set(spec.x, spec.y, spec.z);
    dummy.rotation.set(0, spec.ry || 0, 0);
    dummy.scale.set(spec.w, spec.h, spec.d);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (colors) mesh.setColorAt(index, colors[index]);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (colors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function hangingWire(materials, x, yTop, yBottom, z) {
  const height = Math.max(0.1, yTop - yBottom);
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, height, 6),
    materials.trim
  );
  wire.position.set(x, yBottom + height / 2, z);
  return wire;
}

/* ------------------------------------------------------------
   البهو
   ------------------------------------------------------------ */
export function buildAtrium(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "atrium-exhibits";
  scene.add(group);

  const interactables = [];
  const animated = [];

  const hero = new THREE.Group();
  hero.name = "hall-atrium-hero";
  group.add(hero);

  /* المنصة المركزية: أسطوانة r=2.6 h=0.55 عند (0,0.275,24.6) */
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 0.55, 72),
    materials.wallPlain
  );
  plinth.position.set(0, 0.275, 24.6);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const plinthRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.03, 8, 96),
    materials.trim
  );
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.set(0, 0.55, 24.6);
  group.add(plinthRing);

  /* المكعب الزجاجي 1.5 م فوق المنصة عند y=1.32 */
  const cubePivot = new THREE.Group();
  cubePivot.position.set(0, 1.32, 24.6);
  cubePivot.rotation.y = 0.52;
  group.add(cubePivot);

  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.5, 1.5),
    materials.glass
  );
  cube.castShadow = true;
  cubePivot.add(cube);

  const edgeSize = 0.014;
  const half = 0.75;
  for (const axis of ["x", "y", "z"]) {
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        const geometry =
          axis === "x"
            ? new THREE.BoxGeometry(1.5 + edgeSize, edgeSize, edgeSize)
            : axis === "y"
              ? new THREE.BoxGeometry(edgeSize, 1.5 + edgeSize, edgeSize)
              : new THREE.BoxGeometry(edgeSize, edgeSize, 1.5 + edgeSize);
        const bar = new THREE.Mesh(geometry, materials.trim);
        if (axis === "x") bar.position.set(0, a * half, b * half);
        if (axis === "y") bar.position.set(a * half, 0, b * half);
        if (axis === "z") bar.position.set(a * half, b * half, 0);
        cubePivot.add(bar);
      }
    }
  }

  const textTexture = makePanel({
    text: "النص",
    sub: "ابنُ زمانِه",
    tone: "paper",
    font: "serif",
    widthM: 0.95,
    heightM: 1.12,
    padding: 0.09,
    borderPx: 4
  });
  for (const direction of [0, Math.PI]) {
    const textPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.12),
      makePanelMaterial(textTexture)
    );
    textPlane.rotation.y = direction;
    textPlane.position.set(
      0,
      0.02,
      direction === 0 ? 0.006 : -0.006
    );
    cubePivot.add(textPlane);
  }

  const innerLight = new THREE.PointLight(0xffffff, 2.4, 3, 2);
  innerLight.position.set(0, 0.06, 0);
  cubePivot.add(innerLight);

  /* حلقة النحاس: r=2.6 عند y=1.35، ميل 14°، دوران عكسي */
  const ringTilt = new THREE.Group();
  ringTilt.position.set(0, 1.35, 24.6);
  ringTilt.rotation.x = Math.PI / 2 + THREE.MathUtils.degToRad(14);
  group.add(ringTilt);

  const ringSpin = new THREE.Group();
  ringTilt.add(ringSpin);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.03, 10, 160),
    materials.brass
  );
  ring.castShadow = true;
  ringSpin.add(ring);

  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * Math.PI * 2;
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 12),
      materials.brass
    );
    bead.position.set(Math.cos(angle) * 2.6, Math.sin(angle) * 2.6, 0);
    ringSpin.add(bead);
  }

  animated.push((dt) => {
    cubePivot.rotation.y += dt * 0.16;
    ringSpin.rotation.y -= dt * 0.24;
  });

  /* القصاصات الثلاث: 1.5×1.95، صف عند z=27.0، ميل ±3° */
  const factors = content?.hero?.factors || [];
  const colors = [PALETTE.blue, PALETTE.mint, PALETTE.sun];
  const scrapPlacements = [
    { x: -3.3, z: 27.0, y: 2.75, roll: -3 },
    { x: 0, z: 27.0, y: 2.75, roll: 3 },
    { x: 3.3, z: 27.0, y: 2.75, roll: -3 }
  ];

  factors.slice(0, 3).forEach((factor, index) => {
    const placement = scrapPlacements[index];
    const texture = makePanel({
      num: factor.num,
      text: factor.label,
      sub: factor.sub,
      color: colors[index],
      tone: "accent",
      font: "serif",
      widthM: 1.5,
      heightM: 1.95,
      padding: 0.1,
      pixelWidth: 1024,
      titlePx: 96,
      numPx: 96,
      subPx: 34,
      borderPx: 3
    });

    const holder = new THREE.Group();
    holder.position.set(placement.x, placement.y, placement.z);
    holder.rotation.y = Math.PI;
    hero.add(holder);

    const tilt = new THREE.Group();
    tilt.rotation.z = THREE.MathUtils.degToRad(placement.roll);
    holder.add(tilt);

    const panel = framedPanel(texture, 1.5, 1.95, materials, {
      frame: 0.02,
      reveal: 0.1
    });
    tilt.add(panel);

    const wireX = placement.x;
    group.add(hangingWire(materials, wireX, 11, placement.y + 0.98, placement.z - 0.42));
    group.add(hangingWire(materials, wireX, 11, placement.y + 0.98, placement.z + 0.42));

    const concept = content?.concepts?.[index];
    interactables.push({
      object: panel.userData.panel,
      data: {
        title: `${factor.label} — ${factor.sub}`,
        body:
          concept?.definition ||
          content?.hero?.line ||
          "عامل من عوامل المنهج التاريخي عند هيبوليت تين."
      }
    });
  });

  /* شعار المدخل: 7.2×3.0 عند (0,4.2,29.75) */
  const title = String(content?.title || "النقد الحديث").split("|")[0].trim();
  const subtitle = (content?.hero?.big || ["المنهج", "التاريخي"]).join(" ");
  const logoTexture = makePanel({
    text: title,
    sub: subtitle,
    tone: "paper",
    font: "serif",
    widthM: 7.2,
    heightM: 3.0,
    padding: 0.16,
    borderPx: 4
  });
  const logo = framedPanel(logoTexture, 7.2, 3.0, materials, {
    frame: 0.02,
    reveal: 0.12
  });
  logo.position.set(0, 4.2, 29.75);
  logo.rotation.y = Math.PI;
  hero.add(logo);

  const atriumLabel = makeWallLabel("النقد الحديث", "المنهج التاريخي", materials);
  atriumLabel.position.set(-3.9, 1.7, 29.75);
  group.add(atriumLabel);

  /* الحلقة الأرضية: r=3.6 و r=3.72، سماكة 3 سم */
  const lineMaterial = (color) =>
    new THREE.MeshBasicMaterial({
      color,
      toneMapped: false,
      side: THREE.DoubleSide
    });
  const blackLine = new THREE.Mesh(
    new THREE.RingGeometry(3.6, 3.63, 96),
    lineMaterial(PALETTE.carbon)
  );
  blackLine.rotation.x = -Math.PI / 2;
  blackLine.position.set(0, 0.007, 24.6);
  group.add(blackLine);

  const blueLine = new THREE.Mesh(
    new THREE.RingGeometry(3.72, 3.75, 96),
    lineMaterial(PALETTE.blue)
  );
  blueLine.rotation.x = -Math.PI / 2;
  blueLine.position.set(0, 0.008, 24.6);
  group.add(blueLine);

  interactables.push({
    object: cube,
    data: {
      title: "النص",
      body:
        content?.hero?.line ||
        "النصُّ ابنُ بيئتِه وعرقِه ولحظتِه التاريخية."
    }
  });

  return {
    group,
    interactables,
    update(dt) {
      for (const step of animated) step(dt);
    },
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   صور الرواد (SVG) — تُحمّل قبل أول إطار
   ------------------------------------------------------------ */
export async function loadPortraitTextures(content, renderer) {
  const anisotropy = renderer.capabilities.getMaxAnisotropy() || 1;
  const textures = {};

  await Promise.all(
    (content?.pioneers || []).map(async (pioneer) => {
      try {
        const response = await fetch(pioneer.img);
        if (!response.ok) throw new Error("portrait fetch failed");
        const svg = await response.text();
        const blob = new Blob([svg], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);
        const image = new Image();
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = reject;
          image.src = url;
        });
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 1280;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = anisotropy;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.needsUpdate = true;
        textures[pioneer.id] = texture;
      } catch {
        textures[pioneer.id] = null;
      }
    })
  );
  return textures;
}

/* ------------------------------------------------------------
   قاعة المنهج
   ------------------------------------------------------------ */
export function buildMethod(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "method-exhibits";
  scene.add(group);

  const animated = [];
  const interactables = [];
  const station = (content?.stations || []).find((item) => item.id === "method");
  const factors = content?.hero?.factors || [];
  const colors = [PALETTE.blue, PALETTE.mint, PALETTE.sun];
  const hero = new THREE.Group();
  hero.name = "hall-method-hero";
  group.add(hero);
  // LAYOUT §1 + M3E §12: صف واحد عند z=10.4، جسم 3.2 ارتفاعًا
  const positions = [
    [-3.4, 10.4],
    [0, 10.4],
    [3.4, 10.4]
  ];
  const height = 3.2;
  const depth = 1.1;
  const width = 1.35;
  const frontZ = 10.4 + depth / 2; // 10.95
  const frontFrames = [];

  positions.forEach(([x, z], index) => {
    const color = colors[index];
    const geometry = roundedBoxGeometry(width, depth, height, 0.14);
    const body = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color,
      roughness: 0.68,
      metalness: 0.03
    }));
    body.position.set(x, height / 2, z);
    body.castShadow = true;
    body.receiveShadow = true;
    hero.add(body);

    // إطار أسود رفيع 3 سم حول الحافة الأمامية
    frontFrames.push(
      { x, y: height - 0.015, z: frontZ, w: width, h: 0.03, d: 0.032 },
      { x, y: 0.015, z: frontZ, w: width, h: 0.03, d: 0.032 },
      { x: x - (width / 2 - 0.015), y: height / 2, z: frontZ, w: 0.03, h: height, d: 0.032 },
      { x: x + (width / 2 - 0.015), y: height / 2, z: frontZ, w: 0.03, h: height, d: 0.032 }
    );

    const factor = factors[index] || { num: "", label: "", sub: "" };
    const texture = makePanel({
      num: factor.num,
      text: factor.label,
      sub: factor.sub,
      color,
      tone: "paper",
      font: "serif",
      widthM: 1.2,
      heightM: 2.2,
      padding: 0.1,
      pixelWidth: 1024,
      numPx: 96,
      titlePx: 140,
      subPx: 48,
      borderPx: 4
    });
    const panel = flatPanel(texture, 1.2, 2.2, materials);
    panel.position.set(x, 1.72, 10.98);
    hero.add(panel);
    interactables.push({
      object: panel.userData.panel,
      data: {
        title: factor.label,
        body: `${factor.sub}\n${content?.hero?.line || ""}`.trim()
      }
    });

    addContactShadow(group, materials, x, z, 1.8, 1.5, 0.2);
  });

  instancedBoxes(group, materials.trim, frontFrames);

  // لوحات متحفية صغيرة بجوار كل مسلّة
  factors.slice(0, 3).forEach((factor, index) => {
    const mx = positions[index][0];
    const wl = makeWallLabel(factor.label, factor.sub, materials);
    wl.position.set(mx, 0.6, 10.4 + depth / 2 + 0.22);
    group.add(wl);
  });

  /* كرة نحاسية معلّقة خلف القاعة عند (0, 2.2, 6.4) */
  const sphereGroup = new THREE.Group();
  sphereGroup.position.set(0, 2.2, 6.4);
  group.add(sphereGroup);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 32, 24),
    materials.brass
  );
  sphereGroup.add(sphere);

  const sphereRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.012, 8, 48),
    materials.trim
  );
  sphereRing.rotation.x = Math.PI / 2.3;
  sphereGroup.add(sphereRing);

  group.add(hangingWire(materials, 0, 8, 2.45, 6.4));
  animated.push((dt) => {
    sphereGroup.rotation.y += dt * 0.28;
  });

  /* جدار يمين: لوحة التعريف 2.6×1.7 عند x=+5.83 */
  const firstParagraph = station?.details?.find((item) => item.type === "p");
  const quote = station?.details?.find((item) => item.type === "quote");
  const definitionTexture = makePanel({
    kicker: "التعريف",
    text: firstParagraph?.text || "",
    sub: quote?.text || "",
    color: PALETTE.blue,
    tone: "paper",
    font: "sans",
    widthM: 2.6,
    heightM: 1.7,
    padding: 0.14,
    borderPx: 4
  });
  const definition = flatPanel(definitionTexture, 2.6, 1.7, materials, {
    border: 0.02
  });
  definition.position.set(5.83, 1.95, 11.6);
  definition.rotation.y = -Math.PI / 2;
  group.add(definition);
  interactables.push({
    object: definition.userData.panel,
    data: {
      title: "التعريف",
      body: [firstParagraph?.text, quote?.text].filter(Boolean).join("\n")
    }
  });

  /* جدار يسار: ثلاثة مبادئ — 1.9×0.62 عند x=-5.83 */
  const principles = (station?.details || [])
    .filter((item) => item.type === "article")
    .slice(0, 3);
  const principleY = [1.55, 2.25, 2.95];

  principles.forEach((principle, index) => {
    const texture = makePanel({
      num: `0${index + 1}`,
      text: principle.paragraphs?.[0] || "",
      color: colors[index],
      tone: "accent",
      font: "sans",
      widthM: 1.9,
      heightM: 0.62,
      padding: 0.06,
      pixelWidth: 1024,
      numPx: 40,
      titlePx: 40,
      borderPx: 3
    });
    const card = flatPanel(texture, 1.9, 0.62, materials);
    card.position.set(-5.83, principleY[index], 8.6);
    card.rotation.y = Math.PI / 2;
    group.add(card);
    interactables.push({
      object: card.userData.panel,
      data: {
        title: `المبدأ 0${index + 1}`,
        body: principle.paragraphs?.[0] || ""
      }
    });
  });

  /* مقعدان: 2.2×0.42×0.55 عند (±3.0, 0.21, 15.3) */
  function buildBench(x) {
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.42, 0.55),
      materials.wallPlain
    );
    bench.position.set(x, 0.21, 15.3);
    bench.castShadow = true;
    bench.receiveShadow = true;
    group.add(bench);

    for (const y of [0.02, 0.42]) {
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.02, 0.55),
        materials.trim
      );
      rim.position.set(x, y, 15.3);
      group.add(rim);
    }
    addContactShadow(group, materials, x, 15.3, 2.5, 0.9, 0.2);
  }

  buildBench(-3.0);
  buildBench(3.0);

  return {
    group,
    interactables,
    update(dt) {
      for (const step of animated) step(dt);
    },
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   قاعة الرواد
   ------------------------------------------------------------ */
export function buildPioneers(scene, materials, content, portraitTextures = {}) {
  const group = new THREE.Group();
  group.name = "pioneers-exhibits";
  scene.add(group);

  const interactables = [];
  const pioneers = content?.pioneers || [];
  const hero = new THREE.Group();
  hero.name = "hall-pioneers-hero";
  group.add(hero);

  /* جدار معرض حر: 10.0×4.6×0.28 عند (0, 2.3, -8.6) */
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 4.6, 0.28),
    materials.wallPlain
  );
  wall.position.set(0, 2.3, -8.6);
  wall.castShadow = true;
  wall.receiveShadow = true;
  hero.add(wall);

  // حدّ أسود على الحواف
  const edgeBars = [
    { x: 0, y: 4.6, w: 10.0, h: 0.05 },
    { x: 0, y: 0.0, w: 10.0, h: 0.05 },
    { x: -5.0, y: 2.3, w: 0.05, h: 4.6 },
    { x: 5.0, y: 2.3, w: 0.05, h: 4.6 }
  ];
  for (const bar of edgeBars) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(bar.w, bar.h, 0.03),
      materials.trim
    );
    mesh.position.set(bar.x, bar.y, -8.44);
    hero.add(mesh);
  }

  // شريط ember أفقي رفيع (0.04) عند y=3.95 بعرض 9.4
  const emberStrip = new THREE.Mesh(
    new THREE.BoxGeometry(9.4, 0.04, 0.03),
    new THREE.MeshBasicMaterial({ color: PALETTE.ember, toneMapped: false })
  );
  emberStrip.position.set(0, 3.95, -8.44);
  hero.add(emberStrip);

  /* الصور الثلاث على وجه الجدار الأمامي (z=-8.45): 2.2×2.7، إطار أسود 0.05 */
  const rowX = [-3.6, 0, 3.6];
  const portraitY = 2.35;
  const wallZ = -8.45;

  pioneers.slice(0, 3).forEach((pioneer, index) => {
    if (!pioneer) return;
    const x = rowX[index];

    const texture = portraitTextures[pioneer.id];
    let portrait;
    if (texture) {
      portrait = framedPanel(texture, 2.2, 2.7, materials, {
        frame: 0.05,
        reveal: 0.04
      });
    } else {
      const fallback = makePanel({
        text: pioneer.mono || pioneer.name,
        sub: pioneer.name,
        tone: "paper",
        font: "serif",
        widthM: 2.2,
        heightM: 2.7,
        padding: 0.1,
        borderPx: 4
      });
      portrait = framedPanel(fallback, 2.2, 2.7, materials, {
        frame: 0.05,
        reveal: 0.04
      });
    }
    portrait.position.set(x, portraitY, wallZ);
    hero.add(portrait);
    interactables.push({
      object: portrait.userData.panel,
      data: {
        title: pioneer.name,
        body: `${pioneer.dates}\n${pioneer.role} · ${pioneer.country}\n${pioneer.line}`
      }
    });

    // لوحة الاسم: 1.9×0.5 تحت كل صورة عند y=0.72، خط 46px
    const labelTexture = makePanel({
      text: pioneer.name,
      sub: pioneer.dates,
      tone: "paper",
      font: "serif",
      widthM: 1.9,
      heightM: 0.5,
      padding: 0.05,
      pixelWidth: 1024,
      titlePx: 46,
      subPx: 34,
      borderPx: 3
    });
    const label = flatPanel(labelTexture, 1.9, 0.5, materials, {
      border: 0.02
    });
    label.position.set(x, 0.72, wallZ + 0.02);
    hero.add(label);
    interactables.push({
      object: label.userData.panel,
      data: {
        title: pioneer.name,
        body: `${pioneer.dates}\n${pioneer.line}`
      }
    });
  });

  /* مقعد مقعّر: قطر 2.6 ارتفاع 0.42 عند (0, 0.21, -4.6) */
  const benchPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.3, 0.0),
    new THREE.Vector2(1.3, 0.42),
    new THREE.Vector2(0.5, 0.38),
    new THREE.Vector2(0.0, 0.36)
  ];
  const bench = new THREE.Mesh(
    new THREE.LatheGeometry(benchPts, 64),
    materials.wallPlain
  );
  bench.position.set(0, 0, -4.6);
  bench.castShadow = true;
  bench.receiveShadow = true;
  group.add(bench);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.02, 8, 80),
    materials.trim
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0.42, -4.6);
  group.add(rim);

  // وسادة علوية بلون ember فاتح (0.18 شفافية)
  const emberLight = new THREE.Color(PALETTE.ember).lerp(
    new THREE.Color(PALETTE.paper),
    0.62
  );
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 0.05, 64),
    new THREE.MeshStandardMaterial({
      color: emberLight,
      transparent: true,
      opacity: 0.18,
      roughness: 0.7,
      metalness: 0
    })
  );
  cushion.position.set(0, 0.375, -4.6);
  group.add(cushion);

  addContactShadow(group, materials, 0, -4.6, 3.2, 3.2, 0.2);

  const pioneerLabel = makeWallLabel("الرواد", "تين · ضيف · طه حسين", materials);
  pioneerLabel.position.set(-3.9, 1.1, -8.4);
  group.add(pioneerLabel);

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      for (const texture of Object.values(portraitTextures)) {
        texture?.dispose?.();
      }
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}


/* ------------------------------------------------------------
   قاعة المفاهيم — «جدار المصطلحات» (LAYOUT §3)
   ثماني بطاقات قابلة للقلب على جدار النهاية + لوحة بيان + مقعد.
   ------------------------------------------------------------ */
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export function buildConcepts(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "concepts-exhibits";
  scene.add(group);

  const interactables = [];
  const flips = [];
  const concepts = content?.concepts || [];
  const accents = [PALETTE.lavender, PALETTE.sun, PALETTE.mint, PALETTE.blue];
  const cardW = 1.7;
  const cardH = 1.45;
  const wallZ = -25.65;
  const hero = new THREE.Group();
  hero.name = "hall-concepts-hero";
  group.add(hero);

  for (let i = 0; i < 8; i += 1) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    // 01–04 (صف علوي) و05–08 (صف سفلي) من اليمين إلى اليسار — فجوة 0.45/0.38
    const x = 3.225 - col * 2.15;
    const y = row === 0 ? 3.35 : 1.62;
    const concept = concepts[i] || { num: "", title: "", sub: "", definition: "" };

    const pivot = new THREE.Group();
    pivot.position.set(x, y, wallZ);
    hero.add(pivot);

    const frontTexture = makePanel({
      num: concept.num,
      text: concept.title,
      sub: concept.sub,
      color: accents[i % accents.length],
      tone: "accent",
      font: "serif",
      widthM: cardW,
      heightM: cardH,
      padding: 0.08,
      pixelWidth: 1024,
      titlePx: 64,
      numPx: 64,
      subPx: 36,
      borderPx: 15
    });
    const backTexture = makePanel({
      text: concept.definition,
      tone: "paper",
      font: "sans",
      widthM: cardW,
      heightM: cardH,
      padding: 0.08,
      pixelWidth: 1024,
      borderPx: 15
    });

    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(cardW, cardH),
      makePanelMaterial(frontTexture)
    );
    front.position.z = 0.008;
    pivot.add(front);

    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(cardW, cardH),
      makePanelMaterial(backTexture)
    );
    back.rotation.y = Math.PI;
    back.position.z = -0.008;
    pivot.add(back);

    interactables.push(
      { object: front, data: { action: "flip", concept: i } },
      { object: back, data: { action: "flip", concept: i } }
    );
    flips.push({ pivot, tween: null });
  }

  /* لوحة البيان: 4.6×1.1 عند y=4.55 فوق البطاقات */
  const statementTexture = makePanel({
    kicker: "المفاهيم",
    text: "ثمانية مصطلحات تفتح النص على سياقه",
    sub: "اقلب كل بطاقة لقراءة التعريف الكامل",
    color: PALETTE.violet,
    tone: "paper",
    font: "serif",
    widthM: 4.6,
    heightM: 1.1,
    padding: 0.1,
    pixelWidth: 2048,
    titlePx: 72,
    subPx: 30,
    borderPx: 5
  });
  const statement = flatPanel(statementTexture, 4.6, 1.1, materials, {
    border: 0.02
  });
  statement.position.set(0, 4.55, wallZ);
  hero.add(statement);
  const conceptsLabel = makeWallLabel("المفاهيم", "ثمانية مصطلحات", materials);
  conceptsLabel.position.set(-4.4, 2.4, wallZ + 0.03);
  group.add(conceptsLabel);
  interactables.push({
    object: statement.userData.panel,
    data: {
      title: "ثمانية مصطلحات",
      body: "اقلب كل بطاقة لقراءة التعريف الكامل لكل مصطلح."
    }
  });

  // شريط lavender علوي فوق لوحة البيان
  const colorBar = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.1, 0.03),
    new THREE.MeshBasicMaterial({ color: PALETTE.lavender, toneMapped: false })
  );
  colorBar.position.set(0, 4.55 + 0.55 + 0.05, wallZ);
  hero.add(colorBar);

  /* مقعد دائري: قطر 3.0 ارتفاع 0.42 عند (0, 0.21, -19.0) */
  const bench = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 0.42, 72),
    materials.wallPlain
  );
  bench.position.set(0, 0.21, -19.0);
  bench.castShadow = true;
  bench.receiveShadow = true;
  group.add(bench);

  const benchRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.02, 8, 80),
    materials.trim
  );
  benchRim.rotation.x = Math.PI / 2;
  benchRim.position.set(0, 0.42, -19.0);
  group.add(benchRim);
  addContactShadow(group, materials, 0, -19.0, 3.6, 3.6, 0.2);

  /* أرضية: حلقتان رفيعتان lavender + black نصف قطر 2.1/2.2 */
  const ringMaterial = (color) =>
    new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide });
  const lavenderRing = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.13, 96),
    ringMaterial(PALETTE.lavender)
  );
  lavenderRing.rotation.x = -Math.PI / 2;
  lavenderRing.position.set(0, 0.007, -19.0);
  group.add(lavenderRing);

  const blackRing = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.23, 96),
    ringMaterial(PALETTE.carbon)
  );
  blackRing.rotation.x = -Math.PI / 2;
  blackRing.position.set(0, 0.008, -19.0);
  group.add(blackRing);

  /* الجداران الجانبيان: لوحة صغيرة 1.1×0.5 توجيه بصري */
  const sidePanels = [
    { x: -5.84, text: "05", ry: Math.PI / 2 },
    { x: 5.84, text: "06", ry: -Math.PI / 2 }
  ];
  for (const sp of sidePanels) {
    const tex = makePanel({
      text: sp.text,
      tone: "paper",
      font: "serif",
      widthM: 1.1,
      heightM: 0.5,
      padding: 0.05,
      pixelWidth: 512,
      titlePx: 80,
      borderPx: 4
    });
    const panel = flatPanel(tex, 1.1, 0.5, materials, { border: 0.02 });
    panel.position.set(sp.x, 2.2, -21);
    panel.rotation.y = sp.ry;
    group.add(panel);
  }

  function flip(index) {
    const panel = flips[index];
    if (!panel) return;
    const from = panel.pivot.rotation.y;
    const to = from + Math.PI;
    panel.tween = { from, to, t: 0, duration: 0.5 };
  }

  function resetFlips() {
    for (const panel of flips) {
      const from = panel.pivot.rotation.y;
      panel.tween = { from, to: 0, t: 0, duration: 0.5 };
    }
  }

  return {
    group,
    interactables,
    flip,
    resetFlips,
    update(dt) {
      for (const panel of flips) {
        if (!panel.tween) continue;
        panel.tween.t = Math.min(1, panel.tween.t + dt / panel.tween.duration);
        const k = easeInOutCubic(panel.tween.t);
        panel.pivot.rotation.y =
          panel.tween.from + (panel.tween.to - panel.tween.from) * k;
        if (panel.tween.t >= 1) {
          panel.pivot.rotation.y = panel.tween.to;
          panel.tween = null;
        }
      }
    },
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}


/* ------------------------------------------------------------
   قاعة التطبيق — «منصات مفتوحة» (M3B)
   غلاف «الأيام» + ثلاث منصات رمزية + خط زمني + لوحة «عدسة المنهج».
   ------------------------------------------------------------ */
const TIMELINE_YEARS = ["1889", "1902", "1914", "1917", "1926", "1929", "1950"];

function parseApplicationTimeline(details) {
  const stations = [];
  let current = null;
  for (const item of details || []) {
    if (item.type === "h4") {
      current = { title: item.text, paragraph: "", effect: "", tags: [] };
      stations.push(current);
      continue;
    }
    if (!current) continue;
    if (item.type === "p") {
      if (!current.paragraph) current.paragraph = item.text;
      else if (!current.effect && item.text.startsWith("أثر المنهج")) current.effect = item.text;
    } else if (item.type === "list" && !current.tags.length) {
      current.tags = item.items || [];
    }
  }
  return stations.slice(0, 7).map((station, index) => ({
    ...station,
    year: TIMELINE_YEARS[index] || ""
  }));
}

function shortLine(text, max = 82) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/* يستخرج ثلاثة أسطر «عدسة المنهج» (البيئة/الزمان/العرق) */
function extractLensLines(details) {
  const lines = [];
  let on = false;
  for (const item of details || []) {
    if (!on && item.type === "p" && item.text === "عدسة المنهج") {
      on = true;
      continue;
    }
    if (!on) continue;
    if (item.type === "p") lines.push(item.text);
    if (lines.length === 3) break;
  }
  return lines;
}

export function buildApplication(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "application-exhibits";
  scene.add(group);

  const interactables = [];
  const station = (content?.stations || []).find(
    (item) => item.id === "application"
  );
  const triad = content?.verse?.triad || [];
  const hero = new THREE.Group();
  hero.name = "hall-application-hero";
  group.add(hero);

  /* غلاف «الأيام»: 2.1×2.85 عند (0, 2.55, -33.5) */
  const bookTexture = makeBookCoverTexture();
  const book = flatPanel(bookTexture, 2.1, 2.85, materials);
  book.position.set(0, 2.55, -33.5);
  hero.add(book);
  const bookLabel = makeWallLabel("«الأيام»", "طه حسين", materials);
  bookLabel.position.set(-1.5, 2.55, -33.45);
  group.add(bookLabel);
  interactables.push({
    object: book.userData.panel,
    data: {
      title: "«الأيام»",
      body:
        "سيرة طه حسين الذاتية، تُقرأ هنا بوصفها وثيقةً عن تحوّل الوعي العربي في مطلع القرن العشرين."
    }
  });

  // لوحة «1889 — 1973» عند (+3.0, 3.35, -33.5)
  const dateTexture = makePanel({
    text: "1889 — 1973",
    dir: "ltr",
    align: "center",
    tone: "paper",
    font: "sans",
    widthM: 1.4,
    heightM: 0.45,
    padding: 0.05,
    pixelWidth: 512,
    titlePx: 48,
    borderPx: 3
  });
  const datePanel = flatPanel(dateTexture, 1.4, 0.45, materials, {
    border: 0.02
  });
  datePanel.position.set(3.0, 3.35, -33.5);
  hero.add(datePanel);

  /* خط الزمن على جدار النهاية: سبع لوحات عند y=1.15، خط نحاسي y=1.5 */
  const timeline = parseApplicationTimeline(station?.details);
  const lineStart = new THREE.Vector3(-3.3, 1.5, -33.5);
  const lineEnd = new THREE.Vector3(3.3, 1.5, -33.5);
  const line = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.LineCurve3(lineStart, lineEnd),
      1,
      0.015,
      6,
      false
    ),
    materials.brass
  );
  hero.add(line);

  timeline.forEach((item, index) => {
    const tx = -3.3 + index * 1.1;
    const labelTexture = makePanel({
      text: item.year,
      sub: item.title,
      tone: "paper",
      font: "sans",
      widthM: 1.05,
      heightM: 0.55,
      padding: 0.04,
      pixelWidth: 512,
      titlePx: 40,
      subPx: 30,
      borderPx: 3
    });
    const label = flatPanel(labelTexture, 1.05, 0.55, materials, {
      border: 0.02
    });
    label.position.set(tx, 1.15, -33.5);
    hero.add(label);
    interactables.push({
      object: label.userData.panel,
      data: {
        title: `${item.year} · ${item.title}`,
        body: [item.paragraph, item.effect, item.tags.join(" · ")]
          .filter(Boolean)
          .join("\n")
      }
    });
  });

  /* منصتان (لا ثلاث) على الجانبين عند x=±4.5، z=-30.8 */
  const baseMaterial = new THREE.MeshStandardMaterial({
    color: PALETTE.wall,
    roughness: 0.95,
    metalness: 0
  });
  const z = -30.8;
  const platformPositions = [
    { x: -4.5, triadIndex: 1, kind: "env" },
    { x: 4.5, triadIndex: 0, kind: "race" }
  ];

  platformPositions.forEach((spec) => {
    // قاعدة 1.2×1.05×1.2
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 1.05, 1.2),
      baseMaterial
    );
    base.position.set(spec.x, 0.525, z);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // حدّ أسود علوي 0.02
    const topFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.02, 1.2),
      materials.trim
    );
    topFrame.position.set(spec.x, 1.05, z);
    group.add(topFrame);

    const topY = 1.05;
    if (spec.kind === "env") {
      const colors = [PALETTE.mint, PALETTE.blue, PALETTE.sun];
      for (let t = 0; t < 3; t += 1) {
        const layer = new THREE.Mesh(
          new THREE.BoxGeometry(0.75 - t * 0.12, 0.12, 0.5),
          new THREE.MeshStandardMaterial({
            color: colors[t],
            roughness: 0.7,
            metalness: 0.02
          })
        );
        layer.position.set(spec.x, topY + 0.08 + t * 0.16, z);
        group.add(layer);
      }
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(0.77, 0.05, 0.12),
        new THREE.MeshStandardMaterial({
          color: PALETTE.blue,
          roughness: 0.2,
          metalness: 0.1
        })
      );
      water.position.set(spec.x, topY + 0.02, z + 0.18);
      group.add(water);
    } else {
      const scroll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.7, 28),
        materials.wallPlain
      );
      scroll.rotation.z = Math.PI / 2;
      scroll.position.set(spec.x, topY + 0.24, z);
      group.add(scroll);
      const belt = new THREE.Mesh(
        new THREE.TorusGeometry(0.19, 0.02, 8, 36),
        materials.trim
      );
      belt.rotation.y = Math.PI / 2;
      belt.position.set(spec.x + 0.18, topY + 0.24, z);
      group.add(belt);
      const letterTexture = makePanel({
        text: "ع",
        tone: "paper",
        font: "serif",
        widthM: 0.28,
        heightM: 0.28,
        padding: 0.02,
        pixelWidth: 256,
        borderPx: 2
      });
      const letter = new THREE.Mesh(
        new THREE.PlaneGeometry(0.28, 0.28),
        makePanelMaterial(letterTexture)
      );
      letter.position.set(spec.x, topY + 0.24, z + 0.21);
      group.add(letter);
    }

    // لوحة تعريف 1.0×0.42 على وجه القاعدة
    const triadItem = triad[spec.triadIndex] || { label: "", text: "" };
    const labelTexture = makePanel({
      text: triadItem.label,
      sub: shortLine(triadItem.text, 56),
      tone: "paper",
      font: "sans",
      widthM: 1.0,
      heightM: 0.42,
      padding: 0.04,
      pixelWidth: 512,
      titlePx: 40,
      subPx: 26,
      borderPx: 3
    });
    const label = flatPanel(labelTexture, 1.0, 0.42, materials, {
      border: 0.02
    });
    label.position.set(spec.x, 0.72, z + 0.61);
    group.add(label);
    interactables.push({
      object: label.userData.panel,
      data: { title: triadItem.label, body: triadItem.text }
    });

    addContactShadow(group, materials, spec.x, z, 1.7, 1.7, 0.2);
  });

  /* لوحة يسار: «عدسة المنهج» 2.4×1.4 عند x=-5.84، z=-28.6 */
  const lensLines = extractLensLines(station?.details);
  const lensTexture = makePanel({
    kicker: "عدسة المنهج",
    text: "ما الذي نراه؟",
    sub: lensLines.join("\n"),
    color: PALETTE.mint,
    tone: "paper",
    font: "sans",
    widthM: 2.4,
    heightM: 1.4,
    padding: 0.1,
    pixelWidth: 1024,
    titlePx: 44,
    subPx: 28,
    borderPx: 4
  });
  const lens = flatPanel(lensTexture, 2.4, 1.4, materials, {
    border: 0.02
  });
  lens.position.set(-5.84, 2.0, -28.6);
  lens.rotation.y = Math.PI / 2;
  group.add(lens);

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      bookTexture.dispose();
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   لوحات الإرشاد عند كل قوس
   ------------------------------------------------------------ */
export function buildWayfinding(scene, materials) {
  const group = new THREE.Group();
  group.name = "wayfinding";
  scene.add(group);

  for (let i = 0; i < HALLS.length - 1; i += 1) {
    const boundary = HALLS[i].z[0];
    const next = HALLS[i + 1];
    const texture = makePanel({
      text: `→ ${next.title}`,
      color: PALETTE.blue,
      tone: "paper",
      font: "sans",
      widthM: 0.9,
      heightM: 0.28,
      padding: 0.03,
      pixelWidth: 512,
      borderPx: 4
    });
    const label = simplePanel(texture, 0.9, 0.28, materials);
    label.position.set(2.1, 2.3, boundary + 0.235);
    group.add(label);
  }

  return {
    group,
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   لوحة البيت (قاعة النص): خلفية carbon + شريط violet + بيتان Serif
   ------------------------------------------------------------ */
function makeVersePanelTexture(verse) {
  const widthM = 7.4;
  const heightM = 3.2;
  const W = 2048;
  const H = Math.round((W * heightM) / widthM);
  const scale = W / widthM;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = PALETTE.violet;
  ctx.fillRect(0, 0, W, 0.04 * scale);

  const pad = 0.1 * scale;
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = `400 36px ${FONT_SANS}`;
  ctx.fillText(verse.kicker || "", W - pad, pad + 36);

  const lines = verse.lines || [];
  const topArea = pad + 36 + 48;
  const bottomArea = H - pad - 30 - 24;
  const maxWidth = W - pad * 2;
  const maxHeight = Math.max(100, bottomArea - topArea);
  let size = 200;
  for (let attempt = 0; attempt < 90; attempt += 1) {
    ctx.font = `900 ${size}px ${FONT_SERIF}`;
    const fitsWidth = lines.every((l) => ctx.measureText(l).width <= maxWidth);
    if (fitsWidth && lines.length * size * 1.3 <= maxHeight) break;
    if (size <= 90) break;
    size = Math.max(90, size * 0.94);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${size}px ${FONT_SERIF}`;
  const blockH = lines.length * size * 1.3;
  let baseline = topArea + (maxHeight - blockH) / 2 + size * 0.8;
  for (const line of lines) {
    ctx.fillText(line, W / 2, baseline);
    baseline += size * 1.3;
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = `400 30px ${FONT_SANS}`;
  ctx.fillText("المنهج التاريخي", pad, H - pad - 10);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/* ------------------------------------------------------------
   قاعة النص (z -44…-34)
   ------------------------------------------------------------ */
export function buildVerse(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "verse-exhibits";
  scene.add(group);

  const interactables = [];
  const hero = new THREE.Group();
  hero.name = "hall-verse-hero";
  group.add(hero);

  const verse = content?.verse || {};
  const triad = verse.triad || [];

  const panelTexture = makeVersePanelTexture(verse);
  const frame = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4 + 0.12, 3.2 + 0.12),
    materials.trim
  );
  frame.position.set(0, 3.15, -43.55 - 0.007);
  hero.add(frame);

  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 3.2),
    makePanelMaterial(panelTexture)
  );
  panel.position.set(0, 3.15, -43.55);
  hero.add(panel);
  interactables.push({
    object: panel,
    data: { title: "مطلع المعلقة", body: verse.note || "" }
  });

  const colors = [PALETTE.blue, PALETTE.mint, PALETTE.sun];
  const xs = [-3.0, 0, 3.0];
  triad.slice(0, 3).forEach((item, index) => {
    const x = xs[index];
    const z = -41.2;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.85, 1.15),
      materials.wallPlain
    );
    base.position.set(x, 0.425, z);
    base.castShadow = true;
    base.receiveShadow = true;
    hero.add(base);

    const texture = makePanel({
      text: item.label,
      sub: shortLine(item.text, 56),
      color: colors[index],
      tone: "accent",
      font: "sans",
      widthM: 1.5,
      heightM: 1.0,
      padding: 0.06,
      pixelWidth: 1024,
      titlePx: 52,
      subPx: 30,
      borderPx: 3
    });
    const tilt = new THREE.Group();
    tilt.position.set(x, 1.35, z);
    tilt.rotation.x = THREE.MathUtils.degToRad(-18);
    hero.add(tilt);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.0),
      makePanelMaterial(texture)
    );
    tilt.add(plane);
    interactables.push({
      object: plane,
      data: { title: item.label, body: item.text }
    });
    addContactShadow(group, materials, x, z, 1.7, 1.7, 0.2);
  });

  const wl = makeWallLabel("المعلقة", "امرؤ القيس", materials);
  wl.position.set(-3.95, 1.75, -43.45);
  group.add(wl);

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* تحميل ملصق الفيلم */
export async function loadFilmPoster(content) {
  const url = content?.film?.poster || "../images/film-poster.jpg";
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    const texture = new THREE.Texture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------
   قاعة الفيلم (z -54…-44)
   ------------------------------------------------------------ */
export function buildFilm(scene, materials, content, posterTexture) {
  const group = new THREE.Group();
  group.name = "film-exhibits";
  scene.add(group);

  const interactables = [];
  const hero = new THREE.Group();
  hero.name = "hall-film-hero";
  group.add(hero);

  const fallback = makePanel({
    text: "المنهج في خمس دقائق",
    tone: "ink",
    font: "serif",
    widthM: 7.2,
    heightM: 4.05,
    padding: 0.1,
    pixelWidth: 2048,
    titlePx: 120
  });
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: posterTexture || fallback,
    toneMapped: false,
    color: 0xffffff
  });
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 4.05),
    screenMaterial
  );
  screen.position.set(0, 3.05, -53.4);
  screen.name = "film-screen";
  hero.add(screen);

  const frame = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2 + 0.16, 4.05 + 0.16),
    materials.trim
  );
  frame.position.set(0, 3.05, -53.4 - 0.008);
  hero.add(frame);

  const brassFrame = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2 + 0.2, 4.05 + 0.2),
    materials.brass
  );
  brassFrame.position.set(0, 3.05, -53.4 - 0.016);
  hero.add(brassFrame);

  const caption = content?.film?.caption || "";
  const captionTexture = makePanel({
    text: caption,
    tone: "ink",
    font: "sans",
    widthM: 3.6,
    heightM: 0.4,
    padding: 0.04,
    pixelWidth: 1024,
    titlePx: 26,
    borderPx: 2
  });
  const captionPanel = flatPanel(captionTexture, 3.6, 0.4, materials);
  captionPanel.position.set(0, 0.92, -53.25);
  group.add(captionPanel);

  const seatGeometry = new THREE.BoxGeometry(0.55, 0.4, 0.5);
  const seatMaterial = new THREE.MeshStandardMaterial({
    color: PALETTE.carbon,
    roughness: 0.82,
    metalness: 0.02
  });
  const seats = new THREE.InstancedMesh(seatGeometry, seatMaterial, 12);
  const dummy = new THREE.Object3D();
  let seatIndex = 0;
  for (const sz of [-46.6, -48.2, -49.8]) {
    for (const sx of [-2.7, -0.9, 0.9, 2.7]) {
      dummy.position.set(sx, 0.2, sz);
      dummy.updateMatrix();
      seats.setMatrixAt(seatIndex, dummy.matrix);
      seatIndex += 1;
    }
  }
  seats.instanceMatrix.needsUpdate = true;
  group.add(seats);

  for (const sx of [-3.6, -1.2, 1.2, 3.6]) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 9),
      new THREE.MeshBasicMaterial({ color: 0x3a3a3a })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(sx, 0.012, -47);
    group.add(strip);
  }

  return {
    group,
    interactables,
    screen,
    screenMaterial,
    update() {},
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   قاعة المختبر والتقويم (z -60…-54)
   ------------------------------------------------------------ */
export function buildLab(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "lab-exhibits";
  scene.add(group);

  const interactables = [];
  const hero = new THREE.Group();
  hero.name = "hall-lab-hero";
  group.add(hero);

  const evalData = content?.eval || {};
  const pro = evalData.pro || {};
  const con = evalData.con || {};
  const result = evalData.result || "";

  const kioskSpecs = [
    { x: -2.2, num: "08", title: "المختبر — صنّف الدليل", kind: "lab" },
    { x: 2.2, num: "06", title: "التقويم — اختبر فهمك", kind: "quiz" }
  ];
  kioskSpecs.forEach((spec) => {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 1.0, 0.7),
      materials.wallPlain
    );
    base.position.set(spec.x, 0.5, -59.6);
    base.castShadow = true;
    base.receiveShadow = true;
    hero.add(base);

    const screenTexture = makePanel({
      num: spec.num,
      text: spec.title,
      color: PALETTE.blue,
      tone: "paper",
      font: "sans",
      widthM: 1.05,
      heightM: 0.68,
      padding: 0.04,
      pixelWidth: 512,
      numPx: 44,
      titlePx: 28,
      borderPx: 3
    });
    const tilt = new THREE.Group();
    tilt.position.set(spec.x, 1.1, -59.6 + 0.22);
    tilt.rotation.x = THREE.MathUtils.degToRad(-20);
    hero.add(tilt);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.68),
      makePanelMaterial(screenTexture)
    );
    tilt.add(screen);
    interactables.push({
      object: screen,
      data: { action: spec.kind, title: spec.title }
    });
    addContactShadow(group, materials, spec.x, -59.6, 1.6, 1.2, 0.2);
  });

  const wallSpecs = [
    { x: -2.9, label: pro.label || "ما يفعله", text: pro.text || "", ry: Math.PI / 2, color: PALETTE.mint },
    { x: 2.9, label: con.label || "ما يغفله", text: con.text || "", ry: -Math.PI / 2, color: PALETTE.ember }
  ];
  wallSpecs.forEach((spec) => {
    const texture = makePanel({
      kicker: spec.label,
      text: spec.text,
      color: spec.color,
      tone: "paper",
      font: "sans",
      widthM: 1.4,
      heightM: 2.6,
      padding: 0.08,
      pixelWidth: 1024,
      titlePx: 36,
      borderPx: 4
    });
    const panel = flatPanel(texture, 1.4, 2.6, materials, { border: 0.02 });
    panel.position.set(spec.x, 2.35, -59.6);
    panel.rotation.y = spec.ry;
    hero.add(panel);
  });

  const resultTexture = makePanel({
    text: result,
    tone: "paper",
    font: "sans",
    widthM: 6.0,
    heightM: 0.55,
    padding: 0.05,
    pixelWidth: 2048,
    titlePx: 30,
    borderPx: 3
  });
  const resultPanel = flatPanel(resultTexture, 6.0, 0.55, materials, {
    border: 0.02
  });
  resultPanel.position.set(0, 1.05, -59.6);
  hero.add(resultPanel);

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   المخرج (z -68…-60)
   ------------------------------------------------------------ */
export function buildExit(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "exit-exhibits";
  scene.add(group);

  const interactables = [];
  const hero = new THREE.Group();
  hero.name = "hall-exit-hero";
  group.add(hero);

  const conclusion = content?.conclusion || {};
  const references = content?.references || [];

  const quoteTexture = makePanel({
    text: conclusion.quote || "",
    color: PALETTE.skyWash,
    tone: "accent",
    font: "serif",
    widthM: 6.2,
    heightM: 2.6,
    padding: 0.14,
    pixelWidth: 2048,
    titlePx: 56,
    borderPx: 5
  });
  const quotePanel = flatPanel(quoteTexture, 6.2, 2.6, materials, { border: 0.02 });
  quotePanel.position.set(0, 2.75, -67.55);
  hero.add(quotePanel);

  const textTexture = makePanel({
    text: conclusion.text || "",
    tone: "paper",
    font: "sans",
    widthM: 5.8,
    heightM: 0.8,
    padding: 0.06,
    pixelWidth: 2048,
    titlePx: 38,
    borderPx: 3
  });
  const textPanel = flatPanel(textTexture, 5.8, 0.8, materials, { border: 0.02 });
  textPanel.position.set(0, 1.15, -67.55);
  hero.add(textPanel);

  const stripTexture = makePanel({
    text: "روافد · مختبر النقد الأدبي",
    tone: "paper",
    font: "sans",
    widthM: 3.4,
    heightM: 0.4,
    padding: 0.04,
    pixelWidth: 1024,
    titlePx: 30,
    borderPx: 2
  });
  const stripPanel = flatPanel(stripTexture, 3.4, 0.4, materials, { border: 0.02 });
  stripPanel.position.set(0, 0.42, -67.55);
  hero.add(stripPanel);

  const refs = references.slice(0, 8);
  const cols = [refs.slice(0, 4).join("\n"), refs.slice(4, 8).join("\n")];
  const refSpecs = [
    { x: -5.82, ry: Math.PI / 2 },
    { x: 5.82, ry: -Math.PI / 2 }
  ];
  refSpecs.forEach((spec, index) => {
    const texture = makePanel({
      text: cols[index],
      tone: "paper",
      font: "sans",
      widthM: 1.9,
      heightM: 2.0,
      padding: 0.08,
      pixelWidth: 1024,
      titlePx: 30,
      borderPx: 3
    });
    const panel = flatPanel(texture, 1.9, 2.0, materials, { border: 0.02 });
    panel.position.set(spec.x, 2.3, -64.5);
    panel.rotation.y = spec.ry;
    group.add(panel);
  });

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}
