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
// Bu middleware token'ı res.locals'a koyar → EJS sayfası "csrfToken" değişkenini görür.
// Böylece her controller'da render'a ayrıca göndermemize gerek kalmaz.
// HOCANIN YÖNTEMİ: bu middleware bütün istekler için çalıştırılmaz; routes dosyalarında
// SADECE FORM BULUNAN GET isteklerine eklenir. Ör: router.get("/add/anc", csrf, adminController.get_addAnc)
// csurf() ise index.js'te session'dan sonra app.use ile bağlı → POST'larda token'ı o kontrol eder.
//
// SAVUNMA - TOKEN'IN YOLCULUĞU (ör. haber ekleme):
//   1) ÜRETİLİR   : GET /admin/add/anc → index.js'teki csurf() → bu dosyada req.csrfToken()
//                   (gizli anahtar oturumda saklanır: req.session.csrfSecret)
//   2) GÖNDERİLİR : res.locals.csrfToken → views/admin/add-anc.ejs içindeki
//                   <input type="hidden" name="_csrf" value="...">  (sayfa kaynağında görülebilir)
//   3) GERİ GELİR : form POST edilince token req.body._csrf olarak sunucuya döner
//                   (dosya formlarında adresten: req.query._csrf)
//   4) KONTROL    : csurf, token'ı oturumdaki anahtarla karşılaştırır
//                   - doğruysa → routes/admin.js → controller (post_addAnc) çalışır
//                   - yanlış/yoksa → EBADCSRFTOKEN → index.js hata middleware'i → 403 sayfası
// ============================================================

module.exports = (req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  next();
};
