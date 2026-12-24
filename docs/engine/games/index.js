import sumo from './sumo.js'; import brawl from './brawl.js'; import shooter from './shooter.js'; import bomb from './bomb.js';
import race from './race.js'; import wheel from './wheel.js'; import curve from './curve.js'; import paint from './paint.js';
import soccer from './soccer.js'; import memory from './memory.js'; import horde from './horde.js'; import rope from './rope.js'; import marble from './marble.js'; import boss from './boss.js';
import lobby from './lobby.js';
export const GAMES = [sumo, brawl, shooter, bomb, race, wheel, curve, paint, soccer, memory, horde, boss, rope, marble];
export const byId = Object.fromEntries([...GAMES, lobby].map((g) => [g.id, g]));
export const catalog = GAMES.map(({ id, name, cat, kind, bg, how, pad }) => ({ id, name, cat, kind, bg, how, pad }));
