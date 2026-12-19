// Same local coordinate system as the T–35 meshes. Optical groups extend along local Z.
export const pitchZ = 0.675;
export const viewWidth = 5.1;
export function cameraPose(turn = 0, tilt = 0, open = 0, snap = 0) {
  const a = 0.285 + tilt - 0.105 * open,
    b = -0.49 + turn - 0.77 * open,
    c = 0.205 * (1 - open) - 0.09 * open;
  const scale = 1 - 0.325 * open + 0.075 * snap;
  const sa = Math.sin(a),
    ca = Math.cos(a),
    sb = Math.sin(b),
    cb = Math.cos(b),
    sc = Math.sin(c),
    cc = Math.cos(c);
  const x0 = -1.94 * open * scale * sb,
    y0 = 1.94 * open * scale * 0.55 * sa * cb;
  const roll = ((-5 + open * 5) * Math.PI) / 180;
  // XYZ Euler followed by the orthographic and CSS canvas transforms, in units of the canvas width.
  // This also works for the pre-rendered angle sheets without loading WebGL.
  function point(x: number, y: number, z: number) {
    const u = cc * x - sc * y,
      v = sc * x + cc * y;
    const X = x0 + scale * (cb * u + sb * z),
      Y = y0 + scale * (ca * v - sa * (cb * z - sb * u));
    return {
      x: (X * Math.cos(roll) + Y * Math.sin(roll)) / viewWidth,
      y: (X * Math.sin(roll) - Y * Math.cos(roll)) / viewWidth,
    };
  }
  const lens = point(0.1, -0.115, 1.55 + 5 * open * pitchZ);
  // Give the rear and front their own plates when the optical train is occluded.
  const plate = cb < -0.55 ? "rear" : cb > 0.86 ? "face" : "optics";
  return {
    turn,
    tilt,
    open,
    scale,
    a,
    b,
    c,
    x0,
    y0,
    roll,
    front: cb > 0,
    target: cb > 0 ? lens : point(0, -0.1, -0.69),
    plate: plate as "optics" | "rear" | "face",
    parts:
      plate === "rear"
        ? [
            point(1.17, 1.25, 0),
            point(1.27, -0.38, -0.6),
            point(-0.5, -0.41, -0.69),
            point(-0.86, 0.81, -0.65),
          ]
        : plate === "face"
          ? [point(-1.19, 1.25, 0), point(-1.33, 0.17, 0.58), lens, point(1.93, 0.45, 0)]
          : [
              point(0.1, 0.22, 1.49 + 5 * open * pitchZ),
              point(0.1, -0.91, 1.17 + 3 * open * pitchZ),
              point(0.1, 0.3, 0.84 + 0.68 * open),
              sb < 0 ? point(0.88, 0.81, 0.57) : point(-1.19, 1.25, 0),
            ],
  };
}
export type CameraPose = ReturnType<typeof cameraPose>;
export type SyncCamera = (pose: CameraPose) => void;
