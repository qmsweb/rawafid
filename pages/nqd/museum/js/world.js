/* ============================================================
   بناء العمارة: الأرضية الموحّدة، الجدران، الأبواب، السقوف، القاعات
   M3: جدار كامل في نهاية كل قاعة + باب واحد (2.6×3.4)، وقبة المفاهيم.
   ============================================================ */

import * as THREE from "three";
import { DOOR, HALLS, PALETTE, WALL_T } from "./config.js";

function addBox(group, material, width, height, depth, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

/* جدار نهاية كامل بفتحة باب مستطيلة واحدة (إزاحة اختيارية للباب) */
function makeDoorWallShape(width, height, offset = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(offset - DOOR.half, 0.02);
  hole.lineTo(offset - DOOR.half, DOOR.height);
  hole.lineTo(offset + DOOR.half, DOOR.height);
  hole.lineTo(offset + DOOR.half, 0.02);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

/* إطار أسود رفيع حول الباب */
function makeDoorFrameShape(offset = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(offset - DOOR.half - 0.04, 0);
  shape.lineTo(offset + DOOR.half + 0.04, 0);
  shape.lineTo(offset + DOOR.half + 0.04, DOOR.height + 0.04);
  shape.lineTo(offset - DOOR.half - 0.04, DOOR.height + 0.04);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(offset - DOOR.half, 0.02);
  hole.lineTo(offset - DOOR.half, DOOR.height);
  hole.lineTo(offset + DOOR.half, DOOR.height);
  hole.lineTo(offset + DOOR.half, 0.02);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

function buildDivider(group, materials, boundary, width, height, wallMaterial, offset = 0) {
  const geometry = new THREE.ExtrudeGeometry(makeDoorWallShape(width, height, offset), {
    depth: WALL_T,
    bevelEnabled: false
  });
  const wall = new THREE.Mesh(geometry, wallMaterial || materials.wallPlain);
  wall.position.z = boundary - WALL_T / 2;
  wall.receiveShadow = true;
  group.add(wall);
}

function buildSideWalls(group, materials, hall) {
  const [zMin, zMax] = hall.z;
  const depth = zMax - zMin;
  const centerZ = (zMin + zMax) / 2;
  const limit = hall.width / 2;

  for (const side of [-1, 1]) {
    addBox(
      group,
      hall.dark ? materials.darkWall : materials.wall,
      WALL_T,
      hall.height,
      depth,
      side * (limit + WALL_T / 2),
      hall.height / 2,
      centerZ
    );
  }
}

function buildCeiling(group, materials, hall) {
  const [zMin, zMax] = hall.z;
  const depth = zMax - zMin;
  const centerZ = (zMin + zMax) / 2;
  addBox(
    group,
    hall.dark ? materials.darkCeiling : materials.ceiling,
    hall.width + WALL_T * 2,
    0.3,
    depth + WALL_T,
    0,
    hall.height + 0.15,
    centerZ
  );
}

/* سقف البهو بفتحة سماوية مربعة */
function buildAtriumCeiling(group, materials) {
  const [zMin, zMax] = HALLS[0].z;
  const height = HALLS[0].height;
  const hole = 4.6;
  const zHoleMin = 24 - hole / 2;
  const zHoleMax = 24 + hole / 2;
  const xHole = hole / 2;
  const ceilingY = height + 0.15;

  addBox(group, materials.ceiling, 16.8, 0.3, zMax - zHoleMax, 0, ceilingY, (zMax + zHoleMax) / 2);
  addBox(group, materials.ceiling, 16.8, 0.3, zHoleMin - zMin, 0, ceilingY, (zHoleMin + zMin) / 2);
  addBox(group, materials.ceiling, 16.8 / 2 - xHole, 0.3, hole, -(xHole + (16.8 / 2 - xHole) / 2), ceilingY, 24);
  addBox(group, materials.ceiling, 16.8 / 2 - xHole, 0.3, hole, xHole + (16.8 / 2 - xHole) / 2, ceilingY, 24);

  const frameY = height - 0.02;
  addBox(group, materials.trim, hole + 0.2, 0.08, 0.1, 0, frameY, zHoleMin);
  addBox(group, materials.trim, hole + 0.2, 0.08, 0.1, 0, frameY, zHoleMax);
  addBox(group, materials.trim, 0.1, 0.08, hole, -xHole, frameY, 24);
  addBox(group, materials.trim, 0.1, 0.08, hole, xHole, frameY, 24);

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(hole, hole),
    materials.glow
  );
  sky.rotation.x = Math.PI / 2;
  sky.position.set(0, height + 0.02, 24);
  group.add(sky);
}

/* سقف قاعة المفاهيم: مسطّح كباقي القاعات (LAYOUT §3) */
function createInstancedBoxes(group, geometry, material, specs, colors = null) {
  if (!specs.length) return null;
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

export function buildWorld(scene, materials) {
  const group = new THREE.Group();
  group.name = "architecture";
  scene.add(group);

  const baseboards = [];
  const accents = [];
  const accentColors = [];

  /* الأرضية الموحّدة */
  const floorGeometry = new THREE.PlaneGeometry(28, 106);
  const floor = new THREE.Mesh(floorGeometry, materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -19);
  floor.receiveShadow = true;
  group.add(floor);

  const darkHall = HALLS.find((hall) => hall.dark);
  if (darkHall) {
    const darkDepth = darkHall.z[1] - darkHall.z[0];
    const darkFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(darkHall.width - 0.12, darkDepth - 0.12),
      materials.darkFloor
    );
    darkFloor.rotation.x = -Math.PI / 2;
    darkFloor.position.set(0, 0.004, (darkHall.z[0] + darkHall.z[1]) / 2);
    darkFloor.receiveShadow = true;
    group.add(darkFloor);
  }

  /* جدران القاعات وأسقفها + قواعد ومسات لونية */
  for (const hall of HALLS) {
    buildSideWalls(group, materials, hall);
    if (hall.id === "atrium") {
      buildAtriumCeiling(group, materials);
    } else {
      buildCeiling(group, materials, hall);
    }

    const [zMin, zMax] = hall.z;
    const depth = zMax - zMin;
    const centerZ = (zMin + zMax) / 2;
    const limit = hall.width / 2;

    for (const side of [-1, 1]) {
      baseboards.push({
        x: side * (limit - 0.025),
        y: 0.05,
        z: centerZ,
        w: 0.05,
        h: 0.10,
        d: depth - 0.02
      });
      accents.push({
        x: side * (limit - 0.009),
        y: 0.95,
        z: centerZ,
        w: 0.018,
        h: 0.04,
        d: depth - 0.5
      });
      accentColors.push(new THREE.Color(hall.accent).multiplyScalar(0.9));
    }
  }

  /* الجدران الفاصلة: جدار كامل + باب واحد */
  const boundaries = [];
  for (let i = 0; i < HALLS.length - 1; i += 1) {
    const current = HALLS[i];
    const next = HALLS[i + 1];
    const boundary = current.z[0];
    const width = Math.max(current.width, next.width) + WALL_T * 2;
    const height = Math.max(current.height, next.height);
    const wallMaterial =
      current.dark || next.dark ? materials.darkWall : materials.wallPlain;
    // LAYOUT §2: باب قاعة الرواد (الحد الفاصل مع المفاهيم) عند x=-4.4
    const doorOffset = boundary === -10 ? -4.4 : 0;
    buildDivider(group, materials, boundary, width, height, wallMaterial, doorOffset);
    boundaries.push({ boundary, next, doorOffset });

    // قواعد أرضية على جانبَي الباب (تدعم الإزاحة)
    const halfW = width / 2;
    const leftSeg = doorOffset - DOOR.half - -halfW;
    const rightSeg = halfW - (doorOffset + DOOR.half);
    for (const seg of [
      { x: -halfW + leftSeg / 2, w: leftSeg },
      { x: halfW - rightSeg / 2, w: rightSeg }
    ]) {
      if (seg.w < 0.01) continue;
      for (const face of [-1, 1]) {
        baseboards.push({
          x: seg.x,
          y: 0.05,
          z: boundary + face * 0.212,
          w: seg.w,
          h: 0.10,
          d: 0.04
        });
      }
    }
  }

  /* جدار المدخل عند z=30 وجدار المخرج عند z=-68 */
  const entrance = HALLS[0];
  addBox(
    group,
    materials.wallPlain,
    entrance.width + WALL_T * 2,
    entrance.height,
    WALL_T,
    0,
    entrance.height / 2,
    30
  );
  baseboards.push({
    x: 0,
    y: 0.05,
    z: 29.775,
    w: entrance.width + WALL_T * 2,
    h: 0.10,
    d: 0.04
  });

  const exitHall = HALLS[HALLS.length - 1];
  addBox(
    group,
    materials.wallPlain,
    exitHall.width + WALL_T * 2,
    exitHall.height,
    WALL_T,
    0,
    exitHall.height / 2,
    -68
  );
  baseboards.push({
    x: 0,
    y: 0.05,
    z: -67.775,
    w: exitHall.width + WALL_T * 2,
    h: 0.10,
    d: 0.04
  });

  /* إطارات الأبواب السوداء */
  const frameGeometry = new THREE.ExtrudeGeometry(makeDoorFrameShape(), {
    depth: WALL_T + 0.04,
    bevelEnabled: false
  });
  const frames = new THREE.InstancedMesh(
    frameGeometry,
    materials.trim,
    boundaries.length
  );
  const dummy = new THREE.Object3D();
  boundaries.forEach((item, index) => {
    dummy.position.set(item.doorOffset, 0, item.boundary - (WALL_T + 0.04) / 2);
    dummy.updateMatrix();
    frames.setMatrixAt(index, dummy.matrix);
  });
  frames.instanceMatrix.needsUpdate = true;
  group.add(frames);

  /* لوحة سوداء تُغلق كل باب خلفه مباشرة (منع تسريب الضوء) */
  if (boundaries.length) {
    const doorGeometry = new THREE.PlaneGeometry(DOOR.width + 0.02, DOOR.height + 0.02);
    const doorMaterial = new THREE.MeshBasicMaterial({
      color: 0x0b0b0b,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    const doors = new THREE.InstancedMesh(
      doorGeometry,
      doorMaterial,
      boundaries.length
    );
    boundaries.forEach((item, index) => {
      dummy.position.set(item.doorOffset, DOOR.height / 2, item.boundary - WALL_T / 2);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      doors.setMatrixAt(index, dummy.matrix);
    });
    doors.instanceMatrix.needsUpdate = true;
    group.add(doors);
  }

  /* عناصر مكرّرة */
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  createInstancedBoxes(group, unitBox, materials.trim, baseboards);
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.04
  });
  createInstancedBoxes(group, unitBox, accentMaterial, accents, accentColors);

  return {
    group,
    dispose() {
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
        if (object.material?.dispose) object.material.dispose();
      });
      scene.remove(group);
    }
  };
}
