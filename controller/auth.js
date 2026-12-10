// ============================================================
// controller/auth.js  →  GİRİŞ / ÇIKIŞ (hocanın auth.js dosyası)
// ------------------------------------------------------------
// Bağlantı: routes/auth.js → bu fonksiyonlar → views/auth/login.ejs
//   GET  /auth/login   → getLogin   (formu göster)
//   POST /auth/login   → postLogin  (e-posta + şifre kontrolü)
//   GET  /auth/logout  → logout     (oturumu sil)
// ============================================================

const bcrypt = require("bcrypt");
const Users = require("../models/users");
const userCategory = require("../models/usercategory");

exports.getLogin = (req, res) => {
  // Hata mesajını oturumdan alıp sil (bir kere gösterilsin, sayfa yenilenince kaybolsun)
  const message = req.session.message;
  delete req.session.message;
  res.render("auth/login", { title: "Giriş Yap", message: message, url: req.query.url || "" });
};

exports.postLogin = async (req, res, next) => {
  try {
    const { email, password, url } = req.body; // formdaki name="email", name="password" alanları

    // 1) Bu e-postaya sahip kullanıcıyı, rolüyle birlikte bul
    //    SELECT * FROM users JOIN usercategories ... WHERE email = ?
    const user = await Users.findOne({
      where: { email: email },
      include: { model: userCategory, attributes: ["categoryname"] }
    });
    if (!user) {
      req.session.message = { text: "Bu e-posta ile kayıtlı kullanıcı yok.", class: "danger" };
      return res.redirect("/auth/login");
    }

    // 2) Şifreyi kontrol et. Veritabanında hash'lenmiş şifre var;
    //    bcrypt.compare girilen şifreyi aynı yöntemle hash'leyip karşılaştırır.
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      req.session.message = { text: "Şifre hatalı.", class: "danger" };
      return res.redirect("/auth/login");
    }

    // 3) Doğruysa oturuma bilgileri yaz. Artık her istekte req.session'dan okunabilir.
    req.session.isAuth = true;
    req.session.userid = user.id;
    req.session.fullname = user.name + " " + user.surname;
    req.session.role = user.usercategory.categoryname; // "Admin" veya "Gözlemci"

    // 4) Yönlendir: isAuth bizi bir sayfadan buraya getirdiyse oraya, yoksa role göre
    if (url) return res.redirect(url);
    if (req.session.role === "Admin") return res.redirect("/admin");
    return res.redirect("/");
  } catch (err) {
    next(err);
  }
};

exports.logout = (req, res, next) => {
  // destroy → oturumu tamamen siler (Sessions tablosundaki satır da silinir)
  req.session.destroy(err => {
    if (err) return next(err);
    res.redirect("/");
  });
};
