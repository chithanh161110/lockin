(function () {
  const E = window.LockIn;
  const canvas = document.getElementById('rankDioramaCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  let activeRankId = 'launchpad';
  let userRankId = 'launchpad';
  let animRaf = null;
  let t = 0;
  let dpr = 1;
  let W = 0, H = 0;

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || 340;
    H = canvas.clientHeight || 196;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getAcc() {
    const s = E.state.settings || E.DEFAULT_SETTINGS;
    const obj = E.ACCENTS.find((a) => a.hex === s.accent) || E.ACCENTS[0];
    return { c1: obj.hex, c2: obj.accent2 || obj.hex2, isLight: s.theme === 'light' };
  }

  // Draw starry sky backdrop for dioramas
  function drawSkyBackdrop(c1, c2) {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#04060d');
    bgGrad.addColorStop(0.65, '#090e1f');
    bgGrad.addColorStop(1, '#0e1428');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Nebula cloud
    const neb = ctx.createRadialGradient(W * 0.45, H * 0.35, 10, W * 0.45, H * 0.35, W * 0.65);
    neb.addColorStop(0, E.hexToRgba(c1, 0.28));
    neb.addColorStop(0.55, E.hexToRgba(c2, 0.14));
    neb.addColorStop(1, 'transparent');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, W, H);

    // Fixed twinkling stars
    for (let i = 0; i < 48; i++) {
      const sx = (Math.sin(i * 12.3) * 0.5 + 0.5) * W;
      const sy = (Math.cos(i * 27.7) * 0.5 + 0.5) * (H * 0.72);
      const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.5));
      ctx.fillStyle = `rgba(255,255,255,${tw * 0.8})`;
      ctx.fillRect(sx, sy, 1.2, 1.2);
    }
  }

  // SCENE 0: LAUNCHPAD (0h) — Engineer watching rocket launch
  function drawLaunchpad(acc) {
    drawSkyBackdrop(acc.c1, acc.c2);

    // Distant launchpad tower on left
    ctx.fillStyle = '#172036';
    ctx.fillRect(W * 0.22, H * 0.45, 6, H * 0.35);
    ctx.fillRect(W * 0.18, H * 0.76, 28, 4);

    // Launching rocket ascending into the clouds
    const rY = (H * 0.6) - ((t * 26) % (H * 0.85));
    const rX = W * 0.28;

    // Fiery plume & smoke puffs
    const plume = ctx.createLinearGradient(rX, rY + 12, rX, rY + 46);
    plume.addColorStop(0, '#ffffff');
    plume.addColorStop(0.25, '#fde047');
    plume.addColorStop(0.65, '#f97316');
    plume.addColorStop(1, 'transparent');
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(rX - 3.5, rY + 12);
    ctx.lineTo(rX + 3.5, rY + 12);
    ctx.lineTo(rX + (Math.sin(t * 18) * 1.5), rY + 44);
    ctx.closePath();
    ctx.fill();

    // Rocket fuselage
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(rX, rY - 14);
    ctx.lineTo(rX + 4.5, rY + 10);
    ctx.lineTo(rX - 4.5, rY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = acc.c1;
    ctx.fillRect(rX - 4, rY + 6, 8, 3);

    // Foreground launchpad gantry / platform on right
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(W * 0.55, H);
    ctx.lineTo(W * 0.7, H * 0.74);
    ctx.lineTo(W, H * 0.74);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Engineer standing on platform watching with clipboard
    const eX = W * 0.82;
    const eY = H * 0.74;
    // Body & hard hat
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(eX - 4, eY - 26, 8, 16);
    ctx.fillStyle = '#f59e0b'; // safety helmet
    ctx.beginPath();
    ctx.arc(eX, eY - 30, 4.5, Math.PI, 0);
    ctx.fill();
    // Arm holding glowing datapad
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eX - 3, eY - 22);
    ctx.lineTo(eX - 9, eY - 18);
    ctx.stroke();
    ctx.fillStyle = acc.c2;
    ctx.shadowColor = acc.c2;
    ctx.shadowBlur = 6;
    ctx.fillRect(eX - 11, eY - 21, 4, 6);
    ctx.shadowBlur = 0;
  }

  // SCENE 1: STARGAZER (100h) — Astronaut inside cabin looking outside
  function drawStargazer(acc) {
    drawSkyBackdrop(acc.c1, acc.c2);

    // Drifting planet in viewport
    const pX = W * 0.35 + Math.sin(t * 0.4) * 8;
    const pY = H * 0.36;
    const plGrad = ctx.createRadialGradient(pX - 6, pY - 6, 2, pX, pY, 26);
    plGrad.addColorStop(0, acc.c2);
    plGrad.addColorStop(0.7, acc.c1);
    plGrad.addColorStop(1, '#050a18');
    ctx.fillStyle = plGrad;
    ctx.beginPath();
    ctx.arc(pX, pY, 24, 0, Math.PI * 2);
    ctx.fill();

    // Circular cockpit window frame
    ctx.save();
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#0b0f19';
    ctx.strokeRect(0, 0, W, H);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(W * 0.4, H * 0.5, H * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Astronaut silhouette in right foreground gazing into cosmos
    const aX = W * 0.74;
    const aY = H * 0.88;
    ctx.fillStyle = '#111827';
    // Helmet
    ctx.beginPath();
    ctx.arc(aX, aY - 44, 18, 0, Math.PI * 2);
    ctx.fill();
    // Glowing visor reflecting the cosmos
    const vis = ctx.createLinearGradient(aX - 12, aY - 48, aX + 4, aY - 38);
    vis.addColorStop(0, '#ffffff');
    vis.addColorStop(0.4, acc.c2);
    vis.addColorStop(1, acc.c1);
    ctx.fillStyle = vis;
    ctx.beginPath();
    ctx.ellipse(aX - 5, aY - 44, 9, 13, -0.25, 0, Math.PI * 2);
    ctx.fill();
    // Shoulder & life support pack
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(aX + 4, aY - 14, 22, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // SCENE 2: ORBIT CADET (500h) — Station cargo bay with floating supply crates
  function drawCadet(acc) {
    drawSkyBackdrop(acc.c1, acc.c2);

    // Orbital earth limb below
    const earth = ctx.createRadialGradient(W * 0.5, H * 1.5, H * 0.3, W * 0.5, H * 1.5, H * 0.95);
    earth.addColorStop(0, '#38bdf8');
    earth.addColorStop(0.3, '#0284c7');
    earth.addColorStop(0.85, '#031a38');
    earth.addColorStop(1, 'transparent');
    ctx.fillStyle = earth;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 1.5, H * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Space station interior window & structural truss
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.28); ctx.lineTo(W, H * 0.28);
    ctx.moveTo(W * 0.34, 0); ctx.lineTo(W * 0.34, H);
    ctx.stroke();

    // Floating zero-g supply crates drifting past
    const crates = [
      { x: W * 0.16 + Math.sin(t * 0.9) * 6, y: H * 0.54 + Math.cos(t * 0.8) * 8, rot: t * 0.4 },
      { x: W * 0.52 + Math.cos(t * 0.7) * 8, y: H * 0.42 + Math.sin(t * 0.6) * 6, rot: -t * 0.3 }
    ];
    crates.forEach((c) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-11, -11, 22, 22);
      ctx.strokeStyle = acc.c2;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-11, -11, 22, 22);
      ctx.fillStyle = acc.c1;
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    });

    // Busy astronaut hauling in background
    const bgX = W * 0.22 + Math.sin(t * 0.5) * 12;
    const bgY = H * 0.38 + Math.cos(t * 0.5) * 4;
    ctx.fillStyle = '#64748b';
    ctx.beginPath(); ctx.arc(bgX, bgY, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(bgX - 4, bgY + 5, 8, 10);

    // Cadet commander in foreground commanding with pointing arm
    const cX = W * 0.82;
    const cY = H * 0.9;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(cX, cY - 42, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cX - 14, cY - 26, 28, 30);
    // Arm extended forward
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cX - 10, cY - 20); ctx.lineTo(cX - 32, cY - 26); ctx.stroke();
    // Golden commander badge on chest
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cX - 4, cY - 18, 6, 8);
  }

  // SCENE 3: NEBULA SCOUT (1,000h) — Geodesic glass dome observatory
  function drawScout(acc) {
    drawSkyBackdrop(acc.c1, acc.c2);

    // Rich cosmic nebula swirls inside observatory view
    const g1 = ctx.createRadialGradient(W * 0.3, H * 0.3, 5, W * 0.3, H * 0.3, W * 0.45);
    g1.addColorStop(0, E.hexToRgba(acc.c1, 0.45));
    g1.addColorStop(1, 'transparent');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    // Geodesic glass dome struts
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.8;
    for (let a = -0.8; a <= 0.8; a += 0.32) {
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 1.05, H * 0.95, -Math.PI * 0.5 + a, -Math.PI * 0.5 + a + 0.22);
      ctx.stroke();
    }
    for (let r = 0.4; r <= 0.95; r += 0.25) {
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 1.05, H * r, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
    }
    ctx.restore();

    // Large holographic celestial ring chart floating in dome
    ctx.save();
    ctx.translate(W * 0.42, H * 0.42);
    ctx.rotate(t * 0.18);
    ctx.strokeStyle = E.hexToRgba(acc.c2, 0.55);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 12, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = acc.c2;
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();

    // Veteran scout resting on railing looking up in wonder
    const sX = W * 0.72;
    const sY = H * 0.85;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(W * 0.2, sY, W * 0.65, 4); // railing
    ctx.beginPath(); ctx.arc(sX, sY - 32, 14, 0, Math.PI * 2); ctx.fill(); // helmet
    ctx.fillRect(sX - 9, sY - 18, 18, 22);
    // Visor tilted upward to the sky
    ctx.fillStyle = acc.c2;
    ctx.beginPath();
    ctx.ellipse(sX - 4, sY - 34, 7, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // SCENE 4: STAR CAPTAIN (2,000h) — Ship bridge, pilots below, Captain pointing forward
  function drawCaptain(acc) {
    drawSkyBackdrop(acc.c1, acc.c2);

    // Warp speed light streaks outside forward viewport
    ctx.strokeStyle = E.hexToRgba(acc.c2, 0.32);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const dist = 30 + ((t * 85 + i * 22) % (W * 0.65));
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + Math.cos(ang) * (dist * 0.6), H * 0.35 + Math.sin(ang) * (dist * 0.6));
      ctx.lineTo(W * 0.5 + Math.cos(ang) * dist, H * 0.35 + Math.sin(ang) * dist);
      ctx.stroke();
    }

    // Panoramic bridge window canopy
    ctx.fillStyle = '#0a0d18';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.18);
    ctx.lineTo(W * 0.82, H * 0.28); ctx.lineTo(W * 0.18, H * 0.28);
    ctx.lineTo(0, H * 0.18); ctx.closePath(); ctx.fill();

    // Two pilots down in foreground consoles (left & right)
    const p1X = W * 0.22, p2X = W * 0.78, pY = H * 0.82;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(p1X - 22, pY, 44, 28);
    ctx.fillRect(p2X - 22, pY, 44, 28);
    // Glowing flight console displays
    ctx.fillStyle = acc.c2;
    ctx.fillRect(p1X - 18, pY + 4, 36, 5);
    ctx.fillRect(p2X - 18, pY + 4, 36, 5);
    // Pilot silhouettes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(p1X, pY - 8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p2X, pY - 8, 9, 0, Math.PI * 2); ctx.fill();

    // Star Captain seated high in center command chair, pointing past camera
    const cX = W * 0.5;
    const cY = H * 0.62;
    // Elevated command throne
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cX - 18, cY - 34, 36, 44);
    // Captain body & head
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(cX, cY - 24, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = acc.c1;
    ctx.fillRect(cX - 12, cY - 13, 24, 24);
    // Raised command arm pointing forward/past camera
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cX + 8, cY - 6);
    ctx.lineTo(cX + 24, cY - 18);
    ctx.stroke();
    // Gold captain insignia
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cX - 4, cY - 7, 8, 6);
  }

  // SCENE 5: PULSAR ACE (5,000h) — Station extracting energy beam from neutron star
  function drawPulsar(acc) {
    drawSkyBackdrop(acc.c1, acc.c2);

    const sX = W * 0.42;
    const sY = H * 0.44;

    // Spinning neutron star with intense twin relativistic polar jets
    ctx.save();
    ctx.translate(sX, sY);
    ctx.rotate(t * 1.8);
    const jetGrad = ctx.createLinearGradient(0, -110, 0, 110);
    jetGrad.addColorStop(0, 'transparent');
    jetGrad.addColorStop(0.35, E.hexToRgba(acc.c2, 0.75));
    jetGrad.addColorStop(0.5, '#ffffff');
    jetGrad.addColorStop(0.65, E.hexToRgba(acc.c2, 0.75));
    jetGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = jetGrad;
    ctx.fillRect(-5, -100, 10, 200);

    // Accretion disk
    ctx.strokeStyle = E.hexToRgba(acc.c1, 0.6);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Dense ultra-bright stellar core
    const core = ctx.createRadialGradient(sX, sY, 2, sX, sY, 18);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.4, acc.c2);
    core.addColorStop(1, 'transparent');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(sX, sY, 18, 0, Math.PI * 2); ctx.fill();

    // Orbital extraction station platform on right
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(W * 0.78, H * 0.22, W * 0.25, H * 0.6);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(W * 0.78, H * 0.22, W * 0.25, H * 0.6);

    // Extraction harvester beam linking station to the star
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(W * 0.78, H * 0.44);
    ctx.lineTo(sX + 16, sY);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();

    // Energy collection sparks along the beam
    const bProg = (t * 2.2) % 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc((sX + 16) + (W * 0.78 - (sX + 16)) * bProg, sY + (Math.sin(t * 12) * 2), 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // SCENE 6: COSMIC MASTER (10,000h) — Elder astronaut closing journey book
  function drawMaster(acc) {
    drawSkyBackdrop(acc.c1, acc.c2);

    // Calm deep cosmos outside bay window with serene galaxy spiral
    const gx = W * 0.32, gy = H * 0.35;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(t * 0.08);
    const gal = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    gal.addColorStop(0, '#ffffff');
    gal.addColorStop(0.35, acc.c2);
    gal.addColorStop(0.7, acc.c1);
    gal.addColorStop(1, 'transparent');
    ctx.fillStyle = gal;
    ctx.beginPath(); ctx.ellipse(0, 0, 48, 18, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Warm study desk & bookshelf atmosphere
    const deskY = H * 0.74;
    const deskGrad = ctx.createLinearGradient(0, deskY, 0, H);
    deskGrad.addColorStop(0, '#1e1b2e');
    deskGrad.addColorStop(1, '#0c0a14');
    ctx.fillStyle = deskGrad;
    ctx.fillRect(0, deskY, W, H - deskY);

    // Warm desk lamp glow
    const lampGlow = ctx.createRadialGradient(W * 0.78, deskY - 14, 5, W * 0.78, deskY - 14, 60);
    lampGlow.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
    lampGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = lampGlow;
    ctx.beginPath(); ctx.arc(W * 0.78, deskY - 14, 60, 0, Math.PI * 2); ctx.fill();

    // Elder master astronaut figure seated peacefully in profile
    const mX = W * 0.52;
    const mY = deskY;
    // Torso & peaceful silver-haired head (no helmet needed here)
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.ellipse(mX - 4, mY - 18, 16, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; // Silver hair
    ctx.beginPath(); ctx.arc(mX - 6, mY - 42, 11, 0, Math.PI * 2); ctx.fill();

    // Journey ledger / star chronicle book on desk
    const bX = mX + 22;
    const bY = deskY - 6;
    ctx.save();
    ctx.translate(bX, bY);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-18, -4, 36, 10); // book base
    // Glowing star embossed on closed cover
    ctx.fillStyle = '#f59e0b';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(0, 1, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    // Master's hand resting gently on the closed cover
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.ellipse(-2, -6, 8, 4, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function renderScene() {
    if (!ctx) return;
    t += 0.024;
    const acc = getAcc();

    if (activeRankId === 'launchpad') drawLaunchpad(acc);
    else if (activeRankId === 'stargazer') drawStargazer(acc);
    else if (activeRankId === 'cadet') drawCadet(acc);
    else if (activeRankId === 'scout') drawScout(acc);
    else if (activeRankId === 'captain') drawCaptain(acc);
    else if (activeRankId === 'pulsar') drawPulsar(acc);
    else if (activeRankId === 'master') drawMaster(acc);

    if (document.getElementById('view-badges').classList.contains('active') && !document.hidden) {
      animRaf = requestAnimationFrame(renderScene);
    } else {
      animRaf = null;
    }
  }

  function ensureAnim() {
    resize();
    if (!animRaf && document.getElementById('view-badges').classList.contains('active')) {
      animRaf = requestAnimationFrame(renderScene);
    }
  }

  function renderUI() {
    const info = E.getRankInfo();
    userRankId = info.current.id;
    if (!activeRankId) activeRankId = userRankId;

    const rankObj = E.RANKS.find((r) => r.id === activeRankId) || info.current;
    document.getElementById('rankKicker').textContent = (activeRankId === userRankId)
      ? 'Current Rank Scene'
      : `Previewing Rank (Unlocked ${rankObj.minHrs}h)`;
    document.getElementById('rankTitle').textContent = rankObj.name;

    // Progress bar for user's actual progress
    document.getElementById('rankHoursLbl').textContent = `${info.hours.toFixed(1)} / ${info.next ? info.next.minHrs : info.current.minHrs}h`;
    document.getElementById('rankNextLbl').textContent = info.next ? `to ${info.next.name}` : 'Max Rank Achieved ✦';
    document.getElementById('rankProgressFill').style.width = `${info.pct.toFixed(1)}%`;

    // Horizontal rank pills (past unlocked ranks replayable anytime!)
    const pills = document.getElementById('rankPills');
    pills.innerHTML = E.RANKS.map((r, idx) => {
      const unlocked = info.hours >= r.minHrs;
      const isSel = r.id === activeRankId;
      return `
        <button class="rank-pill ${isSel ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-rid="${r.id}" type="button">
          ${unlocked ? '✓ ' : '🔒 '}${r.name} (${r.minHrs}h)
        </button>
      `;
    }).join('');
    pills.querySelectorAll('[data-rid]').forEach((btn) => {
      btn.onclick = () => {
        activeRankId = btn.dataset.rid;
        renderUI();
        ensureAnim();
      };
    });

    // Orbit Streak Card
    const { streak, activeToday } = E.getOrbitStreak();
    const streakEl = document.getElementById('badgesStreakCard');
    streakEl.innerHTML = `
      <div>
        <div class="streak-big">☄️ ${streak}-Day Orbit</div>
        <div class="streak-sub">${activeToday ? 'Orbit active today · Great momentum!' : 'Log focus today to maintain your orbit streak'}</div>
      </div>
      <button class="btn btn-sm" id="jumpSchedFromStreak" type="button">Focus Today &rsaquo;</button>
    `;
    document.getElementById('jumpSchedFromStreak').onclick = () => {
      document.querySelector('[data-tab="schedule"]').click();
    };

    // Cosmic Badges Shelf
    const unlocked = E.state.unlockedBadges || {};
    const totalBadges = E.BADGE_DEFS.length;
    const countUnlocked = Object.keys(unlocked).length;
    document.getElementById('badgesCountLbl').textContent = `${countUnlocked} / ${totalBadges}`;

    const grid = document.getElementById('badgesGrid');
    grid.innerHTML = E.BADGE_DEFS.map((b) => {
      const isUnlocked = !!unlocked[b.id];
      const when = isUnlocked ? `Unlocked ${E.fmtShortDate(unlocked[b.id])}` : 'Locked';
      return `
        <div class="badge-tile ${isUnlocked ? 'unlocked' : 'locked'}">
          <div class="b-ico">${b.icon}</div>
          <div class="b-name">${b.name}</div>
          <div class="b-desc">${b.desc}</div>
          <div class="b-date">${when}</div>
        </div>
      `;
    }).join('');
  }

  document.getElementById('replaySceneBtn').onclick = () => {
    t = 0;
    ensureAnim();
  };

  window.LockInBadges = {
    renderTab() {
      E.evaluateBadges();
      const info = E.getRankInfo();
      userRankId = info.current.id;
      activeRankId = userRankId;
      renderUI();
      ensureAnim();
    },
    stop() {
      if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }
    }
  };
})();