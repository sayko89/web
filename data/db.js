// ============================================================
// data/db.js  →  VERİTABANI BAĞLANTISI
// ------------------------------------------------------------
// Sequelize bir ORM'dir: SQL yazmadan, JavaScript nesneleriyle
// veritabanı işlemi yapmamızı sağlar.
//   SQL:        SELECT * FROM ancs;
//   Sequelize:  await Anc.findAll();
//
// Bu dosyanın ürettiği "db" nesnesini şu dosyalar kullanır:
//   - models/*.js           → db.define(...) ile tablo tanımlamak için
//   - middleware/config_Session.js → oturumları veritabanında saklamak için
//   - index.js              → db.sync() ile tabloları oluşturmak için
// ============================================================

const fs = require("fs");
const path = require("path");
const { Sequelize } = require("sequelize"); // npm install sequelize mysql2
const config = { ...require("./config") };

// Gerçek şifre GitHub'a gitmesin diye data/config.local.js dosyasına yazılabilir (.gitignore'da).
// Dosya varsa içindeki değerler config.js'tekilerin yerine geçer; yoksa sadece config.js kullanılır.
if (fs.existsSync(path.join(__dirname, "config.local.js"))) {
  Object.assign(config, require("./config.local"));
}
// Testler gerçek verilere dokunmasın diye ayrı bir veritabanı adı verir (test/site.test.js)
if (process.env.DB_NAME) config.database = process.env.DB_NAME;

// new Sequelize(veritabanıAdı, kullanıcı, şifre, { ayarlar })
const db = new Sequelize(config.database, config.user, config.password, {
  host: config.host,
  dialect: config.dialect,
  logging: false, // true yaparsan Sequelize'ın ürettiği SQL sorgularını terminalde görürsün
  // MySQL 8+ şifreyi "caching_sha2_password" yöntemiyle kontrol ediyor. MySQL yeniden başlayınca
  // (bilgisayar kapanıp açılınca) ilk girişte sunucunun açık anahtarı gerekiyor; mysql2'nin yeni
  // sürümleri bunu varsayılan olarak almıyor ve bağlantı hata veriyordu. MySQL kendi bilgisayarımızda
  // (localhost) çalıştığı için anahtarı almasına izin veriyoruz.
  dialectOptions: { allowPublicKeyRetrieval: true }
});

// Bağlantıyı test eden fonksiyon.
// authenticate() bir Promise döndürür → bu yüzden async/await kullanıyoruz (vize S.2!).
async function connect() {
  try {
    await db.authenticate();
    console.log("Veri Tabanına Bağlandı");
  } catch (error) {
    console.error("Veri tabanına bağlanılamadı:", error.message);
  }
}
connect();

module.exports = db;
