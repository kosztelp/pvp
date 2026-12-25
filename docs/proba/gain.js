// A menet végi jutalom szövege; a telefon és a nagy képernyő is ezt írja ki.
import { SHAPE_NAMES, TRAIL_NAMES } from './art.js';
export const gainText = (a) => [`+${a.xp} tapasztalat${a.up ? `, ${a.lv}. szint!` : ''}`, ...a.goals.map((g) => `Kihívás teljesítve: ${g}`), ...a.open.map(([, k, i]) => (k === 's' ? `Új alak: ${SHAPE_NAMES[i]}` : `Új fénycsóva: ${TRAIL_NAMES[i]}`))];
