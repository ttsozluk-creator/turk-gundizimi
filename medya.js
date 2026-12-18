/* ========================================================================
   TÜRK GÜNDİZİMİ – CANLI TV VE RADYO OYNATICI MODÜLÜ
   - Açılışta %100 ses + sistem sesiyle tam uyum
   - Radyo doğrudan YATAY LİSTE görünümü ile açılır
   - Canlı TV araması yalnızca TV kanallarını getirir
   - Küçük Pencere dönüşü doğrudan Ana Ekrana yönlendirilir
   - Kayıt yeri seçimi ve sınırsız kaydırılabilir zamanlayıcı
   ======================================================================== */
const VARSAYILAN_KANALLAR = {
  tv: [
    { id: "tv_trt1", ad: "TRT 1", tur: "tv", kume: "ULUSAL", yayin: "https://tv-trt1.medya.trt.com.tr/master.m3u8" },
    { id: "tv_trtavaz", ad: "TRT AVAZ", tur: "tv", kume: "TÜRK DÜNYASI", yayin: "https://tv-trtavaz.medya.trt.com.tr/master.m3u8" },
    { id: "tv_trthaber", ad: "TRT HABER", tur: "tv", kume: "HABER", yayin: "https://tv-trthaber.medya.trt.com.tr/master.m3u8" },
    { id: "tv_trtbelgesel", ad: "TRT BELGESEL", tur: "tv", kume: "BELGESEL", yayin: "https://tv-trtbelgesel.medya.trt.com.tr/master.m3u8" },
    { id: "tv_trtspor", ad: "TRT SPOR", tur: "tv", kume: "SPOR", yayin: "https://tv-trtspor1.medya.trt.com.tr/master.m3u8" },
    { id: "tv_trtmuzik", ad: "TRT MÜZİK", tur: "tv", kume: "EZGİ", yayin: "https://tv-trtmuzik.medya.trt.com.tr/master.m3u8" },
    { id: "tv_trtturk", ad: "TRT TÜRK", tur: "tv", kume: "ULUSAL", yayin: "https://tv-trtturk.medya.trt.com.tr/master.m3u8" }
  ],
  radyo: [
    { id: "rd_trtturku", ad: "TRT TÜRKÜ", tur: "radyo", kume: "HALK EZGİLERİ", yayin: "https://radio-trtturku.medya.trt.com.tr/master.m3u8" },
    { id: "rd_trtnagme", ad: "TRT NAĞME", tur: "radyo", kume: "SANAT EZGİLERİ", yayin: "https://radio-trtnagme.medya.trt.com.tr/master.m3u8" },
    { id: "rd_trtfm", ad: "TRT FM", tur: "radyo", kume: "GENEL", yayin: "https://radio-trtfm.medya.trt.com.tr/master.m3u8" },
    { id: "rd_trtradyo1", ad: "TRT RADYO 1", tur: "radyo", kume: "HABER VE KÜLTÜR", yayin: "https://radio-trtradyo1.medya.trt.com.tr/master.m3u8" },
    { id: "rd_trtradyo3", ad: "TRT RADYO 3", tur: "radyo", kume: "ÇOKSESLİ", yayin: "https://radio-trtradyo3.medya.trt.com.tr/master.m3u8" },
    { id: "rd_trthaber", ad: "TRT RADYO HABER", tur: "radyo", kume: "HABER", yayin: "https://radio-trtradyohaber.medya.trt.com.tr/master.m3u8" }
  ]
};

const MedyaModulu = {
  kanallar: VARSAYILAN_KANALLAR,
  seciliTv: null,
  seciliRadyo: null,
  radyoDuzen: "yatay", // Açılışta doğrudan yatay liste
  kayitYolu: "BELİRLENMEDİ (VARSAYILAN İNDİRİLENLER)",
  kaydediciler: { tv: null, radyo: null },
  kayitParcalari: { tv: [], radyo: [] },
  zamanlayicilar: { tv: null, radyo: null },
  tekerler: {},

  async baslat() {
    try {
      const yanit = await fetch("./veri/kanallar.json");
      if (yanit.ok) this.kanallar = await yanit.json();
    } catch (e) {
      // file:// açılışında dahili yedek liste kullanılır
    }

    const kayitliYol = await Depolama.ayarAl("medya_kayit_yolu", null);
    if (kayitliYol) this.kayitYolunuUygula(kayitliYol);

    // Açılışta %100 ses ve sistem sesi uyumu
    this.sesleriTamYap();

    // Kaydırılabilir sınırsız saat/dakika tekerleri
    this.tekerler.tv = new TekerZamanlayici("tv-teker-alani", 0, 45);
    this.tekerler.radyo = new TekerZamanlayici("radyo-teker-alani", 1, 0);

    // Küçük Pencere kapanınca doğrudan Ana Ekrana dönme dinleyicisi (web tarafı)
    const video = document.getElementById("tv-video");
    if (video) {
      video.addEventListener("leavepictureinpicture", () => {
        if (typeof window.ekranAc === "function") {
          window.ekranAc("tv");
          Kopru.bildir("KÜÇÜK PENCEREDEN DÖNÜLDÜ. ÜSTTEN ANA EKRANA GEÇEBİLİRSİNİZ.");
        }
      });
    }

    this.tvListele();
    this.radyoListele();
  },

  sesleriTamYap() {
    const tv = document.getElementById("tv-video");
    const rd = document.getElementById("radyo-ses");
    [tv, rd].forEach((el) => {
      if (!el) return;
      el.volume = 1.0;
      el.muted = false;
      el.addEventListener("volumechange", () => {
        // Sistem sesiyle tam uyum için iç oynatıcı sesini %100'de tut
        if (!el.muted && el.volume < 0.99) el.volume = 1.0;
      });
    });
    Kopru.sistemiTamSesYap();
  },

  tvListele() {
    const aranan = (document.getElementById("tv-arama")?.value || "").trim().toLocaleUpperCase("tr");
    const kapsayici = document.getElementById("tv-liste");
    if (!kapsayici) return;

    // KESİN KURAL: Yalnızca tur === "tv" olan televizyon kanalları süzülür
    const suzulen = (this.kanallar.tv || []).filter((k) => {
      if (k.tur !== "tv") return false;
      if (!aranan) return true;
      return k.ad.toLocaleUpperCase("tr").includes(aranan) ||
             (k.kume || "").toLocaleUpperCase("tr").includes(aranan);
    });

    if (suzulen.length === 0) {
      kapsayici.innerHTML = `<div class="liste-kart">ARANAN TELEVİZYON KANALI BULUNAMADI.</div>`;
      return;
    }

    kapsayici.innerHTML = suzulen.map((k) => `
      <div class="kanal-kart ${this.seciliTv && this.seciliTv.id === k.id ? "secili" : ""}"
           onclick="MedyaModulu.kanalSec('tv', '${k.id}')">
        <div class="kanal-ad">${k.ad}</div>
        <div class="kanal-kume">TV • ${k.kume}</div>
      </div>
    `).join("");
  },

  radyoListele() {
    const aranan = (document.getElementById("radyo-arama")?.value || "").trim().toLocaleUpperCase("tr");
    const kapsayici = document.getElementById("radyo-liste");
    if (!kapsayici) return;

    kapsayici.className = "radyo-liste " + this.radyoDuzen;

    // Yalnızca tur === "radyo" kanalları
    const suzulen = (this.kanallar.radyo || []).filter((k) => {
      if (k.tur !== "radyo") return false;
      if (!aranan) return true;
      return k.ad.toLocaleUpperCase("tr").includes(aranan) ||
             (k.kume || "").toLocaleUpperCase("tr").includes(aranan);
    });

    if (suzulen.length === 0) {
      kapsayici.innerHTML = `<div class="liste-kart">ARANAN RADYO KANALI BULUNAMADI.</div>`;
      return;
    }

    kapsayici.innerHTML = suzulen.map((k) => `
      <div class="kanal-kart ${this.seciliRadyo && this.seciliRadyo.id === k.id ? "secili" : ""}"
           onclick="MedyaModulu.kanalSec('radyo', '${k.id}')">
        <div class="kanal-ad">${k.ad}</div>
        <div class="kanal-kume">RADYO • ${k.kume}</div>
      </div>
    `).join("");
  },

  radyoDuzenDegistir() {
    this.radyoDuzen = this.radyoDuzen === "yatay" ? "dikey" : "yatay";
    const dugme = document.getElementById("btn-radyo-duzen");
    if (dugme) {
      dugme.textContent = this.radyoDuzen === "yatay" ? "GÖRÜNÜM: YATAY LİSTE" : "GÖRÜNÜM: DİKEY LİSTE";
    }
    this.radyoListele();
  },

  kanalSec(tur, id) {
    if (tur === "tv") {
      const k = this.kanallar.tv.find((x) => x.id === id);
      if (!k) return;
      this.seciliTv = k;
      this.durdur("radyo");
      const video = document.getElementById("tv-video");
      video.src = k.yayin;
      video.volume = 1.0;
      video.muted = false;
      video.play().catch(() => {});
      document.getElementById("tv-secili-bilgi").textContent = "SEÇİLİ KANAL: " + k.ad + " (" + k.kume + ")";
      this.tvListele();
      Kopru.sistemiTamSesYap();
    } else {
      const k = this.kanallar.radyo.find((x) => x.id === id);
      if (!k) return;
      this.seciliRadyo = k;
      this.durdur("tv");
      const ses = document.getElementById("radyo-ses");
      ses.src = k.yayin;
      ses.volume = 1.0;
      ses.muted = false;
      ses.play().catch(() => {});
      document.getElementById("radyo-secili-bilgi").textContent = "SEÇİLİ RADYO: " + k.ad + " (" + k.kume + ")";
      this.radyoListele();
      Kopru.sistemiTamSesYap();
    }
  },

  oynat(tur) {
    const el = document.getElementById(tur === "tv" ? "tv-video" : "radyo-ses");
    if (!el || !el.src) {
      Kopru.bildir("ÖNCE LİSTEDEN BİR KANAL SEÇİN.");
      return;
    }
    el.volume = 1.0;
    el.muted = false;
    el.play().catch(() => Kopru.bildir("YAYIN BAŞLATILAMADI; BAĞLANTIYI KONTROL EDİN."));
  },

  durdur(tur) {
    const el = document.getElementById(tur === "tv" ? "tv-video" : "radyo-ses");
    if (el) el.pause();
  },

  susturSureli() {
    const video = document.getElementById("tv-video");
    if (!video) return;
    video.muted = true;
    Kopru.bildir("SES 60 SANİYELİĞİNE SUSTURULDU.");
    clearTimeout(this._susturId);
    this._susturId = setTimeout(() => {
      video.muted = false;
      video.volume = 1.0;
      Kopru.bildir("SES YENİDEN AÇILDI (%100).");
    }, 60000);
  },

  kucukPencereAc() {
    Kopru.kucukPencereAc();
  },

  kayitYeriSec() {
    Kopru.kayitYeriSec(async (yol) => {
      await Depolama.ayarKaydet("medya_kayit_yolu", yol);
      this.kayitYolunuUygula(yol);
      Kopru.bildir("KAYIT YERİ BELİRLENDİ: " + yol);
    });
  },

  kayitYolunuUygula(yol) {
    this.kayitYolu = yol;
    const tvYol = document.getElementById("tv-kayit-yolu");
    const rdYol = document.getElementById("radyo-kayit-yolu");
    if (tvYol) tvYol.textContent = yol;
    if (rdYol) rdYol.textContent = yol;
  },

  async ortamKayitDegistir(tur) {
    const dugme = document.getElementById(tur === "tv" ? "btn-tv-kayit" : "btn-radyo-kayit");
    const durum = document.getElementById(tur === "tv" ? "tv-kayit-durum" : "radyo-kayit-durum");

    if (this.kaydediciler[tur]) {
      this.kaydediciler[tur].stop();
      this.kaydediciler[tur] = null;
      dugme.textContent = "KAYDI BAŞLAT";
      durum.textContent = "KAYIT TAMAMLANDI";
      return;
    }

    const el = document.getElementById(tur === "tv" ? "tv-video" : "radyo-ses");
    if (!el || !el.src) {
      Kopru.bildir("KAYIT İÇİN ÖNCE BİR YAYIN AÇIN.");
      return;
    }

    const akisFn = el.captureStream || el.mozCaptureStream;
    if (!akisFn || typeof MediaRecorder === "undefined") {
      Kopru.bildir("BU ORTAMDA AKIŞ KAYDI DESTEKLENMİYOR (ANDROID APK İLE KULLANIN).");
      return;
    }

    try {
      const akis = akisFn.call(el);
      this.kayitParcalari[tur] = [];
      const mr = new MediaRecorder(akis);
      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.kayitParcalari[tur].push(e.data);
      };
      mr.onstop = async () => {
        const uzanti = tur === "tv" ? "webm" : "ogg";
        const kanalAdi = (tur === "tv" ? this.seciliTv?.ad : this.seciliRadyo?.ad) || tur;
        const dosyaAdi = `${kanalAdi.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${uzanti}`;
        const blob = new Blob(this.kayitParcalari[tur], { type: tur === "tv" ? "video/webm" : "audio/ogg" });

        if (window._webKayitKlasoru) {
          try {
            const fh = await window._webKayitKlasoru.getFileHandle(dosyaAdi, { create: true });
            const yazici = await fh.createWritable();
            await yazici.write(blob);
            await yazici.close();
            Kopru.bildir("SEÇİLİ KLASÖRE KAYDEDİLDİ: " + dosyaAdi);
            return;
          } catch (e) {}
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = dosyaAdi;
        a.click();
        Kopru.bildir("KAYIT İNDİRİLDİ (" + this.kayitYolu + "): " + dosyaAdi);
      };
      mr.start(1000);
      this.kaydediciler[tur] = mr;
      dugme.textContent = "KAYDI DURDUR";
      durum.textContent = "KAYDEDİLİYOR...";
    } catch (e) {
      Kopru.bildir("YAYIN KAYNAĞI TARAYICI GÜVENLİĞİ NEDENİYLE YAKALANAMADI (APK'DA AÇIKTIR).");
    }
  },

  zamanlayiciKur(tur) {
    const teker = this.tekerler[tur];
    if (!teker) return;
    let kalan = teker.toplamSaniye();
    if (kalan <= 0) {
      Kopru.bildir("KAYDIRARAK EN AZ 1 DAKİKA SEÇİN.");
      return;
    }
    this.zamanlayiciIptal(tur);
    const etiket = document.getElementById(tur === "tv" ? "tv-zamanlayici-kalan" : "radyo-zamanlayici-kalan");

    const yaz = () => {
      const sa = Math.floor(kalan / 3600);
      const dk = Math.floor((kalan % 3600) / 60);
      const sn = kalan % 60;
      etiket.textContent = `KALAN: ${String(sa).padStart(2, "0")}:${String(dk).padStart(2, "0")}:${String(sn).padStart(2, "0")}`;
    };
    yaz();

    this.zamanlayicilar[tur] = setInterval(() => {
      kalan--;
      if (kalan <= 0) {
        this.zamanlayiciIptal(tur);
        this.durdur(tur);
        if (this.kaydediciler[tur]) this.ortamKayitDegistir(tur);
        etiket.textContent = "SÜRE DOLDU (DURDURULDU)";
        Kopru.bildir("ZAMANLAYICI SÜRESİ DOLDU; OYNATICI DURDURULDU.");
      } else {
        yaz();
      }
    }, 1000);
  },

  zamanlayiciIptal(tur) {
    if (this.zamanlayicilar[tur]) {
      clearInterval(this.zamanlayicilar[tur]);
      this.zamanlayicilar[tur] = null;
    }
    const etiket = document.getElementById(tur === "tv" ? "tv-zamanlayici-kalan" : "radyo-zamanlayici-kalan");
    if (etiket) etiket.textContent = "KAPALI";
  }
};
