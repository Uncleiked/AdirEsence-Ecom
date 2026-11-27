import {
  BufferGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
  type Texture,
} from "three";

/** Give a transparent product photograph a shallow, fabric-like volume. */
export function createPhotoVolume(texture: Texture, coarsePointer: boolean) {
  const image = texture.image as HTMLImageElement;
  const mask = document.createElement("canvas");
  const ratio = Math.min(1, 480 / image.naturalHeight);
  mask.width = Math.round(image.naturalWidth * ratio);
  mask.height = Math.round(image.naturalHeight * ratio);
  const context = mask.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Image sampling is unavailable");
  context.drawImage(image, 0, 0, mask.width, mask.height);
  const pixels = context.getImageData(0, 0, mask.width, mask.height).data;
  const alpha = (x: number, y: number) =>
    pixels[(Math.round(y) * mask.width + Math.round(x)) * 4 + 3] ?? 0;

  let left = mask.width - 1;
  let right = 0;
  let top = mask.height - 1;
  let bottom = 0;
  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      if (alpha(x, y) < 48) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right <= left || bottom <= top) throw new Error("Empty product image");
  left = Math.max(0, left - 1);
  right = Math.min(mask.width - 1, right + 1);
  top = Math.max(0, top - 1);
  bottom = Math.min(mask.height - 1, bottom + 1);

  const height = 3.65;
  const width = (height * (right - left)) / (bottom - top);
  const columns = coarsePointer ? 48 : 72;
  const rows = coarsePointer ? 64 : 96;
  // A slight convex surface catches the light as the photograph turns.
  const depth = (u: number, v: number) => {
    const body = Math.sin(Math.PI * u) * 0.16;
    const legs = Math.sin(u * Math.PI * 2) ** 2 * 0.08 * (1 - v);
    return 0.045 + body + legs;
  };
  const surface = new PlaneGeometry(width, height, columns, rows);
  const position = surface.getAttribute("position");
  const uv = surface.getAttribute("uv");
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    position.setZ(i, depth(u, v));
    uv.setXY(
      i,
      (left + u * (right - left)) / mask.width,
      1 - (top + (1 - v) * (bottom - top)) / mask.height,
    );
  }
  surface.computeVertexNormals();
  surface.computeBoundingSphere();

  // March the alpha contour rather than extruding square pixels. Interpolated
  // crossings and shared normals keep the turned silhouette smooth, including
  // the gap between the legs. This work runs once, never in the animation loop.
  type Point = [number, number];
  const sample = (x: number, y: number) =>
    alpha(
      left + (x / columns) * (right - left),
      top + (y / rows) * (bottom - top),
    );
  const vertices: number[] = [];
  const indices: number[] = [];
  const shared = new Map<string, number>();
  const vertex = ([px, py]: Point, sign: number) => {
    const key = `${px.toFixed(5)}:${py.toFixed(5)}:${sign}`;
    const existing = shared.get(key);
    if (existing !== undefined) return existing;
    const u = px / columns;
    const v = 1 - py / rows;
    const index = vertices.length / 3;
    vertices.push((u - 0.5) * width, (v - 0.5) * height, sign * depth(u, v));
    shared.set(key, index);
    return index;
  };
  const edge = (a: Point, b: Point) => {
    const frontA = vertex(a, 1);
    const frontB = vertex(b, 1);
    const backB = vertex(b, -1);
    const backA = vertex(a, -1);
    indices.push(frontA, frontB, backB, frontA, backB, backA);
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const corners: Point[] = [
        [x, y],
        [x + 1, y],
        [x + 1, y + 1],
        [x, y + 1],
      ];
      const values = corners.map(([px, py]) => sample(px, py));
      const crossings: Point[] = [];
      for (let side = 0; side < 4; side++) {
        const next = (side + 1) % 4;
        if (values[side] >= 89 === values[next] >= 89) continue;
        const fraction = (89 - values[side]) / (values[next] - values[side]);
        crossings.push([
          corners[side][0] + (corners[next][0] - corners[side][0]) * fraction,
          corners[side][1] + (corners[next][1] - corners[side][1]) * fraction,
        ]);
      }
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        const a = crossings[i];
        const b = crossings[i + 1];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const length = Math.hypot(dx, dy) || 1;
        const inside =
          sample(
            (a[0] + b[0]) / 2 + (dy / length) * 0.2,
            (a[1] + b[1]) / 2 - (dx / length) * 0.2,
          ) >= 89;
        if (inside) edge(a, b);
        else edge(b, a);
      }
    }
  }
  const sides = new BufferGeometry();
  sides.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  sides.setIndex(indices);
  sides.computeVertexNormals();
  sides.computeBoundingSphere();

  return { surface, sides, width, height };
}
