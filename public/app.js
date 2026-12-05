const form = document.querySelector("#checker");
const input = document.querySelector("#repo");
const field = document.querySelector("#field");
const verdict = document.querySelector("#verdict");
const detail = document.querySelector("#detail");
const sound = document.querySelector("#sound");
const flowers = document.querySelector(".flowers");
const slop = document.querySelector(".slop");
const splash = document.querySelector(".splash");

let active;
let audio;
let muted = false;
let audioSequence;
let clips;
const animalSounds = ["pig-squeal", "pig-grunt", "pig-snort"];

function unlockSound() {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  void audio.resume().catch(() => {});
  clips ??= Promise.all(
    animalSounds.map(async (name) => {
      const response = await fetch(`/${name}.wav`);
      if (!response.ok) throw new Error("Pig recording unavailable");
      return audio.decodeAudioData(await response.arrayBuffer());
    }),
  ).catch(() => {
    clips = undefined;
    return null;
  });
}

sound.addEventListener("click", () => {
  muted = !muted;
  sound.setAttribute("aria-pressed", String(!muted));
  sound.textContent = muted ? "Sound off" : "Sound on";
  if (muted) audioSequence?.abort();
  else unlockSound();
});

async function soundEntrance(signal) {
  if (muted || !audio) return;
  audioSequence?.abort();
  audioSequence = new AbortController();
  const playback = AbortSignal.any([signal, audioSequence.signal]);
  const start = audio.currentTime;
  const recordings = await clips;
  if (!recordings || playback.aborted) return;
  const [squeal, grunt, snort] = recordings;
  const sequence = [
    [squeal, 0.74, 0.46, -0.47, 1],
    [snort, 1.23, 0.34, 0.44, 0.98],
    [grunt, 1.82, 0.31, -0.37, 1],
    [snort, 2.46, 0.25, 0.42, 0.91],
    [grunt, 3.11, 0.22, 0.38, 0.89],
  ];
  const sources = sequence.map(([buffer, offset, volume, pan, rate]) => {
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    const stereo = audio.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    stereo.pan.value = pan;
    source.connect(gain).connect(stereo).connect(audio.destination);
    const at = start + offset;
    source.start(
      Math.max(at, audio.currentTime),
      Math.min(buffer.duration, Math.max(0, audio.currentTime - at)),
    );
    return source;
  });
  playback.addEventListener(
    "abort",
    () => sources.forEach((source) => source.stop()),
    { once: true },
  );
}

function addFeed() {
  const mash = document.createElement("i");
  mash.className = "mash";
  slop.append(mash);

  const scraps = [
    ["leaf", 13, 27, 19, -22],
    ["rind", 34, 16, 15, 17],
    ["grain", 24, 61, 6, 37],
    ["grain", 29, 45, 5, -32],
    ["chunk", 45, 53, 12, 48],
    ["leaf", 63, 38, 23, 25],
    ["grain", 72, 25, 6, -16],
    ["rind", 78, 43, 13, -19],
    ["chunk", 90, 39, 10, -29],
    ["grain", 54, 25, 5, 41],
    ["leaf", 47, 17, 16, -33],
    ["grain", 85, 25, 5, -41],
    ["rind", 51, 43, 13, -12],
    ["chunk", 56, 59, 10, 25],
    ["grain", 42, 30, 6, 35],
    ["grain", 61, 66, 6, -24],
  ];
  for (const [kind, x, y, size, angle] of scraps) {
    const scrap = document.createElement("i");
    scrap.className = `scrap ${kind}`;
    scrap.style.cssText = `--x:${x}%;--y:${y}%;--size:${size}px;--angle:${angle}deg`;
    mash.append(scrap);
  }

  // A heavy first pour, then smaller scraps with different silhouettes.
  const pieces = [
    ["ribbon", 28, 24, 29, -38, -14, 0, 510, "#82713c", "36% 53% 44% 30%"],
    ["ribbon", 49, 19, 34, 19, 34, 110, 590, "#9b773a", "65% 24% 56% 30%"],
    ["rind", 13, 12, 13, -66, -140, 165, 500, "#cf9c53", "12% 65% 45% 38%"],
    ["dollop", 65, 13, 18, 74, 94, 185, 480, "#665b30", "48% 35% 28% 50%"],
    ["kernel", 51, 5, 9, -32, 127, 295, 460, "#d8aa4d", "49% 46% 53% 28%"],
    ["rind", 39, 10, 14, 62, -70, 385, 475, "#bb884a", "64% 24% 55% 33%"],
    ["kernel", 75, 6, 10, 100, 51, 430, 410, "#cc884a", "30% 70% 42% 54%"],
  ];
  for (const [
    kind,
    x,
    width,
    height,
    drift,
    angle,
    delay,
    fall,
    fill,
    shape,
  ] of pieces) {
    const piece = document.createElement("i");
    piece.className = `feed ${kind}`;
    piece.style.cssText = `--x:${x}%;--w:${width}%;--h:${height}%;--drift:${drift}px;--angle:${angle}deg;--delay:${delay}ms;--fall:${fall}ms;--fill:${fill};--shape:${shape}`;
    slop.append(piece);
  }

  for (let index = 0; index < 18; index++) {
    const droplet = document.createElement("i");
    const direction = index % 2 ? 1 : -1;
    const spread = 11 + Math.random() * 54;
    const size = 3 + Math.random() * 8;
    const fill = ["#745e30", "#ad8742", "#c6a05d"][index % 3];
    droplet.className = "droplet";
    droplet.style.cssText = `--x:${26 + Math.random() * 49}%;--w:${size}px;--h:${size * 1.15}px;--dx:${direction * spread}px;--dy:${-14 - Math.random() * 46}px;--end:${direction * (spread + 16)}px;--delay:${(index < 12 ? 385 : 610) + Math.random() * 100}ms;--fill:${fill}`;
    splash.append(droplet);
  }
}

async function animatePigs(signal) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const poses = [...field.querySelectorAll(".pig-pose")];
  const sprite = poses[0].querySelector("img");
  try {
    await sprite.decode();
  } catch {
    return;
  }
  if (signal.aborted) return;

  const pigs = poses.map((pose) => ({
    pose,
    context: pose.querySelector("canvas").getContext("2d"),
    feeding: null,
  }));
  if (!pigs.every(({ context }) => context)) return;

  const width = pigs[0].context.canvas.width;
  const height = pigs[0].context.canvas.height;
  const texture = document.createElement("canvas");
  texture.width = width;
  texture.height = height;
  texture.getContext("2d").drawImage(sprite, 0, 0, width, height);

  // Every strip meets the next at the same displaced edge. The shoulder
  // stays fixed and the bend increases gradually toward the snout.
  const strip = 12;
  const weights = Array.from({ length: width / strip + 1 }, (_, i) => {
    const t = Math.max(0, Math.min(1, ((i * strip) / width - 0.49) / 0.47));
    return t * t * (3 - 2 * t);
  });

  let frame;
  function draw() {
    for (const { pose, context, feeding } of pigs) {
      const phase = feeding.effect.getComputedTiming().progress;
      if (phase === null) continue;
      const dip = Math.sin(Math.PI * phase) ** 2;
      const chew = Math.sin(phase * Math.PI * 14);
      const nod =
        dip * (11 + 4 * chew) - 5 * Math.exp(-((phase - 0.78) ** 2) / 0.004);
      context.resetTransform();
      context.clearRect(0, 0, width, height);
      for (let i = 0; i < weights.length - 1; i++) {
        const x = i * strip;
        const y = nod * weights[i];
        const slope = (nod * (weights[i + 1] - weights[i])) / strip;
        context.setTransform(1, slope, 0, 1, 0, y - x * slope);
        context.drawImage(texture, x, 0, strip, height, x, 0, strip, height);
      }
      pose.classList.add("deforming");
    }
    frame = requestAnimationFrame(draw);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    for (const pose of poses) pose.classList.remove("deforming");
    if (!reducedMotion.matches) {
      // CSS recreates its animation when motion is re-enabled.
      for (const pig of pigs) {
        pig.feeding = pig.pose
          .getAnimations()
          .find((animation) => animation.animationName === "root-feed");
      }
      if (pigs.every(({ feeding }) => feeding))
        frame = requestAnimationFrame(draw);
    }
  }

  reducedMotion.addEventListener("change", updateMotion, { signal });
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(frame);
      for (const pose of poses) pose.classList.remove("deforming");
    },
    { once: true },
  );
  updateMotion();
}

function display(state, title, message) {
  delete field.dataset.state;
  slop.replaceChildren();
  splash.replaceChildren();
  flowers.replaceChildren();
  // Force a style update so consecutive results replay the entrance.
  if (state === "slop") void field.offsetWidth;
  field.dataset.state = state;
  verdict.textContent = title;
  detail.replaceChildren(message);

  if (state === "slop") {
    addFeed();
    void animatePigs(active.signal);
    void soundEntrance(active.signal);
  }
  if (state === "flowers") growFlowers();
}

function growFlowers() {
  const bouquet = [
    [14, 45, 0, 23, -18, "daisy"],
    [24, 62, 105, 30, -11, "poppy"],
    [32, 38, 270, 22, -17, "marigold"],
    [40, 79, 155, 31, -5, "daisy"],
    [51, 57, 330, 27, 7, "marigold"],
    [57, 84, 75, 33, 8, "poppy"],
    [66, 42, 360, 23, 14, "daisy"],
    [73, 69, 220, 29, 14, "marigold"],
    [84, 48, 310, 25, 22, "poppy"],
  ];
  for (const [x, height, delay, size, lean, species] of bouquet) {
    const stem = document.createElement("div");
    stem.className = `bloom ${species}`;
    stem.style.cssText = `--x:${x}%;--h:${height}px;--delay:${delay}ms;--size:${size}px;--lean:${lean}deg`;

    const shoot = document.createElement("div");
    shoot.className = "shoot";
    const blossom = document.createElement("div");
    blossom.className = "blossom";
    shoot.append(blossom);
    stem.append(shoot);
    flowers.append(stem);
  }
}

function start() {
  active?.abort();
  active = new AbortController();
  unlockSound();
  return active.signal;
}

async function submit() {
  const signal = start();
  display(
    "loading",
    "Checking GitHub…",
    "Reading public contributors and recent commit credits.",
  );
  try {
    const response = await fetch(
      `/api/check?${new URLSearchParams({ url: input.value })}`,
      { signal },
    );
    const data = await response.json();
    if (signal.aborted) return;
    if (!response.ok) {
      display("error", "Couldn’t check that repo", data.error);
      return;
    }
    const summary = `${data.repo} · ${data.count} contributor${data.count === 1 ? "" : "s"} · ${data.commitsChecked} recent commit${data.commitsChecked === 1 ? "" : "s"}`;
    if (data.matches.length) {
      const notes = document.createDocumentFragment();
      notes.append(summary);
      for (const { login, credit, sha } of data.matches) {
        notes.append(" · ");
        if (sha) {
          const link = document.createElement("a");
          link.href = `https://github.com/${data.repo}/commit/${sha}`;
          link.textContent = `${credit} (co-author)`;
          notes.append(link);
        } else {
          notes.append(login ? `@${login}` : `${credit} (co-author)`);
        }
      }
      display("slop", "Slop in the trough!", notes);
    } else {
      display(
        "flowers",
        "Flowers in the trough",
        `${summary} · No known AI accounts or co-author credits found.`,
      );
    }
  } catch {
    if (!signal.aborted)
      display(
        "error",
        "Couldn’t check that repo",
        "The server could not be reached. Try again.",
      );
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  void submit();
});

for (const button of document.querySelectorAll("[data-demo]")) {
  button.addEventListener("click", () => {
    start();
    const state = button.dataset.demo;
    display(
      state,
      state === "slop" ? "Slop in the trough!" : "Flowers in the trough",
      "Demo animation.",
    );
  });
}

function isLinkDrag(event) {
  return [...event.dataTransfer.types].some(
    (type) => type === "text/uri-list" || type === "text/plain",
  );
}

window.addEventListener("dragover", (event) => {
  if (!isLinkDrag(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
  form.classList.add("drag");
});
window.addEventListener("dragleave", (event) => {
  if (!event.relatedTarget) form.classList.remove("drag");
});
window.addEventListener("dragend", () => form.classList.remove("drag"));
window.addEventListener("drop", (event) => {
  form.classList.remove("drag");
  if (!isLinkDrag(event)) return;
  event.preventDefault();
  const url = event.dataTransfer
    .getData("text/uri-list")
    .split(/\r?\n/)
    .find((line) => line && !line.startsWith("#"));
  input.value = url || event.dataTransfer.getData("text/plain").trim();
  if (input.value) void submit();
});

window.addEventListener("paste", (event) => {
  if (
    event.target instanceof Element &&
    event.target.closest("input, textarea, [contenteditable]")
  )
    return;
  const url = event.clipboardData?.getData("text/plain").trim();
  if (!url || !/^https:\/\/github\.com\//i.test(url)) return;
  event.preventDefault();
  input.value = url;
  void submit();
});
