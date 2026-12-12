// ============================================================
// routes/admin.js  →  ADMIN PANELİ ADRESLERİ (hocanın routes/admin.js dosyası)
// ------------------------------------------------------------
// index.js'te app.use("/admin", adminRouter) ile bağlandı.
// Yani buradaki "/list/anc" tarayıcıda "/admin/list/anc" olur.
//
// router.use(isAuth, isPanel) → bu dosyadaki TÜM adreslerden önce çalışır:
//   1) isAuth : giriş yapılmamışsa → /auth/login
//   2) isPanel: rolü Admin veya Editör değilse → 403 "Yetkisiz Erişim"
// Kullanıcı ve menü adreslerinde ayrıca isAdmin var: oralara sadece Admin girer (Editör giremez).
// (Hoca isAuth'u her satıra tek tek yazıyordu; router.use ile hiçbirini unutmayız.)
//
// Kalıp: router.METOD("adres", [ara middleware], controller.fonksiyon)
//   GET  → sayfayı göster      POST → formdan gelen veriyi işle
// ============================================================

// SAVUNMA - ADRES HARİTASI (tarayıcıdaki tam adres → çalışan controller fonksiyonu)
// Hepsinden önce: isAuth + isPanel (aşağıdaki router.use satırı). [isAdmin] yazanlar sadece Admin içindir.
//   GET  /admin                     → adminController.homePage
//   GET  /admin/list/anc            → adminController.listAnc
//   GET  /admin/add/anc             → adminController.get_addAnc
//   POST /admin/add/anc             → adminController.post_addAnc
//   GET  /admin/edit/anc/:id        → adminController.get_editAnc
//   POST /admin/edit/anc/:id        → adminController.post_editAnc
//   GET  /admin/delete/anc/:id      → adminController.get_deleteAnc   (modal: Linkli Evet)
//   POST /admin/delete/anc          → adminController.post_deleteAnc   (modal: Post Evet)
//   GET  /admin/list/users          → adminController.listUser   [isAdmin]
//   GET  /admin/add/user            → adminController.get_addUser   [isAdmin]
//   POST /admin/add/user            → adminController.post_addUser   [isAdmin]
//   GET  /admin/edit/user/:id       → adminController.get_editUser   [isAdmin]
//   POST /admin/edit/user/:id       → adminController.post_editUser   [isAdmin]
//   GET  /admin/delete/user/:id     → adminController.get_deleteUser   [isAdmin] (modal: Linkli Evet)
//   POST /admin/delete/user         → adminController.post_deleteUser   [isAdmin] (modal: Post Evet)
//   GET  /admin/list/menu           → menuController.listMenu   [isAdmin]
//   GET  /admin/add/menu            → menuController.get_addMenu   [isAdmin]
//   POST /admin/add/menu            → menuController.post_addMenu   [isAdmin]
//   GET  /admin/edit/menu/:id       → menuController.get_editMenu   [isAdmin]
//   POST /admin/edit/menu/:id       → menuController.post_editMenu   [isAdmin]
//   POST /admin/delete/menu         → menuController.post_deleteMenu   [isAdmin]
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
const isPanel = require("../middleware/isPanel");
const isAdmin = require("../middleware/isAdmin");
const upload = require("../helpers/upload");
const csrf = require("../middleware/csrf"); // sadece form içeren GET sayfalarına eklenir (hocanın yöntemi)

router.use(isAuth, isPanel);

// ---------- Panel ana sayfası ----------
router.get("/", csrf, adminController.homePage); // hocanın projesinde de admin ana sayfasına csrf ekli

// ---------- Haberler (Duyuru-Haber modülü) ----------
router.get("/list/anc", csrf, adminController.listAnc);
router.get("/add/anc", csrf, adminController.get_addAnc);
router.post("/add/anc", csrf, adminController.post_addAnc); // hata olursa form tekrar render edilir → token lazım
router.get("/edit/anc/:id", csrf, adminController.get_editAnc);
router.post("/edit/anc/:id", csrf, adminController.post_editAnc); // hata olursa form tekrar render edilir → token lazım
router.get("/delete/anc/:id", adminController.get_deleteAnc);
router.post("/delete/anc", adminController.post_deleteAnc);

// ---------- Kullanıcılar (yetkilendirme) — sadece Admin ----------
router.get("/list/users", isAdmin, csrf, adminController.listUser);
router.get("/add/user", isAdmin, csrf, adminController.get_addUser);
router.post("/add/user", isAdmin, csrf, adminController.post_addUser); // hata olursa form tekrar render edilir → token lazım
router.get("/edit/user/:id", isAdmin, csrf, adminController.get_editUser);
router.post("/edit/user/:id", isAdmin, csrf, adminController.post_editUser); // hata olursa form tekrar render edilir → token lazım
router.get("/delete/user/:id", isAdmin, adminController.get_deleteUser);
router.post("/delete/user", isAdmin, adminController.post_deleteUser);

// ---------- Menüler (dinamik site haritası) — sadece Admin ----------
router.get("/list/menu", isAdmin, csrf, menuController.listMenu);
router.get("/add/menu", isAdmin, csrf, menuController.get_addMenu);
router.post("/add/menu", isAdmin, csrf, menuController.post_addMenu); // hata olursa form tekrar render edilir → token lazım
router.get("/edit/menu/:id", isAdmin, csrf, menuController.get_editMenu);
router.post("/edit/menu/:id", isAdmin, csrf, menuController.post_editMenu); // hata olursa form tekrar render edilir → token lazım
router.post("/delete/menu", isAdmin, menuController.post_deleteMenu);

// ---------- Vapur hatları ----------
router.get("/list/line", csrf, galleryController.listLine);
router.post("/add/line", galleryController.post_addLine);
router.post("/delete/line", galleryController.post_deleteLine);

// ---------- Fotoğraflar (Resim Galerisi) ----------
router.get("/list/photo", csrf, galleryController.listPhoto);
router.get("/add/photo", csrf, galleryController.get_addPhoto);
// upload.single("image") → önce dosyayı klasöre kaydeder (req.file), sonra controller çalışır
router.post("/add/photo", upload.single("image"), csrf, galleryController.post_addPhoto); // hata olursa form tekrar render edilir → token lazım
router.post("/approve/photo", galleryController.post_approvePhoto);
router.post("/delete/photo", galleryController.post_deletePhoto);

module.exports = router;
