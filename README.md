# Firkaliga

Partijáték 1–8 embernek. A nagy képernyőn (tévé, laptop) megy a játék, a telefon a kontroller: QR-kóddal csatlakozol, **megrajzolod a saját karaktered**, és az kel életre minden játékban.

## Indítás

Node.js 20 vagy újabb kell hozzá.

```bash
npm install
```

```bash
npm start
```

Nyisd meg a gépen a <http://localhost:3000> címet, és olvasd be a QR-kódot. A telefon és a gép legyen **ugyanazon a wifin**. Ha a telefon nem éri el az oldalt, a gép tűzfala tilthatja a 3000-es portot (vendégwifin a router is).

Az első csatlakozó a játékvezető: ő választ játékot a telefonján. A nagy képernyőn kattintva is lehet választani. Kevesen vagytok? Adj hozzá botokat.

## Játékmódok

| Egymás ellen | |
|---|---|
| Lökdösődő | Lökd le a többieket a zsugorodó jégtábláról |
| Papírbunyó | Platformos verekedés, a sebzéssel nő a repülés |
| Radírháború | Lövöldözés széttörhető falak között |
| Forró krumpli | Add tovább a bombát, mielőtt robban |
| Körhinta GP | Autóverseny turbóval és tintafolttal |
| Kerékfirka | Te rajzolod a kereket, és azzal kell átjutni a terepen |
| Tintacsík | Kígyózz, és ne menj neki a vonalaknak |
| Festékcsata | Fesd be a legnagyobb területet |
| Gombfoci | Csapatfoci, a végén két labdával |
| Emlékrajz | Rajzold le fejből, amit láttál; a gép pontozza |

| Együtt | |
|---|---|
| Radírinvázió | Védjétek meg a szívet öt hullámon át |
| Kötélparti | Összekötve másztok a tinta elől |
| Golyópálya | Mindenki egy sávba rajzol, együtt vezetitek a golyókat |

A **kupa** öt véletlen futam összesített pontokkal és eredményhirdetéssel.

## Irányítás

Telefonon joystick és két gomb, a rajzos játékokban rajzlap. Telefon nélkül a `/play` oldal gépről is használható: WASD vagy nyilak, szóköz = A gomb, X vagy Shift = B gomb.

## Játék távolról

A játék a szerveren fut, ezért több képernyő is mutathatja ugyanazt a szobát: a „Másik szoba” gombbal írd be a kódot. Ha nem egy wifin vagytok, a szervert olyan tárhelyre kell tenni, amely Node.js-t és WebSocketet is futtat. A szobák a memóriában élnek, ezért **egyetlen példányban** fusson.

Beállítható környezeti változók: `PORT` (alapból 3000) és `PUBLIC_URL` (a QR-kódba kerülő cím, ha a szerver rosszul találná ki).

## Fejlesztés

`npm test` minden játékmódot végigjátszat botokkal, és ellenőrzi a szobák működését.

Új játékmód: egy fájl a `server/games/` mappába (szabályok, bot), felvétel a `server/games/index.js`-be, rajzolás a `public/render.js` `RENDER` objektumába, ikon a `public/icons.js`-be.

Betűtípus: Shantell Sans (SIL Open Font License).
