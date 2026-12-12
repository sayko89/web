// ============================================================
// controller/gallery.js  →  ADMIN: VAPUR HATLARI ve FOTOĞRAFLAR (YENİ - Resim Galerisi)
// ------------------------------------------------------------
// Bağlantı: routes/admin.js → bu fonksiyonlar → views/admin/list-line.ejs, list-photo.ejs, add-photo.ejs
//
// Fotoğraf yükleme akışı:
//   1) Formda <input type="file" name="image"> + enctype="multipart/form-data"
//   2) routes/admin.js: upload.single("image") dosyayı public/images/fotogaleri/'ye kaydeder
//      ve bilgisini req.file'a koyar
//   3) post_addPhoto: veritabanına SADECE dosya adı ve yolu yazılır
// ============================================================

const fs = require("fs");
const path = require("path");
const Line = require("../models/line");
const Photo = require("../models/photo");
const Users = require("../models/users");
const slugField = require("../helpers/slugfield");
const { uniqueSlug } = require("../helpers/slugfield");
const hataMesaji = require("../helpers/hataMesaji");

// ================= VAPUR HATLARI =================

// GET /admin/list/line → hatları ve her hattın fotoğraf sayısını göster (ekleme formu aynı sayfada)
// ┌ SAVUNMA: listLine
// │ Route     : GET /admin/list/line   (routes/admin.js)
// │ Sonuç     : render → views/admin/list-line.ejs
// └ CSRF token: ekle ve sil formlarında gizli _csrf
exports.listLine = async (req, res, next) => {
  try {
    const message = req.session.message; // silme hatası gibi mesajlar (bir kere gösterilip silinir)
    delete req.session.message;
    // EAGER LOADING: include → tek sorguda (JOIN) hatlar + fotoğrafları birlikte gelir
    const data = await Line.findAll({ include: { model: Photo, attributes: ["id"] }, order: [["name", "ASC"]] });
    res.render("admin/list-line", { title: "Vapur Hatları", contentTitle: "Vapur Hatları", data, message });
  } catch (err) { next(err); }
};

// POST /admin/add/line
// ┌ SAVUNMA: post_addLine
// │ Route     : POST /admin/add/line   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/line
// └ CSRF token: list-line.ejs'teki ekle formunun _csrf'si
exports.post_addLine = async (req, res, next) => {
  try {
    if (!req.body.name || req.body.name.trim() == "") throw new Error("Hat adı boş olamaz.");
    // Aynı isimde hat varsa slug'ın sonuna -2 eklenir (galeri adresi /galeri/:slug tek olsun)
    const url = await uniqueSlug(Line, slugField(req.body.name));
    await Line.create({ name: req.body.name, url: url }); // modeldeki validate burada da çalışır
    res.redirect("/admin/list/line");
  } catch (err) {
    // Form liste sayfasında olduğu için mesaj session ile taşınıp listeye dönülür (hocanın sunumu)
    req.session.message = { text: hataMesaji(err), class: "danger" };
    res.redirect("/admin/list/line");
  }
};

// POST /admin/delete/line → hatta fotoğraf varsa silinmez (RESTRICT ilişkisi)
// ┌ SAVUNMA: post_deleteLine
// │ Route     : POST /admin/delete/line   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/line
// └ CSRF token: list-line.ejs'teki sil formunun _csrf'si
exports.post_deleteLine = async (req, res, next) => {
  try {
    const line = await Line.findByPk(req.body.id);
    if (line) {
      // LAZY LOADING (hocanın sunumu: getBlogs / countBlogs): Line.hasMany(Photo) ilişkisi sayesinde
      // line nesnesine countPhotos() ve getPhotos() metotları otomatik eklenir. Sorgu ancak ihtiyaç olunca çalışır.
      const photoCount = await line.countPhotos();
      if (photoCount > 0) {
        req.session.message = { text: `"${line.name}" hattında ${photoCount} fotoğraf var. Önce fotoğrafları silin.`, class: "warning" };
        return res.redirect("/admin/list/line");
      }
      await line.destroy();
    }
    res.redirect("/admin/list/line");
  } catch (err) {
    // onDelete: "RESTRICT" → bağlı kayıt varsa veritabanı silmeye izin vermez.
    // Hatanın adı (err.name) SequelizeForeignKeyConstraintError olur; catch'te ele alıp mesajla listeye dönüyoruz (hocanın sunumu).
    if (err.name == "SequelizeForeignKeyConstraintError") {
      req.session.message = { text: "Bu hatta fotoğraf olduğu için silinemez. Önce fotoğrafları silin.", class: "warning" };
      return res.redirect("/admin/list/line");
    }
    next(err);
  }
};

// ================= FOTOĞRAFLAR =================

// GET /admin/list/photo → tüm fotoğraflar (onay bekleyenler en üstte)
// ┌ SAVUNMA: listPhoto
// │ Route     : GET /admin/list/photo   (routes/admin.js)
// │ Sonuç     : render → views/admin/list-photo.ejs
// └ CSRF token: onayla ve sil formlarında gizli _csrf
exports.listPhoto = async (req, res, next) => {
  try {
    const data = await Photo.findAll({
      include: [{ model: Line, attributes: ["name"] }, { model: Users, attributes: ["name", "surname"] }],
      order: [["isapproved", "ASC"], ["createdAt", "DESC"], ["id", "DESC"]]
    });
    res.render("admin/list-photo", { title: "Fotoğraflar", contentTitle: "Fotoğraflar", data });
  } catch (err) { next(err); }
};

// GET /admin/add/photo → form; hat seçimi için hatları gönder
// ┌ SAVUNMA: get_addPhoto
// │ Route     : GET /admin/add/photo   (routes/admin.js)
// │ Sonuç     : render → views/admin/add-photo.ejs
// └ CSRF token: dosya formu: token ADRESTE → action="/admin/add/photo?_csrf=<%= csrfToken %>"
exports.get_addPhoto = async (req, res, next) => {
  try {
    const lines = await Line.findAll({ order: [["name", "ASC"]] });
    // values: hata olursa post_addPhoto girilen başlığı ve hattı geri gönderir; ilk açılışta boş
    res.render("admin/add-photo", { title: "Fotoğraf Yükle", contentTitle: "Fotoğraf Yükle", lines, values: {} });
  } catch (err) { next(err); }
};

// POST /admin/add/photo → multer dosyayı kaydetti, biz veritabanına adını ve yolunu yazıyoruz
// ┌ SAVUNMA: post_addPhoto
// │ Route     : POST /admin/add/photo  (önce upload.single("image"))   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/photo
// └ CSRF token: csurf req.query._csrf'yi kontrol eder (multipart olduğu için)
exports.post_addPhoto = async (req, res, next) => {
  try {
    // Doğrulama (hocanın sunumu: throw → catch → formu mesajla tekrar aç)
    if (req.fileValidationError) throw new Error(req.fileValidationError); // upload.js resim olmayan dosyayı reddetti
    if (!req.file) throw new Error("Lütfen bir resim seçin.");
    if (!req.body.title || req.body.title.trim() == "") throw new Error("Başlık boş olamaz.");
    await Photo.create({
      title: req.body.title,
      filename: req.file.filename,
      path: "/static/images/fotogaleri/" + req.file.filename, // tarayıcının açacağı adres
      isapproved: true,               // admin yüklediyse doğrudan onaylı
      lineId: req.body.lineId,
      userId: req.session.userid
    });
    res.redirect("/admin/list/photo");
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => {}); // kayıt olmadıysa diske yazılan dosyayı da sil
    const lines = await Line.findAll({ order: [["name", "ASC"]] });
    res.render("admin/add-photo", {
      title: "Fotoğraf Yükle", contentTitle: "Fotoğraf Yükle", lines,
      message: { text: hataMesaji(err), class: "danger" },
      values: { title: req.body.title, lineId: req.body.lineId }
    });
  }
};

// POST /admin/approve/photo → gözlemcinin yüklediği fotoğrafı onayla
// ┌ SAVUNMA: post_approvePhoto
// │ Route     : POST /admin/approve/photo   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/photo
// └ CSRF token: list-photo.ejs'teki onayla formunun _csrf'si
exports.post_approvePhoto = async (req, res, next) => {
  try {
    const photo = await Photo.findByPk(req.body.id);
    if (photo) { photo.isapproved = true; await photo.save(); }
    res.redirect("/admin/list/photo");
  } catch (err) { next(err); }
};

// POST /admin/delete/photo → hem veritabanı kaydını hem de diskteki dosyayı sil
// ┌ SAVUNMA: post_deletePhoto
// │ Route     : POST /admin/delete/photo   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/photo
// └ CSRF token: list-photo.ejs'teki sil formunun _csrf'si
exports.post_deletePhoto = async (req, res, next) => {
  try {
    const photo = await Photo.findByPk(req.body.id);
    if (photo) {
      const filePath = path.join(__dirname, "../public/images/fotogaleri", photo.filename);
      fs.unlink(filePath, () => {}); // dosya yoksa hata verme, devam et
      await photo.destroy();
    }
    res.redirect("/admin/list/photo");
  } catch (err) { next(err); }
};
