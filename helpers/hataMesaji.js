// ============================================================
// helpers/hataMesaji.js  →  Hata nesnesinden kullanıcıya gösterilecek mesajı çıkarır
// ------------------------------------------------------------
// Hocanın sunumu (Node.js-VALIDATION, Error Handling): hatanın türü err.name ile ayırt edilir.
//   SequelizeValidationError → modeldeki validate kurallarının msg'leri (err.errors dizisi)
//   throw new Error("...")    → controller'daki if kontrollerimizin mesajı (err.message)
// Kullananlar: controller/admin.js, gallery.js, menu.js, user.js
// ============================================================

function hataMesaji(err) {
  if (err.name == "SequelizeValidationError") {
    let msg = "";
    for (const e of err.errors) msg += e.message + " "; // her hatanın mesajını biriktir
    return msg.trim();
  }
  // Veritabanının İngilizce SQL mesajını kullanıcıya göstermiyoruz, ayrıntıyı terminale yazıyoruz
  if (err.name == "SequelizeForeignKeyConstraintError") {
    console.log("Hatamız=", err.message);
    return "Seçilen kayıt (hat, rol, kullanıcı) bulunamadı.";
  }
  if (err.name == "SequelizeDatabaseError") {
    console.log("Hatamız=", err.message);
    return "Girilen bilgilerden biri çok uzun ya da geçersiz.";
  }
  return err.message || err;
}

module.exports = hataMesaji;
