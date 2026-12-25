// ============================================================
// middleware/config_Session.js  →  OTURUM (SESSION) AYARI
// ------------------------------------------------------------
// HTTP "hafızasız"dır: her istek birbirinden bağımsızdır, sunucu kimin giriş
// yaptığını kendiliğinden hatırlamaz. Session bu sorunu çözer:
//   1) Sunucu her kullanıcı için bir oturum açar ve ona bir kimlik (session id) verir.
//   2) Bu kimlik tarayıcıya COOKIE olarak gönderilir.
//   3) Tarayıcı sonraki her istekte cookie'yi geri yollar, sunucu kullanıcıyı tanır.
//   4) Oturumdaki veriler (req.session.isAuth, req.session.role ...) sunucuda durur.
//
// store: SequelizeStore → oturumlar MySQL'deki "Sessions" tablosunda saklanır.
// Böylece sunucu yeniden başlasa bile kullanıcılar çıkış yapmış olmaz.
// Online kullanıcı sayısını da bu tablodan sayıyoruz (middleware/online.js, middleware/local.js).
//
// index.js'te app.use(configSession) ile kullanılır.
// ============================================================

const session = require("express-session");
const db = require("../data/db");
const SequelizeStore = require("connect-session-sequelize")(session.Store);

const configSession = session({
  secret: "4f1c2b9e-7a3d-4e8b-9c61-vapurgoz-2026", // oturum cookie'sini imzalamak için gizli anahtar
  resave: false,            // oturum değişmediyse tekrar kaydetme
  saveUninitialized: false, // içine hiçbir şey yazılmamış boş oturumları kaydetme
  cookie: {
    maxAge: 1000 * 60 * 60 * 24, // cookie 24 saat sonra silinir (ms cinsinden)
    sameSite: "lax"              // başka sitelerin arka planda gönderdiği isteklere cookie eklenmez
  },
  store: new SequelizeStore({ db: db }) // oturumları veritabanında sakla
});

module.exports = configSession;
