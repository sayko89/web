// ============================================================
// routes/auth.js  →  GİRİŞ / ÇIKIŞ ADRESLERİ (hocanın routes/auth.js dosyası)
// ------------------------------------------------------------
// index.js'te app.use("/auth", authRouter) ile bağlandığı için
// buradaki "/login" aslında "/auth/login" adresidir.
// ============================================================

// SAVUNMA - ADRES HARİTASI (tarayıcıdaki tam adres → çalışan controller fonksiyonu)
//   GET  /auth/login                → authController.getLogin
//   POST /auth/login                → authController.postLogin
//   GET  /auth/logout               → authController.logout
// Render edilen sayfa ve CSRF bilgisi: controller'da fonksiyonun üstündeki SAVUNMA kutusu.
// ============================================================

const express = require("express");
const router = express.Router();
const authController = require("../controller/auth");

router.get("/login", authController.getLogin);
router.post("/login", authController.postLogin);
router.get("/logout", authController.logout);

module.exports = router;
