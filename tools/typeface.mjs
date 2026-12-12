import fs from "node:fs/promises";

// Outline the small, fixed branding alphabet directly from our TrueType font.
// The exported SVG/PNG assets never depend on a system font or raster fallback.
export async function loadTypeface(file) {
  const data = await fs.readFile(file);
  const tables = new Map();
  for (let i = 0; i < data.readUInt16BE(4); i++) {
    const p = 12 + i * 16;
    tables.set(data.toString("ascii", p, p + 4), data.readUInt32BE(p + 8));
  }
  const head = tables.get("head"),
    hhea = tables.get("hhea");
  const longLoca = data.readInt16BE(head + 50) === 1;
  const metricCount = data.readUInt16BE(hhea + 34);
  const cmap = tables.get("cmap");
  const maps = [];
  for (let i = 0; i < data.readUInt16BE(cmap + 2); i++) {
    const p = cmap + 4 + i * 8;
    const platform = data.readUInt16BE(p);
    if (platform !== 0 && platform !== 3) continue;
    const offset = cmap + data.readUInt32BE(p + 4);
    const format = data.readUInt16BE(offset);
    if (format === 4 || format === 12) maps.push({ offset, format });
  }
  maps.sort((a, b) => b.format - a.format);
  if (!maps.length)
    throw Error("The branding font must contain a Unicode character map.");

  function glyphIndex(code) {
    for (const { offset, format } of maps) {
      if (format === 12) {
        const count = data.readUInt32BE(offset + 12);
        for (let i = 0; i < count; i++) {
          const p = offset + 16 + i * 12;
          const first = data.readUInt32BE(p),
            last = data.readUInt32BE(p + 4);
          if (code >= first && code <= last)
            return data.readUInt32BE(p + 8) + code - first;
        }
      } else {
        const count = data.readUInt16BE(offset + 6) / 2;
        const ends = offset + 14,
          starts = ends + count * 2 + 2;
        const deltas = starts + count * 2,
          ranges = deltas + count * 2;
        for (let i = 0; i < count; i++) {
          const first = data.readUInt16BE(starts + i * 2),
            last = data.readUInt16BE(ends + i * 2);
          if (code < first || code > last) continue;
          const delta = data.readInt16BE(deltas + i * 2),
            range = data.readUInt16BE(ranges + i * 2);
          if (!range) return (code + delta) & 0xffff;
          const index = data.readUInt16BE(
            ranges + i * 2 + range + (code - first) * 2,
          );
          return index ? (index + delta) & 0xffff : 0;
        }
      }
    }
    throw Error(`Missing branding glyph: ${String.fromCodePoint(code)}`);
  }

  const glyphs = new Map();
  function glyph(character) {
    return readGlyph(glyphIndex(character.codePointAt(0)), character);
  }
  function readGlyph(index, character = `glyph ${index}`) {
    if (glyphs.has(index)) return glyphs.get(index);
    const loca = tables.get("loca") + index * (longLoca ? 4 : 2);
    const relative = longLoca
      ? data.readUInt32BE(loca)
      : data.readUInt16BE(loca) * 2;
    const next = longLoca
      ? data.readUInt32BE(loca + 4)
      : data.readUInt16BE(loca + 2) * 2;
    const advance = data.readUInt16BE(
      tables.get("hmtx") + Math.min(index, metricCount - 1) * 4,
    );
    const result = {
      advance,
      path: "",
      drawing: "",
      bottom: 0,
      top: 0,
      left: 0,
      right: 0,
    };
    if (relative !== next) {
      const base = tables.get("glyf") + relative;
      const count = data.readInt16BE(base);
      result.left = data.readInt16BE(base + 2);
      result.bottom = data.readInt16BE(base + 4);
      result.right = data.readInt16BE(base + 6);
      result.top = data.readInt16BE(base + 8);
      if (count < 0) {
        let cursor = base + 10,
          flags;
        do {
          flags = data.readUInt16BE(cursor);
          const component = data.readUInt16BE(cursor + 2);
          cursor += 4;
          if (!(flags & 2))
            throw Error(
              `Branding glyph uses point-matched components: ${character}`,
            );
          let x, y;
          if (flags & 1) {
            x = data.readInt16BE(cursor);
            y = data.readInt16BE(cursor + 2);
            cursor += 4;
          } else {
            x = data.readInt8(cursor);
            y = data.readInt8(cursor + 1);
            cursor += 2;
          }
          let a = 1,
            b = 0,
            c = 0,
            d = 1;
          const fixed = () => {
            const value = data.readInt16BE(cursor) / 16384;
            cursor += 2;
            return value;
          };
          if (flags & 8) a = d = fixed();
          else if (flags & 64) {
            a = fixed();
            d = fixed();
          } else if (flags & 128) {
            a = fixed();
            b = fixed();
            c = fixed();
            d = fixed();
          }
          if (flags & 2048) [x, y] = [a * x + c * y, b * x + d * y];
          result.drawing += `<g transform="matrix(${a} ${b} ${c} ${d} ${x} ${y})">${readGlyph(component).drawing}</g>`;
        } while (flags & 32);
      } else {
        const ends = Array.from({ length: count }, (_, i) =>
          data.readUInt16BE(base + 10 + i * 2),
        );
        const total = (ends.at(-1) ?? -1) + 1;
        let cursor = base + 10 + count * 2;
        cursor += 2 + data.readUInt16BE(cursor);
        const flags = [];
        while (flags.length < total) {
          const flag = data[cursor++],
            repeats = flag & 8 ? data[cursor++] : 0;
          for (let n = 0; n <= repeats; n++) flags.push(flag);
        }
        const points = flags.map((flag) => ({
          on: Boolean(flag & 1),
          x: 0,
          y: 0,
        }));
        for (const [axis, short, same] of [
          ["x", 2, 16],
          ["y", 4, 32],
        ]) {
          let value = 0;
          flags.forEach((flag, i) => {
            if (flag & short) value += data[cursor++] * (flag & same ? 1 : -1);
            else if (!(flag & same)) {
              value += data.readInt16BE(cursor);
              cursor += 2;
            }
            points[i][axis] = value;
          });
        }
        let first = 0;
        for (const end of ends) {
          const contour = points.slice(first, end + 1);
          first = end + 1;
          const a = contour[0],
            b = contour.at(-1);
          const start = a.on
            ? a
            : b.on
              ? b
              : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true };
          const rest = a.on
            ? contour.slice(1)
            : b.on
              ? contour.slice(0, -1)
              : contour;
          let outline = `M${start.x} ${start.y}`;
          for (let i = 0; i < rest.length;) {
            const point = rest[i];
            if (point.on) {
              outline += `L${point.x} ${point.y}`;
              i++;
            } else {
              const nextPoint = rest[i + 1] ?? start;
              const target = nextPoint.on
                ? nextPoint
                : {
                    x: (point.x + nextPoint.x) / 2,
                    y: (point.y + nextPoint.y) / 2,
                  };
              outline += `Q${point.x} ${point.y} ${target.x} ${target.y}`;
              i += nextPoint.on ? 2 : 1;
            }
          }
          result.path += `${outline}Z`;
        }
        result.drawing = result.path ? `<path d="${result.path}"/>` : "";
      }
    }
    glyphs.set(index, result);
    return result;
  }

  return {
    layout(text, colour = () => "#eeeae4") {
      let width = 0,
        bottom = 0,
        top = 0,
        left = Infinity,
        right = -Infinity,
        paths = "";
      [...text].forEach((character, i) => {
        const item = glyph(character);
        if (item.drawing) {
          left = Math.min(left, width + item.left);
          right = Math.max(right, width + item.right);
        }
        if (item.drawing)
          paths += `<g fill="${colour(i)}" transform="translate(${width} 0)">${item.drawing}</g>`;
        width += item.advance;
        bottom = Math.min(bottom, item.bottom);
        top = Math.max(top, item.top);
      });
      // left/right: the ink bounds, without side bearings.
      return { width, bottom, top, height: top - bottom, left, right, paths };
    },
  };
}
