const R = require("./public/risiko-engine.js");
const GRACE = 300000; // 5 minuti, come One Word Story

module.exports = (io) => {
  const ns = io.of("/risiko");
  let lobby = []; // { id, name, disc }  (il primo è l’host)
  let G = null;
  let T;
  const timers = {};

  const idx = (name) => (G ? G.p.findIndex((p) => p.name === name && !p.bot) : -1);
  const lob = () => ns.emit("lobby", {
    players: lobby.map((p) => ({ name: p.name, disc: !!p.disc })),
    host: lobby[0]?.name,
    running: !!G,
  });
  // Ogni giocatore riceve lo stato con la sola sua missione
  const send = () => {
    if (!G) return;
    lobby.forEach((l) => {
      const i = idx(l.name);
      if (i >= 0 && l.id) ns.to(l.id).emit("state", R.view(G, i));
    });
  };
  const loop = () => {
    clearTimeout(T);
    if (!G || G.win != null || !G.p[G.cur].bot) return;
    T = setTimeout(() => { R.botStep(G); send(); loop(); }, R.DELAY);
  };
  const ok = (v) => Number.isInteger(v) && v >= 0 && v < R.N.length;

  ns.on("connection", (socket) => {
    let me = null;
    const mine = () =>
      G && G.win == null && me && G.p[G.cur].name === me && !G.p[G.cur].bot &&
      lobby.find((p) => p.name === me)?.id === socket.id;

    socket.on("join", (raw) => {
      const name = String(raw || "").replace(/[^\p{L}\p{N} _.-]/gu, "").trim().slice(0, 16);
      if (!name) return socket.emit("err", "Nome non valido");
      let e = lobby.find((p) => p.name === name);
      if (!e) {
        if (G) return socket.emit("err", "Partita già iniziata");
        if (lobby.length >= 6) return socket.emit("err", "Stanza piena (massimo 6)");
        e = { name };
        lobby.push(e);
      }
      clearTimeout(timers[name]);
      delete timers[name];
      e.id = socket.id;
      e.disc = false;
      me = name;
      socket.emit("joined", name);
      lob();
      send();
    });

    socket.on("start", ({ n, d } = {}) => {
      if (G || !me || lobby[0]?.name !== me) return;
      n = Math.min(6, Math.max(3, lobby.length, +n || 3));
      d = [0, 1, 2].includes(+d) ? +d : 1;
      G = R.newGame(n, d, lobby.map((p) => p.name));
      lob();
      send();
      loop();
    });

    socket.on("place", (i) => { if (mine() && ok(i)) { R.place(G, i); send(); } });
    socket.on("attack", (t) => {
      if (mine() && Array.isArray(t) && ok(t[0]) && ok(t[1])) { R.attack(G, t[0], t[1]); send(); }
    });
    socket.on("fortify", (t) => {
      if (mine() && Array.isArray(t) && ok(t[0]) && ok(t[1])) { R.fortify(G, t[0], t[1]); send(); loop(); }
    });
    socket.on("next", () => { if (mine()) { R.next(G); send(); loop(); } });

    // Dopo la vittoria si torna alla stanza con gli stessi giocatori
    socket.on("reset", () => {
      if (!G || G.win == null || !me) return;
      clearTimeout(T);
      G = null;
      lobby = lobby.filter((p) => !p.disc);
      lob();
    });

    socket.on("disconnect", () => {
      const e = lobby.find((p) => p.name === me && p.id === socket.id);
      if (!e) return;
      e.disc = true;
      lob();
      // Il turno aspetta il giocatore; scaduti i 5 minuti, al suo posto gioca un bot
      timers[e.name] = setTimeout(() => {
        delete timers[e.name];
        lobby = lobby.filter((p) => p !== e);
        if (G) {
          const i = idx(e.name);
          if (i >= 0) { G.p[i].bot = true; G.log.push(e.name + " è uscito: gioca un bot"); }
          if (!lobby.length) { G = null; clearTimeout(T); }
          else { send(); loop(); }
        }
        lob();
      }, GRACE);
    });
  });
};
