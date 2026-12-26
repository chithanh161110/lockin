(function () {
  const E = window.LockIn;

  // 36 Unique Multi-Color Worlds (4-5 colors each, zero dull monochrome!)
  const PLANETS = [
    { name: 'Aurelia-III',   type: 'Bioluminescent Oasis',   c: ['#0a2540', '#0e7490', '#10b981', '#fde047', '#ecfeff'], atmo: '#22d3ee', ring: false, band: 0 },
    { name: 'Pyraxis-IV',    type: 'Molten Obsidian',        c: ['#18101c', '#4c1d3d', '#dc2626', '#f97316', '#fde047'], atmo: '#fb923c', ring: false, band: 0 },
    { name: 'Zephyria-IX',   type: 'Banded Gas Giant',       c: ['#1e1b4b', '#4338ca', '#818cf8', '#f5d0fe', '#38bdf8'], atmo: '#a78bfa', ring: true,  band: 1 },
    { name: 'Cryon-7',       type: 'Glacial Aurora',         c: ['#0f172a', '#1d4ed8', '#38bdf8', '#a7f3d0', '#ffffff'], atmo: '#60a5fa', ring: false, band: 0 },
    { name: 'Vespera-I',     type: 'Amethyst Canyon',        c: ['#1e102e', '#6b21a8', '#c026d3', '#f472b6', '#fef3c7'], atmo: '#f472b6', ring: true,  band: 0 },
    { name: 'Helios-II',     type: 'Solar Dune World',       c: ['#2b1407', '#9a3412', '#ea580c', '#fbbf24', '#fef08a'], atmo: '#fbbf24', ring: false, band: 1 },
    { name: 'Kepler-12',     type: 'Jade Reef Planet',       c: ['#06202a', '#0f766e', '#2dd4bf', '#a3e635', '#f0fdf4'], atmo: '#34d399', ring: false, band: 0 },
    { name: 'Kronos-V',      type: 'Ringed Amber Giant',     c: ['#27160c', '#78350f', '#d97706', '#fcd34d', '#fffbeb'], atmo: '#fbbf24', ring: true,  band: 1 },
    { name: 'Caelum-IX',     type: 'Cobalt Storm Sphere',    c: ['#08142b', '#1e3a8a', '#2563eb', '#22d3ee', '#e0f2fe'], atmo: '#38bdf8', ring: false, band: 1 },
    { name: 'Verdantis',     type: 'Emerald Jungle',         c: ['#052e16', '#15803d', '#4ade80', '#facc15', '#dcfce7'], atmo: '#4ade80', ring: false, band: 0 },
    { name: 'Opalus-8',      type: 'Rose Quartz Desert',     c: ['#2a0e1d', '#9d174d', '#f43f5e', '#fda4af', '#fff1f2'], atmo: '#fb7185', ring: true,  band: 0 },
    { name: 'Nivalis',       type: 'Permafrost Crystal',     c: ['#0c192c', '#1e40af', '#60a5fa', '#bae6fd', '#ffffff'], atmo: '#93c5fd', ring: true,  band: 0 },
    { name: 'Ignis-7',       type: 'Volcanic Forge',         c: ['#1c1917', '#7f1d1d', '#ef4444', '#fb923c', '#fef9c3'], atmo: '#f87171', ring: false, band: 0 },
    { name: 'Aetheris',      type: 'Iridescent Nebula Core', c: ['#140d2b', '#4f46e5', '#06b6d4', '#f472b6', '#f8fafc'], atmo: '#c084fc', ring: true,  band: 1 },
    { name: 'Solstice',      type: 'Golden Archipelago',     c: ['#0d2238', '#0284c7', '#f59e0b', '#fde047', '#ffffff'], atmo: '#38bdf8', ring: false, band: 0 },
    { name: 'Lyra-8',        type: 'Turquoise Mirage',       c: ['#042f2e', '#0d9488', '#22d3ee', '#67e8f9', '#f0fdfa'], atmo: '#2dd4bf', ring: false, band: 1 },
    { name: 'Vulcan-X',      type: 'Crimson Caldera',        c: ['#1a0b0e', '#881337', '#e11d48', '#fb7185', '#fde68a'], atmo: '#f43f5e', ring: false, band: 0 },
    { name: 'Hyperion',      type: 'Violet Gas Crown',       c: ['#1a0f33', '#5b21b6', '#8b5cf6', '#c4b5fd', '#67e8f9'], atmo: '#a78bfa', ring: true,  band: 1 },
    { name: 'Thalassa',      type: 'Deep Abyssal Ocean',     c: ['#030b1c', '#0c4a6e', '#0284c7', '#38bdf8', '#e0f2fe'], atmo: '#0ea5e9', ring: false, band: 0 },
    { name: 'Astria-IV',     type: 'Saffron Highland',       c: ['#291808', '#854d0e', '#eab308', '#84cc16', '#fefce8'], atmo: '#facc15', ring: false, band: 0 },
    { name: 'Nebulon',       type: 'Prism Swirl Giant',      c: ['#1e1b4b', '#db2777', '#7c3aed', '#22d3ee', '#fdf4ff'], atmo: '#e879f9', ring: true,  band: 1 },
    { name: 'Boreal-X',      type: 'Polar Mint Tundra',      c: ['#0a1929', '#0f766e', '#34d399', '#a7f3d0', '#f8fafc'], atmo: '#34d399', ring: false, band: 0 },
    { name: 'Caldera-II',    type: 'Basalt Ember',           c: ['#111827', '#451a03', '#b45309', '#f97316', '#fef3c7'], atmo: '#fb923c', ring: false, band: 0 },
    { name: 'Orionis',       type: 'Sapphire Cloudscape',    c: ['#09132e', '#1d4ed8', '#3b82f6', '#93c5fd', '#ffffff'], atmo: '#60a5fa', ring: true,  band: 1 },
    { name: 'Cyrene',        type: 'Coral Atoll',            c: ['#072636', '#0e7490', '#f472b6', '#fb7185', '#fef9c3'], atmo: '#f472b6', ring: false, band: 0 },
    { name: 'Chronos-VI',    type: 'Bronze Ringed Titan',    c: ['#1f140d', '#713f12', '#ca8a04', '#fde047', '#f5f5f4'], atmo: '#eab308', ring: true,  band: 1 },
    { name: 'Elysium',       type: 'Luminous Meadow',        c: ['#062c22', '#059669', '#34d399', '#bef264', '#ecfdf5'], atmo: '#34d399', ring: false, band: 0 },
    { name: 'Obsidia',       type: 'Shadow Magma',           c: ['#09090b', '#27272a', '#991b1b', '#f87171', '#fde047'], atmo: '#ef4444', ring: false, band: 0 },
    { name: 'Vega-IV',       type: 'Ultraviolet Steppe',     c: ['#1b0a2e', '#6d28d9', '#a855f7', '#e879f9', '#f5d0fe'], atmo: '#c084fc', ring: false, band: 0 },
    { name: 'Glaciara',      type: 'Diamond Iceberg',        c: ['#0f172a', '#334155', '#38bdf8', '#e0f2fe', '#ffffff'], atmo: '#7dd3fc', ring: true,  band: 0 },
    { name: 'Jovian-V',      type: 'Terracotta Storm',       c: ['#29110c', '#9a3412', '#f97316', '#fdba74', '#fff7ed'], atmo: '#fb923c', ring: true,  band: 1 },
    { name: 'Sylva-IV',      type: 'Moss & Gold Sanctuary',  c: ['#0a2614', '#166534', '#22c55e', '#facc15', '#f7fee7'], atmo: '#4ade80', ring: false, band: 0 },
    { name: 'Gaia-9',        type: 'Azure Continent',        c: ['#08203e', '#0369a1', '#10b981', '#a3e635', '#ffffff'], atmo: '#38bdf8', ring: false, band: 0 },
    { name: 'Magma-IX',      type: 'Sunfire Core',           c: ['#240709', '#991b1b', '#ef4444', '#fbbf24', '#ffffff'], atmo: '#fbbf24', ring: false, band: 0 },
    { name: 'Frostia',       type: 'Lavender Glacier',       c: ['#16132b', '#4338ca', '#818cf8', '#e0e7ff', '#ffffff'], atmo: '#a5b4fc', ring: false, band: 0 },
    { name: 'Eden-Prime',    type: 'Prism Biosphere',        c: ['#082838', '#0891b2', '#34d399', '#fde047', '#ffffff'], atmo: '#22d3ee', ring: true,  band: 0 }
  ];

  const TEX_W = 160;
  const TEX_H = 80;

  let explorerOpen = false;
  let viewYear = new Date().getFullYear();
  let viewMonth = new Date().getMonth() + 1;
  let selectedDateKey = E.todayKey();

  // Rotation & interaction state
  let rotY = 0.4, rotX = 0.25;
  let targetRotY = null, targetRotX = null;
  let miniRotY = 0.2;
  let dragging = false;
  let dragStart = null;
  let dragMoved = false;
  let animRaf = null;
  let miniRaf = null;

  // Texture cache
  let cachedSig = '';
  let texRGB = null;    // Uint8Array(TEX_W * TEX_H * 3)
  let texDay = null;    // Uint8Array(TEX_W * TEX_H)
  let texEdge = null;   // Uint8Array(TEX_W * TEX_H)
  let fibPts = [];
  let offCanvas = null;
  let offCtx = null;
  let offImg = null;

  function hexToRgbArr(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function lerpColor(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }

  function makeFibSphere(n) {
    const pts = [];
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const phi = i * ga;
      pts.push([Math.cos(phi) * r, y, Math.sin(phi) * r]);
    }
    return pts;
  }

  function sphereNoise(x, y, z, seed, bandMode) {
    const s = seed * 1.37;
    if (bandMode) {
      const wave = Math.sin(y * 11 + Math.sin(x * 3.5 + s) * 0.9 + Math.cos(z * 3.5 - s) * 0.7) * 0.5 + 0.5;
      const swirl = Math.sin(x * 6 + z * 6 + y * 5 + s) * 0.5 + 0.5;
      return Math.max(0, Math.min(1, wave * 0.72 + swirl * 0.28));
    }
    const n1 = Math.sin(x * 3.1 + s) * Math.cos(y * 2.9 - s * 0.6) * Math.sin(z * 3.3 + 0.8);
    const n2 = Math.sin(x * 6.7 - y * 5.2 + s * 1.4) * Math.cos(z * 6.1 + x * 4.3);
    const n3 = Math.cos(y * 11.5 + z * 9.2 - s);
    return Math.max(0, Math.min(1, 0.5 + n1 * 0.34 + n2 * 0.14 + n3 * 0.06));
  }

  function getPlanetForMonth(y, m) {
    const mk = E.monthKeyFromParts(y, m);
    const off = (E.state.planetSkinOffset && E.state.planetSkinOffset[mk]) || 0;
    const idx = ((y * 12 + (m - 1) + off) % PLANETS.length + PLANETS.length) % PLANETS.length;
    return { idx, planet: PLANETS[idx], mKey: mk };
  }

  function ensureBaked(y, m) {
    const { idx, planet } = getPlanetForMonth(y, m);
    const nDays = E.daysInMonth(y, m);
    const sig = `${idx}_${nDays}`;
    if (sig === cachedSig && texRGB) return;
    cachedSig = sig;

    fibPts = makeFibSphere(nDays);
    texRGB = new Uint8Array(TEX_W * TEX_H * 3);
    texDay = new Uint8Array(TEX_W * TEX_H);
    texEdge = new Uint8Array(TEX_W * TEX_H);

    const pal = planet.c.map(hexToRgbArr);

    for (let py = 0; py < TEX_H; py++) {
      const lat = ((py + 0.5) / TEX_H - 0.5) * Math.PI;
      const cosLat = Math.cos(lat);
      const sinLat = Math.sin(lat);
      for (let px = 0; px < TEX_W; px++) {
        const lon = ((px + 0.5) / TEX_W - 0.5) * Math.PI * 2;
        const vx = Math.sin(lon) * cosLat;
        const vy = sinLat;
        const vz = Math.cos(lon) * cosLat;

        const val = sphereNoise(vx, vy, vz, idx + 1, planet.band);
        const scaled = val * (pal.length - 1);
        const ci = Math.min(pal.length - 2, Math.floor(scaled));
        const cf = scaled - ci;
        const rgb = lerpColor(pal[ci], pal[ci + 1], cf);

        const p = py * TEX_W + px;
        texRGB[p * 3] = rgb[0];
        texRGB[p * 3 + 1] = rgb[1];
        texRGB[p * 3 + 2] = rgb[2];

        // Nearest & 2nd-nearest Fibonacci point for clean region edges
        let bestD = -2, secD = -2, bestI = 0;
        for (let k = 0; k < nDays; k++) {
          const pt = fibPts[k];
          const dot = vx * pt[0] + vy * pt[1] + vz * pt[2];
          if (dot > bestD) { secD = bestD; bestD = dot; bestI = k; }
          else if (dot > secD) secD = dot;
        }
        texDay[p] = bestI;
        texEdge[p] = (bestD - secD) < 0.032 ? 1 : 0;
      }
    }
  }

  function getMonthDayHoursArray(y, m) {
    const n = E.daysInMonth(y, m);
    const arr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      arr[i] = E.getDayHours(`${y}-${E.pad(m)}-${E.pad(i + 1)}`);
    }
    return arr;
  }

  function renderGlobeToCanvas(targetCanvas, y, m, rY, rX, selectedDayIdx, sizePx, showReticle) {
    if (!targetCanvas) return;
    ensureBaked(y, m);
    const { planet } = getPlanetForMonth(y, m);
    const mKey = E.monthKeyFromParts(y, m);
    const monthHrs = E.getMonthHours(y, m);
    const goalHrs = E.getMonthGoalHours(mKey);
    const lifeUnlocked = monthHrs >= goalHrs;
    const dayHrs = getMonthDayHoursArray(y, m);

    const ctx = targetCanvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(60, Math.round(sizePx));
    if (targetCanvas.width !== cw * dpr || targetCanvas.height !== cw * dpr) {
      targetCanvas.width = cw * dpr;
      targetCanvas.height = cw * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, cw);

    const cx = cw / 2;
    const cy = cw / 2;
    const R = cw * (planet.ring ? 0.34 : 0.41);

    // Atmospheric halo behind sphere
    const haloCol = lifeUnlocked ? '#34d399' : planet.atmo;
    const halo = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.38);
    halo.addColorStop(0, E.hexToRgba(haloCol, lifeUnlocked ? 0.42 : 0.25));
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Back half of planetary ring
    if (planet.ring) drawRingHalf(ctx, cx, cy, R, planet.atmo, true);

    // Raycasted 3D sphere buffer (108x108 scaled smoothly!)
    const S = sizePx < 120 ? 72 : 112;
    if (!offCanvas || offCanvas.width !== S) {
      offCanvas = document.createElement('canvas');
      offCanvas.width = S;
      offCanvas.height = S;
      offCtx = offCanvas.getContext('2d');
      offImg = offCtx.createImageData(S, S);
    }

    const buf = offImg.data;
    const half = S / 2;
    const rad = S * 0.47;
    const cyR = Math.cos(rY), syR = Math.sin(rY);
    const cxR = Math.cos(rX), sxR = Math.sin(rX);
    const inv2PI = 1 / (Math.PI * 2);
    const invPI = 1 / Math.PI;

    for (let py = 0; py < S; py++) {
      const ny = (py + 0.5 - half) / rad;
      const ny2 = ny * ny;
      for (let px = 0; px < S; px++) {
        const idx4 = (py * S + px) * 4;
        const nx = (px + 0.5 - half) / rad;
        const r2 = nx * nx + ny2;
        if (r2 > 1) {
          buf[idx4 + 3] = 0;
          continue;
        }
        const nz = Math.sqrt(1 - r2);

        // Rotate view normal -> world normal
        const y1 = ny * cxR - nz * sxR;
        const z1 = ny * sxR + nz * cxR;
        const wx = nx * cyR + z1 * syR;
        const wy = y1;
        const wz = -nx * syR + z1 * cyR;

        const lon = Math.atan2(wx, wz);
        const lat = Math.asin(wy < -1 ? -1 : (wy > 1 ? 1 : wy));
        let tx = Math.floor((lon * inv2PI + 0.5) * TEX_W) % TEX_W;
        if (tx < 0) tx += TEX_W;
        let ty = Math.floor((lat * invPI + 0.5) * TEX_H);
        if (ty < 0) ty = 0;
        else if (ty >= TEX_H) ty = TEX_H - 1;

        const tp = ty * TEX_W + tx;
        let r = texRGB[tp * 3];
        let g = texRGB[tp * 3 + 1];
        let b = texRGB[tp * 3 + 2];

        const dIdx = texDay[tp];
        const hrs = dayHrs[dIdx] || 0;

        // Heat boost on sectors with focused hours (vibrant crimson -> gold glow!)
        if (hrs > 0) {
          const heat = Math.min(1, hrs / 3.5);
          r = r * (1 - heat * 0.45) + 255 * heat * 0.55;
          g = g * (1 - heat * 0.4) + (hrs >= 2 ? 175 : 70) * heat * 0.5;
          b = b * (1 - heat * 0.55) + 95 * heat * 0.35;
        }

        // Life discovered bio-bloom
        if (lifeUnlocked) {
          r = r * 0.86 + 35 * 0.14;
          g = g * 0.84 + 225 * 0.16;
          b = b * 0.84 + 195 * 0.16;
        }

        // Selected sector tint + sector borders
        if (showReticle && dIdx === selectedDayIdx) {
          r = Math.min(255, r * 1.15 + 22);
          g = Math.min(255, g * 1.15 + 28);
          b = Math.min(255, b * 1.18 + 38);
        }
        if (showReticle && texEdge[tp]) {
          r = Math.min(255, r + (dIdx === selectedDayIdx ? 42 : 14));
          g = Math.min(255, g + (dIdx === selectedDayIdx ? 58 : 16));
          b = Math.min(255, b + (dIdx === selectedDayIdx ? 75 : 24));
        }

        // 3D directional lighting + Fresnel rim
        const diff = Math.max(0.16, nx * -0.45 + ny * -0.45 + nz * 0.78);
        const rim = Math.pow(1 - nz, 2.6) * 0.48;
        const spec = Math.pow(Math.max(0, nx * -0.35 + ny * -0.35 + nz * 0.87), 18) * 0.25;

        const atRgb = hexToRgbArr(haloCol);
        r = r * diff + atRgb[0] * rim + 255 * spec;
        g = g * diff + atRgb[1] * rim + 255 * spec;
        b = b * diff + atRgb[2] * rim + 255 * spec;

        // Smooth edge anti-aliasing
        const aa = r2 > 0.94 ? Math.max(0, (1 - r2) / 0.06) : 1;

        buf[idx4] = r > 255 ? 255 : r;
        buf[idx4 + 1] = g > 255 ? 255 : g;
        buf[idx4 + 2] = b > 255 ? 255 : b;
        buf[idx4 + 3] = Math.round(255 * aa);
      }
    }

    offCtx.putImageData(offImg, 0, 0);
    ctx.drawImage(offCanvas, cx - R / 0.94, cy - R / 0.94, (R * 2) / 0.94, (R * 2) / 0.94);

    // Front half of planetary ring
    if (planet.ring) drawRingHalf(ctx, cx, cy, R, planet.atmo, false);

    // Living biosphere orbital shimmer ring when monthly goal is hit
    if (lifeUnlocked && showReticle) {
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Glowing scanner reticle box locked to selected day's 3D Fibonacci point
    if (showReticle && selectedDayIdx >= 0 && selectedDayIdx < fibPts.length) {
      const pt = fibPts[selectedDayIdx];
      const x1 = pt[0] * cyR - pt[2] * syR;
      const z1 = pt[0] * syR + pt[2] * cyR;
      const y2 = pt[1] * cxR + z1 * sxR;
      const z2 = -pt[1] * sxR + z1 * cxR;

      if (z2 > 0.08) {
        const sx = cx + x1 * R;
        const sy = cy + y2 * R;
        const box = Math.max(18, R * 0.25 * (0.65 + 0.35 * z2));
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2;
        const b = box * 0.5;
        const c = b * 0.45;
        // 4 glowing corner brackets
        ctx.beginPath();
        ctx.moveTo(sx - b, sy - b + c); ctx.lineTo(sx - b, sy - b); ctx.lineTo(sx - b + c, sy - b);
        ctx.moveTo(sx + b - c, sy - b); ctx.lineTo(sx + b, sy - b); ctx.lineTo(sx + b, sy - b + c);
        ctx.moveTo(sx - b, sy + b - c); ctx.lineTo(sx - b, sy + b); ctx.lineTo(sx - b + c, sy + b);
        ctx.moveTo(sx + b - c, sy + b); ctx.lineTo(sx + b, sy + b); ctx.lineTo(sx + b, sy + b - c);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawRingHalf(ctx, cx, cy, R, color, isBack) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.34);
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 1.62, R * 0.36, 0, isBack ? Math.PI : 0, isBack ? Math.PI * 2 : Math.PI);
    ctx.strokeStyle = E.hexToRgba(color, isBack ? 0.22 : 0.48);
    ctx.lineWidth = R * 0.16;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 1.44, R * 0.31, 0, isBack ? Math.PI : 0, isBack ? Math.PI * 2 : Math.PI);
    ctx.strokeStyle = `rgba(255,255,255,${isBack ? 0.1 : 0.24})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  // Smoothly spin globe to center selected day's Fibonacci region
  function focusDayOnGlobe(dayIdx) {
    ensureBaked(viewYear, viewMonth);
    if (dayIdx < 0 || dayIdx >= fibPts.length) return;
    const pt = fibPts[dayIdx];
    targetRotX = -Math.asin(Math.max(-0.95, Math.min(0.95, pt[1])));
    targetRotY = Math.atan2(pt[0], pt[2]);
  }

  // HOME MINI PORTAL
  function renderHomePortal() {
    const tk = E.todayKey();
    const d = E.parseKey(tk);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const { planet } = getPlanetForMonth(y, m);
    const pace = E.getAdaptiveDailyTarget(tk);

    document.getElementById('ppKicker').textContent = pace.lifeUnlocked ? '🧬 LIFE DISCOVERED!' : 'PLANET EXPEDITION';
    document.getElementById('ppName').textContent = `${d.toLocaleDateString(undefined, { month: 'short' })} · ${planet.name}`;
    document.getElementById('ppMeta').textContent = `Bio-Scan ${pace.monthDoneHrs.toFixed(1)} / ${pace.monthGoalHrs}h`;
    document.getElementById('ppBar').style.width = `${Math.min(100, (pace.monthDoneHrs / pace.monthGoalHrs) * 100).toFixed(1)}%`;
    document.getElementById('ppTodayTarget').textContent = pace.doneTodayHrs >= pace.targetHrs
      ? `Today: ${pace.doneTodayHrs.toFixed(1)}h ✓`
      : `Today's Target: ~${pace.targetHrs}h`;

    if (!miniRaf) {
      const tickMini = () => {
        const c = document.getElementById('homePlanetCanvas');
        if (!c || explorerOpen || document.hidden || !document.getElementById('view-home').classList.contains('active')) {
          miniRaf = null;
          return;
        }
        miniRotY += 0.008;
        const now = new Date();
        renderGlobeToCanvas(c, now.getFullYear(), now.getMonth() + 1, 0.25, miniRotY, now.getDate() - 1, 82, false);
        miniRaf = requestAnimationFrame(tickMini);
      };
      miniRaf = requestAnimationFrame(tickMini);
    }
  }

  // FULLSCREEN 3D PLANET EXPLORER
  function renderExplorerUI() {
    const { planet, mKey } = getPlanetForMonth(viewYear, viewMonth);
    const monthDate = new Date(viewYear, viewMonth - 1, 1);
    document.getElementById('planetMonthLbl').textContent = monthDate.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
    document.getElementById('poPlanetName').textContent = planet.name;
    document.getElementById('poPlanetType').textContent = `${planet.type} · Drag globe 360°`;

    // Top Current Week Bar
    const tk = E.todayKey();
    const wkKeys = E.getWeekKeys(0);
    const bar = document.getElementById('planetWeekBar');
    bar.innerHTML = wkKeys.map((dk) => {
      const hrs = E.getDayHours(dk);
      const isSel = dk === selectedDateKey;
      const isToday = dk === tk;
      return `
        <button class="po-wk-btn ${isToday ? 'is-today' : ''} ${isSel ? 'selected' : ''}" data-pwk="${dk}" type="button">
          <span class="pw-d">${E.DOW_LABELS[E.dowOf(dk)]}</span>
          <span class="pw-n">${E.parseKey(dk).getDate()}</span>
          <span class="pw-h">${hrs > 0 ? `${hrs.toFixed(1)}h` : '·'}</span>
        </button>
      `;
    }).join('');
    bar.querySelectorAll('[data-pwk]').forEach((btn) => {
      btn.onclick = () => {
        selectedDateKey = btn.dataset.pwk;
        const dt = E.parseKey(selectedDateKey);
        viewYear = dt.getFullYear();
        viewMonth = dt.getMonth() + 1;
        focusDayOnGlobe(dt.getDate() - 1);
        renderExplorerUI();
      };
    });

    // Selected sector pill
    const selD = E.parseKey(selectedDateKey);
    const selHrs = E.getDayHours(selectedDateKey);
    document.getElementById('poSectorPill').textContent =
      `Sector ${selD.getDate()} (${E.fmtShortDate(selectedDateKey)}) · ${selHrs.toFixed(1)}h`;

    // Bottom Info Deck
    const pace = E.getAdaptiveDailyTarget(selectedDateKey);
    document.getElementById('poBioStatus').textContent = pace.lifeUnlocked ? '🧬 LIFE DETECTED ON PLANET' : 'BIO-SCAN IN PROGRESS';
    document.getElementById('poBioStatus').style.color = pace.lifeUnlocked ? 'var(--green)' : 'var(--accent-2)';
    document.getElementById('poMonthProgress').innerHTML = `${pace.monthDoneHrs.toFixed(1)} <small>/ ${pace.monthGoalHrs}h</small>`;
    document.getElementById('poBioBar').style.width = `${Math.min(100, (pace.monthDoneHrs / pace.monthGoalHrs) * 100).toFixed(1)}%`;

    document.getElementById('poTodayTarget').textContent = `~${pace.targetHrs}h`;
    document.getElementById('poSlottedToday').textContent = `${pace.slottedHrs}h`;
    document.getElementById('poLeftMonth').textContent = `${pace.leftMonthHrs.toFixed(1)}h`;

    document.getElementById('poPaceHint').textContent = pace.lifeUnlocked
      ? `Life unlocked! Keep focusing to grow your Cosmic Rank.`
      : `Weighted by your ${E.DOW_SHORT[E.dowOf(selectedDateKey)]} schedule capacity (${pace.doneTodayHrs.toFixed(1)}h done on this day).`;
  }

  function startExplorerAnim() {
    if (animRaf) return;
    const loop = () => {
      if (!explorerOpen) { animRaf = null; return; }
      const canvas = document.getElementById('fullPlanetCanvas');
      if (canvas) {
        if (targetRotY !== null && targetRotX !== null) {
          let dy = targetRotY - rotY;
          while (dy > Math.PI) dy -= Math.PI * 2;
          while (dy < -Math.PI) dy += Math.PI * 2;
          rotY += dy * 0.14;
          rotX += (targetRotX - rotX) * 0.14;
          if (Math.abs(dy) < 0.01 && Math.abs(targetRotX - rotX) < 0.01) {
            targetRotY = null;
            targetRotX = null;
          }
        } else if (!dragging) {
          rotY += 0.0022;
        }
        const selDate = E.parseKey(selectedDateKey);
        const selIdx = (selDate.getFullYear() === viewYear && selDate.getMonth() + 1 === viewMonth)
          ? selDate.getDate() - 1
          : -1;
        const size = Math.min(canvas.clientWidth || 300, canvas.clientHeight || 300);
        renderGlobeToCanvas(canvas, viewYear, viewMonth, rotX, rotY, selIdx, size, true);
      }
      animRaf = requestAnimationFrame(loop);
    };
    animRaf = requestAnimationFrame(loop);
  }

  function openExplorer() {
    explorerOpen = true;
    const now = new Date();
    viewYear = now.getFullYear();
    viewMonth = now.getMonth() + 1;
    selectedDateKey = E.todayKey();
    focusDayOnGlobe(now.getDate() - 1);
    document.getElementById('planetOverlay').classList.add('open');
    document.getElementById('planetOverlay').setAttribute('aria-hidden', 'false');
    renderExplorerUI();
    startExplorerAnim();
  }

  function closeExplorer() {
    explorerOpen = false;
    document.getElementById('planetOverlay').classList.remove('open');
    document.getElementById('planetOverlay').setAttribute('aria-hidden', 'true');
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }
    renderHomePortal();
  }

  // Interactive 360° Drag & Sector Tap on Full Globe
  const fullCanvas = document.getElementById('fullPlanetCanvas');
  if (fullCanvas) {
    fullCanvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      dragMoved = false;
      targetRotY = null;
      targetRotX = null;
      dragStart = { x: e.clientX, y: e.clientY, rY: rotY, rX: rotX };
      fullCanvas.setPointerCapture(e.pointerId);
    });
    fullCanvas.addEventListener('pointermove', (e) => {
      if (!dragging || !dragStart) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 5) dragMoved = true;
      rotY = dragStart.rY - dx * 0.0085;
      rotX = Math.max(-1.25, Math.min(1.25, dragStart.rX + dy * 0.0085));
    });
    fullCanvas.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      if (!dragMoved) {
        // Tap on globe -> select closest Fibonacci day sector!
        const rect = fullCanvas.getBoundingClientRect();
        const size = Math.min(rect.width, rect.height);
        const { planet } = getPlanetForMonth(viewYear, viewMonth);
        const R = size * (planet.ring ? 0.34 : 0.41);
        const nx = (e.clientX - (rect.left + rect.width / 2)) / R;
        const ny = (e.clientY - (rect.top + rect.height / 2)) / R;
        const r2 = nx * nx + ny * ny;
        if (r2 <= 1) {
          const nz = Math.sqrt(1 - r2);
          const cyR = Math.cos(rotY), syR = Math.sin(rotY);
          const cxR = Math.cos(rotX), sxR = Math.sin(rotX);
          const y1 = ny * cxR - nz * sxR;
          const z1 = ny * sxR + nz * cxR;
          const wx = nx * cyR + z1 * syR;
          const wy = y1;
          const wz = -nx * syR + z1 * cyR;
          let bestD = -2, bestI = 0;
          fibPts.forEach((pt, i) => {
            const dot = wx * pt[0] + wy * pt[1] + wz * pt[2];
            if (dot > bestD) { bestD = dot; bestI = i; }
          });
          selectedDateKey = `${viewYear}-${E.pad(viewMonth)}-${E.pad(bestI + 1)}`;
          focusDayOnGlobe(bestI);
          renderExplorerUI();
        }
      }
      dragStart = null;
    });
    fullCanvas.addEventListener('pointercancel', () => { dragging = false; dragStart = null; });
  }

  document.getElementById('planetPortalBtn').onclick = openExplorer;
  document.getElementById('planetCloseBtn').onclick = closeExplorer;

  document.getElementById('planetPrevMonth').onclick = () => {
    viewMonth--;
    if (viewMonth < 1) { viewMonth = 12; viewYear--; }
    selectedDateKey = `${viewYear}-${E.pad(viewMonth)}-01`;
    focusDayOnGlobe(0);
    renderExplorerUI();
  };
  document.getElementById('planetNextMonth').onclick = () => {
    viewMonth++;
    if (viewMonth > 12) { viewMonth = 1; viewYear++; }
    selectedDateKey = `${viewYear}-${E.pad(viewMonth)}-01`;
    focusDayOnGlobe(0);
    renderExplorerUI();
  };
  document.getElementById('poCycleSkinBtn').onclick = () => {
    const mk = E.monthKeyFromParts(viewYear, viewMonth);
    if (!E.state.planetSkinOffset) E.state.planetSkinOffset = {};
    E.state.planetSkinOffset[mk] = ((E.state.planetSkinOffset[mk] || 0) + 1) % PLANETS.length;
    E.save();
    cachedSig = '';
    renderExplorerUI();
  };

  document.getElementById('poEditGoalBtn').onclick = () => {
    const mk = E.monthKeyFromParts(viewYear, viewMonth);
    document.getElementById('pgHoursInput').value = E.getMonthGoalHours(mk);
    document.getElementById('pgModalSub').textContent =
      `Set focused hours required to unlock life on ${getPlanetForMonth(viewYear, viewMonth).planet.name} (${new Date(viewYear, viewMonth - 1, 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}).`;
    document.getElementById('planetGoalModal').classList.add('open');
  };

  document.getElementById('pgSaveBtn').onclick = () => {
    const val = Math.max(1, Math.min(500, Math.round(Number(document.getElementById('pgHoursInput').value) || 50)));
    const mk = E.monthKeyFromParts(viewYear, viewMonth);
    if (!E.state.planetGoals) E.state.planetGoals = {};
    E.state.planetGoals[mk] = val;
    E.save();
    E.evaluateBadges();
    document.getElementById('planetGoalModal').classList.remove('open');
    renderExplorerUI();
    renderHomePortal();
  };

  window.LockInPlanet = {
    renderHomePortal,
    openExplorer,
    closeExplorer,
    refreshIfOpen() {
      renderHomePortal();
      if (explorerOpen) renderExplorerUI();
    }
  };
})();