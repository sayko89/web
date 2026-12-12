// ============================================================
// routes/auth.js  →  GİRİŞ / ÇIKIŞ ADRESLERİ (hocanın routes/auth.js dosyası)
// ------------------------------------------------------------
// index.js'te app.use("/auth", authRouter) ile bağlandığı için
// buradaki "/login" aslında "/auth/login" adresidir.
// ============================================================

// SAVUNMA - ADRES HARİTASI (tarayıcıdaki tam adres → çalışan controller fonksiyonu)
//   GET  /auth/login                → authController.getLogin
//   POST /auth/login                → authController.postLogin
//   GET  /auth/signout              → authController.signout
//   GET  /auth/register             → authController.getRegister
//   POST /auth/register             → authController.postRegister
// Render edilen sayfa ve CSRF bilgisi: controller'da fonksiyonun üstündeki SAVUNMA kutusu.
// ============================================================

const express = require("express");
const router = express.Router();
const authController = require("../controller/auth");
const csrf = require("../middleware/csrf"); // sadece form içeren GET sayfalarında token üretir (hocanın yöntemi)

router.get("/login", csrf, authController.getLogin);
router.post("/login", authController.postLogin);
router.get("/signout", authController.signout);
router.get("/register", csrf, authController.getRegister);
router.post("/register", csrf, authController.postRegister); // hata olursa form tekrar render edilir → token lazım

module.exports = router;
