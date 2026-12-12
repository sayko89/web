// ============================================================
// controller/auth.js  →  GİRİŞ / ÇIKIŞ (hocanın auth.js dosyası)
// ------------------------------------------------------------
// Bağlantı: routes/auth.js → bu fonksiyonlar → views/auth/login.ejs
//   GET  /auth/login   → getLogin   (formu göster)
//   POST /auth/login   → postLogin  (e-posta + şifre kontrolü)
//   GET  /auth/signout → signout    (oturumu sil)
// ============================================================

const bcrypt = require("bcryptjs"); // bcrypt ile aynı kullanım; saf JavaScript olduğu için Windows'ta kurulum sorunu çıkarmaz
const Users = require("../models/users");
const userCategory = require("../models/usercategory");

// ┌ SAVUNMA: getLogin
// │ Route     : GET /auth/login   (routes/auth.js)
// │ Sonuç     : render → views/auth/login.ejs
// └ CSRF token: formdaki gizli _csrf
exports.getLogin = (req, res) => {
  // Hata mesajını oturumdan alıp sil (bir kere gösterilsin, sayfa yenilenince kaybolsun)
  const message = req.session.message;
  delete req.session.message;

  // BENİ HATIRLA (hocanın yöntemi): daha önce "beni hatırla" seçildiyse e-posta tarayıcıda cookie olarak duruyor.
  // req.cookies → index.js'teki cookieParser() sayesinde dolu gelir. Form bu e-postayla önceden doldurulur.
  const email = req.cookies.email;

  res.render("auth/login", { title: "Giriş Yap", message: message, authInfo: { email: email } });
};

// ┌ SAVUNMA: postLogin
// │ Route     : POST /auth/login   (routes/auth.js)
// │ Sonuç     : redirect → url varsa oraya, Admin/Editör ise /admin, değilse /
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.postLogin = async (req, res, next) => {
  try {
    const email = req.body.email; // formdaki name="email" alanı

    // findAll → dizi döner (hocanın kalıbı). include → JOIN ile kullanıcının rol adını da getir.
    const user = await Users.findAll({
      where: { email: email },
      include: { model: userCategory, attributes: ["categoryname"] }
    });
    if (user.length == 0) { // bu e-postayla kullanıcı yok
      req.session.message = { text: "Email hatalı", class: "warning" };
      return res.redirect("login");
    }

    if (!(await bcrypt.compare(req.body.password, user[0].password))) { // şifre uyuşmuyorsa
      req.session.message = { text: "Şifre hatalı", class: "warning" };
      return res.redirect("login");
    }

    const otuzGun = 1000 * 60 * 60 * 24 * 30; // ms
    if (req.body.cbhatirla == "1") {
      res.cookie("email", email, { maxAge: otuzGun, httpOnly: true });
      req.session.cookie.maxAge = otuzGun;
    } else {
      res.clearCookie("email");
      req.session.cookie.expires = false;
    }

    // 4) Doğruysa oturuma bilgileri yaz. Artık her istekte req.session'dan okunabilir.
    // SAVUNMA: "Kullanıcının giriş yaptığını nerede tutuyorsun?" → bu satırlarda, oturumda (session).
    //          Kontrolü middleware/isAuth.js yapar (req.session.isAuth), rolü middleware/isAdmin.js kontrol eder.
    req.session.isAuth = true;
    req.session.userid = user[0].id;
    req.session.fullname = user[0].name + " " + user[0].surname;
    req.session.role = user[0].usercategory.categoryname; // "Admin", "Editör" veya "Gözlemci"

    // 5) Yönlendir: isAuth bizi bir sayfadan buraya getirdiyse oraya, yoksa role göre
    // isAuth bizi /auth/login?url=/admin/... adresine göndermişse girişten sonra oraya dön (hocanın kalıbı)
    const url = req.query.url;
    if (url) return res.redirect(url);
    if (req.session.role === "Admin" || req.session.role === "Editör") return res.redirect("/admin");
    return res.redirect("/");
  } catch (err) {
    next(err);
  }
};

// ┌ SAVUNMA: signout
// │ Route     : GET /auth/signout   (routes/auth.js)
// │ Sonuç     : redirect → /auth/login
// └ CSRF token: form yok
exports.signout = async (req, res) => {
  await req.session.destroy(); // oturumu tamamen siler (Sessions tablosundaki satır da silinir)
  res.redirect("/auth/login");
};
