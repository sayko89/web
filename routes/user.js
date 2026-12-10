// ============================================================
// routes/user.js  →  KULLANICI TARAFI ADRESLERİ (hocanın routes/user.js dosyası)
// ------------------------------------------------------------
// index.js'te app.use("/", userRouter) ile bağlandı (hoca "/user" kullanıyordu;
// ziyaretçi sitesi ana adreste açılsın diye "/" yaptık).
//
// Slug kullanan adresler (Slugify kriteri):
//   /haber/:slug  → req.params.slug = "kadikoy-hattinda-musilaj-yogunlugu-artti"
// ============================================================

const express = require("express");
const router = express.Router();

const userController = require("../controller/user");
const isAuth = require("../middleware/isAuth");
const isObserver = require("../middleware/isObserver");
const upload = require("../helpers/upload");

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
router.get("/gozlem/yukle", isAuth, isObserver, userController.get_upload);
router.post("/gozlem/yukle", isAuth, isObserver, upload.single("image"), userController.post_upload);
router.get("/gozlemlerim", isAuth, isObserver, userController.myPhotos);

module.exports = router;
