// ============================================================
// models/photo.js  →  RESİM GALERİSİ TABLOSU (YENİ)
// ------------------------------------------------------------
// Kriter: "Resim Galerisi". Hocanın şartı:
//   - Resim internetten link olarak ÇEKİLMEYECEK, dosya olarak YÜKLENECEK (upload).
//   - Dosyanın kendisi sunucudaki klasöre kaydedilir: public/images/fotogaleri/
//   - Veritabanına sadece dosyanın ADI ve YOLU yazılır (resmin kendisi değil).
// Yüklemeyi helpers/upload.js (multer) yapar.
//
// filename → diskteki dosya adı      (ör. "1734000000000-vapur.jpg")
// path     → tarayıcının açacağı yol (ör. "/static/images/fotogaleri/1734000000000-vapur.jpg")
// isapproved → Gözlemci yüklediğinde false olur, admin onaylayınca true olur.
//              Sadece onaylı fotoğraflar galeride görünür.
//
// İlişkiler (index.js): Line.hasMany(Photo) → lineId, Users.hasMany(Photo) → userId
// ============================================================

const { DataTypes } = require("sequelize");
const db = require("../data/db");

const Photo = db.define("photo", {
  title: { type: DataTypes.STRING(150), allowNull: false },
  filename: { type: DataTypes.STRING(200), allowNull: false },
  path: { type: DataTypes.STRING(250), allowNull: false },
  isapproved: { type: DataTypes.BOOLEAN, defaultValue: false }
}, { timestamps: true });

module.exports = Photo;
