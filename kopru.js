/* ========================================================================
   ANDROID APK <-> HTML KÖPRÜSÜ
   Web ortamında zarif yedeklerle, Android WebView içinde doğrudan
   AndroidKopru (JavascriptInterface) ile çalışır.
   ======================================================================== */
const Kopru = {
  androidMi() {
    return typeof window.AndroidKopru !== "undefined" && window.AndroidKopru !== null;
  },

  bildir(yazi) {
    const kutu = document.getElementById("bildirim-kutu");
    if (!kutu) return;
    kutu.textContent = yazi;
    kutu.classList.add("gorunur");
    clearTimeout(this._zamanlayici);
    this._zamanlayici = setTimeout(() => kutu.classList.remove("gorunur"), 3200);
  },

  sistemiTamSesYap() {
    if (this.androidMi() && typeof window.AndroidKopru.sistemiTamSesYap === "function") {
      try { window.AndroidKopru.sistemiTamSesYap(); } catch (e) {}
    }
  },

  kucukPencereAc() {
    if (this.androidMi() && typeof window.AndroidKopru.kucukPencereAc === "function") {
      window.AndroidKopru.kucukPencereAc();
      return true;
    }
    const video = document.getElementById("tv-video");
    if (video && document.pictureInPictureEnabled && video.requestPictureInPicture) {
      video.requestPictureInPicture().catch(() => {
        this.bildir("KÜÇÜK PENCERE İÇİN ÖNCE YAYINI BAŞLATIN.");
      });
      return true;
    }
    this.bildir("BU TARAYICI KÜÇÜK PENCERE DESTEĞİ SUNMUYOR (APK İÇİNDE ÇALIŞIR).");
    return false;
  },

  async kayitYeriSec(geriCagirim) {
    if (this.androidMi() && typeof window.AndroidKopru.kayitKlasoruSec === "function") {
      window._androidKayitYeriSecildi = (yol) => {
        if (geriCagirim) geriCagirim(yol);
      };
      window.AndroidKopru.kayitKlasoruSec();
      return;
    }
    if (typeof window.showDirectoryPicker === "function") {
      try {
        const klasor = await window.showDirectoryPicker({ mode: "readwrite" });
        window._webKayitKlasoru = klasor;
        const yol = "YEREL KLASÖR / " + klasor.name;
        if (geriCagirim) geriCagirim(yol);
        return;
      } catch (e) {
        this.bildir("KLASÖR SEÇİMİ İPTAL EDİLDİ.");
        return;
      }
    }
    const ozelAd = prompt("KAYIT KLASÖRÜ ADINI YAZIN (ÖR: TurkGundizimi_Kayitlar):", "TurkGundizimi_Kayitlar");
    if (ozelAd && geriCagirim) geriCagirim("İNDİRİLENLER / " + ozelAd.trim());
  },

  arkaPlanKonumBaslat() {
    if (this.androidMi() && typeof window.AndroidKopru.arkaPlanKonumBaslat === "function") {
      window.AndroidKopru.arkaPlanKonumBaslat();
    } else if ("wakeLock" in navigator) {
      navigator.wakeLock.request("screen").then((k) => { this._uyanikKilit = k; }).catch(() => {});
    }
  },

  arkaPlanKonumDurdur() {
    if (this.androidMi() && typeof window.AndroidKopru.arkaPlanKonumDurdur === "function") {
      window.AndroidKopru.arkaPlanKonumDurdur();
    }
    if (this._uyanikKilit) {
      this._uyanikKilit.release().catch(() => {});
      this._uyanikKilit = null;
    }
  },

  pilAyariniAc(marka) {
    if (this.androidMi() && typeof window.AndroidKopru.pilAyariniAc === "function") {
      window.AndroidKopru.pilAyariniAc(marka || "GENEL");
      return;
    }
    const bilgi = marka === "HONOR"
      ? "HONOR (MagicOS): Ayarlar > Pil > Uygulama Başlatma > Türk Gündizimi > Elle Yönet (Otomatik Başlat + Arka Planda Çalıştır açık)."
      : marka === "SAMSUNG"
      ? "SAMSUNG (One UI): Ayarlar > Uygulamalar > Türk Gündizimi > Pil > Kısıtlanmamış seçin."
      : "Cihaz Ayarları > Pil > Kısıtlanmamış seçeneğini açın (APK içinde bu düğme doğrudan ilgili ayar ekranını açar).";
    alert(bilgi);
  },

  paylas(baslik, metin, dosyaBlob, dosyaAdi) {
    if (navigator.share) {
      const veri = { title: baslik, text: metin };
      if (dosyaBlob && navigator.canShare) {
        const dosya = new File([dosyaBlob], dosyaAdi || "rapor.png", { type: dosyaBlob.type });
        if (navigator.canShare({ files: [dosya] })) veri.files = [dosya];
      }
      navigator.share(veri).catch(() => {});
      return;
    }
    this.bildir("PAYLAŞIM DESTEKLENMİYOR; DOSYA İNDİRİLİYOR.");
  }
};

/* Android tarafından Küçük Pencere kapatıldığında veya geri dönüldüğünde çağrılır:
   Radyo sekmesine değil, doğrudan Türk Gündizimi ANA EKRANINA döndürür. */
window.androidAnaEkranaDon = function () {
  if (typeof window.ekranAc === "function") {
    window.ekranAc("ana");
    Kopru.bildir("TÜRK GÜNDİZİMİ ANA EKRANINA DÖNÜLDÜ.");
  }
};

/* Android Ön Plan Konum Hizmeti yeni nokta gönderdiğinde */
window.androidKonumGuncelle = function (enlem, boylam, rakim, hizKms, yon) {
  if (window.Gocebe && typeof window.Gocebe.canliNoktaIsle === "function") {
    window.Gocebe.canliNoktaIsle({
      lat: Number(enlem),
      lng: Number(boylam),
      ele: Number(rakim) || 0,
      hiz: Number(hizKms) || 0,
      yon: Number(yon) || 0,
      zaman: Date.now()
    });
  }
};
