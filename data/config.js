// ============================================================
// data/config.js  →  VERİTABANI AYARLARI
// ------------------------------------------------------------
// Veritabanına bağlanmak için gereken bilgiler burada durur.
// Bu dosyayı sadece data/db.js kullanır (require ile çağırır).
//
// MySQL'i kurduktan sonra SADECE "password" satırını
// kendi root şifrenle değiştirmen yeterli.
// ============================================================

module.exports = {
  database: "vapurgoz",   // MySQL'de CREATE DATABASE ile oluşturduğumuz veritabanının adı
  user: "root",           // MySQL kullanıcı adı (kurulumda varsayılan: root)
  password: "SIFRENI_YAZ", // ← mysql_secure_installation'da belirlediğin şifre
  host: "localhost",      // MySQL kendi bilgisayarımızda çalışıyor
  dialect: "mysql"        // Sequelize'a "MySQL ile konuşacaksın" diyoruz
};
