// ============================================================
// controller/menu.js  →  ADMIN: MENÜ YÖNETİMİ (YENİ - dinamik site haritası için)
// ------------------------------------------------------------
// Bağlantı: routes/admin.js → bu fonksiyonlar → views/admin/*-menu.ejs
// Admin burada menü eklediğinde/sildiğinde:
//   - üst menü çubuğu (navbar)
//   - site haritası (/site-haritasi)
//   - /sitemap.xml
// hiçbir kod değişmeden kendiliğinden güncellenir. Çünkü üçü de menus tablosundan okunur.
// ============================================================

const Menu = require("../models/menu");
const slugField = require("../helpers/slugfield");
const { uniqueSlug } = require("../helpers/slugfield");
const hataMesaji = require("../helpers/hataMesaji");

// GET /admin/list/menu → ana menüleri alt menüleriyle listele
// ┌ listMenu
// │ Route     : GET /admin/list/menu   (routes/admin.js)
// │ Sonuç     : render → views/admin/list-menu.ejs
// └ CSRF token: sil formlarında gizli _csrf
exports.listMenu = async (req, res, next) => {
  try {
    const data = await Menu.findAll({
      where: { parentId: null },
      include: { model: Menu, as: "children" },
      order: [["sort", "ASC"], [{ model: Menu, as: "children" }, "sort", "ASC"]]
    });
    res.render("admin/list-menu", { title: "Menüler", contentTitle: "Menüler", data });
  } catch (err) { next(err); }
};

// GET /admin/add/menu → form; "üst menü" seçimi için ana menüleri gönder
// ┌ get_addMenu
// │ Route     : GET /admin/add/menu   (routes/admin.js)
// │ Sonuç     : render → views/admin/add-menu.ejs
// └ CSRF token: formdaki gizli _csrf
exports.get_addMenu = async (req, res, next) => {
  try {
    const parents = await Menu.findAll({ where: { parentId: null }, order: [["sort", "ASC"]] });
    res.render("admin/add-menu", { title: "Menü Ekle", contentTitle: "Menü Ekle", parents, values: {} });
  } catch (err) { next(err); }
};

// POST /admin/add/menu
// ┌ post_addMenu
// │ Route     : POST /admin/add/menu   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/menu
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.post_addMenu = async (req, res, next) => {
  try {
    if (!req.body.title || req.body.title.trim() == "") throw new Error("Menü adı boş olamaz.");
    await Menu.create({ // modeldeki validate kuralı burada da çalışır
      title: req.body.title,
      url: await uniqueSlug(Menu, slugField(req.body.title)), // aynı adda menü varsa -2 eklenir
      link: req.body.link || null,               // boş bırakılırsa içerik sayfası olur
      content: req.body.content || null,
      sort: req.body.sort || 0,
      isactive: req.body.isActive ? true : false,
      parentId: req.body.parentId || null        // "" gelirse ana menü olsun
    });
    res.redirect("/admin/list/menu");
  } catch (err) {
    // Hata olursa form mesajla ve girilen bilgilerle tekrar açılır
    const parents = await Menu.findAll({ where: { parentId: null }, order: [["sort", "ASC"]] });
    res.render("admin/add-menu", {
      title: "Menü Ekle", contentTitle: "Menü Ekle", parents,
      message: { text: hataMesaji(err), class: "danger" },
      values: { title: req.body.title, link: req.body.link, content: req.body.content, sort: req.body.sort,
                isActive: req.body.isActive, parentId: req.body.parentId }
    });
  }
};

// GET /admin/edit/menu/:id
// ┌ get_editMenu
// │ Route     : GET /admin/edit/menu/:id   (routes/admin.js)
// │ Sonuç     : render → views/admin/edit-menu.ejs
// └ CSRF token: formdaki gizli _csrf
exports.get_editMenu = async (req, res, next) => {
  try {
    const data = await Menu.findByPk(req.params.id);
    if (!data) return next(); // kayıt yok → 404 middleware'i
    const parents = await Menu.findAll({ where: { parentId: null }, order: [["sort", "ASC"]] });
    res.render("admin/edit-menu", { title: "Menü Düzelt", contentTitle: "Menü Düzelt", data, parents });
  } catch (err) { next(err); }
};

// POST /admin/edit/menu/:id
// ┌ post_editMenu
// │ Route     : POST /admin/edit/menu/:id   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/menu
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.post_editMenu = async (req, res, next) => {
  let menu;
  try {
    menu = await Menu.findByPk(req.params.id);
  } catch (err) { return next(err); } // veritabanı hatası → hata middleware'i
  if (!menu) return next(); // kayıt yok → 404 middleware'i
  try {
    if (!req.body.title || req.body.title.trim() == "") throw new Error("Menü adı boş olamaz.");
    // Site menüsü iki seviyelidir (ana menü → alt menü). Alt menüsü olan bir menü başka menünün altına
    // taşınırsa kendi alt menüleri üçüncü seviyede kalır ve hiçbir yerde görünmez → izin verme.
    if (req.body.parentId && await Menu.count({ where: { parentId: menu.id } }) > 0) {
      throw new Error("Bu menünün alt menüleri var. Önce onları başka bir menüye taşıyın.");
    }
    menu.title = req.body.title;
    menu.url = await uniqueSlug(Menu, slugField(req.body.title), menu.id); // kendi slug'ı çakışma sayılmaz
    menu.link = req.body.link || null;
    menu.content = req.body.content || null;
    menu.sort = req.body.sort || 0;
    menu.isactive = req.body.isActive ? true : false;
    menu.parentId = (req.body.parentId && Number(req.body.parentId) !== menu.id) ? req.body.parentId : null;
    await menu.save();
    res.redirect("/admin/list/menu");
  } catch (err) {
    const parents = await Menu.findAll({ where: { parentId: null }, order: [["sort", "ASC"]] });
    res.render("admin/edit-menu", {
      title: "Menü Düzelt", contentTitle: "Menü Düzelt", parents,
      message: { text: hataMesaji(err), class: "danger" },
      data: { id: menu.id, title: req.body.title, link: req.body.link, content: req.body.content, sort: req.body.sort,
              isactive: req.body.isActive ? true : false, parentId: req.body.parentId ? Number(req.body.parentId) : null }
    });
  }
};

// POST /admin/delete/menu → alt menüleri varsa önce onları ana menüye çevir, sonra sil
// ┌ post_deleteMenu
// │ Route     : POST /admin/delete/menu   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/menu
// └ CSRF token: list-menu.ejs'teki sil formunun _csrf'si
exports.post_deleteMenu = async (req, res, next) => {
  try {
    const menu = await Menu.findByPk(req.body.id);
    if (menu) {
      await Menu.update({ parentId: null }, { where: { parentId: menu.id } });
      await menu.destroy();
    }
    res.redirect("/admin/list/menu");
  } catch (err) { next(err); }
};
