import * as T from "three";

// A lamp in desk coordinates. Light reaches the milk glass, books and cup
// independently of the camera. The additive sprite only softens the rim.
export function roomLight(wall, lamp, books) {
  const bulb = new T.PointLight(0xffad55, 0, 8.8, 1.72);
  bulb.position.set(2.56, 1.18, -0.32);
  const bounce = new T.PointLight(0xffb770, 0, 6.4, 1.8);
  bounce.position.set(-0.5, 1.7, 2.05);
  wall.add(bulb, bounce);
  const shade = lamp.children.find((m) => m.geometry?.type === "SphereGeometry" && m.position.y > 0);
  const diffuser = lamp.children.find((m) => m.geometry?.type === "CylinderGeometry" && m.position.y > 0);
  const plates = [];
  books.traverse((m) => {
    if (!m.material?.isMeshBasicMaterial || !m.material.map) return;
    // The original unlit print would stay bright white in the dark.
    const old = m.material;
    m.material = new T.MeshStandardMaterial({ map: old.map, vertexColors: true, roughness: 0.87 });
    old.dispose();
    plates.push(m.material);
  });
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 192;
  const ctx = sheet.getContext("2d");
  const falloff = ctx.createRadialGradient(96, 96, 0, 96, 96, 96);
  for (const [r, a] of [
    [0, 1],
    [0.25, 0.62],
    [0.5, 0.27],
    [0.76, 0.065],
    [1, 0],
  ])
    falloff.addColorStop(r, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 192, 192);
  const map = new T.CanvasTexture(sheet);
  const material = new T.SpriteMaterial({
    color: 0xff9c44,
    map,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });
  const halo = new T.Sprite(material);
  halo.scale.set(5.7, 4.6, 1);
  halo.position.set(2.7, 1.65, -0.78);
  halo.renderOrder = 9;
  wall.add(halo);
  const day = new T.Color(0xffecc6),
    warm = new T.Color(0xf9c079);
  shade.material.emissive.setHex(0xff9c38);
  shade.material.roughness = 0.38;
  diffuser.material.emissive.setHex(0xffb449);
  return {
    set(level) {
      const power = level * (1.32 - 0.32 * level);
      bulb.intensity = 10.6 * power;
      bounce.intensity = 2.35 * power;
      shade.material.color.lerpColors(day, warm, level);
      shade.material.emissiveIntensity = 0.78 * power;
      diffuser.material.emissiveIntensity = 1.3 * power;
      halo.visible = power > 0;
      material.opacity = 0.52 * power;
      for (const paper of plates) paper.color.setScalar(1 - 0.16 * level);
    },
    dispose() {
      map.dispose();
      material.dispose();
    },
  };
}
