// ============================================================
// middleware/isObserver.js  →  "GÖZLEMCİ Mİ?" KONTROLÜ
// ------------------------------------------------------------
// Hocanın şartı: en az 3 kullanıcı türü olmalı ve yetkili kullanıcı giriş yapınca
// kullanıcı tarafında ekstra menüler açılmalı.
//   Ziyaretçi → giriş yapmamış, sadece genel sayfaları görür
//   Gözlemci  → giriş yapınca "Gözlem Yükle" ve "Gözlemlerim" menüleri açılır
//   Admin     → admin paneli + bu menüler
// routes/user.js'te gözlemci sayfalarında: isAuth, isObserver, controller
// ============================================================

module.exports = (req, res, next) => {
  const role = req.session.role;
  if (role !== "Gözlemci" && role !== "Admin") {
    return res.status(403).render("error/403", {
      title: "Yetkisiz Erişim",
      message: "Bu sayfa sadece Gözlemci hesapları içindir."
    });
  }
  next();
};
