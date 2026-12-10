// ============================================================
// models/users.js  →  KULLANICILAR TABLOSU (hocada aynı isimle var)
// ------------------------------------------------------------
// Tablo adı: users
// Şifre düz metin olarak SAKLANMAZ: bcrypt ile hash'lenir
// (controller/admin.js → post_addUser ve models/dummy-data.js).
//
// İlişkiler (index.js'te):
//   userCategory.hasMany(Users) → bu tabloya "usercategoryId" kolonu gelir (rolü)
//   Users.hasMany(Anc)          → ancs tablosuna "userId" gelir (haberi kim yazdı)
//   Users.hasMany(Photo)        → photos tablosuna "userId" gelir (fotoğrafı kim yükledi)
// ============================================================

const { DataTypes } = require("sequelize");
const db = require("../data/db");

const Users = db.define("users", {
  name: { type: DataTypes.STRING(100), allowNull: false },
  surname: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(100), allowNull: false },
  password: { type: DataTypes.STRING(200), allowNull: false } // bcrypt hash'i ~60 karakter
}, { timestamps: true });

module.exports = Users;
