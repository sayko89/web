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
  title: { type: DataTypes.STRING, allowNull: false },
  exp: { type: DataTypes.TEXT, allowNull: false },          // haber metni (CKEditor'dan HTML gelir)
  isactive: { type: DataTypes.BOOLEAN, defaultValue: false }, // false ise kullanıcı tarafında görünmez
  url: { type: DataTypes.STRING, allowNull: false }           // slug
}, { timestamps: true });

module.exports = Anc;
