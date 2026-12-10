// ============================================================
// routes/admin.js  →  ADMIN PANELİ ADRESLERİ (hocanın routes/admin.js dosyası)
// ------------------------------------------------------------
// index.js'te app.use("/admin", adminRouter) ile bağlandı.
// Yani buradaki "/list/anc" tarayıcıda "/admin/list/anc" olur.
//
// router.use(isAuth, isAdmin) → bu dosyadaki TÜM adreslerden önce çalışır:
//   1) isAuth : giriş yapılmamışsa → /auth/login
//   2) isAdmin: rolü Admin değilse → 403 "Yetkisiz Erişim"
// (Hoca isAuth'u her satıra tek tek yazıyordu; router.use ile hiçbirini unutmayız.)
//
// Kalıp: router.METOD("adres", [ara middleware], controller.fonksiyon)
//   GET  → sayfayı göster      POST → formdan gelen veriyi işle
// ============================================================

// SAVUNMA - ADRES HARİTASI (tarayıcıdaki tam adres → çalışan controller fonksiyonu)
// Hepsinden önce: isAuth + isAdmin (aşağıdaki router.use satırı)
//   GET  /admin                     → adminController.homePage
//   GET  /admin/list/anc            → adminController.listAnc
//   GET  /admin/add/anc             → adminController.get_addAnc
//   POST /admin/add/anc             → adminController.post_addAnc
//   GET  /admin/edit/anc/:id        → adminController.get_editAnc
//   POST /admin/edit/anc/:id        → adminController.post_editAnc
//   POST /admin/delete/anc          → adminController.post_deleteAnc
//   GET  /admin/list/users          → adminController.listUser
//   GET  /admin/add/user            → adminController.get_addUser
//   POST /admin/add/user            → adminController.post_addUser
//   POST /admin/delete/user         → adminController.post_deleteUser
//   GET  /admin/list/menu           → menuController.listMenu
//   GET  /admin/add/menu            → menuController.get_addMenu
//   POST /admin/add/menu            → menuController.post_addMenu
//   GET  /admin/edit/menu/:id       → menuController.get_editMenu
//   POST /admin/edit/menu/:id       → menuController.post_editMenu
//   POST /admin/delete/menu         → menuController.post_deleteMenu
//   GET  /admin/list/line           → galleryController.listLine
//   POST /admin/add/line            → galleryController.post_addLine
//   POST /admin/delete/line         → galleryController.post_deleteLine
//   GET  /admin/list/photo          → galleryController.listPhoto
//   GET  /admin/add/photo           → galleryController.get_addPhoto
//   POST /admin/add/photo           → galleryController.post_addPhoto   [upload.single("image")]
//   POST /admin/approve/photo       → galleryController.post_approvePhoto
//   POST /admin/delete/photo        → galleryController.post_deletePhoto
// Render edilen sayfa ve CSRF bilgisi: controller'da fonksiyonun üstündeki SAVUNMA kutusu.
// ============================================================

const express = require("express");
const router = express.Router();

const adminController = require("../controller/admin");
const menuController = require("../controller/menu");
const galleryController = require("../controller/gallery");
const isAuth = require("../middleware/isAuth");
const isAdmin = require("../middleware/isAdmin");
const upload = require("../helpers/upload");

router.use(isAuth, isAdmin);

// ---------- Panel ana sayfası ----------
router.get("/", adminController.homePage);

// ---------- Haberler (Duyuru-Haber modülü) ----------
router.get("/list/anc", adminController.listAnc);
router.get("/add/anc", adminController.get_addAnc);
router.post("/add/anc", adminController.post_addAnc);
router.get("/edit/anc/:id", adminController.get_editAnc);
router.post("/edit/anc/:id", adminController.post_editAnc);
router.post("/delete/anc", adminController.post_deleteAnc);

// ---------- Kullanıcılar (yetkilendirme) ----------
router.get("/list/users", adminController.listUser);
router.get("/add/user", adminController.get_addUser);
router.post("/add/user", adminController.post_addUser);
router.post("/delete/user", adminController.post_deleteUser);

// ---------- Menüler (dinamik site haritası) ----------
router.get("/list/menu", menuController.listMenu);
router.get("/add/menu", menuController.get_addMenu);
router.post("/add/menu", menuController.post_addMenu);
router.get("/edit/menu/:id", menuController.get_editMenu);
router.post("/edit/menu/:id", menuController.post_editMenu);
router.post("/delete/menu", menuController.post_deleteMenu);

// ---------- Vapur hatları ----------
router.get("/list/line", galleryController.listLine);
router.post("/add/line", galleryController.post_addLine);
router.post("/delete/line", galleryController.post_deleteLine);

// ---------- Fotoğraflar (Resim Galerisi) ----------
router.get("/list/photo", galleryController.listPhoto);
router.get("/add/photo", galleryController.get_addPhoto);
// upload.single("image") → önce dosyayı klasöre kaydeder (req.file), sonra controller çalışır
router.post("/add/photo", upload.single("image"), galleryController.post_addPhoto);
router.post("/approve/photo", galleryController.post_approvePhoto);
router.post("/delete/photo", galleryController.post_deletePhoto);

module.exports = router;
