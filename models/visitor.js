// ============================================================
// models/visitor.js  →  ZİYARETÇİ SAYACI TABLOSU (YENİ)
// ------------------------------------------------------------
// Kriter: "Ziyaretçi Sayacı". Hocanın şartları:
//   - Hazır sayaç / başka siteden çekme / değişkende tutma YOK → veritabanında tutulur.
//     (Değişkende tutulursa sunucu kapanınca sıfırlanır.)
//   - IP kontrollü: aynı IP belli bir süre içinde sayfayı yenilerse sayaç ARTMAZ.
//
// Her IP için bir satır:
//   ip        → ziyaretçinin IP adresi
//   count     → bu IP kaç kez sayıldı
//   lastVisit → en son SAYILDIĞI zaman
// Toplam ziyaretçi = tüm satırlardaki count'ların toplamı → Visitor.sum("count")
// Sayma kuralı middleware/visitor.js dosyasındadır.
// ============================================================

const { DataTypes } = require("sequelize");
const db = require("../data/db");

const Visitor = db.define("visitor", {
  ip: { type: DataTypes.STRING(64), allowNull: false },
  count: { type: DataTypes.INTEGER, defaultValue: 1 },
  lastVisit: { type: DataTypes.DATE, allowNull: false }
}, { timestamps: true });

module.exports = Visitor;
