// ============================================================
// middleware/isAuth.js  →  "GİRİŞ YAPMIŞ MI?" KONTROLÜ
// ------------------------------------------------------------
// Giriş yapılınca controller/auth.js → postLogin içinde req.session.isAuth = true olur.
// Bu middleware route'larda controller'dan ÖNCE çalışır:
//   router.use(isAuth)                       → routes/admin.js (tüm admin sayfaları)
//   router.get("/gozlem/yukle", isAuth, ...) → routes/user.js
//
// Giriş yapılmamışsa login sayfasına yönlendirir ve gitmek istediği adresi
// ?url= ile taşır. Giriş yapınca kullanıcı oraya geri gönderilir.
// ============================================================

// Giriş kontrolü aşağıdaki if satırında yapılır.
//   req.session.isAuth girişte controller/auth.js → postLogin içinde true yapılır.
module.exports = (req, res, next) => {
  if (!req.session.isAuth) {
    // Sadece sayfa açma (GET) isteklerinde geri dönülür: POST adresleri tarayıcıda açılınca 404 verir.
    if (req.method !== "GET") return res.redirect("/auth/login");
    // encodeURIComponent: adresteki ? ve & işaretleri url parametresini bölmesin diye
    return res.redirect("/auth/login?url=" + encodeURIComponent(req.originalUrl));
  }
  return next(); // giriş yapılmış → sıradaki middleware'e / controller'a geç
};
