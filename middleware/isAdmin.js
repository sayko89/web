// ============================================================
// middleware/isAdmin.js  →  "ROLÜ ADMIN Mİ?" KONTROLÜ (YETKİLENDİRME)
// ------------------------------------------------------------
// isAuth "giriş yaptı mı?" diye bakar (KİMLİK DOĞRULAMA - authentication).
// isAdmin "bu sayfaya girmeye YETKİSİ var mı?" diye bakar (YETKİLENDİRME - authorization).
//
// Gözlemci de giriş yapabilir ama admin paneline giremez.
// req.session.role değeri girişte usercategories tablosundan gelir (controller/auth.js).
// routes/admin.js: panelin geneli router.use(isAuth, isPanel), kullanıcı ve menü adreslerinde ayrıca isAdmin
// ============================================================

// Yetkilendirme aşağıdaki if satırında yapılır.
//   routes/admin.js'te kullanıcı ve menü adreslerinde kullanılır: router.get("/list/users", isAdmin, ...)
//   Panelin geneline giriş kontrolü ise middleware/isPanel.js'te (Admin + Editör).
//   Kullanıcı tarafındaki karşılığı: middleware/isObserver.js, menülerdeki karşılığı: views/partials/navbar.ejs
module.exports = (req, res, next) => {
  if (req.session.role !== "Admin") {
    return res.status(403).render("error/403", {
      title: "Yetkisiz Erişim",
      message: "Bu sayfaya sadece Admin rolündeki kullanıcılar girebilir."
    });
  }
  next();
};
