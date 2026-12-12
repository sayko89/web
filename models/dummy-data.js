// ============================================================
// models/dummy-data.js  →  İLK VERİLER (hocanın dummy-data.js dosyası)
// ------------------------------------------------------------
// Proje ilk kez çalıştığında tablolar boş olur. Bu dosya:
//   roller, kullanıcılar, menüler, vapur hatları, haberler ve örnek fotoğrafları ekler.
// index.js'te db.sync()'ten SONRA çağrılır (önce tablolar oluşmalı).
//
// Sadece usercategories tablosu BOŞSA çalışır. Böylece sunucu her yeniden
// başladığında aynı veriler tekrar tekrar eklenmez.
//
// Giriş bilgileri:
//   Admin    → admin@vapurgoz.com    / 123456
//   Editör   → editor@vapurgoz.com   / 123456
//   Gözlemci → gozlemci@vapurgoz.com / 123456
// ============================================================

const bcrypt = require("bcryptjs"); // bcrypt ile aynı kullanım; saf JavaScript olduğu için Windows'ta kurulum sorunu çıkarmaz
const slugField = require("../helpers/slugfield");
const userCategory = require("./usercategory");
const Users = require("./users");
const Anc = require("./anc");
const Menu = require("./menu");
const Line = require("./line");
const Photo = require("./photo");

async function populate() {
  const categoryCount = await userCategory.count();
  if (categoryCount > 0) return; // veri zaten var, hiçbir şey yapma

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
  const observer = await Users.create({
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

module.exports = populate;
