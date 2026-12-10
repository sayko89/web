// ============================================================
// middleware/visitor.js  →  IP KONTROLLÜ ZİYARETÇİ SAYACI (YENİ)
// ------------------------------------------------------------
// Kriter: "Ziyaretçi Sayacı". Her istekte çalışır (index.js → app.use(visitorCounter)).
//
// Kural (hocanın istediği):
//   - Bu IP'yi ilk kez görüyorsak → yeni kayıt aç, 1 kez say.
//   - Daha önce gördüysek ve son sayıldığı andan bu yana 3 SAATTEN AZ geçtiyse → SAYMA
//     (sayfayı yenilemek, sayfalar arasında gezmek sayacı şişirmez).
//   - 3 saatten fazla geçtiyse → yeni bir ziyaret say, zamanı güncelle.
// Veriler visitors tablosunda durur, sunucu kapanınca sıfırlanmaz.
// Toplam sayıyı middleware/local.js okuyup footer'da gösterir.
// ============================================================

const Visitor = require("../models/visitor");

const SURE = 3 * 60 * 60 * 1000; // 3 saat (milisaniye cinsinden)

module.exports = async (req, res, next) => {
  try {
    const ip = req.ip; // isteği gönderen bilgisayarın IP adresi
    const kayit = await Visitor.findOne({ where: { ip: ip } });

    if (!kayit) {
      // İlk ziyaret
      await Visitor.create({ ip: ip, count: 1, lastVisit: new Date() });
    } else if (Date.now() - new Date(kayit.lastVisit).getTime() > SURE) {
      // 3 saatten uzun süre sonra yeni ziyaret
      kayit.count = kayit.count + 1;
      kayit.lastVisit = new Date();
      await kayit.save(); // UPDATE visitors SET ... WHERE id = ...
    }
    // 3 saat içindeki yenilemeler: hiçbir şey yapma

    next();
  } catch (err) {
    next(err); // hata olursa index.js'teki hata middleware'ine gönder
  }
};
