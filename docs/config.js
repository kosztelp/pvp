// A telefonok és a képernyő első egymásra találásához kell egy közvetítő. Üresen a PeerJS ingyenes nyilvános szolgáltatását használja.
// Saját PeerServer esetén például: { host: 'peer.pelda.hu', port: 443, secure: true, path: '/' }
export const PEER = {};
// Tartalék út (TURN), ha a telefon és a képernyő nem látja egymást közvetlenül, például mobilnetről. Üresen nincs tartalék.
// Példa: [{ urls: ['turn:turn.pelda.hu:3478', 'turns:turn.pelda.hu:443?transport=tcp'], username: 'nev', credential: 'jelszo' }]
// Ez a fájl nyilvános: csak olyan belépési adatot írj ide, ami kiderülhet.
export const TURN = [];
