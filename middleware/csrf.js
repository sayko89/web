// ============================================================
// middleware/csrf.js  →  CSRF TOKEN'INI SAYFALARA GÖNDERİR (hocanın csrf.js dosyası)
// ------------------------------------------------------------
// CSRF (Cross-Site Request Forgery) nedir?
//   Admin giriş yapmışken kötü niyetli başka bir siteye girer. O site, admin'in
//   haberinden habersiz bizim sitemize gizli bir form gönderir (ör. "haberi sil").
//   Tarayıcı bizim cookie'mizi otomatik eklediği için istek admin'den gelmiş gibi görünür.
//
// Çözüm: Her forma sunucunun ürettiği gizli bir token koyarız:
//   <input type="hidden" name="_csrf" value="<%= csrfToken %>">
// POST geldiğinde csurf paketi bu token'ı kontrol eder. Başka site bu token'ı
// bilemeyeceği için sahte istek reddedilir (EBADCSRFTOKEN hatası → index.js'teki hata middleware'i).
//
// Bu middleware token'ı res.locals'a koyar → her EJS sayfası "csrfToken" değişkenini görür.
// Böylece her controller'da render'a ayrıca göndermemize gerek kalmaz.
// index.js'te app.use(csurf()) satırından SONRA kullanılır (req.csrfToken'ı csurf ekler).
// ============================================================

module.exports = (req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  next();
};
