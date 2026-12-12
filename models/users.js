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
  // validate → kayıt veritabanına gitmeden önce Sequelize kontrol eder (hocanın sunumu: Model Validations).
  // Bozulursa SequelizeValidationError → controller'daki catch bloğu mesajları formda gösterir.
  name: { type: DataTypes.STRING(100), allowNull: false, validate: { notEmpty: { msg: "Ad boş olamaz." } } },
  surname: { type: DataTypes.STRING(100), allowNull: false, validate: { notEmpty: { msg: "Soyad boş olamaz." } } },
  // NOT: email'e unique:true (veritabanı kısıtı) eklemedik: sync({ alter: true }) MySQL'de her açılışta
  // aynı unique index'i tekrar ekliyor. Bu yüzden "bu e-posta var mı?" kontrolünü controller'da findAll ile yapıyoruz.
  email: { type: DataTypes.STRING(100), allowNull: false, validate: { isEmail: { msg: "Geçerli bir e-posta girin." } } },
  password: { type: DataTypes.STRING(200), allowNull: false } // bcrypt hash'i ~60 karakter
}, { timestamps: true });

module.exports = Users;
