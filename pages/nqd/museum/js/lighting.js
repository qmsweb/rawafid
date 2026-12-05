/* ============================================================
   الإضاءة (LAYOUT §إصلاحات 8):
   - HemisphereLight(0xffffff, 0xcfc9bf, 0.55) + DirectionalLight(0xfff6e8, 0.5)
   - بقعة دافئة على كل معروض: زاوية 30–40°، penumbra 0.85
   - شعاع البهو السماوي (ظل في high) + بيئة RoomEnvironment للانعكاسات
   - لا مخاريط مرئية
   ============================================================ */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { PALETTE } from "./config.js";

const WARM = 0xffd9a8;
const SKY = 0xfff6e8;
const DEG = (n) => (n * Math.PI) / 180;

export function setupLighting(scene, renderer, { quality = "high" } = {}) {
  const group = new THREE.Group();
  group.name = "lighting";
  scene.add(group);

  /* بيئة انعكاسات ناعمة (للرخام فقط) */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = quality === "high" ? 0.42 : 0.3;
  pmrem.dispose();

  const hemisphere = new THREE.HemisphereLight(0xffffff, 0xcfc9bf, 0.5);
  group.add(hemisphere);

  const directional = new THREE.DirectionalLight(SKY, 0.5);
  directional.position.set(4, 12, 6);
  directional.target.position.set(0, 0, -18);
  group.add(directional);
  group.add(directional.target);

  /* بقعة دافئة عامة على معروض */
  function warmSpot(position, target, intensity = 85, angle = 35, color = WARM) {
    const spot = new THREE.SpotLight(color, intensity, 11, DEG(angle), 0.85, 2);
    spot.position.set(...position);
    spot.target.position.set(...target);
    group.add(spot);
    group.add(spot.target);
    return spot;
  }

  /* البهو: شعاع سماوي (ظل في high) + قصاصات + شعار */
  const skylight = warmSpot([0, 10.7, 24.6], [0, 1.32, 24.6], quality === "high" ? 300 : 200, 35, SKY);
  skylight.castShadow = quality === "high";
  if (skylight.castShadow) {
    skylight.shadow.mapSize.set(1024, 1024);
    skylight.shadow.camera.near = 0.8;
    skylight.shadow.camera.far = 26;
    skylight.shadow.bias = -0.0006;
    skylight.shadow.normalBias = 0.02;
  }
  for (const x of [-3.3, 0, 3.3]) {
    warmSpot([x, 8.4, 27.0], [x, 2.75, 27.0], 80);
  }
  warmSpot([0, 7.4, 27.6], [0, 4.2, 29.75], 80);

  /* قاعة المنهج: ثلاث مسلّات + لوحة التعريف + مبادئ */
  for (const x of [-3.4, 0, 3.4]) {
    warmSpot([x, 6.4, 11.8], [x, 1.95, 10.4], 85);
  }
  warmSpot([4.4, 5.4, 11.6], [5.4, 1.95, 11.6], 80);
  warmSpot([-3.6, 5.6, 8.6], [-5.2, 2.25, 8.6], 80);

  /* قاعة الرواد: ثلاث صور (من y=4.45، زاوية 30°) + مقعد */
  for (const x of [-3.6, 0, 3.6]) {
    warmSpot([x, 4.45, -7.0], [x, 2.35, -8.45], 85, 30);
  }
  warmSpot([0, 4.6, -3.2], [0, 0.4, -3.2], 80, 40);

  /* قاعة المفاهيم: بقعة أعلى كل بطاقة + لوحة البيان + المقعد */
  const cardX = [-3.0, -1.0, 1.0, 3.0];
  for (const y of [3.15, 1.42]) {
    for (const x of cardX) {
      warmSpot([x, y + 1.15, -24.1], [x, y, -25.65], 80, 30);
    }
  }
  warmSpot([0, 6.0, -23.9], [0, 4.55, -25.65], 80);
  warmSpot([0, 4.4, -19.0], [0, 0.4, -19.0], 80, 40);

  /* قاعة التطبيق: غلاف الأيام + منصتان + عدسة المنهج */
  warmSpot([0, 5.4, -31.8], [0, 2.55, -33.5], 85);
  for (const x of [-4.5, 4.5]) {
    warmSpot([x, 5.4, -29.4], [x, 1.6, -30.8], 85);
  }
  warmSpot([-4.4, 4.4, -28.6], [-5.3, 2.0, -28.6], 80);

  /* قاعة النص: بقعة عريضة من (0, 7.5, -39.5) زاوية 45° */
  warmSpot([0, 7.5, -39.5], [0, 3.15, -43.55], 90, 45);

  /* قاعة المختبر: بقعة على الكشكين */
  warmSpot([-2.2, 5.4, -58.6], [-2.2, 1.1, -59.6], 85);
  warmSpot([2.2, 5.4, -58.6], [2.2, 1.1, -59.6], 85);

  /* المخرج: بقعة على لوحة الاقتباس */
  warmSpot([0, 5.4, -65.8], [0, 2.75, -67.55], 85);

  return {
    group,
    update() {},
    dispose() {
      envTarget.dispose();
      scene.environment = null;
      scene.remove(group);
      group.traverse((object) => {
        if (object.isLight) object.dispose?.();
      });
    }
  };
}
