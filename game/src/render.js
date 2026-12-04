// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 chart is scaled to fit the window and centred. Deep-space indigo,
// three layers of stars, nebula wash, planets that read as places — and one
// accent, ember orange, for discovery and reward. Cyan only ever draws a scan.
import { FIELD, FONT, MONO, PALETTE, SHIP } from './config.js';
import { SITES, DISCOVERIES, siteById } from './data.js';
import { legFuelCost, legDays, thrustBurnPerSecond, fuelAfterLeg, canAffordLeg } from './fuel.js';
import { scanRange } from './scan.js';
import { logLine } from './discovery-log.js';
import { modulesLine, moduleEffect } from './salvage.js';
import { createRandom } from './random.js';
import { SCREEN_MAP, SCREEN_FLIGHT, SCREEN_DISCOVERY, SCREEN_RECEIPT } from './world.js';

const TOP_H = 56;
const BOTTOM_H = 52;

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, (n >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  // The sky is fixed, not random per run: the same seed, the same sky, every time.
  const skyRandom = createRandom(20261204);
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = layer === 0 ? 110 : layer === 1 ? 60 : 26;
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: skyRandom() * FIELD.width,
        y: skyRandom() * FIELD.height,
        r: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
        a: 0.35 + skyRandom() * 0.5,
        phase: skyRandom() * Math.PI * 2,
        layer,
      });
    }
  }
  const nebulae = [
    { x: 830, y: 180, r: 260, color: '255,138,42', a: 0.10 },
    { x: 240, y: 120, r: 300, color: '88,90,200', a: 0.12 },
    { x: 1080, y: 560, r: 280, color: '140,90,200', a: 0.10 },
    { x: 480, y: 620, r: 220, color: '60,80,180', a: 0.09 },
  ];
  const dust = [];
  for (let i = 0; i < 46; i += 1) dust.push({ x: skyRandom() * FIELD.width, y: skyRandom() * FIELD.height, r: 0.8 + skyRandom() * 1.4 });

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, mono) {
    const key = `${size}${mono ? 'm' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${mono ? MONO : FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function panel(x, y, w, h, title) {
    context.fillStyle = 'rgba(11,16,36,0.92)';
    context.fillRect(x, y, w, h);
    context.strokeStyle = PALETTE.panelLine;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (title) {
      context.fillStyle = PALETTE.ember;
      context.fillRect(x, y, 4, h);
      text(title, x + 14, y + 24, 14, PALETTE.ember, 'left', true);
    }
  }

  function drawSky(state) {
    context.fillStyle = PALETTE.deep;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of nebulae) {
      const g = context.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      g.addColorStop(0, `rgba(${nebula.color},${nebula.a})`);
      g.addColorStop(1, `rgba(${nebula.color},0)`);
      context.fillStyle = g;
      context.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }
    for (const star of stars) {
      const twinkle = star.layer === 2 ? 0.75 + 0.25 * Math.sin(state.time * 1.4 + star.phase) : 1;
      context.globalAlpha = star.a * twinkle;
      context.fillStyle = star.layer === 2 ? '#dfe6ff' : '#aeb8dd';
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 0.5;
    context.fillStyle = '#5a6488';
    for (const mote of dust) {
      context.beginPath();
      context.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawPlanet(site, x, y, r) {
    const glow = context.createRadialGradient(x, y, r * 0.4, x, y, r * 2.1);
    glow.addColorStop(0, site.color + '44');
    glow.addColorStop(1, site.color + '00');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, r * 2.1, 0, Math.PI * 2);
    context.fill();
    context.save();
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = site.color;
    context.fillRect(x - r, y - r, r * 2, r * 2);
    context.fillStyle = shade(site.color, -48);
    context.fillRect(x - r, y - r * 0.25, r * 2, r * 0.32);
    context.fillRect(x - r, y + r * 0.42, r * 2, r * 0.26);
    context.fillStyle = shade(site.color, 42);
    context.beginPath();
    context.arc(x - r * 0.3, y - r * 0.45, r * 0.55, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(0,0,0,0.28)';
    context.beginPath();
    context.arc(x + r * 0.55, y + r * 0.5, r * 0.9, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.strokeStyle = shade(site.color, 60);
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.stroke();
    if (site.ring) {
      context.strokeStyle = 'rgba(232,236,247,0.65)';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(x, y, r * 1.8, r * 0.5, -0.35, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawDerelict(site, x, y, scale) {
    const s = scale || 1;
    context.save();
    context.translate(x, y);
    context.rotate(-0.4);
    context.scale(s, s);
    context.fillStyle = '#9aa3b8';
    context.fillRect(-26, -6, 52, 12);
    context.fillStyle = '#6d7488';
    context.fillRect(-34, -3, 14, 6);
    context.fillRect(8, -14, 6, 28);
    context.fillStyle = PALETTE.ember;
    context.beginPath();
    context.arc(14, 0, 3.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.strokeStyle = 'rgba(154,163,184,0.5)';
    context.setLineDash([4, 5]);
    context.beginPath();
    context.arc(x, y, (site.radius + 8) * s, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
  }

  function drawBeacon(site, x, y, time) {
    const pulse = 0.7 + 0.3 * Math.sin(time * 3);
    context.save();
    context.globalAlpha = pulse;
    context.strokeStyle = PALETTE.ember;
    context.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      context.beginPath();
      context.moveTo(x + Math.cos(a) * (site.radius + 6), y + Math.sin(a) * (site.radius + 6));
      context.lineTo(x + Math.cos(a) * (site.radius + 18), y + Math.sin(a) * (site.radius + 18));
      context.stroke();
    }
    context.restore();
    drawPlanet(site, x, y, site.radius);
    context.fillStyle = '#fff3e0';
    context.beginPath();
    context.arc(x, y, 6, 0, Math.PI * 2);
    context.fill();
  }

  function drawSites(state, selectedId) {
    for (const site of SITES) {
      const visited = state.visited.includes(site.id);
      if (site.kind === 'DERELICT SHIP') drawDerelict(site, site.x, site.y);
      else if (site.kind === 'BEACON') drawBeacon(site, site.x, site.y, state.time);
      else drawPlanet(site, site.x, site.y, site.radius);
      const locked = site.lockedUntilRelics !== undefined && state.relics < site.lockedUntilRelics;
      text(site.name, site.x, site.y + site.radius + 18, 14, visited ? PALETTE.text : PALETTE.muted, 'center', true);
      text(site.kind, site.x, site.y + site.radius + 34, 11, PALETTE.dim, 'center', true);
      if (visited && site.id !== state.current) {
        text('✓ CHARTED', site.x, site.y - site.radius - 10, 12, PALETTE.green, 'center', true);
      } else if (locked) {
        text(`LOCKED — NEEDS ${site.lockedUntilRelics} RELICS`, site.x, site.y - site.radius - 10, 12, PALETTE.hazard, 'center', true);
      }
      if (site.id === selectedId) {
        context.strokeStyle = PALETTE.ember;
        context.lineWidth = 2;
        context.setLineDash([6, 4]);
        context.beginPath();
        context.arc(site.x, site.y, site.radius + 14, 0, Math.PI * 2);
        context.stroke();
        context.setLineDash([]);
      }
    }
  }

  function drawRoute(state) {
    const from = siteById(state.current);
    const toId = state.screen === SCREEN_FLIGHT ? state.target : state.selected;
    if (!toId || toId === state.current) return;
    const to = siteById(toId);
    context.strokeStyle = state.screen === SCREEN_FLIGHT ? PALETTE.ember : 'rgba(255,138,42,0.55)';
    context.lineWidth = 2;
    context.setLineDash([8, 6]);
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
    context.setLineDash([]);
  }

  function drawShip(state) {
    const ship = state.ship;
    // On the chart the skiff parks off its station, so it never sits on a label.
    const parked = state.screen === SCREEN_MAP;
    const px = parked ? ship.x + 46 : ship.x;
    const py = parked ? ship.y - 38 : ship.y;
    if (state.screen === SCREEN_FLIGHT && state.trail.length > 1) {
      const trail = state.trail;
      for (let i = 1; i < trail.length; i += 1) {
        context.globalAlpha = (i / trail.length) * 0.7;
        context.strokeStyle = PALETTE.ember;
        context.lineWidth = 2.5;
        context.beginPath();
        context.moveTo(trail[i - 1].x, trail[i - 1].y);
        context.lineTo(trail[i].x, trail[i].y);
        context.stroke();
      }
      context.globalAlpha = 1;
      context.strokeStyle = 'rgba(127,231,255,0.4)';
      context.setLineDash([4, 6]);
      context.beginPath();
      context.arc(ship.x, ship.y, scanRange(state.modules.surveyArray), 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
    }
    context.save();
    context.translate(px, py);
    context.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      const flick = 10 + 6 * Math.sin(state.time * 31);
      context.fillStyle = PALETTE.ember;
      context.beginPath();
      context.moveTo(-6, 12);
      context.lineTo(0, 12 + flick + 8);
      context.lineTo(6, 12);
      context.closePath();
      context.fill();
    }
    context.fillStyle = '#dfe6ff';
    context.beginPath();
    context.moveTo(0, -18);
    context.lineTo(11, 10);
    context.lineTo(5, 6);
    context.lineTo(-5, 6);
    context.lineTo(-11, 10);
    context.closePath();
    context.fill();
    context.fillStyle = '#5a6488';
    context.fillRect(-20, 2, 12, 4);
    context.fillRect(8, 2, 12, 4);
    context.fillStyle = PALETTE.ember;
    context.beginPath();
    context.arc(0, -6, 3.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    if (!parked) text('SSV KESTREL', ship.x, ship.y + 30, 12, PALETTE.text, 'center', true);
  }

  function drawTopBar(state) {
    context.fillStyle = 'rgba(4,6,15,0.94)';
    context.fillRect(0, 0, FIELD.width, TOP_H);
    context.fillStyle = PALETTE.panelLine;
    context.fillRect(0, TOP_H - 1, FIELD.width, 1);
    text('SSV KESTREL', 16, 35, 17, PALETTE.text, 'left', true);
    const screenName = state.screen === SCREEN_MAP ? 'NAV CHART' : state.screen === SCREEN_FLIGHT ? 'IN FLIGHT' : state.screen === SCREEN_DISCOVERY ? 'DISCOVERY' : 'EXPEDITION RECEIPT';
    text(screenName, 190, 35, 13, PALETTE.ember, 'left', true);
    const items = [
      ['FUEL', `${Math.round(state.fuel)}`, state.fuel < 20 ? PALETTE.hazard : PALETTE.emberSoft],
      ['HULL', `${Math.round(state.hull)}%`, state.hull < 30 ? PALETTE.hazard : PALETTE.text],
      ['ALLOY', `${state.alloy}`, PALETTE.text],
      ['RELICS', `${state.relics}/3`, PALETTE.emberSoft],
      ['DATA', `${state.data}`, PALETTE.text],
      ['DAY', `${state.day}`, PALETTE.text],
    ];
    let x = 560;
    for (const [label, value, color] of items) {
      text(label, x, 24, 11, PALETTE.muted, 'left', true);
      text(value, x, 46, 22, color, 'left', true);
      x += label === 'FUEL' || label === 'HULL' ? 118 : 96;
    }
  }

  function drawBottomBar(state) {
    context.fillStyle = 'rgba(4,6,15,0.94)';
    context.fillRect(0, FIELD.height - BOTTOM_H, FIELD.width, BOTTOM_H);
    context.fillStyle = PALETTE.panelLine;
    context.fillRect(0, FIELD.height - BOTTOM_H, FIELD.width, 1);
    const hints = {
      [SCREEN_MAP]: 'CLICK A SITE OR ← → TO SELECT · ENTER — BURN FOR SELECTED SITE · R — RETURN TO BASE',
      [SCREEN_FLIGHT]: '← ↑ ↓ → / WASD — THRUST · F — SCAN THE TARGET (2 FUEL) · DRIFT IS REAL: BRAKE EARLY',
      [SCREEN_DISCOVERY]: 'ENTER OR CLICK — CLAIM THE DISCOVERY AND RETURN TO THE CHART',
      [SCREEN_RECEIPT]: 'ENTER OR CLICK — FLY THE EXPEDITION AGAIN',
    };
    text(hints[state.screen] || '', FIELD.width / 2, FIELD.height - 20, 14, PALETTE.muted, 'center', true);
  }

  function drawLogPanel(state) {
    panel(1010, 76, 254, 420, "SHIP'S LOG");
    let y = 116;
    for (const entry of state.log) {
      const line = logLine(entry);
      const words = line.split(' ');
      let row = '';
      for (const word of words) {
        if (context.measureText(row + word).width > 226 && row) {
          text(row, 1024, y, 13, PALETTE.text, 'left');
          y += 18;
          row = '';
        }
        row += (row ? ' ' : '') + word;
      }
      if (row) {
        text(row, 1024, y, 13, PALETTE.text, 'left');
        y += 18;
      }
      y += 8;
      if (y > 452) break;
    }
    text(modulesLine(state.modules), 1024, 480, 12, PALETTE.emberSoft, 'left', true);
  }

  function drawFuelPlan(state) {
    panel(16, 76, 264, 450, 'FUEL PLAN');
    const site = siteById(state.selected);
    if (!site) return;
    const locked = site.lockedUntilRelics !== undefined && state.relics < site.lockedUntilRelics;
    const cost = legFuelCost(site, state.modules.ionScoop);
    const after = fuelAfterLeg(state.fuel, site, state.modules.ionScoop);
    const affordable = canAffordLeg(state.fuel, site, state.modules.ionScoop);
    let y = 130;
    text(site.name, 30, y, 19, PALETTE.text, 'left', true);
    y += 24;
    text(site.kind, 30, y, 13, PALETTE.muted, 'left', true);
    y += 32;
    const rows = [
      ['DISTANCE', `${site.distance.toFixed(1)} LY`],
      ['FUEL COST', `${cost} FUEL${state.modules.ionScoop ? '  (ION SCOOP -25%)' : ''}`],
      ['TIME', `${legDays(site)} DAYS`],
      ['FUEL AFTER', `${after} FUEL`],
      ['YIELD', site.yieldText],
      ['HAZARD', site.hazard],
    ];
    for (const [label, value] of rows) {
      text(label, 30, y, 12, PALETTE.muted, 'left', true);
      y += 18;
      const words = value.split(' ');
      let row = '';
      for (const word of words) {
        if (context.measureText(row + word).width > 232 && row) {
          text(row, 30, y, 15, PALETTE.text, 'left');
          y += 18;
          row = '';
        }
        row += (row ? ' ' : '') + word;
      }
      if (row) {
        text(row, 30, y, 15, PALETTE.text, 'left');
        y += 18;
      }
      y += 6;
    }
    y += 6;
    if (site.id === state.current) {
      text('YOU ARE HERE', 30, y, 15, PALETTE.green, 'left', true);
    } else if (locked) {
      text(`LOCKED — NEEDS ${site.lockedUntilRelics} RELICS`, 30, y, 15, PALETTE.hazard, 'left', true);
    } else if (!affordable) {
      text('NOT ENOUGH FUEL — SCAN OR SALVAGE FIRST', 30, y, 15, PALETTE.hazard, 'left', true);
    } else {
      text('ENTER — BURN FOR THIS SITE', 30, y, 15, PALETTE.emberSoft, 'left', true);
    }
    y += 32;
    text('CHARTED', 30, y, 12, PALETTE.muted, 'left', true);
    text(`${state.visited.length} / 9 SITES`, 30, y + 22, 17, PALETTE.text, 'left', true);
  }

  function drawFlightPanel(state) {
    panel(16, 76, 284, 300, 'FLIGHT');
    const site = state.target ? siteById(state.target) : null;
    const ship = state.ship;
    const speed = Math.hypot(ship.vx, ship.vy);
    let y = 118;
    if (site) {
      const dist = Math.hypot(site.x - ship.x, site.y - ship.y);
      const rows = [
        ['TARGET', site.name],
        ['DISTANCE', `${Math.round(dist)} UNITS`],
        ['VELOCITY', `${Math.round(speed)} U/S`],
        ['FUEL BURN', `${thrustBurnPerSecond(state.modules.ionScoop).toFixed(2)}/S THRUST`],
        ['SCAN RANGE', `${scanRange(state.modules.surveyArray)} UNITS`],
        ['HAZARD', site.hazard],
      ];
      for (const [label, value] of rows) {
        text(label, 30, y, 12, PALETTE.muted, 'left', true);
        text(value, 30, y + 20, 16, PALETTE.text, 'left', true);
        y += 44;
      }
    }
  }

  function drawScanAnswer(state) {
    if (state.scanTimer <= 0 || !state.scanAnswer) return;
    const w = 900;
    const x = (FIELD.width - w) / 2;
    const y = FIELD.height - BOTTOM_H - 64;
    context.fillStyle = 'rgba(7,20,28,0.94)';
    context.fillRect(x, y, w, 44);
    context.strokeStyle = PALETTE.cyan;
    context.lineWidth = 1.5;
    context.strokeRect(x + 0.5, y + 0.5, w - 1, 43);
    text(`SCAN ▸ ${state.scanAnswer}`, x + 16, y + 28, 15, PALETTE.cyan, 'left', true);
  }

  function drawMessage(state) {
    if (state.messageTimer <= 0 || !state.message) return;
    text(state.message, FIELD.width / 2, 92, 17, PALETTE.hazard, 'center', true);
  }

  /** The next place worth flying to: the nearest unvisited site, or the Beacon. */
  function nextObjective(state) {
    const here = siteById(state.current);
    let best = null;
    let bestDist = Infinity;
    for (const site of SITES) {
      if (site.id === state.current || state.visited.includes(site.id)) continue;
      const dist = Math.hypot(site.x - here.x, site.y - here.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = site;
      }
    }
    if (!best) return 'THE CHART IS COMPLETE — FLY HOME, CARTOGRAPHER.';
    if (best.lockedUntilRelics !== undefined && state.relics < best.lockedUntilRelics) {
      return `${best.name} IS LOCKED — FIND ${best.lockedUntilRelics - state.relics} MORE RELIC${best.lockedUntilRelics - state.relics > 1 ? 'S' : ''} FIRST.`;
    }
    return `${best.name} — ${best.yieldText}.`;
  }

  function drawDiscovery(state) {
    context.fillStyle = 'rgba(4,6,15,0.78)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const site = siteById(state.discovery.siteId);
    const w = 860;
    const h = 470;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    panel(x, y, w, h, 'DISCOVERY');
    if (site.kind === 'DERELICT SHIP') drawDerelict(site, x + 130, y + 150, 2.0);
    else if (site.kind === 'BEACON') drawBeacon(site, x + 130, y + 150, state.time);
    else drawPlanet(site, x + 130, y + 150, 88);
    text(site.name, x + 250, y + 92, 30, PALETTE.text, 'left', true);
    text(`${site.kind} — ${site.distance.toFixed(1)} LY FROM VESTA GATE`, x + 250, y + 122, 14, PALETTE.muted, 'left', true);
    const words = site.blurb.split(' ');
    let row = '';
    let ly = y + 168;
    for (const word of words) {
      if (context.measureText(row + word).width > 540 && row) {
        text(row, x + 250, ly, 16, PALETTE.text, 'left');
        ly += 24;
        row = '';
      }
      row += (row ? ' ' : '') + word;
    }
    if (row) {
      text(row, x + 250, ly, 16, PALETTE.text, 'left');
      ly += 24;
    }
    ly += 22;
    text(site.yieldText, x + 250, ly, 19, PALETTE.emberSoft, 'left', true);
    ly += 30;
    text(`HAZARD: ${site.hazard}`, x + 250, ly, 15, site.hazard === 'NONE' || site.hazard === 'SILENT' ? PALETTE.green : PALETTE.hazard, 'left', true);
    ly += 30;
    const found = DISCOVERIES[site.id];
    if (found && found.module) {
      text(`MODULE FITTED: ${moduleEffect(found.module)}`, x + 250, ly, 16, PALETTE.green, 'left', true);
    } else if (found) {
      text("LOGGED IN THE SHIP'S LOG", x + 250, ly, 16, PALETTE.green, 'left', true);
    }
    ly += 40;
    const next = nextObjective(state);
    if (next) text(`NEXT: ${next}`, x + 250, ly, 16, PALETTE.text, 'left', true);
    text('ENTER — CLAIM AND RETURN TO THE CHART', FIELD.width / 2, y + h - 28, 16, PALETTE.emberSoft, 'center', true);
  }

  function drawReceipt(state, grade) {
    context.fillStyle = 'rgba(4,6,15,0.82)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const row = grade;
    const w = 860;
    const h = 560;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    panel(x, y, w, h, 'EXPEDITION RECEIPT');
    text(state.endReason || 'EXPEDITION OVER', x + 40, y + 74, 18, PALETTE.muted, 'left', true);
    text(row.letter, x + w - 150, y + 130, 96, PALETTE.ember, 'center', true);
    text(row.title, x + w - 150, y + 168, 14, PALETTE.emberSoft, 'center', true);
    const stats = [
      ['SITES CHARTED', `${state.visited.length} / 9`],
      ['RELICS RECOVERED', `${state.relics} / 3`],
      ['ALLOY HAULED', `${state.alloy}`],
      ['DATA DECODED', `${state.data}`],
      ['FUEL LEFT', `${Math.round(state.fuel)}`],
      ['DAYS OUT', `${state.day - 1}`],
      ['SCANS TAKEN', `${state.stats.scans}`],
      ['DISCOVERIES LOGGED', `${state.stats.discoveries}`],
      ['MODULES FITTED', `${Object.values(state.modules).filter(Boolean).length} / 3`],
      ['LEGS FLOWN', `${state.stats.legs}`],
    ];
    let ly = y + 108;
    for (const [label, value] of stats) {
      text(label, x + 40, ly, 16, PALETTE.muted, 'left', true);
      text(value, x + 480, ly, 18, PALETTE.text, 'left', true);
      ly += 34;
    }
    text(modulesLine(state.modules), x + 40, y + h - 64, 14, PALETTE.emberSoft, 'left', true);
    text('ENTER — FLY THE EXPEDITION AGAIN', FIELD.width / 2, y + h - 28, 16, PALETTE.emberSoft, 'center', true);
  }

  /** Paint one frame: the sky, the chart, the ship, then the HUD or a panel. */
  function draw(state, screen, grade) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    if (screen === SCREEN_MAP || screen === SCREEN_FLIGHT) {
      drawSites(state, screen === SCREEN_MAP ? state.selected : null);
      drawRoute(state);
      drawShip(state);
      drawTopBar(state);
      if (screen === SCREEN_MAP) {
        drawFuelPlan(state);
        drawLogPanel(state);
      } else {
        drawFlightPanel(state);
        drawLogPanel(state);
        drawScanAnswer(state);
      }
      drawMessage(state);
      drawBottomBar(state);
      return;
    }
    if (screen === SCREEN_DISCOVERY) {
      drawSites(state, null);
      drawShip(state);
      drawTopBar(state);
      drawDiscovery(state);
      drawBottomBar(state);
      return;
    }
    // Receipt: keep the chart faintly behind the panel.
    drawSites(state, null);
    drawTopBar(state);
    drawReceipt(state, grade);
    drawBottomBar(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
