const canvas = document.querySelector("canvas"),
  c = canvas.getContext("2d");
const ink = "#131c48",
  cream = "#fff8d4",
  yellow = "#ffde43",
  orange = "#ff8438",
  white = "#fffefa";
const { round: R, sin, cos, PI, abs, min, max, floor } = Math;
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(R(x), R(y), R(w), R(h));
}
function disk(x, y, r, color) {
  for (let j = -r; j <= r; j++) {
    let u = R(Math.sqrt(r * r - j * j));
    box(x - u, y + j, 2 * u + 1, 1, color);
  }
}
function gradient(y, h, colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  box(0, y, W, h, g);
}
const letters = {};
"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!+-".split("").forEach(
  (key, i) =>
    (letters[key] =
      "0e11111f111111 1e11111e11111e 0f10101010100f 1e11111111111e 1f10101e10101f 1f10101e101010 0f10101711110f 1111111f111111 1f04040404041f 0702020212120c 11121418141211 1010101010101f 111b1515111111 11191915131311 0e11111111110e 1e11111e101010 0e11111115120d 1e11111e141211 0f10100e01011e 1f040404040404 1111111111110e 11111111110a04 1111111515150a 11110a040a1111 11110a04040404 1f01020408101f 0e11131519110e 040c040404040e 1e01010e10101f 1e01010e01011e 02060a121f0202 1f10101e01011e 0e10101e11110e 1f010204080808 0e11110e11110e 0e11110f01010e 04040404040004 0004041f040400 0000001f000000"
        .split(" ")
        [i].match(/../g)
        .map((v) => parseInt(v, 16))),
);
function label(str, x, y, s = 1, color = cream, b = 0, wide = 0) {
  let start = R(x - ((str.length * 6 - 1) * s + wide) / 2);
  function paint(p, col) {
    let a = start;
    for (let ch of str) {
      letters[ch]?.forEach((row, j) => {
        for (let k = 0; k < 5; k++)
          if (row & (16 >> k))
            box(
              a + k * s - p,
              y + j * s - p,
              s + 2 * p + wide,
              s + 2 * p,
              Array.isArray(col) ? col[j] : col,
            );
      });
      a += 6 * s;
    }
  }
  if (b) paint(b, ink);
  paint(0, color);
}
const palette = {
  x: ink,
  w: white,
  c: cream,
  r: "#ff5546",
  o: orange,
  y: yellow,
  b: "#36ddf5",
  d: "#3162b0",
  p: "#af254a",
  l: "#ffaca0",
  v: "#586698",
  g: "#7387b7",
};
function sprite(rows, x, y, s = 1) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (palette[row[i]])
        box(
          x + (i - floor(rows[0].length / 2)) * s,
          y + (j - floor(rows.length / 2)) * s,
          s,
          s,
          palette[row[i]],
        );
  });
}
const fishArt = [
  "         xxxx            ",
  "        xorrpxx          ",
  "       xorrooooxxxxx     ",
  " xx    xxxxxxoyyyyyox    ",
  " xox xxrooyyyowwwwwwox   ",
  " xroxrooyyyyoowwwxxwwox  ",
  "  xrrroooorroowwwxxxwox  ",
  "  xprrrxxxxxrrowwxxxwrxx ",
  " xrrxxwwwwbbxxrrwwwwrrrx ",
  " xpxwwwwbbddxccccccxxxx  ",
  " xxxbbbbbddxcccccccccx   ",
  "  xddddxxxxbbccccccxx    ",
  "   xxxx    xxxxxxxx      ",
];
// Rotate the complete sprite with nearest-neighbour sampling to keep its outline solid.
const body = document.createElement("canvas");
body.width = 25;
body.height = 13;
const brush = body.getContext("2d");
fishArt.forEach((row, j) =>
  [...row].forEach((key, i) => {
    if (palette[key]) {
      brush.fillStyle = palette[key];
      brush.fillRect(i, j, 1, 1);
    }
  }),
);
function fish(x, y, angle, s) {
  c.save();
  c.translate(R(x), R(y));
  c.rotate(angle);
  c.imageSmoothingEnabled = false;
  c.drawImage(body, -12 * s, -6 * s, 25 * s, 13 * s);
  c.restore();
}
const starArt = [
  "      x      ",
  "     xyx     ",
  "     xyx     ",
  "    xwyox    ",
  "xxxxwwyyyxxxx",
  "xyyyyyyyyyyox",
  " xoyyyyyyyox ",
  "  xoyyyyyox  ",
  "   xyyyyox   ",
  "  xyyyooyox  ",
  "  xyoxxxoox  ",
  " xoxx   xxox ",
  " xx       xx ",
];
function star(x, y, s = 1) {
  sprite(starArt, x, y, s);
}
function sparkle(x, y, r, color = white) {
  box(x - r, y, 2 * r + 1, 1, color);
  box(x, y - r, 1, 2 * r + 1, color);
  if (r > 2) box(x - 1, y - 1, 3, 3, color);
}
function mine(x, y) {
  for (let i = 0; i < 8; i++) {
    let a = (i * PI) / 4 + t * 0.45;
    box(x + 10 * cos(a) - 2, y + 10 * sin(a) - 2, 5, 5, ink);
    box(x + 10 * cos(a) - 1, y + 10 * sin(a) - 1, 3, 3, "#ed4572");
  }
  disk(x, y, 10, ink);
  disk(x, y, 8, "#5c326a");
  disk(x + 1, y + 1, 7, "#2b214e");
  box(x - 5, y - 4, 3, 2, "#b092ba");
  for (let i = -2; i <= 2; i++) {
    box(x + i - 1, y + i - 1, 3, 3, "#ff4261");
    box(x + i - 1, y - i - 1, 3, 3, "#ff4261");
  }
}
function hash(i) {
  let a = sin(i * 127.1) * 43758.5453;
  return a - floor(a);
}
function wrap(a, b) {
  return ((a % b) + b) % b;
}
function cloud(x, y, s) {
  for (let k = 0; k < 2; k++) {
    let col = k ? "#ffe7bd" : "#ffa79c";
    for (let [a, b, r] of [
      [-26, 0, 6],
      [-16, -3, 9],
      [-6, -6, 13],
      [7, -3, 8],
      [16, -1, 6],
      [24, 1, 3],
    ]) {
      let radius = R(r * s);
      for (let j = -radius; j <= -b * s; j++) {
        let u = R(Math.sqrt(radius * radius - j * j));
        if (u > 0)
          box(x + a * s - u + k * 3, y + b * s + j - k * 3, 2 * u, 1, col);
      }
    }
    box(x - 43 * s, y + 2, 37 * s, 1, col);
    box(x + 11 * s, y - 2, 26 * s, 2, col);
  }
}
function palm(x, y, s, col) {
  for (let j = 0; j < 20 * s; j++)
    box(x + 4 * s * (1 - j / (20 * s)) ** 2, y - j, 2 * s, 1, col);
  y -= 20 * s;
  for (let d of [-1, 1])
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 12 * s; j++) {
        let f = j / (12 * s);
        box(
          x + d * j * (1 - k * 0.22),
          y + s * ((8 - 5 * k) * f * f - 4 * sin(f * PI) - k * 3 * f),
          2,
          1 + sin(PI * f) * s * 2,
          col,
        );
      }
}
function background(scroll) {
  gradient(0, S + 3, ["#685ec1", "#e282af", "#ff997e", "#ffda8b"]);
  let sun = R(W * 0.77),
    r = min(40, R(W * 0.093));
  disk(sun, S - 22, r, "#ffbc74");
  disk(sun, S - 22, r - 3, "#fff4ae");
  for (let j = 1; j < 6; j++)
    box(sun - r, S - 25 + j * 5, r * 2, j < 3 ? 1 : 2, "#ffcd83");
  for (let i = 0; i < W / 85 + 2; i++)
    cloud(
      wrap(i * 103 - scroll * 0.055, W + 160) - 80,
      S * (0.35 + 0.47 * hash(i + 1)),
      0.55 + hash(i) * 0.72,
    );
  for (let i = 0; i < 6; i++) {
    let x = wrap(W * 0.61 + i * 14 - t * 3, W),
      y = S * 0.64 + sin(i * 2) * 6;
    for (let d of [-1, 1])
      for (let j = 0; j < 4; j++)
        box(
          x + d * j,
          y - j * 0.55 + sin(t * 3 + i) * j * 0.4,
          1,
          1,
          "#894972",
        );
  }
  for (let k = 0; k < 2; k++) {
    let col = k ? "#503e80" : "#ab638d";
    for (let x = 0; x < W; x++) {
      let a = x + scroll * (k ? 0.12 : 0.07);
      let h = k
        ? max(
            0,
            26 * cos(a * 0.016) - 7 + sin(a * 0.07) * 3 + sin(a * 0.14) * 2,
          )
        : 14 + sin(a * 0.038) * 7 + sin(a * 0.079) * 3 + sin(a * 0.155) * 2;
      if (h > 0) box(x, S - R(h), 1, R(h) + 2, col);
    }
  }
  for (let i = -1; i < W / 393 + 2; i++) {
    let x = 393 * i - wrap(scroll * 0.12, 393);
    palm(x + 14, S - 18, 1.25, "#503e80");
    palm(x + 35, S - 14, 0.78, "#503e80");
  }
  gradient(S, H - S, ["#29efd9", "#079eca", "#0b62a4", "#153472", "#131e50"]);
  for (let i = 0; i < W / 30; i++) {
    let x = wrap(i * 51 - scroll * 0.22, W + 100);
    c.fillStyle = "#aaffef14";
    c.beginPath();
    c.moveTo(x, S);
    c.lineTo(x + 5 + hash(i) * 26, S);
    c.lineTo(x - 74, H);
    c.lineTo(x - 90, H);
    c.fill();
  }
  for (let i = 0; i < W * 0.38; i++) {
    let x = wrap(hash(i) * W - scroll * 0.38 + t * 5, W),
      y = S + hash(i + 8) ** 2 * 27;
    box(
      x,
      y,
      3 + hash(i + 42) * 14,
      1,
      abs(x - sun) < r * hash(i + 21) ? "#fff5ab" : "#baffe958",
    );
  }
  // The sky darkens as the run heads out to sea.
  let night =
    state === "title" ? 0 : min(1, max(0, 1.8 - 1.9 * cos(distance / 1040)));
  if (night) {
    c.globalAlpha = night * 0.65;
    gradient(0, H, ["#0b0d60", "#372077", "#051458"]);
    c.globalAlpha = night;
    for (let i = 0; i < W / 7; i++) {
      let x = wrap(hash(i) * W - scroll * 0.025, W),
        y = hash(i + 23) * S * 0.76;
      sparkle(x, y, sin(t * 3 + i) > 0.86 ? 1 : 0, cream);
    }
    c.globalAlpha = 1;
  }
  for (let x = 0; x < W; x += 2) {
    let y = S + sin(x * 0.1 + t * 3) * 1.3 + sin(x * 0.24 - t * 3);
    box(x, y - 2, 2, 4, "#59fbea");
    box(x, y - 2, 2, 2, cream);
  }
  for (let i = 0; i < W / 6; i++) {
    let x = wrap(hash(i) * W - scroll * 0.49, W),
      y = H - wrap(hash(i + 9) * (H - S) + t * (3 + (i % 7)), H - S);
    box(x, y, i % 3 ? 1 : 2, 1, "#a4fffb78");
  }
  for (let k = 0; k < 2; k++) {
    let col = k ? "#0b1941" : "#192961",
      offset = scroll * (k ? 0.76 : 0.48);
    for (let x = 0; x < W; x += 2) {
      let a = x + offset,
        h = R(
          10 -
            7 * k +
            6 * sin(a * 0.049) +
            4 * sin(a * 0.11) +
            3 * cos(a * 0.3),
        );
      box(x, H - h, 2, h + 3, col);
    }
    for (let i = 0; i < W / 19 + 2; i++) {
      let x = wrap(i * 20 - offset, W + 40) - 20;
      for (let l = 0; l < 4; l++) {
        let h = R(7 + hash(i * 4 + l) * 25);
        for (let j = 0; j < h; j += 2)
          box(
            x + sin(t + j * 0.15 + i) * 2 + j * (l - 1.5) * 0.24,
            H - j,
            1 + 3 * sin((j / h) * PI),
            3,
            col,
          );
      }
    }
  }
}
