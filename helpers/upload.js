// ============================================================
// helpers/upload.js  →  RESİM YÜKLEME AYARI (multer) (YENİ)
// ------------------------------------------------------------
// Normal formlar (bodyParser) sadece YAZI gönderebilir. Dosya göndermek için form:
//   <form method="post" enctype="multipart/form-data">
//     <input type="file" name="image">
// şeklinde olmalıdır. "multipart/form-data" formatını multer paketi okur.
//
// Hocanın şartı: resim sunucudaki bir KLASÖRE kaydedilecek, veritabanına sadece
// adı ve yolu yazılacak. Bu dosya klasörü ve dosya adını belirler:
//   klasör → public/images/fotogaleri/
//   ad     → <zaman damgası>-<orijinal ad>   (aynı adlı iki dosya birbirini ezmesin diye)
//
// Kullanımı (routes/admin.js ve routes/user.js):
//   router.post("/add/photo", upload.single("image"), controller.post_addPhoto)
//   upload.single("image") → formdaki name="image" alanındaki TEK dosyayı kaydeder,
//   bilgilerini req.file içine koyar (req.file.filename, req.file.size ...).
// ============================================================

const multer = require("multer");
const path = require("path");

// İzin verilen resim türleri ve kaydedilecek uzantıları
const uzantilar = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };

const storage = multer.diskStorage({
  // Dosya nereye kaydedilecek?
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../public/images/fotogaleri"));
  },
  // Dosyanın adı ne olacak?
  filename: (req, file, cb) => {
    // Uzantı dosya adından değil türünden gelir: "x.html" adlı sahte resim .html olarak kaydedilip sayfa gibi açılamaz
    const ext = uzantilar[file.mimetype];                                // ".jpg"
    const base = path.basename(file.originalname, path.extname(file.originalname))
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);           // "vapur-fotografi"
    cb(null, Date.now() + "-" + base + ext);                              // "1734000000000-vapur-fotografi.jpg"
  }
});

// Sadece resim dosyalarına izin ver
function fileFilter(req, file, cb) {
  const izinli = Object.keys(uzantilar);
  if (izinli.includes(file.mimetype)) {
    cb(null, true); // kabul et → req.file dolar
  } else {
    // Reddet ama hata fırlatma: controller bu notu görüp formu mesajla tekrar açar (Validation kalıbı)
    req.fileValidationError = "Sadece resim dosyası yükleyebilirsiniz (jpg, png, webp, gif).";
    cb(null, false); // dosya kaydedilmez, req.file boş kalır
  }
}

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // en fazla 5 MB
});

module.exports = upload;
