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

const bcrypt = require("bcrypt");
const Anc = require("../models/anc");
const Users = require("../models/users");
const userCategory = require("../models/usercategory");
const Photo = require("../models/photo");
const Visitor = require("../models/visitor");
const slugField = require("../helpers/slugfield");

// ---------------- ANA SAYFA (istatistikler) ----------------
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
exports.listAnc = async (req, res, next) => {
  try {
    const data = await Anc.findAll({
      include: { model: Users, attributes: ["name", "surname"] }, // JOIN users
      order: [["createdAt", "DESC"]] // en yeni en üstte
    });
    res.render("admin/list-anc", { title: "Haberler", contentTitle: "Haberler", data });
  } catch (err) { next(err); }
};

// GET /admin/add/anc → boş form
exports.get_addAnc = (req, res) => {
  res.render("admin/add-anc", { title: "Haber Ekle", contentTitle: "Haber Ekle" });
};

// POST /admin/add/anc → formdan geleni kaydet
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
exports.get_editAnc = async (req, res, next) => {
  try {
    const data = await Anc.findByPk(req.params.id); // findByPk = primary key (id) ile bul
    if (!data) return next("Haber bulunamadı");
    res.render("admin/edit-anc", { title: "Haber Düzelt", contentTitle: "Haber Düzelt", data });
  } catch (err) { next(err); }
};

// POST /admin/edit/anc/:id → güncelle
exports.post_editAnc = async (req, res, next) => {
  try {
    const anc = await Anc.findByPk(req.params.id);
    if (!anc) return next("Haber bulunamadı");
    anc.title = req.body.title;
    anc.exp = req.body.explain;
    anc.isactive = req.body.isActive ? true : false;
    anc.url = slugField(req.body.title); // başlık değiştiyse slug da değişsin
    await anc.save(); // UPDATE ancs SET ... WHERE id = ...
    res.redirect("/admin/list/anc");
  } catch (err) { next(err); }
};

// POST /admin/delete/anc → listedeki sil formundan gizli input ile id gelir
// (Silme işlemini GET değil POST ile yapıyoruz: hem daha güvenli hem CSRF korumalı.)
exports.post_deleteAnc = async (req, res, next) => {
  try {
    const anc = await Anc.findByPk(req.body.id);
    if (anc) await anc.destroy(); // DELETE FROM ancs WHERE id = ...
    res.redirect("/admin/list/anc");
  } catch (err) { next(err); }
};

// ================= KULLANICILAR (yetkilendirme) =================

// GET /admin/list/users → kullanıcıları rolleriyle listele
exports.listUser = async (req, res, next) => {
  try {
    const data = await Users.findAll({
      attributes: ["id", "name", "surname", "email"], // şifreyi listeye getirme
      include: { model: userCategory, attributes: ["categoryname"] }
    });
    res.render("admin/list-user", { title: "Kullanıcılar", contentTitle: "Kullanıcılar", data });
  } catch (err) { next(err); }
};

// GET /admin/add/user → form; rol seçimi için rolleri de gönder
exports.get_addUser = async (req, res, next) => {
  try {
    const message = req.session.message;
    delete req.session.message;
    const category = await userCategory.findAll({ raw: true }); // raw: sade obje olarak getir
    res.render("admin/add-user", { title: "Kullanıcı Ekle", contentTitle: "Kullanıcı Ekle", category, message });
  } catch (err) { next(err); }
};

// POST /admin/add/user → aynı e-posta yoksa şifreyi hash'leyip kaydet
exports.post_addUser = async (req, res, next) => {
  try {
    const exists = await Users.findOne({ where: { email: req.body.email } });
    if (exists) {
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

// POST /admin/delete/user → kullanıcı sil (kendini silemez)
exports.post_deleteUser = async (req, res, next) => {
  try {
    if (Number(req.body.id) === req.session.userid) return res.redirect("/admin/list/users");
    const user = await Users.findByPk(req.body.id);
    if (user) await user.destroy();
    res.redirect("/admin/list/users");
  } catch (err) {
    // Kullanıcının haberi/fotoğrafı varsa ilişki (RESTRICT) silmeye izin vermez → hata sayfası
    next("Bu kullanıcıya bağlı haber veya fotoğraf olduğu için silinemez.");
  }
};
