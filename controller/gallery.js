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

// ================= VAPUR HATLARI =================

// GET /admin/list/line → hatları ve her hattın fotoğraf sayısını göster (ekleme formu aynı sayfada)
exports.listLine = async (req, res, next) => {
  try {
    const data = await Line.findAll({ include: { model: Photo, attributes: ["id"] }, order: [["name", "ASC"]] });
    res.render("admin/list-line", { title: "Vapur Hatları", contentTitle: "Vapur Hatları", data });
  } catch (err) { next(err); }
};

// POST /admin/add/line
exports.post_addLine = async (req, res, next) => {
  try {
    await Line.create({ name: req.body.name, url: slugField(req.body.name) });
    res.redirect("/admin/list/line");
  } catch (err) { next(err); }
};

// POST /admin/delete/line → hatta fotoğraf varsa silinmez (RESTRICT ilişkisi)
exports.post_deleteLine = async (req, res, next) => {
  try {
    const line = await Line.findByPk(req.body.id);
    if (line) await line.destroy();
    res.redirect("/admin/list/line");
  } catch (err) {
    next("Bu hatta fotoğraf olduğu için silinemez. Önce fotoğrafları silin.");
  }
};

// ================= FOTOĞRAFLAR =================

// GET /admin/list/photo → tüm fotoğraflar (onay bekleyenler en üstte)
exports.listPhoto = async (req, res, next) => {
  try {
    const data = await Photo.findAll({
      include: [{ model: Line, attributes: ["name"] }, { model: Users, attributes: ["name", "surname"] }],
      order: [["isapproved", "ASC"], ["createdAt", "DESC"]]
    });
    res.render("admin/list-photo", { title: "Fotoğraflar", contentTitle: "Fotoğraflar", data });
  } catch (err) { next(err); }
};

// GET /admin/add/photo → form; hat seçimi için hatları gönder
exports.get_addPhoto = async (req, res, next) => {
  try {
    const lines = await Line.findAll({ order: [["name", "ASC"]] });
    res.render("admin/add-photo", { title: "Fotoğraf Yükle", contentTitle: "Fotoğraf Yükle", lines });
  } catch (err) { next(err); }
};

// POST /admin/add/photo → multer dosyayı kaydetti, biz veritabanına adını ve yolunu yazıyoruz
exports.post_addPhoto = async (req, res, next) => {
  try {
    if (!req.file) return next("Lütfen bir resim seçin.");
    await Photo.create({
      title: req.body.title,
      filename: req.file.filename,
      path: "/static/images/fotogaleri/" + req.file.filename, // tarayıcının açacağı adres
      isapproved: true,               // admin yüklediyse doğrudan onaylı
      lineId: req.body.lineId,
      userId: req.session.userid
    });
    res.redirect("/admin/list/photo");
  } catch (err) { next(err); }
};

// POST /admin/approve/photo → gözlemcinin yüklediği fotoğrafı onayla
exports.post_approvePhoto = async (req, res, next) => {
  try {
    const photo = await Photo.findByPk(req.body.id);
    if (photo) { photo.isapproved = true; await photo.save(); }
    res.redirect("/admin/list/photo");
  } catch (err) { next(err); }
};

// POST /admin/delete/photo → hem veritabanı kaydını hem de diskteki dosyayı sil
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
