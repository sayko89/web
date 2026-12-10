// ============================================================
// middleware/isAdmin.js  →  "ROLÜ ADMIN Mİ?" KONTROLÜ (YETKİLENDİRME)
// ------------------------------------------------------------
// isAuth "giriş yaptı mı?" diye bakar (KİMLİK DOĞRULAMA - authentication).
// isAdmin "bu sayfaya girmeye YETKİSİ var mı?" diye bakar (YETKİLENDİRME - authorization).
//
// Gözlemci de giriş yapabilir ama admin paneline giremez.
// req.session.role değeri girişte usercategories tablosundan gelir (controller/auth.js).
// routes/admin.js'in en başında: router.use(isAuth, isAdmin)
// ============================================================

// SAVUNMA: "Hangi satırda yetkilendirme yapıyorsun?" → aşağıdaki if satırında.
//   Bu middleware routes/admin.js'in başında router.use(isAuth, isAdmin) ile TÜM admin adreslerine bağlı.
//   Kullanıcı tarafındaki karşılığı: middleware/isObserver.js, menülerdeki karşılığı: views/partials/navbar.ejs
module.exports = (req, res, next) => {
  if (req.session.role !== "Admin") {
    return res.status(403).render("error", {
      title: "Yetkisiz Erişim",
      message: "Bu sayfaya sadece Admin rolündeki kullanıcılar girebilir."
    });
  }
  next();
};
