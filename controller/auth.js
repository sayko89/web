// ============================================================
// controller/auth.js  →  GİRİŞ / ÇIKIŞ
// ------------------------------------------------------------
// Bağlantı: routes/auth.js → bu fonksiyonlar → views/auth/login.ejs
//   GET  /auth/login   → getLogin   (formu göster)
//   POST /auth/login   → postLogin  (e-posta + şifre kontrolü)
//   GET  /auth/signout → signout    (oturumu sil)
//   GET  /auth/register → getRegister  (kayıt formu)
//   POST /auth/register → postRegister (yeni Gözlemci hesabı)
// ============================================================

const bcrypt = require("bcryptjs"); // bcrypt ile aynı kullanım; saf JavaScript olduğu için Windows'ta kurulum sorunu çıkarmaz
const Users = require("../models/users");
const userCategory = require("../models/usercategory");
const hataMesaji = require("../helpers/hataMesaji");

// ┌ getLogin
// │ Route     : GET /auth/login   (routes/auth.js)
// │ Sonuç     : render → views/auth/login.ejs
// └ CSRF token: formdaki gizli _csrf
exports.getLogin = (req, res) => {
  // Hata mesajını oturumdan alıp sil (bir kere gösterilsin, sayfa yenilenince kaybolsun)
  const message = req.session.message;
  delete req.session.message;

  // BENİ HATIRLA: kullanıcı daha önce "beni hatırla" demişse kayıtlı cookie bilgileri elde ediliyor.
  // req.cookies → index.js'teki cookieParser() sayesinde dolu gelir.
  const email = req.cookies.email;
  const password = req.cookies.password;

  res.render("auth/login", { title: "Giriş Yap", message: message, authInfo: { email: email, password: password } });
};

// ┌ postLogin
// │ Route     : POST /auth/login   (routes/auth.js)
// │ Sonuç     : redirect → url varsa oraya, Admin/Editör ise /admin, değilse /
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.postLogin = async (req, res, next) => {
  try {
    // Şifre yanlış girilirse ?url= kaybolmasın: ikinci denemeden sonra da istenen sayfaya gidilsin
    const loginAdresi = typeof req.query.url == "string"
      ? "/auth/login?url=" + encodeURIComponent(req.query.url)
      : "/auth/login";

    const email = String(req.body.email || "");       // formdaki name="email" alanı (hiç gelmezse boş yazı)
    const password = String(req.body.password || ""); // formdaki name="password" alanı

    // findAll → dizi döner. include → JOIN ile kullanıcının rol adını da getir.
    const user = await Users.findAll({
      where: { email: email },
      include: { model: userCategory, attributes: ["categoryname"] }
    });
    if (user.length == 0) { // bu e-postayla kullanıcı yok
      req.session.message = { text: "Email hatalı", class: "warning" };
      return res.redirect(loginAdresi);
    }

    if (!(await bcrypt.compare(password, user[0].password))) { // şifre uyuşmuyorsa
      req.session.message = { text: "Şifre hatalı", class: "warning" };
      return res.redirect(loginAdresi);
    }

    // 3) BENİ HATIRLA
    //    Kullanıcı "beni hatırla" seçeneğini seçmişse e-posta ve şifreyi cookie olarak tarayıcıya yaz.
    //    Bir sonraki girişte getLogin bu cookie'leri okur ve formu doldurur.
    //    (Checkbox işaretlenmezse formdan hiç gönderilmez → req.body.cbhatirla undefined olur.)
    if (req.body.cbhatirla == "1") {
      // httpOnly → sayfadaki JavaScript cookie'yi okuyamaz; sameSite → başka siteden gelen isteklere eklenmez
      const cookieAyar = { httpOnly: true, sameSite: "lax" };
      res.cookie("email", email, cookieAyar);
      res.cookie("password", password, cookieAyar);
    } else {
      // Daha önce "beni hatırla" seçilmiş ama şimdi işaret kaldırılmışsa cookie'leri sil
      if (req.cookies.email != undefined && req.cookies.password != undefined) {
        res.clearCookie("email");
        res.clearCookie("password");
      }
    }

    // 4) Doğruysa oturuma bilgileri yaz. Artık her istekte req.session'dan okunabilir.
    // Kullanıcının giriş yaptığı bu satırlarda, oturumda (session) tutulur.
    //          Kontrolü middleware/isAuth.js yapar (req.session.isAuth), rolü middleware/isAdmin.js kontrol eder.
    req.session.isAuth = true;
    req.session.userid = user[0].id;
    req.session.fullname = user[0].name + " " + user[0].surname;
    req.session.role = user[0].usercategory.categoryname; // "Admin", "Editör" veya "Gözlemci"

    // 5) Yönlendir: isAuth bizi bir sayfadan buraya getirdiyse oraya, yoksa role göre
    // isAuth bizi /auth/login?url=/admin/... adresine göndermişse girişten sonra oraya dön
    // Sadece site içi adresler kabul edilir: "/" ile başlamalı, "//" ya da "/\" ile başlamamalı.
    // Yoksa /auth/login?url=https://baska-site.com linki kullanıcıyı girişten sonra yabancı siteye götürürdü.
    const url = req.query.url;
    if (typeof url == "string" && /^\/(?![\/\\])/.test(url)) return res.redirect(url);
    if (req.session.role === "Admin" || req.session.role === "Editör") return res.redirect("/admin");
    return res.redirect("/");
  } catch (err) {
    next(err);
  }
};

// ---------------- KAYIT OL ----------------
// Siteye kayıt olan herkes "Gözlemci" rolüyle açılır (fotoğraf yükleyebilir, panele giremez).
// Admin ve Editör hesaplarını sadece Admin, panelden açar.

// ┌ getRegister
// │ Route     : GET /auth/register   (routes/auth.js, csrf middleware'i ekli)
// │ Sonuç     : render → views/auth/register.ejs
// └ CSRF token: formdaki gizli _csrf
exports.getRegister = (req, res) => {
  res.render("auth/register", { title: "Kayıt Ol", values: {} });
};

// ┌ postRegister
// │ Route     : POST /auth/register   (routes/auth.js)
// │ Sonuç     : başarılı → redirect /auth/login (session message ile "kayıt tamam")
// │             e-posta zaten kayıtlı → redirect /auth/login (session message ile uyarı)
// │             doğrulama hatası → register.ejs girilen bilgilerle tekrar render
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.postRegister = async (req, res, next) => {
  try {
    // Kullanıcı zaten kayıtlıysa login sayfasına yönlendir. redirect ile parametre gönderilemediği için
    // mesaj SESSION ile taşınır.
    const user = await Users.findAll({ where: { email: String(req.body.email || "") }, raw: true });
    if (user.length > 0) {
      req.session.message = { text: "Bu e-posta zaten kayıtlı. Giriş yapabilirsiniz.", class: "warning" };
      return res.redirect("/auth/login");
    }
    if (!req.body.password || req.body.password.length < 6) throw new Error("Şifre en az 6 karakter olmalı.");
    if (req.body.password != req.body.password2) throw new Error("Şifreler aynı değil.");

    const role = await userCategory.findAll({ where: { categoryname: "Gözlemci" }, raw: true });
    await Users.create({ // modeldeki validate kuralları (ad, soyad, e-posta) burada çalışır
      name: req.body.name,
      surname: req.body.surname,
      email: req.body.email,
      password: await bcrypt.hash(req.body.password, 10),
      usercategoryId: role[0].id
    });
    req.session.message = { text: "Kaydınız tamamlandı. Şimdi giriş yapabilirsiniz.", class: "success" };
    res.redirect("/auth/login");
  } catch (err) {
    // Hata olursa form mesajla ve girilen bilgilerle tekrar açılır (form tekrar render edildiği için POST route'unda da csrf var)
    res.render("auth/register", {
      title: "Kayıt Ol",
      message: { text: hataMesaji(err), class: "danger" },
      values: { name: req.body.name, surname: req.body.surname, email: req.body.email }
    });
  }
};

// ┌ signout
// │ Route     : GET /auth/signout   (routes/auth.js)
// │ Sonuç     : redirect → /auth/login
// └ CSRF token: form yok
exports.signout = (req, res, next) => {
  // destroy oturumu tamamen siler (Sessions tablosundaki satır da silinir).
  // Promise döndürmez, callback alır: silme BİTİNCE yönlendiriyoruz. Beklemezsek tarayıcının
  // sonraki isteği eski oturumu okuyup geri yazabilir ve kullanıcı çıkış yapamamış olur.
  req.session.destroy(err => {
    if (err) return next(err);
    res.redirect("/auth/login");
  });
};
