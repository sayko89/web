// ============================================================
// models/usercategory.js  →  KULLANICI ROLLERİ TABLOSU (hocada aynı isimle var)
// ------------------------------------------------------------
// Tablo adı: usercategories
// Kayıtlar (models/dummy-data.js ekler):
//   1 → Admin     : admin paneline girer, her şeyi yönetir
//   2 → Editör    : admin paneline girer ama sadece haber ve fotoğrafları yönetir
//   3 → Gözlemci  : kullanıcı tarafında giriş yapar, ekstra menüleri görür
// 4. kullanıcı türü "Ziyaretçi"dir: giriş yapmamış herkes. Tabloda kaydı yoktur.
//
// İlişki (index.js'te kurulur): Bir rolün çok kullanıcısı olur
//   userCategory.hasMany(Users) → users tablosuna "usercategoryId" kolonu eklenir.
// ============================================================

const { DataTypes } = require("sequelize");
const db = require("../data/db");

const userCategory = db.define("usercategory", {
  // id kolonunu yazmıyoruz: Sequelize otomatik "id" (primary key, auto increment) ekler.
  categoryname: { type: DataTypes.STRING(100), allowNull: false }
}, { timestamps: true }); // createdAt ve updatedAt kolonlarını otomatik ekler

module.exports = userCategory;
