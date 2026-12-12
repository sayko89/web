// ============================================================
// middleware/isAuth.js  →  "GİRİŞ YAPMIŞ MI?" KONTROLÜ (hocanın isAuth.js dosyası)
// ------------------------------------------------------------
// Giriş yapılınca controller/auth.js → postLogin içinde req.session.isAuth = true olur.
// Bu middleware route'larda controller'dan ÖNCE çalışır:
//   router.use(isAuth)                       → routes/admin.js (tüm admin sayfaları)
//   router.get("/gozlem/yukle", isAuth, ...) → routes/user.js
//
// Giriş yapılmamışsa login sayfasına yönlendirir ve gitmek istediği adresi
// ?url= ile taşır. Giriş yapınca kullanıcı oraya geri gönderilir.
// ============================================================

// SAVUNMA: "Giriş yapıp yapmadığını nerede kontrol ediyorsun?" → aşağıdaki if satırında.
//   req.session.isAuth girişte controller/auth.js → postLogin içinde true yapılır.
module.exports = (req, res, next) => {
  if (!req.session.isAuth) {
    return res.redirect("/auth/login?url=" + req.originalUrl);
  }
  return next(); // giriş yapılmış → sıradaki middleware'e / controller'a geç (hocanın isAuth'u gibi)
};
