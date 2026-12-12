// ============================================================
// models/anc.js  →  DUYURU / HABER TABLOSU (hocanın anc.js dosyası)
// ------------------------------------------------------------
// Tablo adı: ancs  ("anc" = announcement = duyuru)
// Kriter: "Duyuru-Haber Modülü" + "Slugify"
//
// Vizedeki dizi:  { noticeid, title, explain, isActive }
// Buradaki tablo: { id, title, exp, isactive, url, userId }
//   url → slug: "Kadıköy hattında müsilaj" → "kadikoy-hattinda-musilaj"
//         helpers/slugfield.js üretir, kullanıcı tarafında /haber/:slug adresinde kullanılır.
// ============================================================

const { DataTypes } = require("sequelize");
const db = require("../data/db");

const Anc = db.define("anc", {
  // validate → Sequelize kaydı veritabanına göndermeden ÖNCE kontrol eder (hocanın sunumu: Model Validations).
  // Kural bozulursa SequelizeValidationError fırlatılır, controller'daki catch bloğu yakalar.
  title: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: { msg: "Başlık boş olamaz." },
      len: { args: [5, 200], msg: "Başlık 5 ile 200 karakter arasında olmalı." }
    }
  },
  exp: {
    type: DataTypes.TEXT, // haber metni (CKEditor'dan HTML gelir)
    allowNull: false,
    validate: { notEmpty: { msg: "Haber metni boş olamaz." } }
  },
  isactive: { type: DataTypes.BOOLEAN, defaultValue: false }, // false ise kullanıcı tarafında görünmez
  url: { type: DataTypes.STRING, allowNull: false }           // slug
}, { timestamps: true });

module.exports = Anc;
