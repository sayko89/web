// ============================================================
// models/dummy-data.js  →  İLK VERİLER (hocanın dummy-data.js dosyası)
// ------------------------------------------------------------
// Proje ilk kez çalıştığında tablolar boş olur. Bu dosya:
//   roller, kullanıcılar, menüler, vapur hatları, haberler ve örnek fotoğrafları ekler.
// index.js'te db.sync()'ten SONRA çağrılır (önce tablolar oluşmalı).
//
// İlk veriler sadece usercategories tablosu BOŞSA eklenir. Böylece sunucu her yeniden
// başladığında aynı veriler tekrar tekrar eklenmez.
// Editör ve Gözlemci'nin ikişer haberi (demoHaberler) bir kez eklenir; dolu veritabanına da gelir.
//
// Giriş bilgileri:
//   Admin    → admin@vapurgoz.com    / 123456
//   Editör   → editor@vapurgoz.com   / 123456
//   Gözlemci → gozlemci@vapurgoz.com / 123456
// ============================================================

const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs"); // bcrypt ile aynı kullanım; saf JavaScript olduğu için Windows'ta kurulum sorunu çıkarmaz
const slugField = require("../helpers/slugfield");
const userCategory = require("./usercategory");
const Users = require("./users");
const Anc = require("./anc");
const Menu = require("./menu");
const Line = require("./line");
const Photo = require("./photo");

// ilkVeriler: sadece tablolar BOŞKEN çalışır (projenin ilk açılışı)
async function ilkVeriler() {

  // ---------- 1) ROLLER ----------
  // create = build + save (tek adımda ekler)
  const adminRole = await userCategory.create({ categoryname: "Admin" });
  const editorRole = await userCategory.create({ categoryname: "Editör" });
  const observerRole = await userCategory.create({ categoryname: "Gözlemci" });

  // ---------- 2) KULLANICILAR ----------
  // bcrypt.hash(şifre, 10) → 10 "salt round": şifre 2^10 kez karıştırılır.
  // await yazmazsak hash bitmeden kayıt yapılmaya çalışılır.
  const admin = await Users.create({
    name: "Safiye", surname: "Özkan", email: "admin@vapurgoz.com",
    password: await bcrypt.hash("123456", 10), usercategoryId: adminRole.id
  });
  await Users.create({
    name: "Ece", surname: "Editör", email: "editor@vapurgoz.com",
    password: await bcrypt.hash("123456", 10), usercategoryId: editorRole.id
  });
  await Users.create({
    name: "Deniz", surname: "Gözcü", email: "gozlemci@vapurgoz.com",
    password: await bcrypt.hash("123456", 10), usercategoryId: observerRole.id
  });

  // ---------- 3) MENÜLER (dinamik site haritasının kaynağı) ----------
  // link dolu olanlar sabit sayfalara gider, link'i boş olanlar /sayfa/<url> içerik sayfasıdır.
  await Menu.create({ title: "Ana Sayfa", url: "ana-sayfa", link: "/", sort: 1 });
  await Menu.create({ title: "Haberler", url: "haberler", link: "/haberler", sort: 2 });
  await Menu.create({ title: "Galeri", url: "galeri", link: "/galeri", sort: 3 });
  // "about" değişkenini tutuyoruz çünkü alt menüler onun id'sine bağlanacak
  const about = await Menu.create({ title: "Hakkımızda", url: "hakkimizda", link: null, sort: 4,
    content: "<p><strong>Vapurgöz</strong>, İstanbul vapurlarından çekilen fotoğraflarla Marmara Denizi'ndeki müsilaj ve kirliliği takip eden bir vatandaş bilimi platformudur.</p><p>Sloganımız: <em>Her vapur, Marmara'nın gözü.</em></p>" +
      "<h3>Fotoğraf kaynakları</h3><p>Boğaz'da bir şehir hattı vapuru: <a href=\"https://commons.wikimedia.org/wiki/File:Emin_Kul.jpg\">Wikimedia Commons, File:Emin_Kul.jpg</a> (serbest lisans; fotoğrafçı ve lisans bilgisi kaynak sayfada). Diğer fotoğraflar Vapurgöz gözlemcilerine aittir.</p>" });
  // Alt menüler: parentId = üst menünün id'si
  // bulkCreate = birden fazla kaydı tek seferde ekler.
  await Menu.bulkCreate([
    { title: "Projenin Amacı", url: "projenin-amaci", parentId: about.id, sort: 1,
      content: "<p>Vapur yolcularının çektiği fotoğrafları hat hat toplayarak deniz yüzeyindeki değişimi görünür kılmak.</p>" },
    { title: "Nasıl Gözlemci Olunur?", url: "nasil-gozlemci-olunur", parentId: about.id, sort: 2,
      content: "<p>Gözlemci hesabıyla giriş yapan kullanıcılar <em>Gözlem Yükle</em> menüsünden fotoğraf gönderebilir. Fotoğraflar admin onayından sonra galeride yayınlanır.</p>" },
    { title: "Site Haritası", url: "site-haritasi", link: "/site-haritasi", sort: 5 }
  ]);

  // ---------- 4) VAPUR HATLARI ----------
  const lineNames = ["Kadıköy – Eminönü", "Üsküdar – Beşiktaş", "Kabataş – Adalar", "Karaköy – Haydarpaşa"];
  const lines = [];
  for (const name of lineNames) {
    lines.push(await Line.create({ name, url: slugField(name) }));
  }

  // ---------- 5) HABERLER ----------
  // Gerçek haberlerden derlendi; her haberin sonunda kaynağı var.
  // Dizi en eskiden en yeniye sıralı: sitede en yeni haber en üstte görünür (createdAt DESC).
  const newsData = [
    { title: "Marmara Denizi Koruma Eylem Planı: 22 madde, 5 yıl sonra",
      exp: "<p>Müsilajın Marmara'yı kapladığı 2021 yılında, 6 Haziran'da 22 maddelik <strong>Marmara Denizi Koruma Eylem Planı</strong> açıklandı. 8 Haziran'da ise İstanbul başta olmak üzere kıyı kentlerinde eş zamanlı deniz temizliği başlatıldı.</p>" +
           "<p>Uzmanlara göre sorun planın kâğıt üzerinde kalması. Prof. Dr. Mustafa Sarı, eylem planı etkin şekilde uygulanamadığı için denizin kirlilik yükünün azaltılamadığını ve müsilajın yeniden Marmara'yı tehdit eder hale geldiğini söylüyor. Çevre kuruluşları da uygulanmayan maddelerin hayata geçirilmesi için kampanya yürütüyor.</p>" +
           "<p class=\"small\">Kaynaklar: <a href=\"https://bianet.org/haber/musilaj-temizlik-seferberligi-baslatildi-245380\">bianet</a>, <a href=\"https://www.cnnturk.com/turkiye/haber-kabus-geri-mi-donuyor-uzman-isimden-musilaj-uyarisi-2173125\">CNN Türk</a>, <a href=\"https://www.greenpeace.org/turkey/blog/cevre-stklarindan-marmara-denizi-havzasi-icin-hayati-cagri-ya-denizbogulursa-kampanyasi-basliyor/\">Greenpeace Türkiye</a></p>" },
    { title: "Müsilaj yüzeyde görünmese de derinlerde sürüyor",
      exp: "<p>Doç. Dr. Efsun Dindar'a göre müsilaj 2021'den beri Marmara'dan tamamen çekilmedi: dönem dönem yüzeye çıkıyor, kış aylarında ise 10 ile 20 metre derinlikte varlığını sürdürüyor.</p>" +
           "<p>Gemlik Körfezi'nde Kumla ve Karacaali sahillerinde görülen alg patlaması da yeni bir müsilaj döneminin habercisi olabilir. Dindar'a göre alg patlaması, o bölgede organik kirliliğin yüksek olduğunun işareti.</p>" +
           "<p class=\"small\">Kaynak: <a href=\"https://hurriyet.com.tr/gundem/doc-dr-efsun-dindardan-marmaradaki-alg-patlamasina-iliskin-aciklama-43210876\">Hürriyet</a></p>" },
    { title: "Marmara ısınıyor: deniz suyu sıcaklığı gündemde",
      exp: "<p>Marmara Denizi'nde su sıcaklığının son 50 yılda yaklaşık 2,5 derece arttığı ve bunun müsilaj riskini büyüttüğü belirtiliyor.</p>" +
           "<p>Marmara Belediyeler Birliği de bu yıl 8 Haziran Marmara Denizi Günü kapsamındaki farkındalık etkinliklerini \"Deniz Suyu Sıcaklığı\" temasıyla düzenledi.</p>" +
           "<p class=\"small\">Kaynaklar: <a href=\"https://www.gzt.com/hayat/uzmanlardan-deniz-suyu-uyarisi-marmara-denizinde-su-sicakligindaki-50-yillik-artis-25-dereceyi-buldu-yasam-haberleri-4239754\">gzt</a>, <a href=\"https://bianet.org/etiket/marmara-denizi-21927\">bianet</a></p>" },
    { title: "Müsilaj yeniden başladı: balıkçılar ağlarında balık yerine müsilaj çekiyor",
      exp: "<p>Marmara Denizi üzerine çalışmalarıyla tanınan Prof. Dr. Mustafa Sarı, \"Korktuğumuz müsilaj yeniden başladı\" uyarısında bulundu. Sarı'ya göre Marmara'nın iki katmanlı ve durağan su yapısı müsilaja zemin hazırlıyor; son yıllarda rüzgâr hızı ve yönündeki değişimler de etkili oluyor.</p>" +
           "<p>Sarı, Marmara Denizi Eylem Planı'nın yenilenmesi çağrısı yaptı. Vapurgöz gözlemcilerinin hatlardan gönderdiği fotoğraflar, yüzeydeki değişimi takip etmek için bu dönemde daha da önemli.</p>" +
           "<p class=\"small\">Kaynaklar: <a href=\"https://www.ntv.com.tr/gundem/denizdeki-tehlike-buyuyor-balikcilar-balik-yerine-musilaj-cekiyor-1751414\">NTV</a>, <a href=\"https://www.ntv.com.tr/turkiye/denizin-altinda-sessiz-tehlike-musilaj-marmaraya-geri-dondu-1751235\">NTV</a></p>" }
  ];
  for (const n of newsData) {
    await Anc.create({ ...n, isactive: true, url: slugField(n.title), userId: admin.id });
  }

  // ---------- 6) BAŞLANGIÇ FOTOĞRAFI ----------
  // Dosya public/images/fotogaleri/ klasöründe duruyor (Wikimedia Commons'tan, serbest lisanslı).
  // Veritabanına resmin kendisi değil, sadece adı ve yolu yazılıyor (hocanın şartı).
  // Diğer fotoğraflar admin panelinden (Fotoğraflar → Fotoğraf yükle) yüklenecek.
  const filename = "bogazda-sehir-hatti-vapuru.jpg";
  await Photo.create({
    title: "Boğaz'da bir şehir hattı vapuru",
    filename, path: `/static/images/fotogaleri/${filename}`,
    isapproved: true,
    lineId: lines.find(l => l.name.startsWith("Üsküdar")).id, // Üsküdar – Beşiktaş hattı
    userId: admin.id
  });

  console.log("İlk veriler eklendi (admin@vapurgoz.com / 123456)");
}

// ------------------------------------------------------------
// demoHaberler: Editör ve Gözlemci hesaplarına ikişer haber.
// Amaç sunumda göstermek:
//   - Editör panelde SADECE kendi 2 haberini görür (kullanıcıya göre yetki).
//   - Admin, haber düzenle sayfasındaki "Yazan kişi" listesinde mevcut yazarı seçili görür ve değiştirebilir.
// Veritabanı zaten doluysa ilkVeriler çalışmadığı için bunlar ayrı fonksiyonda.
// Sadece bir kez çalışır (aşağıdaki populate → işaret dosyası); çalışırken de url'e (slug) bakıp
// zaten var olan haberi tekrar eklemez.
// Tarihleri gerçek haberlerden eski verildi → ana sayfadaki "son haberler"de gerçek haberler üstte kalır.
// ------------------------------------------------------------
async function demoHaberler() {
  const editor = await Users.findOne({ where: { email: "editor@vapurgoz.com" } });
  const observer = await Users.findOne({ where: { email: "gozlemci@vapurgoz.com" } });

  const demo = [
    { yazar: editor, tarih: "2026-12-01T10:00:00",
      title: "Galeri artık vapur hatlarına göre ayrılıyor",
      exp: "<p>Vapurgöz galerisinde fotoğraflar artık çekildikleri vapur hattına göre listeleniyor. Galeri sayfasının üstündeki hat düğmelerinden birini seçtiğinizde yalnızca o hattan gönderilen gözlemler görünür.</p>" +
           "<p>Bir fotoğrafa tıkladığınızda büyük boyutta açılır; oklarla aynı hattın diğer fotoğraflarına geçebilirsiniz.</p>" },
    { yazar: editor, tarih: "2026-12-02T10:00:00",
      title: "Gözlemci kaydı açıldı: siz de fotoğraf gönderebilirsiniz",
      exp: "<p>Vapurla yolculuk yapan herkes Vapurgöz'e gözlemci olarak katılabilir. Üst menüdeki <strong>Kayıt ol</strong> düğmesinden hesap açtıktan sonra <em>Gözlem yükle</em> menüsünden fotoğraf gönderebilirsiniz.</p>" +
           "<p>Gönderilen fotoğraflar editörlerimiz tarafından kontrol edilip onaylandıktan sonra galeride yayınlanır.</p>" },
    { yazar: observer, tarih: "2026-12-03T10:00:00",
      title: "Gözlemci notu: Fotoğraf çekerken nelere dikkat ediyorum?",
      exp: "<p>Deniz yüzeyini çekerken vapurun güvertesinde, korkuluğa yakın ama güvenli bir yerde duruyorum. Fotoğrafı mümkün olduğunca suya dik açıyla çekmek, yüzeydeki lekeleri ve köpüğü daha net gösteriyor.</p>" +
           "<p>Fotoğrafı yüklerken başlığa hangi iskele arasında çektiğimi yazıyorum; böylece gözlemin yeri daha kolay anlaşılıyor.</p>" },
    { yazar: observer, tarih: "2026-12-04T10:00:00",
      title: "Gözlemci notu: Hangi saatlerde çekmek daha verimli?",
      exp: "<p>Güneşin tam tepede olduğu saatlerde su yüzeyi çok parlıyor ve yansıma ayrıntıları kapatıyor. Benim deneyimime göre sabah ve akşamüstü seferlerinde çekilen fotoğraflarda yüzey daha net görünüyor.</p>" +
           "<p>Rüzgârlı günlerde dalga yüzeyi bozduğu için aynı noktadan birkaç fotoğraf çekip en neti gönderiyorum.</p>" }
  ];

  for (const h of demo) {
    if (!h.yazar) continue; // hesap silinmiş ya da e-postası değişmişse atla
    const url = slugField(h.title);
    const varMi = await Anc.findAll({ where: { url: url }, raw: true });
    if (varMi.length > 0) continue; // daha önce eklenmiş, tekrar ekleme
    await Anc.create({
      title: h.title, exp: h.exp, isactive: true, url: url,
      userId: h.yazar.id,
      createdAt: new Date(h.tarih) // haberin tarihi (gerçek haberlerden eski)
    });
  }
}

// index.js → await dummyData()
// Demo haberler SADECE BİR KEZ eklensin diye işaret dosyası (data/.demo-haberler-eklendi, GitHub'a gitmez).
// Veritabanı boşsa: ilk veriler + demo haberler her zaman eklenir.
// Veritabanı doluysa: işaret dosyası yoksa demo haberler bir kez eklenir; dosya varsa hiç bakılmaz.
// Böylece admin bir demo haberi silerse ya da başlığını değiştirirse sunucu yeniden açıldığında
// haber geri gelmez / ikinci kez eklenmez.
const isaretDosyasi = path.join(__dirname, "../data/.demo-haberler-eklendi");

async function populate() {
  const categoryCount = await userCategory.count();
  if (categoryCount == 0) {
    // Boş veritabanı (ilk kurulum ya da veritabanı silinip yeniden açıldı): her şeyi ekle
    await ilkVeriler();
    await demoHaberler();
  } else if (!fs.existsSync(isaretDosyasi)) {
    // Dolu veritabanı ama demo haberler daha önce hiç eklenmemiş: bir kez ekle
    await demoHaberler();
  }
  fs.writeFileSync(isaretDosyasi, "Demo haberler eklendi.\n"); // bundan sonra dolu veritabanında tekrar eklenmez
}

module.exports = populate;
