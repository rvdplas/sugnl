import { BEAR, CHASER, FIGHTER, HERO, loadSprite, TROOPER, WALKER_BODY, WALKER_HEAD, WALKER_LEGS, type Sprite } from "@/components/christmas/sprites";

// A gingerbread battle in the snow along the bottom of the window: troopers (and, on wide screens, a
// walker) fire laser bolts at a hero who deflects them, some of them straight back at a trooper.
// Behind the hero, little bears throw snowballs at the troopers. Now and then a candy-cane fighter dives
// at the walker, which looks up and fires back, with two gingerbread fighters on its tail; a moment later
// those two come back the other way with five candy-cane fighters after them. Nobody ever wins.
// Inspired by the snowball fight on the Sitecore Community Advent Calendar (scadvent.com).

interface Flake { x: number; y: number; r: number; vy: number; phase: number }
type Stunt = "backflip" | "launch" | "spin" | "bury";
// stunt: what a hit is making it do, and time: how many seconds into that it is. squash: seconds left of
// the bounce it lands with.
interface Trooper { x: number; cooldown: number; recoil: number; stunt: Stunt | null; time: number; squash: number }
// fuse: set on shots between the fighter and the walker, which end where they were aimed after this many
// seconds; the hero leaves those alone. snow: such a shot lands in the snow, not on armour or in the sky.
interface Bolt { x: number; y: number; vx: number; vy: number; color: string; reflected: boolean; fuse?: number; snow?: boolean }
interface Bear { x: number; cooldown: number; hop: number }
// target: the trooper it knocks over when it lands, or null for a throw that misses.
interface Snowball { x: number; y: number; vx: number; vy: number; life: number; target: Trooper | null }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; color: string }
interface Flash { x: number; y: number; life: number; color: string }
// steps: step cycles walked so far. gait: 1 while it walks, easing to 0 once it stands. head: how far the
// head tilts down. flak: seconds until its next shot at the fighter.
interface Walker { x: number; targetX: number; cooldown: number; recoil: number; steps: number; gait: number; head: number; flak: number }

const BOLT_SPEED = 520;
const BOLT_LENGTH = 24;
const SPARK_LIFE = 0.4;
const FLASH_LIFE = 0.09;
const RECOIL_TIME = 0.14;
const STUNT_TIME: Record<Stunt, number> = { backflip: 0.9, launch: 2.6, spin: 1.3, bury: 2.3 };
const BURY_OUT = 1.6; // when a buried trooper jumps back out of the snow
const SQUASH_TIME = 0.22;
const TROOPER_RED = "#ff3b4e";
const WALKER_GREEN = "#3dff7a";
const BLADE_BLUE = "#38bdf8";
const FIGHTER_PINK = "#ff5fd2";
// Canvas angles: 0 points right and angles grow clockwise, so PI + a bit points left and up.
const BLADE_REST = Math.PI + 1.07;
const BLADE_LENGTH = 34;
const WIDE_SCREEN = 768;

// Points on the figures, in sprite units (see sprites.ts).
const TROOPER_MUZZLE = { x: 26.5, y: -31.2 };
const HERO_HILT = { x: -0.5, y: -31.5 };
// The head turns around the base of its neck; the cannon muzzles are measured from there.
const NECK = { x: 40, y: -94 };
const WALKER_MUZZLES = [{ x: 73.4, y: 18.4 }, { x: 66.5, y: 21.5 }];
const WALKER_RECOIL_TIME = 0.35;
const AIM_TIME = 0.6;
// Where each hip sits along the body, and when in the step cycle the leg swings: one foot leaves the snow at a time.
const LEGS = [
  { hip: -20, far: true, phase: 0.5 },
  { hip: 34, far: true, phase: 0.75 },
  { hip: -36, far: false, phase: 0 },
  { hip: 20, far: false, phase: 0.25 },
];
const HIP_Y = -77;
const ANKLE_Y = -11;
const THIGH = 36;
const SHIN = 32;
const STRIDE = 22;
const STEP_TIME = 0.8;
const SWING = 0.25; // the part of a step cycle a foot is in the air
const CHEST = -34;
const FLIGHT_SPEED = 300;
// The two kinds of ship: their drawing, where its cannons and engines are, and the colours of their
// engine glow and their shots.
const CRAFT = {
  fighter: {
    sprite: FIGHTER,
    size: 0.85,
    muzzles: [{ x: 49, y: -31 }, { x: 49, y: 29 }],
    engines: [{ x: -57, y: -13 }, { x: -57, y: 13 }],
    glow: "#ff7a18",
    shot: FIGHTER_PINK,
  },
  chaser: { sprite: CHASER, size: 0.85, muzzles: [{ x: 43, y: 9.8 }], engines: [{ x: -31, y: 0 }], glow: "#ff2d4a", shot: WALKER_GREEN },
};
// behind: how far back on the way across, as a part of the whole way. lift: how much higher it flies, in pixels.
interface Ship { craft: keyof typeof CRAFT; behind: number; lift: number }
// Who flies on each leg, the ones being chased first.
const SORTIES: Record<"out" | "back", Ship[]> = {
  // The fighter dives at the walker with two chasers on its tail.
  out: [
    { craft: "fighter", behind: 0, lift: 0 },
    { craft: "chaser", behind: 0.1, lift: 36 },
    { craft: "chaser", behind: 0.17, lift: -24 },
  ],
  // On the way back the tables are turned: five fighters in formation are after the two chasers.
  back: [
    { craft: "chaser", behind: 0, lift: 14 },
    { craft: "chaser", behind: 0.05, lift: -20 },
    { craft: "fighter", behind: 0.16, lift: 0 },
    { craft: "fighter", behind: 0.23, lift: 32 },
    { craft: "fighter", behind: 0.23, lift: -32 },
    { craft: "fighter", behind: 0.3, lift: 64 },
    { craft: "fighter", behind: 0.3, lift: -64 },
  ],
};
const BEAR_PAW = { x: -12, y: -22 };
const HOP_TIME = 0.3;
const SNOW_GRAVITY = 600;

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** Starts the battle on `canvas` and returns a function that stops it. */
export function startBattle(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext("2d");
  if (!context) {
    return () => {};
  }
  const ctx = context;

  const root = document.documentElement;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkScheme = window.matchMedia("(prefers-color-scheme: dark)");
  const redrawWhenStill = () => {
    if (motion.matches) draw();
  };
  const loadLeg = (leg: typeof WALKER_LEGS.near) => ({
    thigh: loadSprite(leg.thigh, redrawWhenStill),
    shin: loadSprite(leg.shin, redrawWhenStill),
    foot: loadSprite(leg.foot, redrawWhenStill),
  });
  const images = {
    trooper: loadSprite(TROOPER, redrawWhenStill),
    hero: loadSprite(HERO, redrawWhenStill),
    walker: loadSprite(WALKER_BODY, redrawWhenStill),
    head: loadSprite(WALKER_HEAD, redrawWhenStill),
    fighter: loadSprite(FIGHTER, redrawWhenStill),
    chaser: loadSprite(CHASER, redrawWhenStill),
    bear: loadSprite(BEAR, redrawWhenStill),
    nearLeg: loadLeg(WALKER_LEGS.near),
    farLeg: loadLeg(WALKER_LEGS.far),
  };

  let width = 0;
  let height = 0;
  let scale = 1; // figure units to CSS pixels
  let walkerScale = 1;
  let clock = 0;
  let frame = 0;
  let last = 0;
  let heroX = 0;
  let bladeAngle = BLADE_REST;
  let flakes: Flake[] = [];
  let troopers: Trooper[] = [];
  let walker: Walker | null = null;
  let bolts: Bolt[] = [];
  let sparks: Spark[] = [];
  let flashes: Flash[] = [];
  // The ships' flight across the window. along: how far across the leader is, from 0 to 1, or -1 while
  // they are away. gun and cannon: the fighter's attack on the walker. guns: each chasing ship's reload.
  const flyby = { leg: "out" as "out" | "back", along: -1, wait: random(3, 5), gun: 0, cannon: 0, guns: [] as number[] };
  let bears: Bear[] = [];
  let snowballs: Snowball[] = [];

  // The top of the snowbank: gentle drifts, about 20px high.
  const ground = (x: number) => height - 20 - 5 * Math.sin(x / 90) - 3 * Math.sin(x / 37 + 1);

  const isReady = (image: HTMLImageElement) => image.complete && image.naturalWidth > 0;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const wide = width >= WIDE_SCREEN;
    scale = wide ? 0.95 : 0.72;
    walkerScale = 0.95;
    // The bears stand behind the hero, at the edge of the window, and throw over his head.
    const bearCount = wide ? 3 : 2;
    bears = Array.from({ length: bearCount }, (_, i) => ({
      ...(bears[i] ?? { cooldown: random(1, 4), hop: 0 }),
      x: width - (13 + i * 24) * scale,
    }));
    heroX = width - (30 + bearCount * 24) * scale;

    // Keep the snow already falling; add or drop flakes to keep the density.
    const flakeCount = Math.min(150, Math.round((width * height) / 9000));
    flakes = flakes.slice(0, flakeCount);
    while (flakes.length < flakeCount) {
      flakes.push({ x: random(0, width), y: random(-height, height), r: random(1, 2.6), vy: random(20, 50), phase: random(0, 6.3) });
    }

    // Phones get two troopers and no walker, so the bottom of the screen doesn't get crowded.
    if (wide) {
      const targetX = 10 + 56 * walkerScale;
      walker = walker ? { ...walker, targetX } : { x: -118 * walkerScale, targetX, cooldown: random(1, 2), recoil: 0, steps: 0, gait: 1, head: 0, flak: 0 };
    } else {
      walker = null;
    }
    const firstTrooperX = walker ? walker.targetX + 114 * walkerScale + 26 * scale : 22;
    const trooperCount = wide ? 3 : 2;
    // Troopers keep their state (mid-stunt, reloading) when the window resizes.
    troopers = Array.from({ length: trooperCount }, (_, i) => ({
      ...(troopers[i] ?? { cooldown: random(0.6, 2.4), recoil: 0, stunt: null, time: 0, squash: 0 }),
      x: firstTrooperX + i * 40 * scale,
    }));
  }

  function fire(fromX: number, fromY: number, toX: number, toY: number, color: string, reflected: boolean) {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const distance = Math.hypot(dx, dy) || 1;
    const bolt: Bolt = { x: fromX, y: fromY, vx: (dx / distance) * BOLT_SPEED, vy: (dy / distance) * BOLT_SPEED, color, reflected };
    bolts.push(bolt);
    return bolt;
  }

  // A shot between the fighter and the walker: it flies to where it was aimed and ends there.
  function shootAt(fromX: number, fromY: number, toX: number, toY: number, color: string, snow = false) {
    const bolt = fire(fromX, fromY, toX, toY, color, false);
    bolt.fuse = Math.hypot(toX - fromX, toY - fromY) / BOLT_SPEED;
    bolt.snow = snow;
    flashes.push({ x: fromX, y: fromY, life: FLASH_LIFE, color });
  }

  // Aims at the hero's chest. Not everyone's a good shot: a quarter of the bolts fly over his head.
  function aimAtHero(fromX: number, fromY: number, color: string) {
    const chest = ground(heroX) + CHEST * scale;
    const miss = Math.random() < 0.25 ? random(32, 50) * scale : random(-6, 6) * scale;
    fire(fromX, fromY, heroX, chest - miss, color, false);
    flashes.push({ x: fromX, y: fromY, life: FLASH_LIFE, color });
  }

  function burst(x: number, y: number, color: string, glow = "#ffe9a8") {
    for (let i = 0; i < 12; i++) {
      sparks.push({ x, y, vx: random(-170, 170), vy: random(-230, 40), life: random(0.2, SPARK_LIFE), color: i % 3 ? glow : color });
    }
  }

  function remove(bolt: Bolt) {
    bolts = bolts.filter((other) => other !== bolt);
  }

  const puff = (x: number, y: number) => burst(x, y, "#ffffff", "#dfe9f7");

  const standingTroopers = () => troopers.filter((trooper) => trooper.stunt === null);

  // A hit never just knocks a trooper over: it flips, spins, shoots into the sky or vanishes into the snow.
  function stun(trooper: Trooper, stunts: Stunt[]) {
    trooper.stunt = stunts[Math.floor(Math.random() * stunts.length)];
    trooper.time = 0;
    if (trooper.stunt === "bury") puff(trooper.x, ground(trooper.x));
  }

  function deflect(bolt: Bolt) {
    burst(bolt.x, bolt.y, bolt.color);
    remove(bolt);
    const standing = standingTroopers();
    // Some come straight back at a trooper; the rest go off into the sky.
    if (standing.length > 0 && Math.random() < 0.35) {
      const target = standing[Math.floor(Math.random() * standing.length)];
      fire(bolt.x, bolt.y, target.x, ground(target.x) + CHEST * scale, bolt.color, true);
    } else {
      bolts.push({ ...bolt, vx: -BOLT_SPEED * 0.5, vy: -BOLT_SPEED * random(0.6, 0.9), reflected: true });
    }
  }

  function update(dt: number) {
    clock += dt;

    for (const flake of flakes) {
      flake.y += flake.vy * dt;
      flake.x += Math.sin(clock + flake.phase) * 10 * dt;
      if (flake.y > ground(flake.x) + 2) {
        flake.y = -5;
        flake.x = random(0, width);
      }
    }

    if (walker) {
      walker.recoil = Math.max(0, walker.recoil - dt);
      const standing = walker.x >= walker.targetX && walker.gait === 0;
      const pose = walkerPose(walker);
      // The nearest fighter in the air in front of it, if there is one: that is what it looks up at.
      const fightersAhead =
        standing && flyby.along >= 0
          ? SORTIES[flyby.leg].flatMap((ship, i) => {
              const at = shipAt(ship, i);
              return ship.craft === "fighter" && at.x > pose.headX + 90 * walkerScale && at.x < width ? [at] : [];
            })
          : [];
      const incoming = fightersAhead.sort((a, b) => a.x - b.x)[0] ?? null;

      if (walker.x < walker.targetX) {
        // As fast as its feet allow: a planted foot must not slide over the snow.
        walker.x = Math.min(walker.targetX, walker.x + ((STRIDE * walkerScale) / ((1 - SWING) * STEP_TIME)) * dt);
        walker.steps += dt / STEP_TIME;
        walker.gait = 1;
      } else if (walker.gait > 0) {
        // Arrived: the legs settle before it opens fire.
        walker.gait = Math.max(0, walker.gait - dt * 2.5);
      } else if (incoming) {
        if ((walker.flak -= dt) <= 0) {
          walker.flak = 0.7;
          // Aimed at where the fighter is now, so the shots burst in the sky behind it.
          for (const muzzle of walkerMuzzles(walker)) shootAt(muzzle.x, muzzle.y, incoming.x, incoming.y, WALKER_GREEN);
          walker.recoil = WALKER_RECOIL_TIME;
        }
      } else if ((walker.cooldown -= dt) <= 0) {
        walker.cooldown = random(3, 5);
        // Fires from where the cannons point right now; only then does the shot kick the head back.
        for (const muzzle of walkerMuzzles(walker)) aimAtHero(muzzle.x, muzzle.y, WALKER_GREEN);
        walker.recoil = WALKER_RECOIL_TIME;
      }

      // The head follows a fighter while one is in front of it. Otherwise it scans the horizon, nods along with
      // every step, and dips to aim just before a shot at the hero.
      const scan = Math.sin(clock * 0.8) * 0.08 + walker.gait * Math.sin(walker.steps * Math.PI * 4) * 0.05;
      const tilt = incoming
        ? Math.max(-0.5, Math.min(0.15, Math.atan2(incoming.y - pose.headY, incoming.x - pose.headX)))
        : standing && walker.cooldown < AIM_TIME
          ? 0.1
          : scan;
      walker.head += (tilt - walker.head) * Math.min(1, dt * 6);

      // The ships only come once the walker stands. They cross the window one way, come back the other
      // way a moment later, and then stay away for a while.
      const sortie = SORTIES[flyby.leg];
      if (flyby.along < 0) {
        if (standing && (flyby.wait -= dt) <= 0) {
          flyby.along = 0;
          flyby.guns = sortie.map(() => random(0.2, 0.9));
        }
      } else if ((flyby.along += (FLIGHT_SPEED * dt) / (width + 220)) >= 1.05 + Math.max(...sortie.map((ship) => ship.behind))) {
        // The last of them has left the window.
        flyby.along = -1;
        flyby.wait = flyby.leg === "out" ? random(2, 3.5) : random(12, 20);
        flyby.leg = flyby.leg === "out" ? "back" : "out";
      } else {
        if (flyby.leg === "out" && flyby.along > 0.25 && flyby.along < 0.62 && (flyby.gun -= dt) <= 0) {
          // On its attack run the fighter fires one cannon after the other. Most shots spark off the
          // walker's armour and the rest land in the snow around it.
          flyby.gun = 0.2;
          flyby.cannon = 1 - flyby.cannon;
          const muzzle = craftPoint(shipAt(sortie[0], 0), CRAFT.fighter.muzzles[flyby.cannon], CRAFT.fighter.size);
          const onArmour = Math.random() < 0.6;
          const toX = walker.x + (onArmour ? random(-40, 35) : random(-70, 240)) * walkerScale;
          const toY = onArmour ? ground(walker.x) - random(80, 125) * walkerScale : ground(toX);
          shootAt(muzzle.x, muzzle.y, toX, toY, FIGHTER_PINK, !onArmour);
        }

        // The ones in front are being chased. The others fire at them while both are in sight, aiming
        // just beside their target: the shots streak past it and out of the window.
        const chased = sortie.filter((ship) => ship.craft === sortie[0].craft).length;
        const inSight = (at: { x: number }) => at.x > 0 && at.x < width;
        sortie.forEach((ship, i) => {
          if (i < chased) return;
          const at = shipAt(ship, i);
          const target = Math.floor(Math.random() * chased);
          const prey = shipAt(sortie[target], target);
          if (!inSight(at) || !inSight(prey) || (flyby.guns[i] -= dt) > 0) return;
          flyby.guns[i] = random(0.4, 0.8);
          const { muzzles, size, shot } = CRAFT[ship.craft];
          const muzzle = craftPoint(at, muzzles[Math.floor(Math.random() * muzzles.length)], size);
          const besideY = prey.y + (Math.random() < 0.5 ? -1 : 1) * random(26, 48);
          const far = 1 + 1600 / Math.hypot(prey.x - muzzle.x, besideY - muzzle.y);
          shootAt(muzzle.x, muzzle.y, muzzle.x + (prey.x - muzzle.x) * far, muzzle.y + (besideY - muzzle.y) * far, shot);
        });
      }
    }

    // Each bear lobs a snowball at a trooper now and then. Half of them land beside it.
    for (const bear of bears) {
      bear.hop = Math.max(0, bear.hop - dt);
      const standing = standingTroopers();
      if ((bear.cooldown -= dt) <= 0 && standing.length > 0) {
        bear.cooldown = random(2.5, 5);
        bear.hop = HOP_TIME;
        const trooper = standing[Math.floor(Math.random() * standing.length)];
        const hit = Math.random() < 0.5;
        const fromX = bear.x + BEAR_PAW.x * scale;
        const fromY = ground(bear.x) + BEAR_PAW.y * scale;
        const toX = hit ? trooper.x : trooper.x + (Math.random() < 0.5 ? -1 : 1) * random(18, 45) * scale;
        const toY = ground(toX) - (hit ? 44 * scale : 0);
        // Longer throws stay in the air longer. The upward speed is what brings it down on the target.
        const time = 0.9 + Math.abs(toX - fromX) / 1300;
        snowballs.push({
          x: fromX,
          y: fromY,
          vx: (toX - fromX) / time,
          vy: (toY - fromY) / time - (SNOW_GRAVITY * time) / 2,
          life: time,
          target: hit ? trooper : null,
        });
      }
    }
    for (const ball of snowballs) {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.vy += SNOW_GRAVITY * dt;
      if ((ball.life -= dt) <= 0) {
        puff(ball.x, ball.y);
        // A hit sends the trooper into a stunt, unless a bolt already did.
        if (ball.target?.stunt === null) stun(ball.target, ["bury", "spin", "backflip"]);
      }
    }
    snowballs = snowballs.filter((ball) => ball.life > 0);

    for (const trooper of troopers) {
      trooper.recoil = Math.max(0, trooper.recoil - dt);
      trooper.squash = Math.max(0, trooper.squash - dt);
      if (trooper.stunt) {
        const before = trooper.time;
        trooper.time += dt;
        // Snow flies when it bursts back out of the snowbank, and when it comes down from the sky.
        if (trooper.stunt === "bury" && before < BURY_OUT && trooper.time >= BURY_OUT) puff(trooper.x, ground(trooper.x));
        if (trooper.time >= STUNT_TIME[trooper.stunt]) {
          if (trooper.stunt === "launch") puff(trooper.x, ground(trooper.x));
          trooper.stunt = null;
          trooper.squash = SQUASH_TIME;
          trooper.cooldown = random(0.6, 1.6);
        }
      } else if ((trooper.cooldown -= dt) <= 0) {
        trooper.cooldown = random(1.2, 3.5);
        trooper.recoil = RECOIL_TIME;
        aimAtHero(trooper.x + TROOPER_MUZZLE.x * scale, ground(trooper.x) + TROOPER_MUZZLE.y * scale, TROOPER_RED);
      }
    }

    const heroGround = ground(heroX);
    for (const bolt of [...bolts]) {
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;

      if (bolt.fuse !== undefined) {
        if ((bolt.fuse -= dt) <= 0) {
          if (bolt.snow) puff(bolt.x, bolt.y);
          else burst(bolt.x, bolt.y, bolt.color);
          remove(bolt);
        }
        continue;
      }

      const atHero = bolt.x >= heroX - 18 * scale && bolt.x <= heroX + 10 * scale;
      if (!bolt.reflected && atHero && bolt.y > heroGround - 60 * scale && bolt.y < heroGround - 8 * scale) {
        deflect(bolt);
        continue;
      }

      if (bolt.reflected && bolt.vx < 0) {
        const hit = troopers.find(
          (trooper) =>
            trooper.stunt === null &&
            Math.abs(bolt.x - trooper.x) < 10 * scale &&
            bolt.y > ground(trooper.x) - 60 * scale &&
            bolt.y < ground(trooper.x) - 4 * scale
        );
        if (hit) {
          stun(hit, ["backflip", "launch", "spin"]);
          burst(bolt.x, bolt.y, bolt.color);
          remove(bolt);
          continue;
        }
      }

      if (bolt.x < -BOLT_LENGTH || bolt.x > width + BOLT_LENGTH || bolt.y < -BOLT_LENGTH || bolt.y > height) {
        remove(bolt);
      }
    }

    for (const spark of sparks) {
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 600 * dt;
      spark.life -= dt;
    }
    sparks = sparks.filter((spark) => spark.life > 0);
    for (const flash of flashes) flash.life -= dt;
    flashes = flashes.filter((flash) => flash.life > 0);

    // The blade swings to meet the nearest incoming bolt, tilted up as if to bat it away.
    const hiltX = heroX + HERO_HILT.x * scale;
    const hiltY = heroGround + HERO_HILT.y * scale;
    const incoming = bolts
      .filter((bolt) => !bolt.reflected && bolt.fuse === undefined && bolt.x < heroX && bolt.x > heroX - 160)
      .sort((a, b) => b.x - a.x)[0];
    const target = incoming ? Math.atan2(incoming.y - hiltY, incoming.x - hiltX) + 0.6 : BLADE_REST + Math.sin(clock * 1.5) * 0.06;
    const normalized = target < Math.PI / 2 ? target + Math.PI * 2 : target;
    bladeAngle += (normalized - bladeAngle) * Math.min(1, dt * 18);
  }

  function drawSprite(image: HTMLImageElement, sprite: Sprite, x: number, y: number, size: number, tilt = 0) {
    if (!isReady(image)) return;
    const { box } = sprite;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.drawImage(image, box.x * size, box.y * size, box.w * size, box.h * size);
    ctx.restore();
  }

  // How its stunt throws a trooper about: where it is, in pixels from where it stands; how far it is
  // turned over; which way it faces (1 to -1, for a twirl); and whether it is down in the snow.
  function trooperPose(trooper: Trooper) {
    const pose = { dx: 0, dy: 0, angle: 0, facing: 1, inSnow: false };
    if (!trooper.stunt) return pose;
    const { time } = trooper;
    const part = time / STUNT_TIME[trooper.stunt];

    if (trooper.stunt === "backflip") {
      // A backward somersault that lands back on its feet.
      pose.dx = -Math.sin(part * Math.PI) * 12 * scale;
      pose.dy = -Math.sin(part * Math.PI) * 36 * scale;
      pose.angle = -part * Math.PI * 2;
    } else if (trooper.stunt === "launch") {
      // Shoots up out of the window, spinning, and drops back a moment later.
      const up = Math.min(1, time / 0.8);
      const down = Math.max(0, (time - 1.7) / 0.9);
      pose.dy = -(height + 80) * (down > 0 ? 1 - down * down : up * up);
      pose.angle = down > 0 ? -((1 - down) ** 2) * Math.PI * 4 : -time * 14;
    } else if (trooper.stunt === "spin") {
      // Twirls around three times on the spot, dizzy.
      pose.facing = Math.cos(part * Math.PI * 6);
      pose.dy = -Math.sin(part * Math.PI) * 7 * scale;
      pose.angle = Math.sin(part * Math.PI * 4) * 0.18 * (1 - part);
    } else {
      // Pounded into the snowbank; after a while its helmet peeks out, and then it jumps back out.
      const deep = 66 * scale;
      const peeking = deep - 20 * scale;
      pose.inSnow = true;
      if (time < 0.3) {
        pose.dy = (time / 0.3) * deep;
      } else if (time < BURY_OUT) {
        pose.dy = deep - Math.min(1, Math.max(0, (time - 0.9) / 0.3)) * (deep - peeking);
        pose.angle = time > 1.2 ? Math.sin(time * 16) * 0.06 : 0;
      } else {
        const out = (time - BURY_OUT) / (STUNT_TIME.bury - BURY_OUT);
        pose.dy = peeking * (1 - out) - Math.sin(out * Math.PI) * 30 * scale;
      }
    }
    return pose;
  }

  function star(x: number, y: number, r: number) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const reach = i % 2 ? r * 0.4 : r;
      ctx.lineTo(x + Math.cos((i * Math.PI) / 4) * reach, y + Math.sin((i * Math.PI) / 4) * reach);
    }
    ctx.fill();
  }

  function drawTrooper(trooper: Trooper, dark: boolean) {
    const feet = ground(trooper.x);
    const pose = trooperPose(trooper);
    // Kicks back a little with every shot, and lands from a stunt with a bounce.
    const kick = (trooper.recoil / RECOIL_TIME) * -2 * scale;
    const bounce = Math.sin((trooper.squash / SQUASH_TIME) * Math.PI);

    // No shadow while it is up in the sky.
    if (pose.dy > -80 * scale) drawShadow(trooper.x + 4 * scale, 14 * scale, dark);

    ctx.save();
    if (pose.inSnow) {
      // The snow hides whatever is below its surface.
      ctx.beginPath();
      ctx.rect(trooper.x - 40 * scale, 0, 80 * scale, feet + 2);
      ctx.clip();
    }
    ctx.translate(trooper.x + kick + pose.dx, feet + pose.dy);
    ctx.scale(pose.facing * (1 + bounce * 0.12), 1 - bounce * 0.18);
    // Somersaults turn around its middle, not its feet.
    ctx.translate(0, -32 * scale);
    ctx.rotate(pose.angle);
    ctx.translate(0, 32 * scale);
    drawSprite(images.trooper, TROOPER, 0, 0, scale);
    ctx.restore();

    if (trooper.stunt === "spin") {
      // Stars circle its helmet.
      ctx.fillStyle = "#facc15";
      for (let i = 0; i < 3; i++) {
        const around = clock * 9 + (i * Math.PI * 2) / 3;
        star(trooper.x + Math.cos(around) * 12 * scale, feet + pose.dy - 68 * scale + Math.sin(around) * 3 * scale, 3.2 * scale);
      }
    }
  }

  function drawShadow(x: number, halfWidth: number, dark: boolean) {
    ctx.fillStyle = dark ? "rgba(30, 50, 90, 0.22)" : "rgba(60, 85, 130, 0.16)";
    ctx.beginPath();
    ctx.ellipse(x, ground(x) + 1.5, halfWidth, halfWidth * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // One leg. Its foot stays planted in the snow while the body moves over it, then swings forward;
  // the knee follows from where the hip and the foot are.
  function drawLeg(current: Walker, leg: (typeof LEGS)[number], bodyX: number, bodyY: number) {
    const s = walkerScale;
    const art = leg.far ? WALKER_LEGS.far : WALKER_LEGS.near;
    const image = leg.far ? images.farLeg : images.nearLeg;

    const phase = (current.steps + leg.phase) % 1;
    const swing = phase > 1 - SWING ? (phase - (1 - SWING)) / SWING : 0;
    const forward = swing ? swing - 0.5 : 0.5 - phase / (1 - SWING);
    const footX = current.x + (leg.hip + forward * STRIDE * current.gait) * s;
    const footY = ground(footX) - Math.sin(swing * Math.PI) * 9 * s * current.gait;

    const hipX = bodyX + leg.hip * s;
    const hipY = bodyY + HIP_Y * s;
    const ankleY = footY + ANKLE_Y * s;
    const dx = footX - hipX;
    const dy = ankleY - hipY;
    const distance = Math.hypot(dx, dy);
    const thigh = THIGH * s;
    const reach = Math.min(distance, (THIGH + SHIN - 0.5) * s);
    const along = (thigh ** 2 - (SHIN * s) ** 2 + reach ** 2) / (2 * reach);
    const out = Math.sqrt(Math.max(0, thigh ** 2 - along ** 2));
    // The knee bends forward, towards the head.
    const kneeX = hipX + (dx / distance) * along + (dy / distance) * out;
    const kneeY = hipY + (dy / distance) * along - (dx / distance) * out;

    // The sprites point straight down, so turn them a quarter back from the direction they run in.
    drawSprite(image.thigh, art.thigh, hipX, hipY, s, Math.atan2(kneeY - hipY, kneeX - hipX) - Math.PI / 2);
    drawSprite(image.shin, art.shin, kneeX, kneeY, s, Math.atan2(ankleY - kneeY, footX - kneeX) - Math.PI / 2);
    drawSprite(image.foot, art.foot, footX, footY, s);
  }

  // Where the walker's body and head are right now. It sways with every step and breathes a little
  // once it stands; a shot nudges the body back and kicks the head up.
  function walkerPose(current: Walker) {
    const s = walkerScale;
    const kick = current.recoil / WALKER_RECOIL_TIME;
    const bob = current.gait * Math.sin(current.steps * Math.PI * 4) * 1.2 + (1 - current.gait) * Math.sin(clock * 2) * 0.8;
    const bodyX = current.x - kick * s;
    const bodyY = ground(current.x) + bob * s;
    return {
      bodyX,
      bodyY,
      headX: bodyX + (NECK.x - kick * 3) * s,
      headY: bodyY + NECK.y * s,
      headAngle: current.head - kick * 0.14,
    };
  }

  // Where its cannon muzzles are in the window, with the head tilted as it is right now.
  function walkerMuzzles(current: Walker) {
    const { headX, headY, headAngle } = walkerPose(current);
    const cos = Math.cos(headAngle);
    const sin = Math.sin(headAngle);
    return WALKER_MUZZLES.map((muzzle) => ({
      x: headX + (muzzle.x * cos - muzzle.y * sin) * walkerScale,
      y: headY + (muzzle.x * sin + muzzle.y * cos) * walkerScale,
    }));
  }

  // The way across the window. Out: in high from the hero's side, a dive at the walker, and away over
  // it. Back: from behind the walker, in a shallow arc high over the battle.
  function pathAt(along: number) {
    const part = Math.max(0, along);
    if (flyby.leg === "back") {
      return { x: -120 + (width + 220) * along, y: height - 330 - 50 * Math.sin(Math.PI * Math.min(1, part)) };
    }
    return { x: width + 100 - (width + 220) * along, y: height - 320 + 120 * Math.sin(Math.PI * part ** 1.9) };
  }

  // A ship on that way: where it is and which way its nose points, from where it will be a moment
  // later. Each flies a little behind the leader, at its own height, bobbing as it goes.
  function shipAt(ship: Ship, i: number) {
    const along = flyby.along - ship.behind;
    const now = pathAt(along);
    const next = pathAt(along + 0.01);
    return { x: now.x, y: now.y - ship.lift - Math.sin(clock * 3 + i * 2) * 5, angle: Math.atan2(next.y - now.y, next.x - now.x) };
  }
  type Flying = ReturnType<typeof shipAt>;

  // The drawings face right. A ship that flies to the left is flipped top to bottom before it is
  // turned, which keeps its cockpit on top.
  const flip = (at: Flying) => (Math.cos(at.angle) < 0 ? -1 : 1);

  // A point on a ship, in the window.
  function craftPoint(at: Flying, point: { x: number; y: number }, size: number) {
    const cos = Math.cos(at.angle);
    const sin = Math.sin(at.angle);
    const y = point.y * flip(at);
    return { x: at.x + (point.x * cos - y * sin) * size, y: at.y + (point.x * sin + y * cos) * size };
  }

  function drawShip(ship: Ship, at: Flying) {
    const { sprite, size, engines, glow } = CRAFT[ship.craft];
    const image = images[ship.craft];
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(at.angle);
    ctx.scale(size, size * flip(at));

    // Flickering engine glow.
    const flicker = Math.sin(clock * 50) * 1.5;
    ctx.fillStyle = "#ffe6cc";
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    for (const engine of engines) {
      ctx.beginPath();
      ctx.ellipse(engine.x - flicker, engine.y, 6 + flicker, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    if (isReady(image)) ctx.drawImage(image, sprite.box.x, sprite.box.y, sprite.box.w, sprite.box.h);
    ctx.restore();
  }

  function drawWalker(current: Walker, dark: boolean) {
    const s = walkerScale;
    const { bodyX, bodyY, headX, headY, headAngle } = walkerPose(current);

    drawShadow(current.x - 4 * s, 56 * s, dark);
    for (const leg of LEGS) if (leg.far) drawLeg(current, leg, bodyX, bodyY);
    // The head goes behind the body, which hides where the neck starts.
    drawSprite(images.head, WALKER_HEAD, headX, headY, s, headAngle);
    drawSprite(images.walker, WALKER_BODY, bodyX, bodyY, s);
    for (const leg of LEGS) if (!leg.far) drawLeg(current, leg, bodyX, bodyY);
  }

  function drawBlade(heroGround: number) {
    const hiltX = heroX + HERO_HILT.x * scale;
    const hiltY = heroGround + HERO_HILT.y * scale;
    const dx = Math.cos(bladeAngle);
    const dy = Math.sin(bladeAngle);
    const length = BLADE_LENGTH * scale * (0.97 + Math.sin(clock * 40) * 0.03);
    ctx.save();
    ctx.lineCap = "round";

    // The glowing blade: a wide soft glow, then a white-hot core.
    ctx.shadowColor = BLADE_BLUE;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = "rgba(125, 249, 255, 0.85)";
    ctx.lineWidth = 4.6 * scale;
    ctx.beginPath();
    ctx.moveTo(hiltX + dx * 4 * scale, hiltY + dy * 4 * scale);
    ctx.lineTo(hiltX + dx * length, hiltY + dy * length);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.8 * scale;
    ctx.stroke();

    // The metal hilt, from just behind the hands to the emitter.
    ctx.lineCap = "butt";
    ctx.strokeStyle = "#2b2f38";
    ctx.lineWidth = 3.6 * scale;
    ctx.beginPath();
    ctx.moveTo(hiltX - dx * 4 * scale, hiltY - dy * 4 * scale);
    ctx.lineTo(hiltX + dx * 4.5 * scale, hiltY + dy * 4.5 * scale);
    ctx.stroke();
    ctx.strokeStyle = "#c3c9d4";
    ctx.lineWidth = 2.4 * scale;
    ctx.stroke();
    ctx.strokeStyle = "#2b2f38";
    ctx.lineWidth = 2.6 * scale;
    for (const at of [-1.5, 1.5]) {
      ctx.beginPath();
      ctx.moveTo(hiltX + dx * at * scale, hiltY + dy * at * scale);
      ctx.lineTo(hiltX + dx * (at + 0.8) * scale, hiltY + dy * (at + 0.8) * scale);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBolt(bolt: Bolt) {
    const tailX = bolt.x - (bolt.vx / BOLT_SPEED) * BOLT_LENGTH;
    const tailY = bolt.y - (bolt.vy / BOLT_SPEED) * BOLT_LENGTH;
    ctx.strokeStyle = bolt.color;
    ctx.shadowColor = bolt.color;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(bolt.x, bolt.y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  function drawSnowbank(dark: boolean) {
    const layers = [
      { offset: 0, fill: dark ? "#f3f7fd" : "#ffffff" },
      { offset: 7, fill: dark ? "#d8e2f2" : "#dbe5f2" },
    ];
    for (const layer of layers) {
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + 8; x += 8) {
        ctx.lineTo(x, ground(x) + layer.offset + 2 * Math.sin(x / 23 + layer.offset));
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = layer.fill;
      ctx.fill();
      // On the light theme the white bank needs an edge to stand out from the white page.
      if (!dark && layer.offset === 0) {
        ctx.strokeStyle = "#a9bcd6";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  function draw() {
    const chosen = root.getAttribute("data-theme");
    const dark = chosen ? chosen === "dark" : darkScheme.matches;
    ctx.clearRect(0, 0, width, height);

    if (!motion.matches) {
      ctx.fillStyle = dark ? "rgba(255, 255, 255, 0.75)" : "rgba(140, 165, 205, 0.7)";
      for (const flake of flakes) {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawSnowbank(dark);

    if (walker) drawWalker(walker, dark);
    for (const trooper of troopers) drawTrooper(trooper, dark);
    const heroGround = ground(heroX);
    drawShadow(heroX, 15 * scale, dark);
    drawSprite(images.hero, HERO, heroX, heroGround, scale);
    drawBlade(heroGround);
    bears.forEach((bear, i) => {
      // They bounce with excitement, and hop when they throw.
      const hop = Math.abs(Math.sin(clock * 5 + i * 1.7)) * 1.5 + Math.sin((bear.hop / HOP_TIME) * Math.PI) * 5;
      drawShadow(bear.x, 9 * scale, dark);
      drawSprite(images.bear, BEAR, bear.x, ground(bear.x) - hop * scale, scale);
    });
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#a9bcd6";
    ctx.lineWidth = 1;
    for (const ball of snowballs) {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 3.4 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (walker && flyby.along >= 0) SORTIES[flyby.leg].forEach((ship, i) => drawShip(ship, shipAt(ship, i)));

    ctx.save();
    ctx.lineCap = "round";
    for (const bolt of bolts) drawBolt(bolt);
    for (const flash of flashes) {
      const radius = 9 * (flash.life / FLASH_LIFE);
      const glow = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, radius);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      glow.addColorStop(0.4, flash.color);
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 6;
    for (const spark of sparks) {
      ctx.globalAlpha = Math.min(1, spark.life / SPARK_LIFE + 0.2);
      ctx.fillStyle = spark.color;
      ctx.shadowColor = spark.color;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const tick = (time: number) => {
    update(Math.min(0.05, (time - last) / 1000));
    last = time;
    draw();
    frame = requestAnimationFrame(tick);
  };

  // With reduced motion the scene stands still: the figures in the snow, no falling snow or bolts.
  const start = () => {
    cancelAnimationFrame(frame);
    if (motion.matches) {
      if (walker) {
        walker.x = walker.targetX;
        walker.gait = 0;
        walker.head = 0;
      }
      flyby.along = -1;
      for (const trooper of troopers) {
        trooper.stunt = null;
        trooper.squash = 0;
      }
      snowballs = [];
      bolts = [];
      sparks = [];
      flashes = [];
      bladeAngle = BLADE_REST;
      draw();
    } else {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const onResize = () => {
    resize();
    redrawWhenStill();
  };

  resize();
  start();
  window.addEventListener("resize", onResize);
  motion.addEventListener("change", start);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", onResize);
    motion.removeEventListener("change", start);
  };
}
