let W,
  H,
  S,
  X,
  U,
  t = 0,
  state = "title",
  best = 0,
  score = 0,
  hp = 3,
  held = false;
let y = 0,
  v = 0,
  distance = 0,
  next = 0,
  group = 0,
  chain = 0,
  immune = 0,
  ended = 0,
  record = false;
let items = [],
  particles = [],
  message = "",
  until = 0;
try {
  best = Number(localStorage.skipjackBest) || 0;
} catch {}
function resize() {
  const scale = min(
    innerWidth / 242,
    innerHeight / 260,
    max(innerWidth / 550, innerHeight / 410),
  );
  W = canvas.width = R(innerWidth / scale);
  H = canvas.height = R(innerHeight / scale);
  S = R(H * 0.575);
  X = R(W * 0.24);
  U = min(S - 42, H - S - 34, 119) / 85;
}
resize();
window.addEventListener("resize", resize);
function press() {
  if (held || (state === "over" && t - ended < 0.35)) return;
  if (state !== "play") {
    state = "play";
    score = distance = group = chain = immune = y = v = 0;
    hp = 3;
    record = false;
    next = 14;
    items = [];
    particles = [];
    until = 0;
    sound("start");
  }
  held = true;
  v = max(v, 110);
  sound("dive");
  burst(X, S + y * U, 8, "#8effff");
}
function release() {
  if (!held) return;
  held = false;
  if (state === "play" && y >= 0) {
    v = -Math.sqrt(960 * (10 + 1.86 * y));
    sound("launch");
    burst(X, S + y * U, 9, white);
  }
}
window.onkeydown = (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) press();
  }
};
window.onkeyup = (e) => {
  if (e.code === "Space") release();
};
window.onpointerdown = (e) => {
  if (e.isPrimary && e.button === 0) press();
};
window.onpointerup = window.onpointercancel = (e) => {
  if (e.isPrimary) release();
};
window.onblur = release;
window.oncontextmenu = (e) => e.preventDefault();
function burst(x, y, n, color) {
  for (let i = 0; i < n; i++)
    particles.push({
      x,
      y,
      vx: Math.random() * 120 - 80,
      vy: Math.random() * -108,
      life: 0.22 + Math.random() * 0.35,
      color,
    });
}
function add(x, y, danger = false) {
  items.push({ x, y, danger });
}
// Place each school around a common crossing time as the current speeds up.
function populate(speed) {
  while (next < distance + W + 80) {
    let g = group++,
      x = next;
    if (g === 0) {
      for (let i = 0; i < 5; i++) add(x + i * 12, 18 + i * 16);
    } else {
      let kind = g < 5 ? [0, 0, 1, 2, 3][g] : floor(hash(g + 44) * 5);
      if (kind === 0) {
        for (let i = -3; i <= 3; i++)
          add(x + i * speed * 0.14, -77 + i * i * 4.7);
        add(x, 2, true);
        if (g > 5) add(x, 76, true);
      } else if (kind === 1) {
        for (let i = -2; i <= 2; i++) add(x + i * 19, 79 - 4 * i * i);
        add(x, 0, true);
        if (g > 6) add(x, -28, true);
      } else if (kind === 2) {
        for (let i = -2; i <= 2; i++) add(x + i * 19, 0);
        add(x, 80, true);
        if (g > 5) add(x, -52, true);
      } else if (kind === 3) {
        for (let i = -2; i <= 2; i++) add(x + i * 18, 48 + i * 12);
        add(x, 0, true);
        add(x - 58, 82, true);
      } else {
        for (let i = -2; i <= 2; i++) add(x + i * 20, -22 + i * i * 3);
        add(x, 20, true);
        add(x, 78, true);
      }
    }
    next += speed * (g === 0 ? 1.52 : max(1.32, 1.98 - g * 0.024));
  }
}
function announce(str) {
  message = str;
  until = t + 1.2;
}
function update(dt) {
  t += dt;
  for (let p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);
  if (state !== "play") return;
  let speed = min(173, 105 + distance * 0.005);
  distance += dt * speed;
  immune -= dt;
  populate(speed);
  let last = y;
  // A dive cuts a flight short. Once released, the fish follows a ballistic arc.
  if (held) {
    v = min(155, v + dt * 760);
  } else if (y < 0 || v < 0) {
    v += dt * 480;
  } else {
    v = 0;
    y = 0;
  }
  y += v * dt;
  if (y > 85) {
    y = 85;
    v = 0;
  }
  if (last < 0 && y >= 0 && !held) {
    y = v = 0;
  }
  if ((last <= 0 && y > 0) || (last > 0 && y <= 0) || (last < 0 && y === 0))
    burst(X, S, 14, white);
  for (let a of items) {
    if (a.used) continue;
    let dx = a.x - distance,
      dy = (a.y - y) * U;
    if (dx < -18 && !a.danger) {
      chain = 0;
      a.used = true;
      continue;
    }
    if (dx * dx + dy * dy > (a.danger ? 14 : 17) ** 2) continue;
    if (a.danger) {
      if (immune > 0) continue;
      a.used = true;
      hp--;
      chain = 0;
      immune = 1.45;
      burst(X, S + y * U, 24, "#ff6859");
      sound("hurt");
      if (!hp) {
        state = "over";
        held = false;
        ended = t;
        record = score > best;
        best = max(best, score);
        try {
          localStorage.skipjackBest = best;
        } catch {}
        sound("over");
        break;
      }
    } else {
      a.used = true;
      chain++;
      score += min(4, 1 + floor(chain / 5));
      sound("coin", chain - 1);
      burst(X + dx, S + a.y * U, 9, yellow);
      if (chain % 10 === 0 && hp < 3) {
        hp++;
        announce("+1 LIFE");
        sound("level");
      } else if (chain % 5 === 0 && chain <= 15)
        announce("X" + (1 + chain / 5) + " BONUS");
    }
  }
  items = items.filter((a) => a.x > distance - X - 25);
}
function scoreBar() {
  star(17, 16);
  label(String(score).padStart(3, "0"), 48, 10, 2, cream, 1);
  if (state === "play") {
    for (let i = 0; i < 3; i++)
      sprite(
        [
          " xx xx ",
          "xrrxrrx",
          "xwrrrrx",
          "xrrrrrx",
          " xrrrx ",
          "  xpx  ",
          "   x   ",
        ].map((row) => (i < hp ? row : row.replace(/[rwp]/g, "v"))),
        W - 58 + i * 20,
        16,
        2,
      );
    if (chain >= 5)
      label("X" + min(4, 1 + floor(chain / 5)), 29, 31, 1, yellow, 1);
  } else {
    label("BEST", W - 72, 14, 1, cream, 1);
    label(String(best).padStart(3, "0"), W - 33, 10, 2, yellow, 1);
  }
}
function panel(x, y, w, h, color) {
  box(x + 3, y, w - 6, h, color);
  box(x, y + 3, w, h - 6, color);
  box(x + 1, y + 1, w - 2, h - 2, color);
}
function prompt(str) {
  let y = R(S + (H - S) * 0.43) + R(sin(t * 3));
  let width = str.length * 12 + 30;
  panel(R((W - width) / 2), y - 10, width, 38, ink);
  panel(R((W - width) / 2) + 3, y - 7, width - 6, 28, orange);
  panel(R((W - width) / 2) + 3, y - 7, width - 6, 25, yellow);
  box((W - width) / 2 + 7, y - 6, width - 14, 2, cream);
  label(str, W / 2, y, 2, ink);
  if (state === "title") {
    label("RELEASE TO SOAR", W / 2, y + 35, 1, cream, 1);
    if (matchMedia("(pointer:fine)").matches)
      label("SPACE OR CLICK", W / 2, y + 49, 1, "#98ecff", 1);
  }
}
function title(str) {
  let s = min(9, floor((W - 34) / (str.length * 6)), floor((S * 0.34) / 7)),
    top = R(S * 0.41 - s * 3.5);
  let bold = R(s * 0.32);
  label(str, W / 2, top + s, s, ink, 3, bold);
  label(str, W / 2, top + R(s * 0.65), s, "#c83751", 2, bold);
  label(
    str,
    W / 2,
    top,
    s,
    [white, cream, cream, "#fff6a3", "#ffe653", "#ffca32", "#ffa230"],
    3,
    bold,
  );
  for (let i of [-1, 1]) {
    let x = W / 2 + i * (str.length * 3 * s + 9);
    sparkle(x, top + s * (i === 1 ? 2 : 5), 3, cream);
    sparkle(x - i * 12, top - 7, 2, yellow);
  }
}
function render() {
  background(state === "title" ? t * 10 : distance);
  if (state === "title") {
    title("SKIPJACK");
    let x = W * 0.3,
      fy = S - 26 + sin(t * 3) * 3;
    for (let i = 1; i < 22; i++) {
      let u = i / 22;
      box(
        x - 19 - u * 46,
        fy + 4 + u * u * 24 + sin(i * 73 + t * 7) * 4,
        2 + (i % 3),
        2,
        i % 2 ? white : "#8afffa",
      );
    }
    fish(x, fy, -0.26, W > 390 ? 3 : 2);
    for (let i = 0; i < 5; i++) {
      let a = W * (0.46 + i * 0.096),
        b = S - 22 - sin(i * 0.76) * S * 0.145 + sin(t * 3 + i) * 2;
      star(a, b);
      if (sin(t * 4 - i * 2) > 0.45) sparkle(a + 7, b - 7, 2);
    }
    prompt("HOLD TO DIVE");
  } else {
    for (let a of items) {
      let x = X + a.x - distance,
        b = S + a.y * U;
      if (state === "over" || x > W + 16 || a.used) continue;
      if (a.danger) mine(x, b);
      else {
        star(x, b);
        if (sin(t * 5 + a.x) > 0.74) sparkle(x + 6, b - 7, 2);
      }
    }
    if (state === "play") {
      for (let i = 0; i < 13; i++)
        box(
          X - 10 - i * 2,
          S + y * U - v * 0.015 * i * U + sin(i * 61 + t * 12) * 3,
          2,
          2,
          "#ffffff94",
        );
      // Show the path a release at this depth would take.
      if (held && y > 0) {
        let launch = Math.sqrt(960 * (10 + 1.86 * y));
        for (let i = 1; i < 21; i++) {
          let f = i * 0.071,
            h = y - launch * f + 240 * f * f;
          if (f > launch / 480 && h > 0) break;
          let x = X + f * min(173, 105 + distance * 0.005);
          box(x - 1, S + h * U - 1, 3, 3, "#17316370");
          box(x, S + h * U, 2, 2, white);
        }
      }
      if (immune <= 0 || floor(t * 10) % 2)
        fish(X, S + y * U, Math.atan(v * 0.005), 1);
      if (until > t) label(message, W / 2, 33, 1, yellow, 1);
      else if (distance < 94)
        label(
          held ? "RELEASE TO SOAR" : "HOLD TO DIVE",
          W / 2,
          35,
          1,
          cream,
          1,
        );
      else if (distance < 390) label("DODGE THE MINES", W / 2, 35, 1, cream, 1);
    } else {
      title("WIPEOUT");
      label(
        (record ? "NEW BEST " : "SCORE ") + score,
        W / 2,
        S * 0.78,
        2,
        yellow,
        2,
      );
      prompt("TRY AGAIN");
    }
  }
  for (let p of particles) box(p.x, p.y, p.life * 6, p.life * 6, p.color);
  scoreBar();
  if (
    (state === "play" && immune > 1.27) ||
    (state === "over" && t - ended < 0.16)
  )
    box(0, 0, W, H, "#ff60604a");
}
let previous = performance.now();
function frame(now) {
  let dt = min(0.06, (now - previous) / 1000);
  previous = now;
  while (dt > 0) {
    let step = min(dt, 1 / 120);
    update(step);
    dt -= step;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
