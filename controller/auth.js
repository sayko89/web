// ============================================================
// controller/auth.js  →  GİRİŞ / ÇIKIŞ (hocanın auth.js dosyası)
// ------------------------------------------------------------
// Bağlantı: routes/auth.js → bu fonksiyonlar → views/auth/login.ejs
//   GET  /auth/login   → getLogin   (formu göster)
//   POST /auth/login   → postLogin  (e-posta + şifre kontrolü)
//   GET  /auth/logout  → logout     (oturumu sil)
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

  res.render("auth/login", { title: "Giriş Yap", message: message, url: req.query.url || "", authInfo: { email: email } });
};

// ┌ SAVUNMA: postLogin
// │ Route     : POST /auth/login   (routes/auth.js)
// │ Sonuç     : redirect → url varsa oraya, Admin/Editör ise /admin, değilse /
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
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

    // 3) BENİ HATIRLA (checkbox: name="cbhatirla" value="1", hocanın projesindeki isimle)
    //    İşaretliyse:
    //      a) res.cookie("email", ...) → e-posta tarayıcıya cookie olarak yazılır (30 gün).
    //         Login sayfası bir sonraki açılışta formu bu e-postayla doldurur (getLogin → req.cookies.email).
    //      b) Oturum cookie'si de 30 gün yaşar → tarayıcı kapanıp açılsa da giriş açık kalır.
    //    İşaretli değilse:
    //      a) res.clearCookie("email") → daha önce kaydedilmiş e-posta silinir.
    //      b) expires = false → oturum cookie'si tarayıcı kapanınca silinir.
    //    NOT: Hocanın örneğinde şifre de cookie'ye yazılıyordu. Biz ŞİFREYİ YAZMIYORUZ:
    //         cookie tarayıcıda düz metin durur, bilgisayara erişen herkes okuyabilir. Onun yerine oturumu uzatıyoruz.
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
    req.session.userid = user.id;
    req.session.fullname = user.name + " " + user.surname;
    req.session.role = user.usercategory.categoryname; // "Admin", "Editör" veya "Gözlemci"

    // 5) Yönlendir: isAuth bizi bir sayfadan buraya getirdiyse oraya, yoksa role göre
    if (url) return res.redirect(url);
    if (req.session.role === "Admin" || req.session.role === "Editör") return res.redirect("/admin");
    return res.redirect("/");
  } catch (err) {
    next(err);
  }
};

// ┌ SAVUNMA: logout
// │ Route     : GET /auth/logout   (routes/auth.js)
// │ Sonuç     : redirect → /
// └ CSRF token: form yok
exports.logout = (req, res, next) => {
  // destroy → oturumu tamamen siler (Sessions tablosundaki satır da silinir)
  req.session.destroy(err => {
    if (err) return next(err);
    res.redirect("/");
  });
};
