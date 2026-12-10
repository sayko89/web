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
