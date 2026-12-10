(function (R) {
  const N = 'Alaska,Territori del NO,Alberta,Ontario,Groenlandia,Quebec,USA Ovest,USA Est,America Centrale,Venezuela,Perù,Brasile,Argentina,Islanda,Scandinavia,Gran Bretagna,Europa Nord,Europa Ovest,Europa Sud,Ucraina,Africa Nord,Egitto,Africa Est,Congo,Africa Sud,Madagascar,Urali,Siberia,Jacuzia,Kamchatka,Irkutsk,Mongolia,Giappone,Afghanistan,Cina,Medio Oriente,India,Siam,Indonesia,Nuova Guinea,Australia Ovest,Australia Est'.split(','),
    E = '1,2,29|2,3,4|3,6|4,5,6,7|5,13|7|7,8|8|9|10,11|11,12|12,20||14,15|15,16,19|16,17|17,18,19|18,20|19,20,21,35|26,33,35|21,22,23|22,35|23,24,25,35|24|25||27,33,34|28,30,31,34|29,30|30,31,32|31|32,34||34,35,36|36,37|36|37|38|39,40|40,41|41|'.split('|'),
    A = N.map(() => []),
    X = '60,70,150,70,150,125,225,125,320,40,300,120,150,185,235,190,190,250,240,310,235,370,310,360,255,435,400,70,470,80,390,135,470,140,400,195,480,195,560,120,420,285,490,260,510,330,470,370,480,435,550,440,640,110,700,70,770,60,870,70,770,115,780,170,880,165,630,185,720,220,570,240,650,260,730,290,760,350,850,350,800,420,880,420'.split(',').map(Number),
    K = [[0, 8, 5], [9, 12, 2], [13, 19, 5], [20, 25, 3], [26, 37, 7], [38, 41, 2]],
    KN = ['Nord America', 'Sud America', 'Europa', 'Africa', 'Asia', 'Oceania'];
  E.forEach((s, i) => s && s.split(',').forEach(j => { A[i].push(+j); A[j].push(i); }));
  const sh = a => { for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; },
    own = (G, p) => N.map((_, i) => i).filter(i => G.o[i] == p),
    inK = (c, i) => i >= K[c][0] && i <= K[c][1],
    rf = (G, p) => { const m = own(G, p); return Math.max(3, m.length / 3 | 0) + K.reduce((s, k, c) => s + (m.filter(i => inK(c, i)).length == k[1] - k[0] + 1 ? k[2] : 0), 0); },
    done = (G, p) => { const m = G.p[p].m, h = own(G, p); return m.t == 'c' ? m.c.every(c => h.filter(i => inK(c, i)).length == K[c][1] - K[c][0] + 1) : m.t == 'n' && h.length >= 24; };
  Object.assign(R, { N, A, X, K, KN });

  R.mt = (G, m) => m.t == 'c' ? 'Conquista ' + KN[m.c[0]] + ' e ' + KN[m.c[1]] : m.t == 'd' ? 'Distruggi ' + G.p[m.p].name + ' (se lo elimina un altro: conquista 24 territori)' : 'Conquista 24 territori';

  R.newGame = (n, d, names) => {
    const C = ['#8b3a1e', '#2f5d8a', '#3f7a4a', '#c8952a', '#6b3f7a', '#5a6b6b'], B = ['Marco', 'Giulia', 'Luca', 'Sara', 'Elia'],
      H = [].concat(names),
      ms = sh([{ t: 'c', c: [0, 3] }, { t: 'c', c: [0, 5] }, { t: 'c', c: [4, 1] }, { t: 'c', c: [4, 3] }, { t: 'n' }, { t: 'd' }, { t: 'd' }]),
      p = Array.from({ length: n }, (_, i) => ({ id: i, name: i < H.length ? H[i] : B[i - H.length] + ' (bot)', bot: i >= H.length, col: C[i], alive: 1, m: ms[i] }));
    p.forEach(q => { if (q.m.t == 'd') q.m = { t: 'd', p: sh(p.filter(x => x != q))[0].id }; });
    const G = { p, d, o: [], a: N.map(() => 1), cur: 0, ph: 'r', st: 0, win: null, log: [], you: 0, last: null, bt: 0 };
    sh(N.map((_, i) => i)).forEach((t, k) => G.o[t] = k % n);
    for (let q = 0; q < n; q++) { const m = own(G, q); for (let l = 35 - 5 * (n - 3) - m.length; l > 0; l--) G.a[m[Math.random() * m.length | 0]]++; }
    G.cur = Math.random() * n | 0; G.st = rf(G, G.cur); G.log.push('Inizia ' + p[G.cur].name);
    return G;
  };

  // Vista per un giocatore: vede solo la propria missione (quella del vincitore a fine partita)
  R.view = (G, id) => ({ ...G, you: id, p: G.p.map(q => ({ ...q, m: q.id == id || G.win == q.id ? q.m : null })) });

  R.place = (G, t) => { if (G.ph == 'r' && G.o[t] == G.cur && G.st > 0) { G.a[t]++; if (!--G.st) G.ph = 'a'; } };

  R.DELAY = 1200; // pausa tra due mosse dei bot (ms)

  // Descrizione dell'ultima mossa
  R.lt = G => {
    const l = G.last; if (!l) return ''; const w = G.p[l.w].name;
    return l.k == 'r' ? w + ' rinforza: ' + l.ts.map(([i, n]) => N[i] + ' +' + n).join(', ')
      : l.k == 'a' ? w + ' attacca ' + N[l.t] + ' da ' + N[l.f] + (l.x ? ' (dadi ' + l.x.join(' ') + ' contro ' + l.y.join(' ') + ')' : '') + ': ' + (l.won ? 'conquistato! ' : '') + 'perde ' + l.al + ', il difensore ' + l.dl
      : l.k == 'f' ? w + ' sposta ' + l.n + (l.n > 1 ? ' armate' : ' armata') + ' da ' + N[l.f] + ' a ' + N[l.t]
      : w + ' termina il turno';
  };

  R.attack = (G, f, t, q) => {
    if (G.ph != 'a' || G.o[f] != G.cur || G.o[t] == G.cur || G.a[f] < 2 || !A[f].includes(t)) return;
    const ad = Math.min(3, G.a[f] - 1), dd = Math.min(2, G.a[t]), r = n => Array.from({ length: n }, () => Math.random() * 6 | 0).sort((x, y) => y - x), x = r(ad), y = r(dd);
    let al = 0, dl = 0;
    for (let i = 0; i < dd && i < ad; i++) x[i] > y[i] ? (G.a[t]--, dl++) : (G.a[f]--, al++);
    const me = G.cur, v = G.o[t], won = G.a[t] <= 0;
    G.last = { k: 'a', w: me, f, t, al, dl, won, x: x.map(n => n + 1), y: y.map(n => n + 1) };
    if (won) {
      const mv = Math.max(1, Math.min(ad, G.a[f] - 1));
      G.o[t] = me; G.a[t] = mv; G.a[f] -= mv;
      if (!G.o.includes(v)) {
        G.p[v].alive = 0; G.log.push(G.p[v].name + ' è eliminato');
        G.p.forEach(q2 => { if (q2.alive && q2.m.t == 'd' && q2.m.p == v) { if (q2.id == me) G.win = me; else q2.m = { t: 'n' }; } });
      }
      if (G.win == null && done(G, me)) G.win = me;
    }
    if (!q) G.log.push(R.lt(G));
  };

  R.fortify = (G, f, t) => { if (G.ph == 'f' && G.o[f] == G.cur && G.o[t] == G.cur && G.a[f] > 1 && A[f].includes(t)) { G.a[f]--; G.a[t]++; G.last = { k: 'f', w: G.cur, f, t, n: 1 }; G.log.push(R.lt(G)); R.next(G); } };

  R.next = G => {
    if (G.ph == 'r') { if (G.st) return; G.ph = 'a'; }
    else if (G.ph == 'a') G.ph = 'f';
    else { do G.cur = (G.cur + 1) % G.p.length; while (!G.p[G.cur].alive); G.ph = 'r'; G.st = rf(G, G.cur); }
  };

  // Bot a passi: ogni chiamata esegue UNA mossa (rinforzi, una battaglia, spostamento).
  // d = 0 facile, 1 media, 2 difficile
  R.botStep = G => {
    const me = G.cur, d = G.d, m = G.p[me].m, mi = own(G, me),
      F = i => A[i].some(j => G.o[j] != me),
      ct = i => K.findIndex((_, c) => inK(c, i)),
      fr = K.map((k, c) => mi.filter(i => inK(c, i)).length / (k[1] - k[0] + 1)),
      // valore di un territorio nemico come obiettivo
      val = t => {
        const c = ct(t), o = G.o[t];
        let v = d ? K[c][2] * fr[c] * fr[c] * 1.5 : 0;
        if (d && m.t == 'c' && m.c.includes(c)) v += 5 + 3 * fr[c];
        if (d && m.t == 'd' && o == m.p) v += 7 + (d > 1 ? 4 - Math.min(4, own(G, o).length / 3) : 0);
        if (d > 1 && own(G, o).filter(i => inK(c, i)).length == K[c][1] - K[c][0] + 1) v += K[c][2];
        return v - G.a[t] * .4 + (d ? 0 : Math.random() * 4);
      };

    if (G.ph == 'r') { // tutti i rinforzi concentrati dove servono
      const got = {};
      while (G.st > 0) {
        const sc = i => {
          const en = A[i].filter(j => G.o[j] != me); if (!en.length) return -99;
          return Math.max(...en.map(j => val(j) * 1.2 + (G.a[i] - 1 - G.a[j]) * .5)) +
            (d ? Math.max(0, Math.max(...en.map(j => G.a[j])) - G.a[i]) * [0, .5, .9][d] : Math.random() * 6);
        };
        const b = mi.reduce((x, y) => sc(y) > sc(x) ? y : x);
        R.place(G, b); got[b] = (got[b] || 0) + 1;
      }
      G.last = { k: 'r', w: me, ts: Object.entries(got).map(([i, n]) => [+i, n]) };
      G.log.push(R.lt(G)); G.bt = 0; return;
    }

    if (G.ph == 'a') { // una battaglia completa per volta
      let b = null, bs = -99;
      mi.forEach(f => G.a[f] > 1 && A[f].forEach(t => {
        if (G.o[t] == me) return;
        const df = G.a[f] - 1 - G.a[t], v = val(t);
        if (df >= [3, 1, 1][d] - (d > 1 && v >= 5 ? 1 : 0) - (d && v >= 8 ? 1 : 0)) {
          const s = df * .6 + v + Math.random() * .5; if (s > bs) { bs = s; b = [f, t]; }
        }
      }));
      if (b && G.bt++ < [6, 14, 40][d]) {
        const [f, t] = b; let al = 0, dl = 0;
        do { R.attack(G, f, t, 1); al += G.last.al; dl += G.last.dl; if (G.win != null) break; }
        while (G.o[t] != me && G.a[f] > 1 && G.a[f] - 1 >= G.a[t] - (d > 1 ? 1 : 0));
        Object.assign(G.last, { al, dl, x: null, y: null }); G.log.push(R.lt(G));
        if (G.o[t] == me && G.win == null) { // dopo la conquista porta avanti le armate se il territorio di partenza è sicuro
          const k = F(f) ? 0 : G.a[f] - 1;
          if (k > 0 && A[t].some(j => G.o[j] != me)) { G.a[f] -= k; G.a[t] += k; }
        }
        return;
      }
      R.next(G);
    }

    if (G.ph == 'f') { // porta le armate ferme verso il fronte e chiude il turno
      let b = null, bs = 0;
      if (d) mi.forEach(f => G.a[f] > 1 && !F(f) && A[f].forEach(t => {
        if (G.o[t] != me || !(F(t) || A[t].some(F))) return;
        const s = (F(t) ? 100 : 50) + G.a[f]; if (s > bs) { bs = s; b = [f, t]; }
      }));
      if (b) { const [f, t] = b, n = G.a[f] - 1; G.a[f] -= n; G.a[t] += n; G.last = { k: 'f', w: me, f, t, n }; }
      else G.last = { k: 'x', w: me };
      G.log.push(R.lt(G)); R.next(G);
    }
  };
})(typeof module != 'undefined' ? module.exports : (window.RS = {}));
