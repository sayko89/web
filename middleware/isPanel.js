// ============================================================
// middleware/isPanel.js  →  "ADMIN PANELİNE GİREBİLİR Mİ?" KONTROLÜ
// ------------------------------------------------------------
// Admin paneline iki rol girebilir:
//   Admin  → her şey (haber, fotoğraf, hat, menü, kullanıcı)
//   Editör → sadece içerik: haberler, fotoğraflar, vapur hatları
// Menü ve kullanıcı yönetimi gibi sadece Admin'in yapabileceği işlerde
// ayrıca middleware/isAdmin.js kullanılır (routes/admin.js).
//
// SAVUNMA: "Rolleri nasıl ayırıyorsun?"
//   routes/admin.js → router.use(isAuth, isPanel)    : panele Admin + Editör girer
//   routes/admin.js → router.get("/list/users", isAdmin, ...) : kullanıcılara sadece Admin girer
//   Rol bilgisi girişte req.session.role'e yazılır (controller/auth.js → postLogin).
// ============================================================

module.exports = (req, res, next) => {
  const role = req.session.role;
  if (role !== "Admin" && role !== "Editör") {
    return res.status(403).render("error/403", {
      title: "Yetkisiz Erişim",
      message: "Admin paneline sadece Admin ve Editör rolündeki kullanıcılar girebilir."
    });
  }
  next();
};
