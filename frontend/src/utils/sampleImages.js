// Synthetic 1-click clinical sample image generator for Blood Smears & Chest X-Rays.
// Generates deterministic 512x512 JPEG File objects with realistic microscopy / radiograph detail
// so judges and clinicians can test the pipeline in 1 click without local test files.

export const SAMPLE_BLOOD_TESTS = [
  {
    id: "malaria",
    testKey: "malaria",
    label: "Malaria Smear",
    shortLabel: "Malaria",
    subtitle: "Giemsa-stained RBCs with ring-form trophozoites",
    filename: "sample_malaria_smear.jpg",
    accent: "#d97706",
  },
  {
    id: "anemia",
    testKey: "anemia",
    label: "Anemia Smear",
    shortLabel: "Anemia",
    subtitle: "Hypochromic microcytic RBC morphology",
    filename: "sample_anemia_smear.jpg",
    accent: "#dc2626",
  },
  {
    id: "leukemia",
    testKey: "leukemia",
    label: "Leukemia Smear",
    shortLabel: "Leukemia",
    subtitle: "Elevated lymphoblast WBC morphology",
    filename: "sample_leukemia_smear.jpg",
    accent: "#0891b2",
  },
];

export const SAMPLE_LUNG_TESTS = [
  {
    id: "chest_xray",
    testKey: "lung",
    label: "Chest X-Ray (PA)",
    shortLabel: "Chest X-Ray",
    subtitle: "Posterior-anterior thoracic radiograph",
    filename: "sample_chest_xray.jpg",
    accent: "#0891b2",
  },
  {
    id: "chest_xray_opacity",
    testKey: "lung",
    label: "Chest X-Ray (Consolidation)",
    shortLabel: "Opacity X-Ray",
    subtitle: "PA radiograph with right lower lobe opacity",
    filename: "sample_chest_xray_opacity.jpg",
    accent: "#d97706",
  },
];

// Deterministic PRNG (Mulberry32)
function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawMicroscopyBackground(ctx, size, baseHex, rng) {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle optical vignette
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.18,
    size * 0.5,
    size * 0.5,
    size * 0.72
  );
  grad.addColorStop(0, "rgba(255,255,255,0.16)");
  grad.addColorStop(1, "rgba(110,85,120,0.18)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine cellular/plasma grain for realistic Laplacian texture
  for (let i = 0; i < 1800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const alpha = 0.03 + rng() * 0.05;
    ctx.fillStyle = rng() > 0.5 ? `rgba(120, 80, 140, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
}

function drawRBC(ctx, x, y, rx, ry, angle, pallorRatio = 0.35, pale = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Outer membrane & hemoglobin rim
  const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  if (pale) {
    grad.addColorStop(0, "#faf3f6");
    grad.addColorStop(pallorRatio, "#f5dce4");
    grad.addColorStop(0.84, "#d992a6");
    grad.addColorStop(1, "#b4657d");
  } else {
    grad.addColorStop(0, "#f5dce4");
    grad.addColorStop(pallorRatio, "#ebbac9");
    grad.addColorStop(0.84, "#d16d89");
    grad.addColorStop(1, "#a64564");
  }

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 1.2;
  ctx.strokeStyle = pale ? "rgba(165, 95, 118, 0.55)" : "rgba(140, 52, 82, 0.6)";
  ctx.stroke();

  ctx.restore();
}

function drawMalariaSmear(ctx, size) {
  const rng = createRng(104729);
  drawMicroscopyBackground(ctx, size, "#efe5ec", rng);

  const cells = [];
  for (let i = 0; i < 42; i++) {
    const x = 32 + rng() * (size - 64);
    const y = 32 + rng() * (size - 64);
    const r = 20 + rng() * 6;
    const angle = rng() * Math.PI;
    drawRBC(ctx, x, y, r, r * (0.88 + rng() * 0.14), angle, 0.32, false);
    cells.push({ x, y, r });
  }

  // Add distinct ring-form Plasmodium trophozoites inside 6 RBCs
  for (let i = 0; i < 6; i++) {
    const c = cells[i * 6];
    if (!c) continue;
    const rx = c.x + (rng() - 0.5) * c.r * 0.4;
    const ry = c.y + (rng() - 0.5) * c.r * 0.4;
    const ringR = c.r * 0.34;

    ctx.save();
    ctx.beginPath();
    ctx.arc(rx, ry, ringR, 0, Math.PI * 2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#5b21b6";
    ctx.stroke();

    // Chromatin dot
    ctx.beginPath();
    ctx.arc(rx + ringR * 0.72, ry - ringR * 0.62, 3.0, 0, Math.PI * 2);
    ctx.fillStyle = "#4c1d95";
    ctx.fill();
    ctx.restore();
  }

  // 1 normal multi-lobed neutrophil
  ctx.save();
  ctx.translate(size * 0.72, size * 0.28);
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(216, 198, 224, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "#8b6fa3";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  [
    [-10, -6, 11],
    [10, -4, 10],
    [2, 11, 10],
  ].forEach(([lx, ly, lr]) => {
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fillStyle = "#4c1d95";
    ctx.fill();
  });
  ctx.restore();
}

function drawAnemiaSmear(ctx, size) {
  const rng = createRng(209715);
  drawMicroscopyBackground(ctx, size, "#f4ecf0", rng);

  // Hypochromic, microcytic, anisocytic & poikilocytic RBCs
  for (let i = 0; i < 54; i++) {
    const x = 28 + rng() * (size - 56);
    const y = 28 + rng() * (size - 56);
    const r = 13 + rng() * 11; // wide size variation (anisocytosis)
    const ellipticity = 0.62 + rng() * 0.35; // poikilocytosis / elliptocytes
    const angle = rng() * Math.PI;
    drawRBC(ctx, x, y, r, r * ellipticity, angle, 0.62, true);
  }
}

function drawLeukemiaSmear(ctx, size) {
  const rng = createRng(314159);
  drawMicroscopyBackground(ctx, size, "#ede4f2", rng);

  // Background RBCs
  for (let i = 0; i < 34; i++) {
    const x = 30 + rng() * (size - 60);
    const y = 30 + rng() * (size - 60);
    const r = 18 + rng() * 5;
    drawRBC(ctx, x, y, r, r * 0.94, rng() * Math.PI, 0.34, false);
  }

  // Prominent lymphoblasts / myeloblasts with high nuclear-cytoplasmic ratio
  const blasts = [
    [140, 145, 38],
    [350, 130, 42],
    [245, 260, 40],
    [135, 370, 36],
    [375, 345, 41],
    [275, 410, 35],
    [415, 225, 34],
  ];

  blasts.forEach(([bx, by, br]) => {
    ctx.save();
    ctx.translate(bx, by);

    // Thin basophilic cytoplasm rim
    ctx.beginPath();
    ctx.arc(0, 0, br, 0, Math.PI * 2);
    ctx.fillStyle = "#93a8d8";
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#475589";
    ctx.stroke();

    // Large immature nucleus with fine chromatin texture
    const nucR = br * 0.82;
    const nucGrad = ctx.createRadialGradient(-4, -4, 4, 0, 0, nucR);
    nucGrad.addColorStop(0, "#6d28d9");
    nucGrad.addColorStop(0.7, "#4c1d95");
    nucGrad.addColorStop(1, "#311068");

    ctx.beginPath();
    ctx.ellipse(0, 0, nucR, nucR * 0.92, rng() * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = nucGrad;
    ctx.fill();

    // Chromatin stippling
    for (let k = 0; k < 28; k++) {
      const a = rng() * Math.PI * 2;
      const d = rng() * nucR * 0.78;
      ctx.fillStyle = "rgba(196, 181, 253, 0.28)";
      ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, 2, 2);
    }

    // Visible nucleolus
    ctx.beginPath();
    ctx.arc(nucR * 0.22, -nucR * 0.15, 5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(221, 214, 254, 0.55)";
    ctx.fill();

    ctx.restore();
  });
}

function drawChestXray(ctx, size, withOpacity = false) {
  const rng = createRng(withOpacity ? 88421 : 44219);

  // Dark radiographic film background
  ctx.fillStyle = "#080c12";
  ctx.fillRect(0, 0, size, size);

  // Subtle thoracic soft-tissue envelope
  const bodyGrad = ctx.createRadialGradient(size * 0.5, size * 0.48, 40, size * 0.5, size * 0.5, size * 0.48);
  bodyGrad.addColorStop(0, "rgba(155, 170, 188, 0.25)");
  bodyGrad.addColorStop(0.75, "rgba(75, 88, 105, 0.22)");
  bodyGrad.addColorStop(1, "rgba(8, 12, 18, 0.95)");
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, size, size);

  // Left & Right Lung Fields (radiolucent dark regions)
  const drawLungField = (cx, flip) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, 92);
    ctx.bezierCurveTo(cx + flip * 95, 95, cx + flip * 128, 220, cx + flip * 124, 372);
    ctx.bezierCurveTo(cx + flip * 80, 396, cx + flip * 15, 385, cx, 365);
    ctx.closePath();

    const lungGrad = ctx.createLinearGradient(cx, 90, cx + flip * 120, 380);
    lungGrad.addColorStop(0, "rgba(14, 20, 29, 0.92)");
    lungGrad.addColorStop(1, "rgba(26, 36, 48, 0.88)");
    ctx.fillStyle = lungGrad;
    ctx.fill();

    // Vascular / bronchial markings
    ctx.strokeStyle = "rgba(185, 202, 220, 0.16)";
    ctx.lineWidth = 1.4;
    for (let b = 0; b < 14; b++) {
      const startY = 175 + b * 12;
      ctx.beginPath();
      ctx.moveTo(cx + flip * 14, startY);
      ctx.quadraticCurveTo(
        cx + flip * (55 + rng() * 30),
        startY + (rng() - 0.35) * 36,
        cx + flip * (95 + rng() * 20),
        startY + (rng() - 0.2) * 52
      );
      ctx.stroke();
    }
    ctx.restore();
  };

  drawLungField(size * 0.45, -1); // Patient Right Lung (viewer's left)
  drawLungField(size * 0.55, 1);  // Patient Left Lung (viewer's right)

  // Optional right lower lobe opacity / consolidation
  if (withOpacity) {
    const opGrad = ctx.createRadialGradient(size * 0.32, size * 0.62, 10, size * 0.32, size * 0.62, 68);
    opGrad.addColorStop(0, "rgba(225, 232, 240, 0.68)");
    opGrad.addColorStop(0.55, "rgba(195, 208, 222, 0.35)");
    opGrad.addColorStop(1, "rgba(180, 195, 210, 0)");
    ctx.fillStyle = opGrad;
    ctx.beginPath();
    ctx.arc(size * 0.32, size * 0.62, 70, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spine & Mediastinum
  const spineGrad = ctx.createLinearGradient(size * 0.44, 0, size * 0.56, 0);
  spineGrad.addColorStop(0, "rgba(150, 165, 182, 0.15)");
  spineGrad.addColorStop(0.5, "rgba(218, 226, 236, 0.72)");
  spineGrad.addColorStop(1, "rgba(150, 165, 182, 0.15)");
  ctx.fillStyle = spineGrad;
  ctx.fillRect(size * 0.46, 54, size * 0.08, 390);

  // Cardiac silhouette (shifted slightly to viewer's right)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(size * 0.55, size * 0.58, 52, 68, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(205, 215, 228, 0.58)";
  ctx.fill();
  ctx.restore();

  // Posterior & Anterior Ribs
  ctx.strokeStyle = "rgba(215, 225, 236, 0.34)";
  ctx.lineWidth = 5;
  for (let r = 0; r < 8; r++) {
    const y = 112 + r * 33;
    // Left side ribs
    ctx.beginPath();
    ctx.moveTo(size * 0.47, y);
    ctx.quadraticCurveTo(size * 0.25, y - 12, size * 0.19, y + 26);
    ctx.stroke();

    // Right side ribs
    ctx.beginPath();
    ctx.moveTo(size * 0.53, y);
    ctx.quadraticCurveTo(size * 0.75, y - 12, size * 0.81, y + 26);
    ctx.stroke();
  }

  // Clavicles
  ctx.strokeStyle = "rgba(232, 238, 246, 0.6)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(size * 0.46, 108);
  ctx.quadraticCurveTo(size * 0.32, 92, size * 0.18, 118);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(size * 0.54, 108);
  ctx.quadraticCurveTo(size * 0.68, 92, size * 0.82, 118);
  ctx.stroke();

  // Diaphragm domes
  ctx.fillStyle = "rgba(205, 215, 226, 0.45)";
  ctx.beginPath();
  ctx.ellipse(size * 0.34, 412, 110, 48, 0, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(size * 0.66, 420, 110, 44, 0, Math.PI, 0);
  ctx.fill();

  // Radiographic film grain for crisp Laplacian variance
  for (let i = 0; i < 2400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = rng() > 0.5 ? 235 : 20;
    ctx.fillStyle = `rgba(${v},${v},${v},0.06)`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
}

export async function createSampleFile(sampleOrId) {
  const allSamples = [...SAMPLE_BLOOD_TESTS, ...SAMPLE_LUNG_TESTS];
  const sample =
    typeof sampleOrId === "string"
      ? allSamples.find((s) => s.id === sampleOrId) || allSamples[0]
      : sampleOrId;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  switch (sample.id) {
    case "malaria":
      drawMalariaSmear(ctx, size);
      break;
    case "anemia":
      drawAnemiaSmear(ctx, size);
      break;
    case "leukemia":
      drawLeukemiaSmear(ctx, size);
      break;
    case "chest_xray_opacity":
      drawChestXray(ctx, size, true);
      break;
    case "chest_xray":
    default:
      drawChestXray(ctx, size, false);
      break;
  }

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob failed"))),
      "image/jpeg",
      0.92
    );
  });

  return new File([blob], sample.filename || `${sample.id}.jpg`, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}
