// ============================================================
// controller/admin.js  →  ADMIN PANELİ: ANA SAYFA, HABERLER, KULLANICILAR
// (hocanın controller/admin.js dosyasıyla aynı fonksiyon isimleri)
// ------------------------------------------------------------
// Bağlantı: routes/admin.js → bu fonksiyonlar → views/admin/*.ejs
// Tüm admin route'ları önce isAuth + isAdmin'den geçer (routes/admin.js).
//
// VİZEDEN PROJEYE KÖPRÜ (array → Sequelize):
//   data            → await Anc.findAll()
//   data.find(...)  → await Anc.findByPk(id)
//   data.push(...)  → await Anc.create({...})
//   data[i] = ...   → anc.title = ...; await anc.save()
//   data.splice(..) → await anc.destroy()
// Veritabanı işlemleri Promise döndürür → fonksiyonlar async, sorgular await.
// Hata olursa next(err) → index.js'teki hata middleware'i.
// ============================================================

const bcrypt = require("bcryptjs"); // bcrypt ile aynı kullanım; saf JavaScript olduğu için Windows'ta kurulum sorunu çıkarmaz
const Anc = require("../models/anc");
const Users = require("../models/users");
const userCategory = require("../models/usercategory");
const Photo = require("../models/photo");
const Visitor = require("../models/visitor");
const slugField = require("../helpers/slugfield");

// ---------------- ANA SAYFA (istatistikler) ----------------
// ┌ SAVUNMA: homePage
// │ Route     : GET /admin   (routes/admin.js)
// │ Sonuç     : render → views/admin/index.ejs
// └ CSRF token: form yok, token gerekmez
exports.homePage = async (req, res, next) => {
  try {
    const stats = {
      news: await Anc.count(),
      photos: await Photo.count({ where: { isapproved: true } }),
      pending: await Photo.count({ where: { isapproved: false } }), // onay bekleyen gözlemler
      users: await Users.count(),
      visitors: (await Visitor.sum("count")) || 0
    };
    res.render("admin/index", { title: "Admin Paneli", contentTitle: "Panel", stats });
  } catch (err) { next(err); }
};

// ================= HABERLER (Duyuru-Haber modülü) =================

// GET /admin/list/anc → tüm haberleri yazarıyla birlikte listele
// ┌ SAVUNMA: listAnc
// │ Route     : GET /admin/list/anc   (routes/admin.js)
// │ Sonuç     : render → views/admin/list-anc.ejs
// └ CSRF token: her satırdaki SİL formunda gizli _csrf input'u var
exports.listAnc = async (req, res, next) => {
  try {
    const data = await Anc.findAll({
      include: { model: Users, attributes: ["name", "surname"] }, // JOIN users
      order: [["createdAt", "DESC"], ["id", "DESC"]] // en yeni en üstte
    });
    res.render("admin/list-anc", { title: "Haberler", contentTitle: "Haberler", data });
  } catch (err) { next(err); }
};

// GET /admin/add/anc → boş form
// ┌ SAVUNMA: get_addAnc
// │ Route     : GET /admin/add/anc   (routes/admin.js)
// │ Sonuç     : render → views/admin/add-anc.ejs
// └ CSRF token: formdaki <input type="hidden" name="_csrf" value="<%= csrfToken %>">
exports.get_addAnc = (req, res) => {
  res.render("admin/add-anc", { title: "Haber Ekle", contentTitle: "Haber Ekle" });
};

// POST /admin/add/anc → formdan geleni kaydet
// ┌ SAVUNMA: post_addAnc
// │ Route     : POST /admin/add/anc   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/anc
// └ CSRF token: csurf (index.js) req.body._csrf'yi kontrol eder, geçerse bu fonksiyon çalışır
exports.post_addAnc = async (req, res, next) => {
  try {
    await Anc.create({
      title: req.body.title,
      exp: req.body.explain,
      isactive: req.body.isActive ? true : false, // checkbox işaretli değilse hiç gelmez
      url: slugField(req.body.title),             // başlıktan slug üret
      userId: req.session.userid                  // haberi giriş yapmış admin yazdı
    });
    res.redirect("/admin/list/anc");
  } catch (err) { next(err); }
};

// GET /admin/edit/anc/:id → formu eski verilerle doldur
// ┌ SAVUNMA: get_editAnc
// │ Route     : GET /admin/edit/anc/:id   (routes/admin.js)
// │ Sonuç     : render → views/admin/edit-anc.ejs
// └ CSRF token: formdaki gizli _csrf input'u
exports.get_editAnc = async (req, res, next) => {
  try {
    const data = await Anc.findByPk(req.params.id); // findByPk = primary key (id) ile bul
    if (!data) return next("Haber bulunamadı");
    // Yazan kişi açılır listesi için bütün kullanıcılar (hocanın get_editAnc'i gibi)
    const users = await Users.findAll({ raw: true });
    res.render("admin/edit-anc", { title: "Haber Düzelt", contentTitle: "Haber Düzelt", data: data, users: users });
  } catch (err) { next(err); }
};

// POST /admin/edit/anc/:id → güncelle
// ┌ SAVUNMA: post_editAnc
// │ Route     : POST /admin/edit/anc/:id   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/anc
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.post_editAnc = async (req, res, next) => {
  try {
    const anc = await Anc.findByPk(req.body.noticeid); // formdaki gizli noticeid (hocanın post_editAnc'i gibi)
    if (!anc) return next("Haber bulunamadı");
    anc.title = req.body.title;
    anc.exp = req.body.explain;
    anc.isactive = req.body.isActive ? true : false;
    anc.userId = req.body.user; // açılır listeden seçilen yazan kişi (select name="user")
    anc.url = slugField(req.body.title); // başlık değiştiyse slug da değişsin
    await anc.save(); // UPDATE ancs SET ... WHERE id = ...
    res.redirect("/admin/list/anc");
  } catch (err) { next(err); }
};

// POST /admin/delete/anc → listedeki sil formundan gizli input ile id gelir
// (Silme işlemini GET değil POST ile yapıyoruz: hem daha güvenli hem CSRF korumalı.)
// Silme işlemini iki şekilde yaptık (hocanın projesindeki gibi):
//   1) Linkli Evet → GET /admin/delete/anc/:id  → get_deleteAnc  (id adresten gelir: req.params.id)
//   2) Post Evet   → POST /admin/delete/anc     → post_deleteAnc (id formdaki gizli input'tan gelir: req.body.ancid)
// İkincisi daha güvenlidir: GET isteğine CSRF token'ı eklenmez, POST'ta csurf token'ı kontrol eder.
// ┌ SAVUNMA: get_deleteAnc
// │ Route     : GET /admin/delete/anc/:id   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/anc
// └ CSRF token: yok (GET isteği) → bu yüzden POST yöntemi daha güvenli
exports.get_deleteAnc = async (req, res, next) => {
  try {
    const anc = await Anc.findByPk(req.params.id);
    if (anc) await anc.destroy(); // DELETE FROM ancs WHERE id = ...
    res.redirect("/admin/list/anc");
  } catch (err) { next(err); }
};

// ┌ SAVUNMA: post_deleteAnc
// │ Route     : POST /admin/delete/anc   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/anc
// └ CSRF token: list-anc.ejs'teki sil formunun _csrf'si
exports.post_deleteAnc = async (req, res, next) => {
  try {
    // Modal'daki gizli input: name="ancid" (değerini list-anc.ejs'teki jQuery kodu doldurur)
    const anc = await Anc.findByPk(req.body.ancid);
    if (anc) await anc.destroy(); // DELETE FROM ancs WHERE id = ...
    res.redirect("/admin/list/anc");
  } catch (err) { next(err); }
};

// ================= KULLANICILAR (yetkilendirme) =================

// GET /admin/list/users → kullanıcıları rolleriyle listele
// ┌ SAVUNMA: listUser
// │ Route     : GET /admin/list/users   (routes/admin.js)
// │ Sonuç     : render → views/admin/list-user.ejs
// └ CSRF token: sil formlarında gizli _csrf
exports.listUser = async (req, res, next) => {
  try {
    const data = await Users.findAll({
      // password da geliyor: listede bcrypt hash'i görünür (hocanın list-user'ı gibi) → şifrenin açık değil, hash'li saklandığı görülür
      include: { model: userCategory, attributes: ["categoryname"] }
    });
    res.render("admin/list-user", { title: "Kullanıcılar", contentTitle: "Kullanıcılar", data });
  } catch (err) { next(err); }
};

// GET /admin/add/user → form; rol seçimi için rolleri de gönder
// ┌ SAVUNMA: get_addUser
// │ Route     : GET /admin/add/user   (routes/admin.js)
// │ Sonuç     : render → views/admin/add-user.ejs
// └ CSRF token: formdaki gizli _csrf
exports.get_addUser = async (req, res, next) => {
  try {
    const message = req.session.message;
    delete req.session.message;
    const category = await userCategory.findAll({ raw: true }); // raw: sade obje olarak getir
    res.render("admin/add-user", { title: "Kullanıcı Ekle", contentTitle: "Kullanıcı Ekle", category, message });
  } catch (err) { next(err); }
};

// POST /admin/add/user → aynı e-posta yoksa şifreyi hash'leyip kaydet
// ┌ SAVUNMA: post_addUser
// │ Route     : POST /admin/add/user   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/users
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.post_addUser = async (req, res, next) => {
  try {
    const exists = await Users.findAll({ where: { email: req.body.email }, raw: true }); // dizi döner
    if (exists.length > 0) { // dizide kayıt varsa bu e-posta kullanılıyor
      req.session.message = { text: "Bu e-posta ile kayıtlı bir kullanıcı zaten var.", class: "warning" };
      return res.redirect("/admin/add/user");
    }
    await Users.create({
      name: req.body.name,
      surname: req.body.surname,
      email: req.body.email,
      password: await bcrypt.hash(req.body.password, 10),
      usercategoryId: req.body.category // formdaki <select name="category">
    });
    res.redirect("/admin/list/users");
  } catch (err) { next(err); }
};

// GET /admin/edit/user/:id → kullanıcı düzenleme formu (hocanın projesinde "Siz yazın" diye bırakılan kısım)
// ┌ SAVUNMA: get_editUser
// │ Route     : GET /admin/edit/user/:id   [isAdmin]   (routes/admin.js)
// │ Sonuç     : render → views/admin/edit-user.ejs
// └ CSRF token: formdaki gizli _csrf input'u
exports.get_editUser = async (req, res, next) => {
  try {
    const message = req.session.message;
    delete req.session.message;
    const data = await Users.findByPk(req.params.id, { attributes: ["id", "name", "surname", "email", "usercategoryId"] });
    if (!data) return next("Kullanıcı bulunamadı");
    const category = await userCategory.findAll({ raw: true }); // rol seçimi için
    res.render("admin/edit-user", { title: "Kullanıcı Düzelt", contentTitle: "Kullanıcı Düzelt", data, category, message });
  } catch (err) { next(err); }
};

// POST /admin/edit/user/:id → bilgileri ve rolü güncelle; şifre alanı doluysa şifreyi de değiştir
// ┌ SAVUNMA: post_editUser
// │ Route     : POST /admin/edit/user/:id   [isAdmin]   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/users
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.post_editUser = async (req, res, next) => {
  try {
    const user = await Users.findByPk(req.params.id);
    if (!user) return next("Kullanıcı bulunamadı");

    // Aynı e-posta başka bir kullanıcıda var mı? (kendisi hariç)
    const other = await Users.findAll({ where: { email: req.body.email }, raw: true }); // dizi döner
    if (other.length > 0 && other[0].id !== user.id) {
      req.session.message = { text: "Bu e-posta başka bir kullanıcıya ait.", class: "warning" };
      return res.redirect("/admin/edit/user/" + user.id);
    }

    user.name = req.body.name;
    user.surname = req.body.surname;
    user.email = req.body.email;
    // Admin kendi rolünü değiştiremez (yoksa kendini panelden kilitleyebilir)
    if (user.id !== req.session.userid) user.usercategoryId = req.body.category;
    // Şifre alanı boş bırakıldıysa eski şifre kalır
    if (req.body.password) user.password = await bcrypt.hash(req.body.password, 10);

    await user.save(); // UPDATE users SET ... WHERE id = ...
    res.redirect("/admin/list/users");
  } catch (err) { next(err); }
};

// POST /admin/delete/user → kullanıcı sil (kendini silemez)
// Hocanın "Siz yazın" dediği kısım: kullanıcıyı da iki yolla siliyoruz (Linkli Evet / Post Evet).
// ┌ SAVUNMA: get_deleteUser
// │ Route     : GET /admin/delete/user/:id   (routes/admin.js)  [isAdmin]
// │ Sonuç     : redirect → /admin/list/users
// └ CSRF token: yok (GET isteği) → bu yüzden POST yöntemi daha güvenli
exports.get_deleteUser = async (req, res, next) => {
  try {
    if (Number(req.params.id) === req.session.userid) return res.redirect("/admin/list/users"); // kendini silemez
    const user = await Users.findByPk(req.params.id);
    if (user) await user.destroy();
    res.redirect("/admin/list/users");
  } catch (err) {
    next("Bu kullanıcıya bağlı haber veya fotoğraf olduğu için silinemez.");
  }
};

// ┌ SAVUNMA: post_deleteUser
// │ Route     : POST /admin/delete/user   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/users
// └ CSRF token: list-user.ejs'teki sil formunun _csrf'si
exports.post_deleteUser = async (req, res, next) => {
  try {
    // Modal'daki gizli input: name="userid" (değerini list-user.ejs'teki jQuery kodu doldurur)
    if (Number(req.body.userid) === req.session.userid) return res.redirect("/admin/list/users"); // kendini silemez
    const user = await Users.findByPk(req.body.userid);
    if (user) await user.destroy();
    res.redirect("/admin/list/users");
  } catch (err) {
    // Kullanıcının haberi/fotoğrafı varsa ilişki (RESTRICT) silmeye izin vermez → hata sayfası
    next("Bu kullanıcıya bağlı haber veya fotoğraf olduğu için silinemez.");
  }
};
