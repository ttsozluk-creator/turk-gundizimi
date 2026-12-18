/* ========================================================================
   ÇEVRİM DIŞI HARİTA VE BÖLGE YÖNETİMİ
   - Küçük/orta ülkeler tek parça (Azerbaycan vb.), büyük alanlar bölge bölge (Rusya, Kazakistan, Türkiye illeri)
   - IndexedDB içinde gerçek karo (tile) saklama
   - Tekli veya toplu silme
   - Baştan silmeden Wi-Fi veya kullanıcı isteğiyle artımlı güncelleme
   ======================================================================== */
const VARSAYILAN_BOLGELER = [
  { id: "tr_ankara", ulke: "TÜRKİYE", ad: "ANKARA İLİ", tip: "BÖLGE", sinir: [39.40, 32.10, 40.35, 33.40], tahminiMb: 28 },
  { id: "tr_izmir", ulke: "TÜRKİYE", ad: "İZMİR İLİ", tip: "BÖLGE", sinir: [38.05, 26.55, 38.85, 27.60], tahminiMb: 24 },
  { id: "tr_istanbul", ulke: "TÜRKİYE", ad: "İSTANBUL İLİ", tip: "BÖLGE", sinir: [40.80, 28.45, 41.35, 29.55], tahminiMb: 35 },
  { id: "tr_ege_ic", ulke: "TÜRKİYE", ad: "ANKARA – İZMİR GEÇİŞ YOLU", tip: "KORİDOR", sinir: [38.20, 26.90, 40.10, 33.10], tahminiMb: 64 },
  { id: "az_tam", ulke: "AZERBAYCAN", ad: "AZERBAYCAN (TEK PARÇA)", tip: "ÜLKE", sinir: [38.39, 44.76, 41.91, 50.62], tahminiMb: 52 },
  { id: "kz_bat", ulke: "KAZAKİSTAN", ad: "KAZAKİSTAN – BATI BÖLGESİ", tip: "BÖLGE", sinir: [45.00, 46.50, 51.80, 58.00], tahminiMb: 48 },
  { id: "kz_dogu", ulke: "KAZAKİSTAN", ad: "KAZAKİSTAN – ALMATI VE DOĞU", tip: "BÖLGE", sinir: [42.00, 74.00, 50.50, 87.30], tahminiMb: 56 },
  { id: "ru_tataristan", ulke: "RUSYA", ad: "RUSYA – TATARİSTAN BÖLGESİ", tip: "BÖLGE", sinir: [54.00, 47.20, 56.70, 54.30], tahminiMb: 44 },
  { id: "ru_baskurdistan", ulke: "RUSYA", ad: "RUSYA – BAŞKURDİSTAN BÖLGESİ", tip: "BÖLGE", sinir: [51.60, 53.20, 56.50, 60.00], tahminiMb: 49 },
  { id: "ru_altay", ulke: "RUSYA", ad: "RUSYA – ALTAY BÖLGESİ", tip: "BÖLGE", sinir: [49.10, 84.00, 53.80, 89.90], tahminiMb: 41 }
];

const CevrimdisiHarita = {
  bolgeler: VARSAYILAN_BOLGELER,
  sadeceWifi: true,

  async baslat() {
    try {
      const y = await fetch("./veri/bolgeler.json");
      if (y.ok) this.bolgeler = await y.json();
    } catch (e) {}
    this.sadeceWifi = await Depolama.ayarAl("cevrimdisi_wifi", true);
  },

  lon2tile(lon, zoom) {
    return Math.floor((lon + 180) / 360 * Math.pow(2, zoom));
  },

  lat2tile(lat, zoom) {
    const rad = lat * Math.PI / 180;
    return Math.floor((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * Math.pow(2, zoom));
  },

  karolariHesapla(sinir, minZ = 7, maxZ = 10) {
    const [guney, bati, kuzey, dogu] = sinir;
    const liste = [];
    for (let z = minZ; z <= maxZ; z++) {
      const x1 = this.lon2tile(bati, z);
      const x2 = this.lon2tile(dogu, z);
      const y1 = this.lat2tile(kuzey, z);
      const y2 = this.lat2tile(guney, z);
      for (let x = x1; x <= x2; x++) {
        for (let y = y1; y <= y2; y++) {
          liste.push({ z, x, y });
        }
      }
    }
    return liste;
  },

  wifiKontrol() {
    if (!this.sadeceWifi) return true;
    const bag = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (bag && bag.type && bag.type !== "wifi" && bag.type !== "ethernet") {
      Kopru.bildir("YALNIZCA WI-FI AÇIK; MOBİL VERİDE İNDİRME ENGELLENDİ.");
      return false;
    }
    return true;
  },

  async bolgeIndir(bolgeId, guncellemeMi, ilerlemeFn) {
    if (!this.wifiKontrol()) return;
    const bolge = this.bolgeler.find((b) => b.id === bolgeId);
    if (!bolge) return;

    const karolar = this.karolariHesapla(bolge.sinir, 7, 10);
    let indirilen = 0;
    let atlanan = 0;
    let toplamBayt = 0;
    const karoAnahtarlari = [];

    // Güncellemede 7 günden yeni karoları korur, yalnızca eski/eksik karoları yeniler
    const tazelikSiniri = Date.now() - (7 * 24 * 3600 * 1000);

    for (let i = 0; i < karolar.length; i++) {
      const k = karolar[i];
      const anahtar = `yerel_${k.z}_${k.x}_${k.y}`;
      karoAnahtarlari.push(anahtar);

      if (guncellemeMi) {
        const mevcut = await Depolama.al("harita_karolari", anahtar);
        if (mevcut && mevcut.tarih > tazelikSiniri) {
          atlanan++;
          toplamBayt += mevcut.boyut || 0;
          if (ilerlemeFn) ilerlemeFn(i + 1, karolar.length);
          continue;
        }
      }

      const url = `https://tile.openstreetmap.org/${k.z}/${k.x}/${k.y}.png`;
      try {
        const yanit = await fetch(url);
        if (yanit.ok) {
          const blob = await yanit.blob();
          toplamBayt += blob.size;
          await Depolama.koy("harita_karolari", {
            id: anahtar,
            bolgeId,
            blob,
            boyut: blob.size,
            tarih: Date.now()
          });
          indirilen++;
        }
      } catch (e) {
        // Çevrim dışıyken tekil hatalar süreci durdurmaz
      }
      if (ilerlemeFn) ilerlemeFn(i + 1, karolar.length);
    }

    await Depolama.koy("cevrimdisi_bolgeler", {
      id: bolge.id,
      ad: bolge.ad,
      ulke: bolge.ulke,
      sinir: bolge.sinir,
      karoSayisi: karoAnahtarlari.length,
      karoAnahtarlari,
      boyutMb: Number((toplamBayt / (1024 * 1024)).toFixed(2)),
      sonGuncelleme: new Date().toLocaleString("tr-TR")
    });

    Kopru.bildir(
      guncellemeMi
        ? `${bolge.ad} GÜNCELLENDİ (${indirilen} YENİ, ${atlanan} GÜNCEL KARO).`
        : `${bolge.ad} ÇEVRİM DIŞI KAYDEDİLDİ (${indirilen} KARO).`
    );
  },

  async bolgeSil(bolgeId) {
    const kayit = await Depolama.al("cevrimdisi_bolgeler", bolgeId);
    if (kayit && Array.isArray(kayit.karoAnahtarlari)) {
      for (const a of kayit.karoAnahtarlari) {
        await Depolama.sil("harita_karolari", a);
      }
    }
    await Depolama.sil("cevrimdisi_bolgeler", bolgeId);
    Kopru.bildir("BÖLGE BELLEKTEN SİLİNDİ.");
  },

  async tumunuSil() {
    await Depolama.tabloyuTemizle("harita_karolari");
    await Depolama.tabloyuTemizle("cevrimdisi_bolgeler");
    Kopru.bildir("TÜM ÇEVRİM DIŞI HARİTALAR SİLİNDİ.");
  },

  async indirilenleriAl() {
    return Depolama.hepsiniAl("cevrimdisi_bolgeler");
  }
};
