# Vapurgöz 🚢 — Her vapur, Marmara'nın gözü

Marmara Denizi'ndeki müsilaj ve kirliliği, vapurlardan çekilen fotoğraflarla takip eden bir gözlem portalı.
**YZM309 Web Programlama** dersi final projesi — Safiye Özkan.

Node.js + Express + EJS + MySQL (Sequelize). Klasör yapısı ve dosya isimleri, hocanın
`5ApponSequelizeSlugversion` projesiyle aynı tutuldu.

---

## Kurulum (Mac)

```bash
# 1) MySQL'i kur ve başlat
brew install mysql
brew services start mysql
mysql_secure_installation          # root şifresi belirle

# 2) Veritabanını oluştur
mysql -u root -p
CREATE DATABASE vapurgoz CHARACTER SET utf8mb4 COLLATE utf8mb4_turkish_ci;
exit;

# 3) Projeyi indir ve paketleri kur
git clone https://github.com/sayko89/web.git
cd web
npm install
```

**MySQL Workbench bağlantısı (hocanın önemli dediği kısım):**
Workbench'i aç → `+` ile yeni bağlantı → Connection Name: `vapurgoz`, Hostname: `127.0.0.1`, Port: `3306`,
Username: `root` → **Password: "Store in Vault..."** butonuna bas ve root şifreni bir kez buraya kaydet.
Böylece Workbench her açılışta şifre sormaz, şifreni de unutmazsın. **Test Connection** ile dene.
Sunumda tabloları ve ilişkileri (Foreign Keys sekmesi) buradan gösterebilirsin.

4) `data/config.js` dosyasını aç, `password` satırına kendi MySQL root şifreni yaz.

5) Çalıştır:

```bash
npm start
```

Proje sadece **lokalde** çalışır, deploy gerekmez (hocanın istediği gibi). Terminalde `Veri Tabanına Bağlandı` ve `Sunucu çalışıyor → http://localhost:3000` yazısını görünce tarayıcıdan aç.
İlk çalıştırmada tablolar otomatik oluşur ve örnek veriler eklenir.

| Rol | E-posta | Şifre |
|---|---|---|
| Admin | admin@vapurgoz.com | 123456 |
| Gözlemci | gozlemci@vapurgoz.com | 123456 |
| Ziyaretçi | (giriş yapmadan) | — |

---

## Klasör yapısı

```
index.js                 → Uygulamanın giriş noktası: middleware sırası, router'lar, tablo ilişkileri, sync
data/
  config.js              → Veritabanı bilgileri (şifreni buraya yaz)
  db.js                  → Sequelize bağlantısı
models/                  → Tablolar (her dosya bir tablo)
  usercategory.js        → roller (Admin, Gözlemci)
  users.js               → kullanıcılar
  anc.js                 → haberler/duyurular
  menu.js                → menüler (dinamik site haritası)
  line.js                → vapur hatları
  photo.js               → galeri fotoğrafları (sadece dosya adı + yolu)
  visitor.js             → ziyaretçi sayacı (IP kontrollü)
  dummy-data.js          → ilk veriler
middleware/              → İstek ile controller arasında çalışan fonksiyonlar
  config_Session.js      → oturum (MySQL'de saklanır)
  isAuth.js              → giriş yapmış mı?
  isAdmin.js             → rolü Admin mi?
  isObserver.js          → rolü Gözlemci mi?
  csrf.js                → CSRF token'ını sayfalara gönderir
  visitor.js             → ziyaretçi sayacı (aynı IP 3 saat içinde tekrar sayılmaz)
  online.js              → online kullanıcı işareti
  local.js               → tüm sayfaların ortak verileri (menü, sayaçlar, kullanıcı)
helpers/
  slugfield.js           → başlık → slug
  upload.js              → multer: resmi public/images/fotogaleri'ye kaydeder
  menuTree.js            → menüleri ağaç yapısına çevirir
routes/                  → Hangi adres hangi controller fonksiyonuna gider?
  admin.js  user.js  auth.js
controller/              → Asıl işi yapan fonksiyonlar
  admin.js   → panel, haberler, kullanıcılar
  menu.js    → menü yönetimi
  gallery.js → hatlar ve fotoğraflar (admin)
  user.js    → ziyaretçi sayfaları, site haritası, gözlemci sayfaları
  auth.js    → giriş / çıkış
views/                   → EJS sayfaları
  partials/  user/  admin/  auth/  error.ejs  sitemap-xml.ejs
public/                  → /static adresinden açılan dosyalar
  css/style.css
  images/fotogaleri/     → yüklenen resimler
```

## Bir isteğin yolculuğu

```
Tarayıcı ──► index.js
              │ express.static (css, resim)  → dosya ise doğrudan gönderilir
              │ bodyParser                   → form verisi req.body'ye
              │ session                      → req.session (kim giriş yaptı?)
              │ csurf + csrf.js              → POST'larda token kontrolü
              │ visitor.js                   → ziyaretçi sayacı
              │ online.js                    → online işareti
              │ local.js                     → menüler, sayaçlar → res.locals
              ▼
           routes/*.js  ──►  [isAuth ► isAdmin / isObserver]  ──►  controller/*.js
                                                                     │ await Model.findAll() / create() ...
                                                                     ▼
                                                                  MySQL
                                                                     │
                                                       res.render("klasör/sayfa", { veriler })
                                                                     ▼
                                                               views/*.ejs ──► Tarayıcı
           Hiçbir route eşleşmezse → 404 middleware'i
           next(err) çağrılırsa   → hata middleware'i (4 parametreli)
```

## Kriterler → dosyalar

| Kriter | Nerede? |
|---|---|
| **Site Map** (dinamik) | `models/menu.js`, `helpers/menuTree.js`, `controller/user.js` → `sitemap`, `sitemapXml`, `views/user/sitemap.ejs`. Admin → Menüler'den eklenen her menü, her haber ve her hat haritaya kendiliğinden eklenir. `/site-haritasi` + `/sitemap.xml` |
| **Ziyaretçi Sayacı** | `models/visitor.js`, `middleware/visitor.js` — veritabanında, IP kontrollü (3 saat) |
| **Online Kullanıcı** | `middleware/online.js`, `middleware/local.js` — son 5 dakikada aktif oturumlar (Sessions tablosu) |
| **Duyuru-Haber** | `models/anc.js`, `controller/admin.js` (ekle/düzelt/sil), `/haberler`, `/haber/:slug` |
| **Resim Galerisi** | `helpers/upload.js` (multer), `models/photo.js`, `controller/gallery.js`, `views/user/gallery.ejs` (lightbox + hat filtresi), ana sayfada slider |
| **Admin Panel + Yetki** | `/admin` (`routes/admin.js` → `router.use(isAuth, isAdmin)`), 3 kullanıcı türü: Admin, Gözlemci (giriş yapınca "Gözlem yükle", "Gözlemlerim" ve "Profilim" açılır), Ziyaretçi. Admin kullanıcı ekleyip rol atayabilir |
| **CSRF** | `csurf` (index.js) + `middleware/csrf.js`; tüm POST formlarında `_csrf` (dosya yükleme formlarında adreste) |
| **Slugify** | `helpers/slugfield.js`; kullanıcı tarafı linkleri: `/haber/:slug`, `/galeri/:slug`, `/sayfa/:slug` |

## Savunma

Hocanın soru tipleri ("şu sayfanın route'unu aç, token nerede, nerede render ediliyor, controller nerede?") için
hazır cevaplar: **[SAVUNMA.md](SAVUNMA.md)**. Ayrıca her controller fonksiyonunun üstünde route / render / CSRF
bilgisini veren bir **SAVUNMA** kutusu, her route dosyasının başında da **ADRES HARİTASI** var.

## Sık karşılaşılan sorunlar

- **`Veri tabanına bağlanılamadı: Access denied`** → `data/config.js` içindeki şifre yanlış.
- **`Unknown database 'vapurgoz'`** → Kurulumdaki 2. adımı (CREATE DATABASE) yap.
- **Tüm verileri silip baştan başlamak** → `index.js`'te `db.sync({ alter: true })` satırını bir kez `db.sync({ force: true })` yap, çalıştır, sonra geri al.
