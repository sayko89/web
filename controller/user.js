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

// ---------------- ANA SAYFA ----------------
// GET /  → slider için son fotoğraflar + son 3 haber
exports.homePage = async (req, res, next) => {
  try {
    const photos = await Photo.findAll({
      where: { isapproved: true }, include: Line, order: [["createdAt", "DESC"]], limit: 5
    });
    const news = await Anc.findAll({ where: { isactive: true }, order: [["createdAt", "DESC"]], limit: 3 });
    const lines = await Line.findAll({ order: [["name", "ASC"]] });
    res.render("user/index", { title: "Vapurgöz", photos, news, lines });
  } catch (err) { next(err); }
};

// ---------------- HABERLER ----------------
// GET /haberler → sadece aktif (isactive = true) haberler
exports.newsList = async (req, res, next) => {
  try {
    const news = await Anc.findAll({ where: { isactive: true }, order: [["createdAt", "DESC"]] });
    res.render("user/news-list", { title: "Haberler", news });
  } catch (err) { next(err); }
};

// GET /haber/:slug → slug'a göre tek haber
// Hocanın user.js'indeki viewAnc ile aynı mantık: url kolonunda slug aranır.
exports.newsDetail = async (req, res, next) => {
  try {
    const anc = await Anc.findOne({ where: { url: req.params.slug, isactive: true } });
    if (!anc) return next(); // bulunamazsa 404 middleware'ine düşsün
    res.render("user/news-detail", { title: anc.title, anc });
  } catch (err) { next(err); }
};

// ---------------- GALERİ ----------------
// GET /galeri        → tüm onaylı fotoğraflar
// GET /galeri/:slug  → sadece o hattın fotoğrafları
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

    const photos = await Photo.findAll({ where, include: Line, order: [["createdAt", "DESC"]] });
    res.render("user/gallery", {
      title: activeLine ? activeLine.name + " Galerisi" : "Galeri", photos, lines, activeLine
    });
  } catch (err) { next(err); }
};

// ---------------- MENÜ İÇERİK SAYFALARI ----------------
// GET /sayfa/:slug → admin'in menüler kısmından eklediği içerik sayfası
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
  const news = await Anc.findAll({ where: { isactive: true }, order: [["createdAt", "DESC"]] });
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
exports.sitemap = async (req, res, next) => {
  try {
    const tree = await buildSitemap();
    res.render("user/sitemap", { title: "Site Haritası", tree });
  } catch (err) { next(err); }
};

// GET /sitemap.xml → arama motorları için XML (aynı veriden üretilir)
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
exports.get_upload = async (req, res, next) => {
  try {
    const lines = await Line.findAll({ order: [["name", "ASC"]] });
    res.render("user/observer-upload", { title: "Gözlem Yükle", lines });
  } catch (err) { next(err); }
};

// POST /gozlem/yukle → multer dosyayı kaydetti; gözlem ONAYSIZ kaydedilir, admin onaylayınca yayınlanır
exports.post_upload = async (req, res, next) => {
  try {
    if (!req.file) return next("Lütfen bir resim seçin.");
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
  } catch (err) { next(err); }
};

// GET /gozlemlerim → giriş yapan kullanıcının kendi yüklediği fotoğraflar
exports.myPhotos = async (req, res, next) => {
  try {
    const message = req.session.message;
    delete req.session.message;
    const photos = await Photo.findAll({
      where: { userId: req.session.userid }, include: Line, order: [["createdAt", "DESC"]]
    });
    res.render("user/observer-list", { title: "Gözlemlerim", photos, message });
  } catch (err) { next(err); }
};
