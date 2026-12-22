// ============================================================
// middleware/online.js  →  ONLINE KULLANICI İŞARETÇİSİ (YENİ)
// ------------------------------------------------------------
// Özellik: "Online Kullanıcı Sayısı" = ŞU AN sitede kaç kişi var?
// (Ziyaretçi sayacıyla karıştırılmamalı: o "bugüne kadar toplam kaç kişi geldi" sorusudur.)
//
// HTTP'de kullanıcının sekmeyi kapattığını sunucu anlayamaz. Bu yüzden
// "son 5 dakika içinde bir sayfa açan herkes online'dır" kuralını kullanıyoruz.
//
// Nasıl çalışır?
//   1) Bu middleware her istekte oturuma son görülme zamanını yazar: req.session.lastSeen
//   2) Oturum değiştiği için express-session onu "Sessions" tablosuna kaydeder,
//      tablodaki updatedAt kolonu o anın zamanı olur.
//   3) middleware/local.js, updatedAt'i son 5 dakika içinde olan oturumları sayar.
//   4) Kullanıcı 5 dakika hiçbir şey açmazsa sayıdan düşer; çıkış yaparsa oturumu silinir.
// ============================================================

module.exports = (req, res, next) => {
  req.session.lastSeen = Date.now();
  next();
};
