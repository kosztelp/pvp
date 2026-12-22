# Firkaliga

Partijáték 1–8 embernek, közös képernyőn. **Megrajzolod a saját karaktered**, és az kel életre minden játékban. Böngészőben fut, GitHub Pages-en: nincs szerver, nincs telepítés, a telefonra sem kell app.

## Közzététel GitHub Pages-en

1. A repóban: **Settings → Pages**.
2. **Source:** Deploy from a branch.
3. Válaszd ki az ágat és a **/docs** mappát, majd **Save**.

Pár perc múlva él a `https://kosztelp.github.io/pvp/` címen.

## Hogyan lehet beszállni?

| Ki | Irányítás | Beszállás |
|---|---|---|
| 1. billentyűs | WASD, **F** vagy szóköz = A gomb, **G** = B gomb | nyomd meg az F-et |
| 2. billentyűs | nyilak, **pont** vagy Enter = A gomb, **vessző** = B gomb | nyomd meg a pontot |
| Kontroller | bal kar vagy iránygombok, A és B/X gomb | nyomd meg az A-t |
| Telefon | joystick és két gomb, vagy rajzlap | QR-kód vagy szobakód |
| Érintőképernyő | joystick a pálya fölött | Beszállok gomb |

Ezek szabadon keverhetők. A rajzos játékokban gépen egérrel, vagy a kurzort mozgatva és az A gombot nyomva tartva lehet rajzolni. Kevesen vagytok? Adj hozzá botokat.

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

## Hogyan működik a telefonos kapcsolat?

A játék a nagy képernyő böngészőjében fut, a telefonok WebRTC-vel közvetlenül hozzá kapcsolódnak. Az első egymásra találáshoz a [PeerJS](https://peerjs.com) ingyenes nyilvános közvetítője kell, ezért:

- telefonos csatlakozáshoz **internet kell**, billentyűzettel és kontrollerrel a betöltött oldal nélküle is megy,
- ha a közvetítő nem elérhető, a telefonok nem tudnak belépni (a `docs/config.js`-ben saját PeerServer is megadható),
- ugyanazon a wifin a legbiztosabb; szigorú céges hálózat vagy VPN megakadályozhatja,
- a szoba addig él, amíg a nagy képernyőn nyitva és **előtérben** van a játék lapja.

Távolról is megy: a „Másik szoba” gombbal egy második képernyő is ugyanazt a játékot mutatja.

## Fejlesztés

```bash
npm install
```

```bash
npm start
```

A játék a <http://localhost:3000> címen nyílik meg. A `localhost` címet a telefon nem éri el, a telefonos részt a közzétett oldalon próbáld ki.

- `npm test`: minden játékmódot végigjátszat botokkal, és ellenőrzi a szobákat.
- `npm run vendor`: újraépíti a `docs/vendor` külső csomagjait. Közzétételhez nem kell futtatni.
- Új játékmód: egy fájl a `docs/engine/games/` mappába, felvétel az ottani `index.js`-be, rajzolás a `docs/render.js`-be, ikon a `docs/icons.js`-be.

A felhasznált csomagok licencei: `docs/vendor/LICENSES.txt`.
