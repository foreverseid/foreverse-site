/* Lagu latar Foreverse, dibuat dari kode (bebas hak cipta). Tiap lagu punya alat musik,
   irama, tempo, dan melodi sendiri, berputar 16 birama (bukan potongan pendek yang diulang).
   Dipakai di peramban: FvLagu.buat(konteksAudio, "koper", tujuan) → { isi(sampaiDetik), gain }.
   Setiap nada disintesis sekali ke penampung lalu diputar ulang, jadi ringan di HP. */
(function(W){
'use strict';

/* ── nada & akor ── */
var KELAS = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
function midi(n){ var m = /^([A-G])([#b]?)(\d)$/.exec(n); return 12 * (+m[3] + 1) + KELAS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
var hz = function(m){ return 440 * Math.pow(2, (m - 69) / 12); };
var JENIS = { '':[0,4,7], m:[0,3,7], '7':[0,4,7,10], m7:[0,3,7,10], maj7:[0,4,7,11], maj9:[0,4,7,11,14], m9:[0,3,7,10,14], m6:[0,3,7,9] };
function akor(n){ var m = /^([A-G])([#b]?)(.*)$/.exec(n); return { akar: (KELAS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12, selang: JENIS[m[3]] }; }
/* susunan akor di sekitar "dasar", tanpa nada akar bila akornya sudah empat nada ke atas */
function susun(a, dasar){
  var s = a.selang.length > 3 ? a.selang.slice(1) : a.selang;
  return s.map(function(i){ var m = dasar + ((a.akar + i - dasar) % 12 + 12) % 12; return m; }).sort(function(x, y){ return x - y; });
}
function bas(a, selang, dasar){ return dasar + ((a.akar - dasar) % 12 + 12) % 12 + (selang || 0); }
function frasa(t){ var di = 0; return t.split(' ').map(function(x){ var p = x.split(':'), l = +p[1], o = { n: p[0], di: di, l: l }; di += l; return o; }).filter(function(o){ return o.n !== '-'; }); }

/* ── alat musik: fungsi (frekuensi, detik, lajuCuplik, acak) → cuplikan ── */
function isiGelombang(sr, d, f){ var y = new Float32Array(Math.ceil(sr * d)); for (var i = 0; i < y.length; i++) y[i] = f(i / sr, i); return y; }
function ekor(y, sr){ var n = Math.min(y.length, Math.floor(sr * .03)); for (var i = 0; i < n; i++) y[y.length - 1 - i] *= i / n; return y; }
function parsial(daftar, serang){
  return function(f, d, sr){ return ekor(isiGelombang(sr, d, function(t){
    var s = 0; for (var k = 0; k < daftar.length; k++){ var p = daftar[k]; if (f * p[0] < sr * .45) s += p[1] * Math.sin(6.28318530718 * f * p[0] * t) * Math.exp(-t * p[2]); }
    return s * Math.min(1, t / serang);
  }), sr); };
}
var ALAT = {
  piano: parsial([[1,1,2.2],[2.003,.45,3.2],[3.011,.2,4.5],[4.025,.1,6],[5.05,.05,8]], .006),
  kotak: parsial([[1,1,3],[2,.3,4.5],[3.01,.12,6]], .004),
  marimba: parsial([[1,1,6.5],[3.93,.32,18],[9.2,.08,40]], .003),
  kalimba: parsial([[1,1,3.6],[5.9,.22,24],[2.0,.08,6]], .003),
  vibra: function(f, d, sr){ return ekor(isiGelombang(sr, d, function(t){
    return (Math.sin(6.28318 * f * t) + .18 * Math.sin(6.28318 * f * 4 * t) * Math.exp(-t * 9)) * Math.exp(-t * 1.8) * Math.min(1, t / .006) * (1 - .28 * (.5 + .5 * Math.sin(6.28318 * 5 * t))); }), sr); },
  saron: parsial([[1,1,2.6],[1.004,.5,2.6],[2.76,.35,7],[5.4,.14,14]], .002),
  bonang: parsial([[1,1,4.5],[2.41,.4,9],[3.9,.18,14]], .002),
  gong: parsial([[1,1,.75],[1.012,.8,.75],[2.02,.3,1.6],[2.98,.12,2.5]], .03),
  rhodes: function(f, d, sr){ return ekor(isiGelombang(sr, d, function(t){
    var m = Math.sin(6.28318 * f * t) * (1.1 * Math.exp(-t * 3) + .25);
    return (Math.sin(6.28318 * f * t + m) + .12 * Math.sin(6.28318 * f * 7 * t) * Math.exp(-t * 16)) * Math.exp(-t * 1.7) * Math.min(1, t / .008); }), sr); },
  /* senar petik (Karplus-Strong) */
  gitar: function(f, d, sr, acak){
    var p = sr / f - .5, n = Math.floor(p), pecah = p - n, tali = new Float32Array(n + 1), i, y = new Float32Array(Math.ceil(sr * d)), lalu = 0, k = 0;
    for (i = 0; i <= n; i++){ var r = acak() * 2 - 1; lalu = lalu * .45 + r * .55; tali[i] = lalu; }
    var apL = 0, apK = (1 - pecah) / (1 + pecah);
    for (i = 0; i < y.length; i++){
      var a = tali[k], b = tali[(k + 1) % (n + 1)], rata = .5 * (a + b) * .996;
      var keluar = apK * rata + apL; apL = rata - apK * keluar;
      y[i] = a; tali[k] = keluar; k = (k + 1) % (n + 1);
    }
    return ekor(y, sr);
  },
  suling: function(f, d, sr, acak){ var fase = 0, halus = 0; return ekor(isiGelombang(sr, d, function(t){
    var getar = 1 + .006 * Math.sin(6.28318 * 5.2 * t) * Math.min(1, t / .35);
    fase += 6.28318 * f * getar / sr; halus = halus * .9 + (acak() * 2 - 1) * .1;
    var env = Math.min(1, t / .06) * Math.min(1, Math.max(0, d - t) / .12);
    return (Math.sin(fase) + .14 * Math.sin(2 * fase) + .04 * Math.sin(3 * fase) + halus * .16) * env; }), sr); },
  senar: function(f, d, sr){ return isiGelombang(sr, d, function(t){
    var s = 0; for (var k = 1; k <= 5; k++) s += (Math.sin(6.28318 * f * .997 * k * t) + Math.sin(6.28318 * f * 1.003 * k * t)) / (k * k * .9 + .4);
    return s * .5 * Math.min(1, t / .45) * Math.min(1, Math.max(0, d - t) / .5); }); },
  basPetik: parsial([[1,1,3],[2,.3,6],[3,.08,10]], .008),
  /* gelombang 8-bit tanpa bunyi pecah: dijumlah dari harmonik */
  kotak8: function(f, d, sr){ return ekor(isiGelombang(sr, d, function(t){
    var s = 0; for (var k = 1; k <= 11 && f * k < sr * .4; k += 2) s += Math.sin(6.28318 * f * k * t) / k;
    return s * Math.min(1, t / .004) * (.55 + .45 * Math.exp(-t * 9)); }), sr); },
  segitiga: function(f, d, sr){ return ekor(isiGelombang(sr, d, function(t){
    var s = 0, tanda = 1; for (var k = 1; k <= 9 && f * k < sr * .4; k += 2){ s += tanda * Math.sin(6.28318 * f * k * t) / (k * k); tanda = -tanda; }
    return s * Math.min(1, t / .004) * Math.exp(-t * 1.5); }), sr); },
  /* perkusi (frekuensi diabaikan) */
  kik: function(f, d, sr){ var fase = 0; return ekor(isiGelombang(sr, .28, function(t){ fase += 6.28318 * (48 + 90 * Math.exp(-t * 32)) / sr; return Math.sin(fase) * Math.exp(-t * 13); }), sr); },
  dum: function(f, d, sr){ var fase = 0; return ekor(isiGelombang(sr, .35, function(t){ fase += 6.28318 * (92 + 40 * Math.exp(-t * 25)) / sr; return Math.sin(fase) * Math.exp(-t * 11); }), sr); },
  tak: function(f, d, sr, acak){ var l = 0; return isiGelombang(sr, .12, function(t){ var r = acak() * 2 - 1; l = l * .55 + r * .45; return (l * .7 + Math.sin(6.28318 * 430 * t) * .5) * Math.exp(-t * 45); }); },
  senarDrum: function(f, d, sr, acak){ var l = 0; return isiGelombang(sr, .2, function(t){ var r = acak() * 2 - 1; l = l * .3 + r * .7; return (l * .8 + Math.sin(6.28318 * 190 * t) * .35) * Math.exp(-t * 22); }); },
  kocok: function(f, d, sr, acak){ var lalu = 0; return isiGelombang(sr, .09, function(t){ var r = acak() * 2 - 1, y = r - lalu; lalu = r; return y * .6 * Math.min(1, t / .012) * Math.exp(-t * 48); }); },
  sapu: function(f, d, sr, acak){ var a = 0, b = 0; return isiGelombang(sr, .32, function(t){ var r = acak() * 2 - 1; a = a * .6 + r * .4; b = b * .96 + a * .04; return (a - b) * Math.min(1, t / .05) * Math.exp(-t * 11); }); },
  klik: parsial([[1,1,90],[2.7,.4,130]], .001)
};

/* ── lagu ── tiap bagian menulis nada satu birama: t(alat, nada, ketukanKe, lamaKetuk, keras, kiriKanan) */
function melodi(t, alat, teks, keras, kk){ frasa(teks).forEach(function(o){ t(alat, midi(o.n), o.di, o.l, keras, kk); }); }
var SLENDRO = { '1':0, '2':2.4, '3':4.8, '5':7.2, '6':9.6 };
function sl(x){ return 62 + SLENDRO[x[0]] + (x[1] === "'" ? 12 : 0); }

var LAGU = {
  koper: { judul:'Bossa jalan-jalan', bpm:104, ketuk:4, gema:.16,
    akor:'Dmaj7 B7 Em7 A7 F#m7 B7 Em7 A7 Gmaj7 Gm6 F#m7 B7 Em7 A7 Dmaj7 A7',
    melodi:['F#5:1.5 A5:.5 C#6:1 A5:1','B5:2 -:.5 A5:.5 F#5:1','G5:1.5 B5:.5 D6:1 B5:1','C#6:2.5 -:1.5','A5:1.5 C#6:.5 E6:1 C#6:1','D#6:1.5 B5:.5 A5:2','G5:1 F#5:.5 G5:.5 B5:2','A5:3 -:1',
      'B5:1 D6:.5 B5:.5 F#5:2','A#5:1 D6:.5 A#5:.5 E5:2','A5:1.5 F#5:.5 E5:1 F#5:1','D#5:1 F#5:1 A5:2','G5:.5 A5:.5 B5:1 D6:1 E6:1','C#6:1.5 B5:.5 G5:2','F#5:3 -:1','-:2 E5:1 C#5:1'],
    birama:function(t, a, i, m){
      var genap = i % 2 === 0;
      t('basPetik', bas(a, 0, 38), 0, 1.4, .5); t('basPetik', bas(a, 7, 38), 1.5, .5, .28); t('basPetik', bas(a, 7, 38), 2, 1.4, .42); t('basPetik', bas(a, 0, 38), 3.5, .5, .25);
      (genap ? [0, 1.5, 3] : [1, 2.5]).forEach(function(k){ susun(a, 54).forEach(function(n, j){ t('gitar', n, k + j * .025, 1.1, .2, -.35); }); t('klik', 84, k, .2, .07, .4); });
      for (var e = 0; e < 8; e++) t('kocok', 60, e / 2, .2, e % 2 ? .13 : .07, .25);
      melodi(t, 'suling', m, .2, .12);
    } },
  capit: { judul:'Arcade neon', bpm:132, ketuk:4, gema:.07,
    akor:'C Am F G C Am F G Dm G Em Am Dm G C G',
    melodi:['E5:.5 G5:.5 C6:1 B5:.5 G5:.5 E5:1','A5:.5 C6:.5 E6:1 C6:.5 A5:.5 E5:1','F5:.5 A5:.5 C6:.5 A5:.5 F6:1 E6:1','D6:.5 B5:.5 G5:1 -:.5 G5:.5 B5:.5 D6:.5','C6:1 E6:.5 G6:.5 E6:1 C6:1','A5:.5 B5:.5 C6:1 E6:2','F6:.5 E6:.5 D6:.5 C6:.5 A5:1 C6:1','D6:1.5 G5:.5 B5:1 -:1',
      'D5:.5 F5:.5 A5:.5 D6:.5 C6:1 A5:1','B5:.5 G5:.5 D5:.5 G5:.5 B5:2','E5:.5 G5:.5 B5:.5 E6:.5 D6:1 B5:1','C6:1 A5:1 E5:2','F5:.5 A5:.5 D6:1 F6:.5 E6:.5 D6:1','G6:1 F6:.5 D6:.5 B5:1 D6:1','C6:.5 G5:.5 E5:.5 G5:.5 C6:2','-:1 G5:.5 A5:.5 B5:.5 C6:.5 D6:1'],
    birama:function(t, a, i, m){
      for (var e = 0; e < 8; e++){ t('segitiga', bas(a, e % 2 ? 12 : 0, 36), e / 2, .45, .42); t('kocok', 60, e / 2, .2, e % 2 ? .1 : .16, .2); }
      [0, 2, 2.5].forEach(function(k){ t('kik', 36, k, .5, .42); }); [1, 3].forEach(function(k){ t('senarDrum', 60, k, .4, .17); });
      if (i >= 8){ var s = susun(a, 60); for (var j = 0; j < 16; j++) t('kotak8', s[j % s.length], j / 4, .2, .035, -.45); }
      melodi(t, 'kotak8', m, .12, .15);
    } },
  radio: { judul:'Siaran larut malam', bpm:76, ketuk:4, ayun:.64, gema:.2,
    akor:'Fmaj9 D7 Gm9 C7 Am7 D7 Gm9 C7 Bbmaj7 Bbm6 Am7 D7 Gm9 C7 Fmaj9 C7',
    melodi:['A5:1.5 C6:.5 E6:2','-:1 D6:.5 C6:.5 A5:2','Bb5:1.5 D6:.5 F6:1 A6:1','G6:2 -:2','E6:1 C6:.5 E6:.5 G6:2','F#6:1.5 D6:.5 C6:2','Bb5:1 A5:.5 Bb5:.5 D6:2','-:4',
      'D6:1.5 F6:.5 A6:2','G6:1 F6:1 Db6:2','C6:1.5 E6:.5 G6:1 E6:1','D6:2 -:1 F#5:1','A5:1 Bb5:.5 D6:.5 F6:2','E6:1.5 D6:.5 Bb5:2','A5:3 -:1','-:4'],
    birama:function(t, a, i, m, lanjut){
      [[0, 1.4, .13], [2.5, 1.2, .09]].forEach(function(c){ susun(a, 55).forEach(function(n){ t('rhodes', n, c[0], c[1], c[2], -.3); }); });
      var tuju = bas(lanjut, 0, 34);
      [bas(a, 0, 34), bas(a, a.selang[1], 34), bas(a, 7, 34), tuju + (tuju > bas(a, 7, 34) ? -1 : 1)].forEach(function(n, k){ t('basPetik', n, k, .95, .5, .05); });
      [1, 3].forEach(function(k){ t('sapu', 60, k, .8, .3, .2); }); [0, 1, 1.5, 2, 3, 3.5].forEach(function(k){ t('kocok', 60, k, .2, .06, .35); });
      melodi(t, 'vibra', m, .17, .25);
    } },
  tumpeng: { judul:'Syukuran bergaya gamelan', bpm:100, ketuk:4, gema:.26,
    /* balungan slendro, dua kali putar: kedua kalinya ditambah suling */
    akor:'2321 2321 3532 5653 6561\' 2\'1\'65 3565 3212 2321 2321 3532 5653 6561\' 2\'1\'65 3565 3212',
    melodi:null,
    birama:function(t, teks, i){
      var not = teks.match(/\d'?/g);
      not.forEach(function(x, k){
        t('saron', sl(x), k, 1.6, .24, -.2);
        t('bonang', sl(x) + 12, k + .5, .5, .09, .45); t('bonang', sl(not[(k + 1) % 4]) + 12, k + .75, .4, .055, .45);
        if (i >= 8) t('suling', sl(x) + 12, k, k === 3 ? .9 : 1, .09, .15);
      });
      t('bonang', sl(not[3]), 3, 2, .17, -.45);                           // kenong
      if (i % 4 === 3) t('gong', sl(not[3]) - 24, 3, 5, .5); else if (i % 2 === 1) t('gong', sl(not[3]) - 12, 3, 2, .16);
      [[0,'dum',.28],[1,'tak',.14],[1.5,'tak',.09],[2,'dum',.18],[2.75,'tak',.1],[3.5,'tak',.14]].forEach(function(p){ t(p[1], 60, p[0], .4, p[2], .1); });
    } },
  selamanya: { judul:'Waltz piano', bpm:92, ketuk:3, gema:.26,
    akor:'Fmaj7 Dm7 Bbmaj7 C7 Am7 Dm7 Gm7 C7 Bbmaj7 C Am7 Dm Gm7 C7 F F',
    melodi:['A5:2 C6:1','F5:3','D5:1 F5:1 A5:1','G5:2 E5:1','C6:2 E6:1','D6:1.5 C6:.5 A5:1','Bb5:1 D6:1 F6:1','E6:2 -:1','D6:2 F6:1','E6:1.5 D6:.5 C6:1','C6:2 G5:1','A5:2 F5:1','Bb5:1 A5:1 G5:1','E5:1 G5:1 C6:1','A5:3','-:1 C5:1 E5:1'],
    birama:function(t, a, i, m){
      t('piano', bas(a, 0, 41), 0, 2.6, .3, -.15);
      [1, 2].forEach(function(k){ susun(a, 55).forEach(function(n){ t('piano', n, k, .9, .085, -.25); }); });
      if (i >= 4) susun(a, 60).slice(0, 2).forEach(function(n, j){ t('senar', n, 0, 3.1, .045, j ? .5 : -.5); });
      melodi(t, 'piano', m, .26, .15);
    } },
  bubur: { judul:'Pagi pelan (marimba)', bpm:168, ketuk:6, gema:.18,
    akor:'G C G D Em C D D C Bm Am D G Em D G',
    melodi:['B5:2 D6:1 G6:3','E6:2 G6:1 C6:3','D6:2 B5:1 G5:3','A5:2 B5:1 A5:3','G5:2 B5:1 E6:3','C6:2 D6:1 E6:3','F#6:2 E6:1 D6:3','A5:3 -:3','G6:2 E6:1 C6:3','D6:2 B5:1 F#5:3','C6:2 B5:1 A5:3','D6:2 E6:1 F#6:3','G6:3 D6:3','E6:2 D6:1 B5:3','A5:2 B5:1 C6:2 A5:1','G5:3 -:3'],
    birama:function(t, a, i, m){
      t('basPetik', bas(a, 0, 38), 0, 2.6, .45); t('basPetik', bas(a, 7, 38), 3, 2.6, .32);
      var s = susun(a, 55); [[1, 0], [2, 1], [4, 2], [5, 1]].forEach(function(p){ t('marimba', s[p[1]], p[0], 1.2, .2, -.35); });
      if (i >= 4){ t('kocok', 60, 3, 1, .12, .3); t('kocok', 60, 5, 1, .07, .3); }
      melodi(t, 'kalimba', m, .26, .2);
    } }
};

/* ── pemutar ── */
function gemaRuang(ctx, acak){
  var n = Math.floor(ctx.sampleRate * 1.7), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (var k = 0; k < 2; k++){ var d = b.getChannelData(k), l = 0; for (var i = 0; i < n; i++){ l = l * .5 + (acak() * 2 - 1) * .5; d[i] = l * Math.pow(1 - i / n, 3.2); } }
  var c = ctx.createConvolver(); c.buffer = b; return c;
}
function buat(ctx, nama, tujuan){
  var L = LAGU[nama], benih = 12345, acak = function(){ benih = (benih * 48271) % 2147483647; return benih / 2147483647; };
  var gain = ctx.createGain(), kering = ctx.createGain(), basah = ctx.createGain(), gema = gemaRuang(ctx, acak);
  kering.connect(gain); basah.gain.value = L.gema; basah.connect(gema); gema.connect(gain); gain.connect(tujuan);
  var simpan = {}, jalur = {};
  function lewat(kk){ var k = String(kk || 0); if (!jalur[k]){ var masuk = ctx.createGain(); if (kk && ctx.createStereoPanner){ var p = ctx.createStereoPanner(); p.pan.value = kk; masuk.connect(p); p.connect(kering); p.connect(basah); } else { masuk.connect(kering); masuk.connect(basah); } jalur[k] = masuk; } return jalur[k]; }
  var ketukan = 60 / L.bpm, daftar = L.akor.split(' '), ke = 0, mulai = null;
  function bunyikan(alat, nada, saat, lama, keras, kk){
    var d = Math.max(.05, Math.min(lama * ketukan + (alat === 'suling' || alat === 'senar' || alat === 'kotak8' ? 0 : .7), 9));
    var kunci = alat + '|' + nada + '|' + d.toFixed(3);
    if (!simpan[kunci]){ var y = ALAT[alat](hz(nada), d, ctx.sampleRate, acak), b = ctx.createBuffer(1, y.length, ctx.sampleRate); b.getChannelData(0).set(y); simpan[kunci] = b; }
    var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = simpan[kunci]; g.gain.value = keras; s.connect(g); g.connect(lewat(kk)); s.start(saat);
  }
  /* jadwalkan birama demi birama sampai waktu yang diminta (detik pada jam konteks) */
  function isi(sampai){
    if (mulai === null) mulai = ctx.currentTime + .06;
    var panjang = L.ketuk * ketukan;
    if (mulai + ke * panjang < ctx.currentTime) mulai = ctx.currentTime + .05 - ke * panjang;
    while (mulai + ke * panjang < sampai){
      (function(i, awal){
        var n = i % daftar.length, t = function(alat, nada, k, lama, keras, kk){
          var geser = L.ayun && Math.abs(k % 1 - .5) < .01 ? (L.ayun - .5) * ketukan : 0;
          bunyikan(alat, nada, awal + k * ketukan + geser, lama, keras, kk);
        };
        if (L.melodi) L.birama(t, akor(daftar[n]), n, L.melodi[n], akor(daftar[(n + 1) % daftar.length]));
        else L.birama(t, daftar[n], n);
      })(ke, mulai + ke * panjang);
      ke++;
    }
  }
  return { gain: gain, isi: isi };
}
W.FvLagu = { buat: buat, daftar: LAGU };
})(window);
