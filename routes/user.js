// ============================================================
// routes/user.js  →  KULLANICI TARAFI ADRESLERİ (hocanın routes/user.js dosyası)
// ------------------------------------------------------------
// index.js'te app.use("/", userRouter) ile bağlandı (hoca "/user" kullanıyordu;
// ziyaretçi sitesi ana adreste açılsın diye "/" yaptık).
//
// Slug kullanan adresler (Slugify kriteri):
//   /haber/:slug  → req.params.slug = "kadikoy-hattinda-musilaj-yogunlugu-artti"
// ============================================================

// SAVUNMA - ADRES HARİTASI (tarayıcıdaki tam adres → çalışan controller fonksiyonu)
//   GET  /                          → userController.homePage
//   GET  /haberler                  → userController.newsList
//   GET  /haber/:slug               → userController.newsDetail
//   GET  /galeri                    → userController.gallery
//   GET  /galeri/:slug              → userController.gallery
//   GET  /sayfa/:slug               → userController.page
//   GET  /site-haritasi             → userController.sitemap
//   GET  /sitemap.xml               → userController.sitemapXml
//   GET  /gozlem/yukle              → userController.get_upload   [isAuth, isObserver]
//   POST /gozlem/yukle              → userController.post_upload   [isAuth, isObserver, upload.single("image")]
//   GET  /gozlemlerim               → userController.myPhotos   [isAuth, isObserver]
//   GET  /profilim                  → userController.profile   [isAuth, isObserver]
//   POST /profilim/sifre            → userController.post_changePassword   [isAuth, isObserver]
// Render edilen sayfa ve CSRF bilgisi: controller'da fonksiyonun üstündeki SAVUNMA kutusu.
// ============================================================

const express = require("express");
const router = express.Router();

const userController = require("../controller/user");
const isAuth = require("../middleware/isAuth");
const isObserver = require("../middleware/isObserver");
const upload = require("../helpers/upload");
const csrf = require("../middleware/csrf"); // sadece form içeren GET sayfalarına eklenir (hocanın yöntemi)

// ---------- Herkese açık sayfalar (Ziyaretçi) ----------
router.get("/", userController.homePage);
router.get("/haberler", userController.newsList);
router.get("/haber/:slug", userController.newsDetail);
router.get("/galeri", userController.gallery);
router.get("/galeri/:slug", userController.gallery);
router.get("/sayfa/:slug", userController.page);
router.get("/site-haritasi", userController.sitemap);
router.get("/sitemap.xml", userController.sitemapXml);

// ---------- Gözlemci sayfaları (giriş + rol kontrolü) ----------
// Sıra: önce giriş yapmış mı (isAuth), sonra rolü uygun mu (isObserver), sonra controller
router.get("/gozlem/yukle", isAuth, isObserver, csrf, userController.get_upload);
router.post("/gozlem/yukle", isAuth, isObserver, upload.single("image"), csrf, userController.post_upload); // hata olursa form tekrar render edilir
router.get("/gozlemlerim", isAuth, isObserver, userController.myPhotos);
router.get("/profilim", isAuth, isObserver, csrf, userController.profile);
router.post("/profilim/sifre", isAuth, isObserver, userController.post_changePassword);

module.exports = router;
