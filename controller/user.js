// ============================================================
// controller/user.js  →  KULLANICI (ZİYARETÇİ) TARAFI SAYFALARI (hocanın user.js dosyası)
// ------------------------------------------------------------
// Bağlantı: routes/user.js → bu fonksiyonlar → views/user/*.ejs
// Kullanıcı tarafındaki tüm linkler SLUG ile (hocanın Slugify şartı):
//   /haber/:slug   /galeri/:slug   /sayfa/:slug
// ============================================================

const Anc = require("../models/anc");
const Line = require("../models/line");
const Photo = require("../models/photo");
const Menu = require("../models/menu");
const { getMenuTree } = require("../helpers/menuTree");
const bcrypt = require("bcryptjs"); // bcrypt ile aynı kullanım; saf JavaScript olduğu için Windows'ta kurulum sorunu çıkarmaz
const Users = require("../models/users");
const userCategory = require("../models/usercategory");
const fs = require("fs");
const hataMesaji = require("../helpers/hataMesaji");

// ---------------- ANA SAYFA ----------------
// GET /  → slider için son fotoğraflar + son 3 haber
// ┌ SAVUNMA: homePage
// │ Route     : GET /   (routes/user.js)
// │ Sonuç     : render → views/user/index.ejs
// └ CSRF token: form yok
exports.homePage = async (req, res, next) => {
  try {
    const photos = await Photo.findAll({
      where: { isapproved: true }, include: Line, order: [["createdAt", "DESC"], ["id", "DESC"]], limit: 5
    });
    const news = await Anc.findAll({ where: { isactive: true }, order: [["createdAt", "DESC"], ["id", "DESC"]], limit: 4 });

    // "Hatların son durumu" panosu: her hat, onaylı fotoğraflarıyla birlikte (association: Line.hasMany(Photo))
    // required: false → fotoğrafı olmayan hat da listede kalsın (LEFT JOIN)
    const lineRows = await Line.findAll({
      include: { model: Photo, where: { isapproved: true }, required: false, attributes: ["createdAt"] },
      order: [["name", "ASC"]]
    });
    // Her hat için gözlem sayısı ve en son gözlem tarihi hesapla
    const lines = lineRows.map(l => {
      const dates = l.photos.map(p => new Date(p.createdAt).getTime());
      return {
        name: l.name,
        url: l.url,
        count: l.photos.length,
        last: dates.length ? new Date(Math.max(...dates)) : null
      };
    });

    res.render("user/index", { title: "Vapurgöz", photos, news, lines });
  } catch (err) { next(err); }
};

// ---------------- HABERLER ----------------
// GET /haberler → sadece aktif (isactive = true) haberler
// ┌ SAVUNMA: newsList
// │ Route     : GET /haberler   ve   /haberler?page=2   (routes/user.js)
// │ Sonuç     : render → views/user/news-list.ejs (+ partials/pagination.ejs)
// └ CSRF token: form yok
// SAYFALAMA (hocanın sunumu: Blog-List sayfalama, limit ve offset):
//   size   = bir sayfada kaç haber (3)
//   page   = adresteki ?page=  (yoksa 0. sayfa). Linkler 1'den başlar, biz 1 çıkarıyoruz.
//   limit  = kaç kayıt getir   → SQL: LIMIT 3
//   offset = kaç kaydı atla    → SQL: OFFSET 3 (2. sayfa için)
//   findAndCountAll → hem o sayfanın kayıtlarını (rows) hem toplam kayıt sayısını (count) verir.
exports.newsList = async (req, res, next) => {
  const size = 3;
  let page = (parseInt(req.query.page) || 1) - 1;  // ?page=abc gibi sayı olmayan değerde ilk sayfa
  if (page < 0 || page > 1000000) page = 0;        // ?page=-1 → OFFSET eksi olamaz, ilk sayfayı göster
  try {
    const { rows, count } = await Anc.findAndCountAll({
      where: { isactive: true },
      order: [["createdAt", "DESC"], ["id", "DESC"]],
      limit: size,
      offset: page * size
    });
    res.render("user/news-list", {
      title: "Haberler",
      news: rows,
      totalPages: Math.ceil(count / size), // toplam sayfa sayısı
      currentPage: page + 1                // şu anki sayfa (1'den başlar)
    });
  } catch (err) { next(err); }
};

// GET /haber/:slug → slug'a göre tek haber
// Hocanın user.js'indeki viewAnc ile aynı mantık: url kolonunda slug aranır.
// ┌ SAVUNMA: newsDetail
// │ Route     : GET /haber/:slug   (routes/user.js)
// │ Sonuç     : render → views/user/news-detail.ejs
// └ CSRF token: form yok
exports.newsDetail = async (req, res, next) => {
  try {
    // findAll → dizi döner; slug tek olduğu için ilk eleman [0] bizim haberimiz (hocanın viewAnc kalıbı)
    const selectedData = await Anc.findAll({ where: { url: req.params.slug, isactive: true } });
    if (selectedData.length == 0) return next(); // bulunamazsa 404 middleware'ine düşsün
    const anc = selectedData[0];
    // Yan taraftaki "Diğer haberler" listesi için bütün aktif haberler (hocanın viewAnc'indeki allData gibi)
    const allData = await Anc.findAll({ where: { isactive: true }, order: [["createdAt", "DESC"], ["id", "DESC"]], raw: true });
    res.render("user/news-detail", { title: anc.title, anc, data: allData });
  } catch (err) { next(err); }
};

// ---------------- GALERİ ----------------
// GET /galeri        → tüm onaylı fotoğraflar
// GET /galeri/:slug  → sadece o hattın fotoğrafları
// ┌ SAVUNMA: gallery
// │ Route     : GET /galeri  ve  GET /galeri/:slug   (routes/user.js)
// │ Sonuç     : render → views/user/gallery.ejs
// └ CSRF token: form yok
exports.gallery = async (req, res, next) => {
  try {
    const lines = await Line.findAll({ order: [["name", "ASC"]] });
    const where = { isapproved: true };
    let activeLine = null;

    if (req.params.slug) {
      activeLine = lines.find(l => l.url === req.params.slug); // vizedeki find ile aynı!
      if (!activeLine) return next();
      where.lineId = activeLine.id;
    }

    const photos = await Photo.findAll({ where, include: Line, order: [["createdAt", "DESC"], ["id", "DESC"]] });
    res.render("user/gallery", {
      title: activeLine ? activeLine.name + " Galerisi" : "Galeri", photos, lines, activeLine
    });
  } catch (err) { next(err); }
};

// ---------------- MENÜ İÇERİK SAYFALARI ----------------
// GET /sayfa/:slug → admin'in menüler kısmından eklediği içerik sayfası
// ┌ SAVUNMA: page
// │ Route     : GET /sayfa/:slug   (routes/user.js)
// │ Sonuç     : render → views/user/page.ejs
// └ CSRF token: form yok
exports.page = async (req, res, next) => {
  try {
    const page = await Menu.findOne({
      where: { url: req.params.slug, isactive: true },
      include: { model: Menu, as: "children", where: { isactive: true }, required: false }
    });
    if (!page || page.link) return next();
    res.render("user/page", { title: page.title, page });
  } catch (err) { next(err); }
};

// ---------------- SİTE HARİTASI (DİNAMİK) ----------------
// Menü ağacını alır, "Haberler" menüsünün altına haberleri,
// "Galeri" menüsünün altına vapur hatlarını ekler.
// Yeni bir menü, haber veya hat eklenince harita KENDİLİĞİNDEN büyür.
async function buildSitemap() {
  const tree = await getMenuTree();
  const news = await Anc.findAll({ where: { isactive: true }, order: [["createdAt", "DESC"], ["id", "DESC"]] });
  const lines = await Line.findAll({ order: [["name", "ASC"]] });

  for (const node of tree) {
    if (node.link === "/haberler") {
      node.children = node.children.concat(news.map(n => ({ title: n.title, href: "/haber/" + n.url })));
    }
    if (node.link === "/galeri") {
      node.children = node.children.concat(lines.map(l => ({ title: l.name, href: "/galeri/" + l.url })));
    }
  }
  return tree;
}

// GET /site-haritasi → ağaç olarak HTML sayfa
// ┌ SAVUNMA: sitemap
// │ Route     : GET /site-haritasi   (routes/user.js)
// │ Sonuç     : render → views/user/sitemap.ejs
// └ CSRF token: form yok
exports.sitemap = async (req, res, next) => {
  try {
    const tree = await buildSitemap();
    res.render("user/sitemap", { title: "Site Haritası", tree });
  } catch (err) { next(err); }
};

// GET /sitemap.xml → arama motorları için XML (aynı veriden üretilir)
// ┌ SAVUNMA: sitemapXml
// │ Route     : GET /sitemap.xml   (routes/user.js)
// │ Sonuç     : render → views/sitemap-xml.ejs (XML olarak)
// └ CSRF token: form yok
exports.sitemapXml = async (req, res, next) => {
  try {
    const tree = await buildSitemap();
    // Ağacı düz bir adres listesine çevir
    const urls = [];
    for (const node of tree) {
      urls.push(node.href);
      for (const child of node.children) urls.push(child.href);
    }
    const base = req.protocol + "://" + req.get("host"); // ör. http://localhost:3000
    res.type("application/xml"); // tarayıcıya "bu bir XML dosyası" de
    res.render("sitemap-xml", { urls: [...new Set(urls)], base });
  } catch (err) { next(err); }
};

// ================= GÖZLEMCİ SAYFALARI (giriş yapınca açılan ekstra menüler) =================

// GET /gozlem/yukle → fotoğraf yükleme formu
// ┌ SAVUNMA: get_upload
// │ Route     : GET /gozlem/yukle  (isAuth + isObserver)   (routes/user.js)
// │ Sonuç     : render → views/user/observer-upload.ejs
// └ CSRF token: dosya formu: token ADRESTE → action="/gozlem/yukle?_csrf=<%= csrfToken %>"
exports.get_upload = async (req, res, next) => {
  try {
    const lines = await Line.findAll({ order: [["name", "ASC"]] });
    res.render("user/observer-upload", { title: "Gözlem Yükle", lines, values: {} });
  } catch (err) { next(err); }
};

// POST /gozlem/yukle → multer dosyayı kaydetti; gözlem ONAYSIZ kaydedilir, admin onaylayınca yayınlanır
// ┌ SAVUNMA: post_upload
// │ Route     : POST /gozlem/yukle  (isAuth + isObserver + upload.single("image"))   (routes/user.js)
// │ Sonuç     : redirect → /gozlemlerim
// └ CSRF token: csurf req.query._csrf'yi kontrol eder
exports.post_upload = async (req, res, next) => {
  try {
    // Doğrulama (hocanın sunumu: throw → catch → formu mesajla tekrar aç)
    if (req.fileValidationError) throw new Error(req.fileValidationError); // upload.js resim olmayan dosyayı reddetti
    if (!req.file) throw new Error("Lütfen bir resim seçin.");
    if (!req.body.title || req.body.title.trim() == "") throw new Error("Başlık boş olamaz.");
    await Photo.create({
      title: req.body.title,
      filename: req.file.filename,
      path: "/static/images/fotogaleri/" + req.file.filename,
      isapproved: false,
      lineId: req.body.lineId,
      userId: req.session.userid
    });
    req.session.message = { text: "Gözleminiz alındı. Admin onayından sonra galeride yayınlanacak.", class: "success" };
    res.redirect("/gozlemlerim");
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => {}); // kayıt olmadıysa diske yazılan dosyayı da sil
    const lines = await Line.findAll({ order: [["name", "ASC"]] });
    res.render("user/observer-upload", {
      title: "Gözlem Yükle", lines,
      message: { text: hataMesaji(err), class: "danger" },
      values: { title: req.body.title, lineId: req.body.lineId }
    });
  }
};

// GET /gozlemlerim → giriş yapan kullanıcının kendi yüklediği fotoğraflar
// ┌ SAVUNMA: myPhotos
// │ Route     : GET /gozlemlerim  (isAuth + isObserver)   (routes/user.js)
// │ Sonuç     : render → views/user/observer-list.ejs
// └ CSRF token: form yok
exports.myPhotos = async (req, res, next) => {
  try {
    const message = req.session.message;
    delete req.session.message;
    const photos = await Photo.findAll({
      where: { userId: req.session.userid }, include: Line, order: [["createdAt", "DESC"], ["id", "DESC"]]
    });
    res.render("user/observer-list", { title: "Gözlemlerim", photos, message });
  } catch (err) { next(err); }
};

// ================= PROFİLİM (giriş yapan kullanıcıya açılan 3. özellik) =================

// ┌ SAVUNMA: profile
// │ Route     : GET /profilim  (isAuth + isObserver)   (routes/user.js)
// │ Sonuç     : render → views/user/profile.ejs
// └ CSRF token: şifre değiştirme formundaki gizli _csrf input'u
exports.profile = async (req, res, next) => {
  try {
    const message = req.session.message;
    delete req.session.message;
    const userId = req.session.userid; // girişte controller/auth.js → postLogin yazdı

    // Kullanıcıyı rolüyle birlikte getir (association: Users.belongsTo(userCategory))
    const user = await Users.findByPk(userId, {
      attributes: ["name", "surname", "email", "createdAt"], // şifreyi getirme
      include: { model: userCategory, attributes: ["categoryname"] }
    });

    // Gözlem istatistikleri: count = SELECT COUNT(*) ... WHERE userId = ?
    const stats = {
      total: await Photo.count({ where: { userId } }),
      approved: await Photo.count({ where: { userId, isapproved: true } }),
      pending: await Photo.count({ where: { userId, isapproved: false } })
    };

    // En çok gözlem yapılan hat: kullanıcının fotoğraflarını hatlarıyla getirip hatta göre say
    const photos = await Photo.findAll({ where: { userId }, include: { model: Line, attributes: ["name"] } });
    const perLine = {};
    photos.forEach(p => { perLine[p.line.name] = (perLine[p.line.name] || 0) + 1; });
    const topLine = Object.keys(perLine).sort((a, b) => perLine[b] - perLine[a])[0] || null;

    res.render("user/profile", { title: "Profilim", user, stats, topLine, message });
  } catch (err) { next(err); }
};

// ┌ SAVUNMA: post_changePassword
// │ Route     : POST /profilim/sifre  (isAuth + isObserver)   (routes/user.js)
// │ Sonuç     : redirect → /profilim (mesajla)
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.post_changePassword = async (req, res, next) => {
  try {
    const { current, newPassword, newPassword2 } = req.body;
    const user = await Users.findByPk(req.session.userid);

    // 1) Mevcut şifre doğru mu? (veritabanındaki hash ile karşılaştır)
    const match = await bcrypt.compare(String(current || ""), user.password);
    if (!match) {
      req.session.message = { text: "Mevcut şifre hatalı.", class: "danger" };
      return res.redirect("/profilim");
    }
    // 2) Yeni şifre kurallara uyuyor mu?
    if (!newPassword || newPassword.length < 6 || newPassword !== newPassword2) {
      req.session.message = { text: "Yeni şifre en az 6 karakter olmalı ve iki alan aynı olmalı.", class: "warning" };
      return res.redirect("/profilim");
    }
    // 3) Yeni şifreyi hash'leyip kaydet (düz metin olarak asla kaydedilmez)
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    req.session.message = { text: "Şifren değiştirildi.", class: "success" };
    res.redirect("/profilim");
  } catch (err) { next(err); }
};
