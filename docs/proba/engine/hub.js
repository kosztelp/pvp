/** Egy bejövő csatorna bekötése a szobába: képernyő vagy játékos lesz belőle. `info()` adja a QR-adatokat. */
export function serve(room, ws, info, max = 64 * 1024) {
  let kind = null;
  ws.onmessage = (d) => {
    if (typeof d !== 'string' || d.length > max) return; let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    try {
      if (kind === 'screen') { if (m.m === 'cmd') room.cmd(m); }
      else if (kind === 'player') { room.onPlayer(ws, m); if (m.m === 'leave') kind = null; }
      else if (m.m === 'screen') { kind = 'screen'; room.addScreen(ws, info()); }
      else if (m.m === 'peek') { let c = 0; while (room.players.some((p) => p.c === c)) c++; ws.send(JSON.stringify({ m: 'peek', c: c % 8 })); }
      else if (m.m === 'join' && room.join(ws, m)) kind = 'player';
    } catch (e) { console.error('Üzenethiba:', e); }
  };
  ws.onclose = () => room.close(ws);
}
