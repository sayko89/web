# Vapurgöz 🚢 — Her vapur, Marmara'nın gözü

Marmara Denizi'ndeki müsilaj ve kirliliği, vapurlardan çekilen fotoğraflarla takip eden bir gözlem portalı.
**YZM309 Web Programlama** dersi final projesi — Safiye Özkan.

Node.js + Express + EJS + MySQL (Sequelize). Klasör yapısı ve dosya isimleri, hocanın
`5ApponSequelizeSlugversion` projesiyle aynı tutuldu.

---

## Kurulum (Windows)

1. **Node.js:** https://nodejs.org → **LTS** sürümünü indir ve kur. PowerShell'de `node -v` yazınca sürüm görünmeli.
2. **MySQL Server:** https://dev.mysql.com/downloads/mysql/ → **Windows (x86, 64-bit), MSI Installer** → indir, kur.
   Kurulumun sonunda açılan **MySQL Configurator**'da root şifresini belirle (**not al!**), "Configure MySQL Server as a Windows Service"
   seçili kalsın (bilgisayar açılınca MySQL kendiliğinden başlar). Diğer ayarlar varsayılan kalabilir (port 3306).
3. **MySQL Workbench:** https://dev.mysql.com/downloads/workbench/ → indir, kur.
   Workbench'i aç → **Local instance MySQL** bağlantısına tıkla (yoksa `+` ile ekle: Hostname `127.0.0.1`, Username `root`)
   → Password: **Store in Vault...** → şifreni gir → **Test Connection**.
4. **Veritabanını oluştur:** Workbench'te yeni sorgu sekmesine yaz ve ⚡ ile çalıştır:
   ```sql
   CREATE DATABASE vapurgoz CHARACTER SET utf8mb4 COLLATE utf8mb4_turkish_ci;
   ```
5. **Projeyi indir:** GitHub'da **Code → Download ZIP** ile indirip bir klasöre çıkar
   (ya da Git kuruluysa: `git clone https://github.com/sayko89/web.git`).
6. **Paketleri kur:** Proje klasörünü VS Code ile aç → Terminal → New Terminal:
   ```bash
   npm install
   ```
7. **Şifreni yaz:** `data/config.js` dosyasında `SIFRENI_YAZ` yerine MySQL root şifreni yaz.
8. **Çalıştır:**
   ```bash
   npm start
   ```

| Rol | E-posta | Şifre |
|---|---|---|
| Admin | admin@vapurgoz.com | 123456 |
| Editör | editor@vapurgoz.com | 123456 |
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
  isPanel.js             → admin paneline girebilir mi? (Admin + Editör)
  isAdmin.js             → rolü Admin mi? (kullanıcılar, menüler)
  isObserver.js          → rolü Gözlemci mi?
  csrf.js                → CSRF token'ını form sayfalarına gönderir (routes'ta GET'lere eklenir)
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
  partials/  user/  admin/  auth/  error/ (404, 403, 500)  sitemap-xml.ejs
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
              │ csurf                        → POST'larda token kontrolü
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
| **Şifreleme** | `bcryptjs` (bcrypt ile aynı kullanım, Windows'ta kurulum sorunu çıkarmaz) |
| **Admin Panel + Yetki** | `/admin` (`routes/admin.js` → `router.use(isAuth, isAdmin)`), 4 kullanıcı türü: Admin (her şey), Editör (admin panelinde sadece haber ve fotoğraf), Gözlemci (giriş yapınca "Gözlem yükle", "Gözlemlerim" ve "Profilim" açılır), Ziyaretçi. Admin kullanıcı ekleyip rol atayabilir |
| **CSRF** | `csurf` (index.js) + `middleware/csrf.js`; tüm POST formlarında `_csrf` (dosya yükleme formlarında adreste) |
| **Slugify** | `helpers/slugfield.js`; kullanıcı tarafı linkleri: `/haber/:slug`, `/galeri/:slug`, `/sayfa/:slug` |

## Savunma

Hocanın soru tipleri ("şu sayfanın route'unu aç, token nerede, nerede render ediliyor, controller nerede?") için
hazır cevaplar: **[SAVUNMA.md](SAVUNMA.md)**. Ayrıca her controller fonksiyonunun üstünde route / render / CSRF
bilgisini veren bir **SAVUNMA** kutusu, her route dosyasının başında da **ADRES HARİTASI** var.

## Sık karşılaşılan sorunlar

- **PowerShell'de `npm` çalışmıyor (\"running scripts is disabled\")** → VS Code terminalinde üstteki `+` yanındaki oktan **Command Prompt** seç ve komutları orada çalıştır.
- **`Veri tabanına bağlanılamadı: Access denied`** → `data/config.js` içindeki şifre yanlış.
- **`Unknown database 'vapurgoz'`** → Kurulumdaki 2. adımı (CREATE DATABASE) yap.
- **Tüm verileri silip baştan başlamak** → `index.js`'te `db.sync({ alter: true })` satırını bir kez `db.sync({ force: true })` yap, çalıştır, sonra geri al.
