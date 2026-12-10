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

// GET /admin/list/menu → ana menüleri alt menüleriyle listele
// ┌ SAVUNMA: listMenu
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
// ┌ SAVUNMA: get_addMenu
// │ Route     : GET /admin/add/menu   (routes/admin.js)
// │ Sonuç     : render → views/admin/add-menu.ejs
// └ CSRF token: formdaki gizli _csrf
exports.get_addMenu = async (req, res, next) => {
  try {
    const parents = await Menu.findAll({ where: { parentId: null }, order: [["sort", "ASC"]] });
    res.render("admin/add-menu", { title: "Menü Ekle", contentTitle: "Menü Ekle", parents });
  } catch (err) { next(err); }
};

// POST /admin/add/menu
// ┌ SAVUNMA: post_addMenu
// │ Route     : POST /admin/add/menu   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/menu
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.post_addMenu = async (req, res, next) => {
  try {
    await Menu.create({
      title: req.body.title,
      url: slugField(req.body.title),
      link: req.body.link || null,               // boş bırakılırsa içerik sayfası olur
      content: req.body.content || null,
      sort: req.body.sort || 0,
      isactive: req.body.isActive ? true : false,
      parentId: req.body.parentId || null        // "" gelirse ana menü olsun
    });
    res.redirect("/admin/list/menu");
  } catch (err) { next(err); }
};

// GET /admin/edit/menu/:id
// ┌ SAVUNMA: get_editMenu
// │ Route     : GET /admin/edit/menu/:id   (routes/admin.js)
// │ Sonuç     : render → views/admin/edit-menu.ejs
// └ CSRF token: formdaki gizli _csrf
exports.get_editMenu = async (req, res, next) => {
  try {
    const data = await Menu.findByPk(req.params.id);
    if (!data) return next("Menü bulunamadı");
    const parents = await Menu.findAll({ where: { parentId: null }, order: [["sort", "ASC"]] });
    res.render("admin/edit-menu", { title: "Menü Düzelt", contentTitle: "Menü Düzelt", data, parents });
  } catch (err) { next(err); }
};

// POST /admin/edit/menu/:id
// ┌ SAVUNMA: post_editMenu
// │ Route     : POST /admin/edit/menu/:id   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/menu
// └ CSRF token: csurf req.body._csrf'yi kontrol eder
exports.post_editMenu = async (req, res, next) => {
  try {
    const menu = await Menu.findByPk(req.params.id);
    if (!menu) return next("Menü bulunamadı");
    menu.title = req.body.title;
    menu.url = slugField(req.body.title);
    menu.link = req.body.link || null;
    menu.content = req.body.content || null;
    menu.sort = req.body.sort || 0;
    menu.isactive = req.body.isActive ? true : false;
    // Bir menü kendi kendisinin alt menüsü olamaz
    menu.parentId = (req.body.parentId && Number(req.body.parentId) !== menu.id) ? req.body.parentId : null;
    await menu.save();
    res.redirect("/admin/list/menu");
  } catch (err) { next(err); }
};

// POST /admin/delete/menu → alt menüleri varsa önce onları ana menüye çevir, sonra sil
// ┌ SAVUNMA: post_deleteMenu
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
