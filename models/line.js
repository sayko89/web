// ============================================================
// models/line.js  →  VAPUR HATLARI TABLOSU (YENİ)
// ------------------------------------------------------------
// Örnek kayıtlar: Kadıköy – Eminönü, Üsküdar – Beşiktaş ...
// Galerideki her fotoğraf bir hatta bağlıdır, galeri hatta göre filtrelenir:
//   /galeri                    → tüm fotoğraflar
//   /galeri/kadikoy-eminonu    → sadece bu hattın fotoğrafları (url = slug)
//
// İlişki (index.js): Line.hasMany(Photo) → photos tablosuna "lineId" kolonu gelir.
// ============================================================

const { DataTypes } = require("sequelize");
const db = require("../data/db");

const Line = db.define("line", {
  // validate: kayıt veritabanına gitmeden önce Sequelize kontrol eder (hocanın sunumu: Model Validations)
  name: { type: DataTypes.STRING(100), allowNull: false, validate: { notEmpty: { msg: "Hat adı boş olamaz." } } },
  url: { type: DataTypes.STRING(150), allowNull: false } // slug
}, { timestamps: true });

module.exports = Line;
