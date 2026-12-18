/* ========================================================================
   KKS – GÖÇEBE ANA DENETLEYİCİ + UYGULAMA ÇATISI
   ======================================================================== */
function ekranAc(ad) {
  document.querySelectorAll(".ekran").forEach((s) => s.classList.remove("etkin"));
  document.querySelectorAll(".sekme-dugme").forEach((b) => b.classList.toggle("etkin", b.dataset.ekran === ad));

  const hedef = document.getElementById("ekran-" + ad);
  if (hedef) hedef.classList.add("etkin");

  const baslik = document.getElementById("ust-baslik");
  const anaDonBtn = document.getElementById("btn-ana-ekrana-don");
  const haritaBaslik = {
    ana: "TÜRK GÜNDİZİMİ",
    tv: "TÜRK GÜNDİZİMİ • CANLI TV",
    radyo: "TÜRK GÜNDİZİMİ • RADYO",
    gocebe: "KKS – GÖÇEBE"
  };
  if (baslik) baslik.textContent = haritaBaslik[ad] || "TÜRK GÜNDİZİMİ";
  if (anaDonBtn) anaDonBtn.style.display = ad === "ana" ? "none" : "inline-block";

  if (ad === "gocebe" && window.Gocebe && window.Gocebe.harita) {
    setTimeout(() => {
      window.Gocebe.harita.invalidateSize();
      window.Gocebe.egimProfiliniGuncelle();
    }, 120);
  }
}

const Gocebe = {
  harita: null,
  aktifKatmanAdi: "google_hibrit",
  haritaKatmanlari: {},
  katmanGorunur: {
    arama: true,
    yerler: true,
    karaNoktalar: true,
    fotograflar: true
  },
  katmanGruplari: {},
  aktifRotaNoktalari: [],
  araNoktalar: [],
  rotaCizgiKatmani: null,
  seciliNoktaIsaretci: null,
  izlemeAcik: false,
  konumIzleyiciId: null,
  aracModu: "binek",
  aracBoyut: { uzunluk: 4.6, genislik: 1.8, yukseklik: 1.5, agirlik: 1.6 },
  cizgiKalinlik: 5,
  renklendirmeTuru: "egim", // sabit | hiz | yukseklik | egim
  kksMetinRengi: "#19a974",
  googleApiAnahtar: "",
  aktifCekmece: "rota",
  izlemeZamanlayici: null,

  async baslat() {
    await CevrimdisiHarita.baslat();
    this.aracModu = await Depolama.ayarAl("arac_modu", "binek");
    this.aracBoyut = await Depolama.ayarAl("arac_boyut", this.aracBoyut);
    this.cizgiKalinlik = await Depolama.ayarAl("cizgi_kalinlik", 5);
    this.renklendirmeTuru = await Depolama.ayarAl("renklendirme_turu", "egim");
    this.kksMetinRengi = await Depolama.ayarAl("kks_metin_rengi", "#19a974");
    this.googleApiAnahtar = await Depolama.ayarAl("google_api_anahtar", "");

    this.haritayiKur();
    this.olaylariBagla();
    await this.kayitliKatmanlariCiz();

    // Örnek başlangıç rotası (Ankara Keçiören - Çankaya eğim testi için hazır)
    if (this.aktifRotaNoktalari.length === 0) {
      this.aktifRotaNoktalari = [
        { lat: 39.9850, lng: 32.8615, ele: 915, hiz: 18, zaman: Date.now() - 1200000 },
        { lat: 39.9680, lng: 32.8580, ele: 880, hiz: 24, zaman: Date.now() - 900000 },
        { lat: 39.9420, lng: 32.8555, ele: 860, hiz: 32, zaman: Date.now() - 600000 },
        { lat: 39.9208, lng: 32.8541, ele: 905, hiz: 21, zaman: Date.now() - 300000 },
        { lat: 39.8985, lng: 32.8612, ele: 1018, hiz: 14, zaman: Date.now() }
      ];
      this.rotayiCiz();
    }
    this.aracGostergesiniGuncelle();
  },

  haritayiKur() {
    if (typeof L === "undefined") {
      document.getElementById("harita").innerHTML =
        "<div style='padding:20px;color:#9fb2c5;'>HARİTA KÜTÜPHANESİ ÇEVRİM DIŞI; ÇEVRİMİÇİ OLUNCA OTOMATİK YÜKLENECEK.</div>";
      return;
    }

    // Çevrim dışı IndexedDB önbelleğini önceleyen özel karo katmanı
    const YerelDestekliKaro = L.TileLayer.extend({
      createTile: function (coords, done) {
        const img = document.createElement("img");
        img.alt = "";
        const anahtar = `yerel_${coords.z}_${coords.x}_${coords.y}`;
        Depolama.al("harita_karolari", anahtar).then((kayit) => {
          if (kayit && kayit.blob) {
            img.src = URL.createObjectURL(kayit.blob);
            done(null, img);
          } else {
            img.onload = () => done(null, img);
            img.onerror = (e) => done(e, img);
            img.src = this.getTileUrl(coords);
          }
        }).catch(() => {
          img.onload = () => done(null, img);
          img.src = this.getTileUrl(coords);
        });
        return img;
      }
    });

    this.haritaKatmanlari = {
      google_hibrit: new YerelDestekliKaro("https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", { maxZoom: 20, attribution: "KKS – GÖÇEBE • GOOGLE HİBRİT" }),
      google_uydu:   new YerelDestekliKaro("https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}", { maxZoom: 20, attribution: "KKS – GÖÇEBE • GOOGLE UYDU" }),
      google_rolyef: new YerelDestekliKaro("https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}", { maxZoom: 18, attribution: "KKS – GÖÇEBE • YER ŞEKİLLERİ (RÖLYEF)" }),
      google_yol:    new YerelDestekliKaro("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", { maxZoom: 20, attribution: "KKS – GÖÇEBE • GOOGLE YOL" }),
      yerel_topo:    new YerelDestekliKaro("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "KKS – GÖÇEBE • ÇEVRİM DIŞI YEREL" })
    };

    this.harita = L.map("harita", {
      center: [39.9334, 32.8597],
      zoom: 12,
      zoomControl: false,
      layers: [this.haritaKatmanlari[this.aktifKatmanAdi]]
    });

    this.katmanGruplari = {
      arama: L.layerGroup().addTo(this.harita),
      yerler: L.layerGroup().addTo(this.harita),
      karaNoktalar: L.layerGroup().addTo(this.harita),
      fotograflar: L.layerGroup().addTo(this.harita),
      araNoktalar: L.layerGroup().addTo(this.harita)
    };
    this.rotaCizgiKatmani = L.layerGroup().addTo(this.harita);

    this.harita.on("move zoom", () => this.merkezVeOlcekGuncelle());
    this.harita.on("click", (e) => {
      if (this._araNoktaEklemeModu) {
        this.araNoktaEkle(e.latlng.lat, e.latlng.lng);
      }
    });
    this.merkezVeOlcekGuncelle();
  },

  olaylariBagla() {
    // Pusula yön algılayıcı
    window.addEventListener("deviceorientation", (e) => {
      if (typeof e.alpha === "number") {
        const yon = Math.round((360 - e.alpha) % 360);
        const ibre = document.getElementById("pusula-ibresi");
        const yazi = document.getElementById("pusula-derece");
        if (ibre) ibre.style.transform = `rotate(${yon}deg)`;
        if (yazi) yazi.textContent = `K ${yon}°`;
      }
    });

    // Fotoğraf ekleme girişi
    const fotoInput = document.getElementById("gizli-foto-giris");
    if (fotoInput) {
      fotoInput.addEventListener("change", async (e) => {
        const dosya = e.target.files[0];
        if (!dosya) return;
        const okuyucu = new FileReader();
        okuyucu.onload = async () => {
          const m = this.harita ? this.harita.getCenter() : { lat: 39.9334, lng: 32.8597 };
          const baslik = prompt("FOTOĞRAF İÇİN ÖZEL AD YAZIN:", "KONUM FOTOĞRAFI") || "KONUM FOTOĞRAFI";
          await Depolama.koy("fotograflar", {
            id: "foto_" + Date.now(),
            ad: baslik.toLocaleUpperCase("tr"),
            lat: m.lat,
            lng: m.lng,
            veriUrl: okuyucu.result,
            tarih: new Date().toLocaleString("tr-TR")
          });
          await this.kayitliKatmanlariCiz();
          Kopru.bildir("FOTOĞRAF KONUMA EKLENDİ VE YEREL OLARAK KAYDEDİLDİ.");
        };
        okuyucu.readAsDataURL(dosya);
        e.target.value = "";
      });
    }

    // Dosya açma (GPX / KML / GeoJSON / Yedek)
    const dosyaInput = document.getElementById("gizli-dosya-ac");
    if (dosyaInput) {
      dosyaInput.addEventListener("change", (e) => {
        const dosya = e.target.files[0];
        if (!dosya) return;
        const okuyucu = new FileReader();
        okuyucu.onload = async () => {
          try {
            const sonuc = DisaAktar.dosyaCozumle(dosya.name, okuyucu.result);
            if (sonuc.yedekPaketi) {
              await Depolama.yedektenYukle(sonuc.yedekPaketi);
              await this.kayitliKatmanlariCiz();
              Kopru.bildir("YEDEK PAKETİ BAŞARIYLA GERİ YÜKLENDİ.");
              return;
            }
            if (sonuc.noktalar && sonuc.noktalar.length >= 2) {
              this.aktifRotaNoktalari = sonuc.noktalar;
              this.rotayiCiz();
              if (this.harita) {
                const sinir = L.latLngBounds(sonuc.noktalar.map((n) => [n.lat, n.lng]));
                this.harita.fitBounds(sinir, { padding: [30, 30] });
              }
              Kopru.bildir(`DOSYA AÇILDI: ${sonuc.ad} (${sonuc.noktalar.length} NOKTA)`);
            } else {
              Kopru.bildir("DOSYADA GEÇERLİ ROTA NOKTASI BULUNAMADI.");
            }
          } catch (err) {
            Kopru.bildir("DOSYA OKUNAMADI; BİÇİMİ KONTROL EDİN.");
          }
        };
        okuyucu.readAsText(dosya);
        e.target.value = "";
      });
    }

    // Arama kutusu Enter tuşu
    const arama = document.getElementById("gocebe-arama");
    if (arama) {
      arama.addEventListener("keydown", (e) => {
        if (e.key === "Enter") this.ara();
      });
    }
  },

  merkezVeOlcekGuncelle() {
    if (!this.harita) return;
    const c = this.harita.getCenter();
    const kutu = document.getElementById("gosterge-konum");
    if (kutu) {
      kutu.style.color = this.kksMetinRengi;
      kutu.textContent = `MERKEZ: ${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`;
    }
    const z = this.harita.getZoom();
    const metrePerPx = 156543.03392 * Math.cos(c.lat * Math.PI / 180) / Math.pow(2, z);
    const olcekM = Math.round(metrePerPx * 100);
    const olcekEl = document.getElementById("olcek-cubugu");
    if (olcekEl) {
      olcekEl.textContent = olcekM >= 1000 ? `ÖLÇEK: ${(olcekM / 1000).toFixed(1)} KM` : `ÖLÇEK: ${olcekM} M`;
    }
  },

  kuzeyeHizala() {
    const ibre = document.getElementById("pusula-ibresi");
    const yazi = document.getElementById("pusula-derece");
    if (ibre) ibre.style.transform = "rotate(0deg)";
    if (yazi) yazi.textContent = "K 0°";
    Kopru.bildir("HARİTA KUZEYE HİZALANDI.");
  },

  konumumaGit() {
    if (!navigator.geolocation) {
      Kopru.bildir("KONUM ALGILAYICI DESTEKLENMİYOR.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, altitude, speed } = pos.coords;
        if (this.harita) this.harita.setView([latitude, longitude], 16);
        this.canliNoktaIsle({
          lat: latitude,
          lng: longitude,
          ele: altitude || 0,
          hiz: speed ? speed * 3.6 : 0,
          zaman: Date.now()
        }, false);
      },
      () => Kopru.bildir("KONUM İZNİ VERİLMEDİ VEYA KKS SİNYALİ ZAYIF."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  },

  canliNoktaIsle(nokta, kaydaEkle = true) {
    const hizEl = document.getElementById("gosterge-hiz");
    if (hizEl) {
      hizEl.style.color = this.kksMetinRengi;
      hizEl.textContent = `HIZ: ${Math.round(nokta.hiz || 0)} KM/S • RAKIM: ${Math.round(nokta.ele || 0)} M`;
    }
    if (this.izlemeAcik && kaydaEkle) {
      this.aktifRotaNoktalari.push(nokta);
      this.rotayiCiz();
      if (this.harita) this.harita.panTo([nokta.lat, nokta.lng]);
    }
  },

  izlemeDegistir() {
    const btn = document.getElementById("btn-izleme");
    if (!this.izlemeAcik) {
      this.izlemeAcik = true;
      this.aktifRotaNoktalari = [];
      Kopru.arkaPlanKonumBaslat();
      if (btn) {
        btn.textContent = "DURDUR";
        btn.className = "kirmizi";
      }
      if (navigator.geolocation) {
        this.konumIzleyiciId = navigator.geolocation.watchPosition(
          (pos) => this.canliNoktaIsle({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            ele: pos.coords.altitude || 0,
            hiz: pos.coords.speed ? pos.coords.speed * 3.6 : 0,
            zaman: Date.now()
          }),
          () => {},
          { enableHighAccuracy: true, maximumAge: 2000 }
        );
      }
      Kopru.bildir("ARKA PLAN DESTEKLİ KONUM KAYDI BAŞLADI.");
    } else {
      this.izlemeAcik = false;
      Kopru.arkaPlanKonumDurdur();
      if (this.konumIzleyiciId !== null) {
        navigator.geolocation.clearWatch(this.konumIzleyiciId);
        this.konumIzleyiciId = null;
      }
      if (btn) {
        btn.textContent = "KAYDET";
        btn.className = "yesil";
      }
      if (this.aktifRotaNoktalari.length >= 2) {
        this.mevcutRotayiKaydet();
      } else {
        Kopru.bildir("KAYIT DURDURULDU.");
      }
    }
  },

  async mevcutRotayiKaydet() {
    const ozelAd = prompt("ROTA İÇİN ÖZEL AD GİRİN (ÖR: EV - İŞ YOLU):", "YENİ ROTA");
    if (!ozelAd) return;
    const kayit = {
      id: "rota_" + Date.now(),
      ad: ozelAd.trim().toLocaleUpperCase("tr"),
      aracModu: this.aracModu,
      tarih: new Date().toLocaleString("tr-TR"),
      noktalar: this.aktifRotaNoktalari
    };
    await Depolama.koy("rotalar", kayit);
    Kopru.bildir(`ROTA KAYDEDİLDİ: ${kayit.ad}`);
  },

  haritaKatmaniSec(ad) {
    if (!this.harita || !this.haritaKatmanlari[ad]) return;
    Object.values(this.haritaKatmanlari).forEach((k) => {
      if (this.harita.hasLayer(k)) this.harita.removeLayer(k);
    });
    this.haritaKatmanlari[ad].addTo(this.harita);
    this.aktifKatmanAdi = ad;
    Kopru.bildir("HARİTA GÖRÜNÜMÜ DEĞİŞTİRİLDİ.");
  },

  async ara() {
    const sorgu = (document.getElementById("gocebe-arama")?.value || "").trim();
    const listeEl = document.getElementById("arama-sonuclari");
    if (!sorgu || !listeEl) return;

    listeEl.style.display = "block";
    listeEl.innerHTML = `<div class="arama-satir">ARANIYOR...</div>`;

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=8&accept-language=tr&q=${encodeURIComponent(sorgu)}`;
      const yanit = await fetch(url);
      const sonuclar = await yanit.json();
      if (!sonuclar.length) {
        listeEl.innerHTML = `<div class="arama-satir">SONUÇ BULUNAMADI.</div>`;
        return;
      }
      listeEl.innerHTML = sonuclar.map((s) => `
        <div class="arama-satir" onclick="Gocebe.aramaSonucuSec(${s.lat}, ${s.lon}, '${(s.display_name || "").replace(/'/g, "")}')">
          <strong>${(s.name || sorgu).toLocaleUpperCase("tr")}</strong><br/>
          <span style="color:#9fb2c5;">${s.display_name}</span>
        </div>
      `).join("") + `
        <div class="arama-satir" style="background:#15283a;" onclick="window.open('https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sorgu)}','_blank')">
          GOOGLE HARİTALAR'DA DOĞRUDAN AÇ ↗
        </div>`;
    } catch (e) {
      listeEl.innerHTML = `<div class="arama-satir">ÇEVRİM DIŞI: YALNIZCA KAYITLI YERLERDE ARAMA YAPILABİLİR.</div>`;
    }
  },

  aramaSonucuSec(lat, lng, ad) {
    const listeEl = document.getElementById("arama-sonuclari");
    if (listeEl) listeEl.style.display = "none";
    if (this.harita) {
      this.harita.setView([lat, lng], 14);
      L.marker([lat, lng]).bindPopup(`<strong>${ad}</strong><br/><button onclick="Gocebe.gideceginNoktaYap(${lat},${lng})">GİDECEĞİN NOKTA YAP</button>`).addTo(this.katmanGruplari.arama).openPopup();
    }
  },

  async gideceginNoktaYap(hedefLat, hedefLng) {
    const merkez = this.harita ? this.harita.getCenter() : { lat: 39.9334, lng: 32.8597 };
    const noktalar = [[merkez.lng, merkez.lat], ...this.araNoktalar.map((a) => [a.lng, a.lat]), [hedefLng, hedefLat]];
    await this.rotaHesapla(noktalar);
  },

  araNoktaEkle(lat, lng) {
    this.araNoktalar.push({ lat, lng });
    if (this.harita) {
      L.circleMarker([lat, lng], { radius: 6, color: "#e6a700", fillOpacity: 0.9 })
        .bindPopup(`ARA NOKTA #${this.araNoktalar.length}`)
        .addTo(this.katmanGruplari.araNoktalar);
    }
    Kopru.bildir(`ARA NOKTA EKLENDİ (#${this.araNoktalar.length}).`);
  },

  async rotaHesapla(koordDizisi) {
    const profil = (ARAC_MODLARI[this.aracModu] || ARAC_MODLARI.binek).osrm;
    const yol = koordDizisi.map(([lng, lat]) => `${lng},${lat}`).join(";");
    Kopru.bildir("ROTA VE EĞİM PROFİLİ HESAPLANIYOR...");
    try {
      const y = await fetch(`https://router.project-osrm.org/route/v1/${profil}/${yol}?overview=full&geometries=geojson`);
      const v = await y.json();
      const ham = v.routes?.[0]?.geometry?.coordinates || [];
      if (ham.length < 2) throw new Error("Rota yok");

      // En fazla 60 örnekleme noktası için gerçek rakım sorgula (Open-Meteo Elevation)
      const adim = Math.max(1, Math.floor(ham.length / 60));
      const secili = ham.filter((_, i) => i % adim === 0 || i === ham.length - 1);
      const latList = secili.map((c) => c[1].toFixed(5)).join(",");
      const lngList = secili.map((c) => c[0].toFixed(5)).join(",");

      let rakimlar = secili.map(() => 850);
      try {
        const ey = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${latList}&longitude=${lngList}`);
        const ev = await ey.json();
        if (Array.isArray(ev.elevation)) rakimlar = ev.elevation;
      } catch (e) {}

      this.aktifRotaNoktalari = secili.map((c, idx) => ({
        lat: c[1],
        lng: c[0],
        ele: rakimlar[idx] || 0,
        hiz: (ARAC_MODLARI[this.aracModu] || ARAC_MODLARI.binek).varsayilanHiz,
        zaman: Date.now()
      }));

      this.rotayiCiz();
      if (this.harita) {
        this.harita.fitBounds(L.latLngBounds(this.aktifRotaNoktalari.map((n) => [n.lat, n.lng])), { padding: [30, 30] });
      }
      const ozet = EgimVeArac.rotaCozumle(this.aktifRotaNoktalari);
      const uyarilar = EgimVeArac.aracUygunlukDenetle(this.aracModu, this.aracBoyut, ozet);
      Kopru.bildir(uyarilar[0] || `ROTA HAZIR: ${(ozet.mesafeM / 1000).toFixed(2)} KM • EN DİK EĞİM %${ozet.maksEgimYuzde}`);
    } catch (e) {
      Kopru.bildir("ÇEVRİMİÇİ ROTA ALINAMADI; DOĞRUDAN ÇİZGİ OLUŞTURULDU.");
      this.aktifRotaNoktalari = koordDizisi.map(([lng, lat]) => ({ lat, lng, ele: 900, hiz: 20, zaman: Date.now() }));
      this.rotayiCiz();
    }
  },

  rotayiCiz() {
    if (this.rotaCizgiKatmani) this.rotaCizgiKatmani.clearLayers();
    const ozet = EgimVeArac.rotaCozumle(this.aktifRotaNoktalari);

    if (this.harita && ozet.profiller.length >= 2) {
      const minE = Math.min(...ozet.profiller.map((p) => p.ele));
      const maxE = Math.max(...ozet.profiller.map((p) => p.ele));
      const maxH = Math.max(10, ...ozet.profiller.map((p) => p.hiz));

      for (let i = 1; i < ozet.profiller.length; i++) {
        const p0 = ozet.profiller[i - 1], p1 = ozet.profiller[i];
        let renk = "#1f8ef1";
        if (this.renklendirmeTuru === "egim") renk = EgimVeArac.renkOlcegi(Math.abs(p1.egimYuzde), 0, 15);
        else if (this.renklendirmeTuru === "yukseklik") renk = EgimVeArac.renkOlcegi(p1.ele, minE, maxE);
        else if (this.renklendirmeTuru === "hiz") renk = EgimVeArac.renkOlcegi(p1.hiz, 0, maxH);

        L.polyline([[p0.lat, p0.lng], [p1.lat, p1.lng]], {
          color: renk,
          weight: Number(this.cizgiKalinlik) || 5,
          opacity: 0.95
        }).addTo(this.rotaCizgiKatmani);
      }
    }

    document.getElementById("ozet-mesafe").textContent = `${(ozet.mesafeM / 1000).toFixed(2)} KM`;
    document.getElementById("ozet-tirmanis").textContent = `+${Math.round(ozet.tirmanisM)} M`;
    document.getElementById("ozet-inis").textContent = `-${Math.round(ozet.inisM)} M`;

    const son = ozet.profiller[ozet.profiller.length - 1];
    if (son) {
      document.getElementById("gosterge-egim").textContent = `ANLIK EĞİM: %${son.egimYuzde} / ${son.egimDerece}°`;
    }
    this.egimProfiliniGuncelle();
  },

  egimProfiliniGuncelle(seciliIndeks = null) {
    const ozet = EgimVeArac.rotaCozumle(this.aktifRotaNoktalari);
    const tuval = document.getElementById("egim-grafik-tuval");
    EgimVeArac.grafikCiz(tuval, ozet.profiller, seciliIndeks, (idx, p) => {
      document.getElementById("ozet-nokta").textContent =
        `${(p.kumulatifM / 1000).toFixed(2)} KM • ${p.ele} M • EĞİM: %${p.egimYuzde} / ${p.egimDerece}°`;
      document.getElementById("gosterge-egim").textContent = `SEÇİLİ EĞİM: %${p.egimYuzde} / ${p.egimDerece}°`;

      if (this.harita) {
        if (this.seciliNoktaIsaretci) this.harita.removeLayer(this.seciliNoktaIsaretci);
        this.seciliNoktaIsaretci = L.circleMarker([p.lat, p.lng], {
          radius: 7, color: "#ffffff", fillColor: "#e6a700", fillOpacity: 1
        }).addTo(this.harita);
      }
      this.egimProfiliniGuncelle(idx);
    });
  },

  profilGizleGoster() {
    const tuval = document.getElementById("egim-grafik-tuval");
    if (tuval) tuval.style.display = tuval.style.display === "none" ? "block" : "none";
  },

  async ozelYerEkleMerkez() {
    const m = this.harita ? this.harita.getCenter() : { lat: 39.9334, lng: 32.8597 };
    const ad = prompt("ÖZEL YER ADI (ÖR: EV, İŞ, YAYLA):", "EV");
    if (!ad) return;
    await Depolama.koy("ozel_yerler", {
      id: "yer_" + Date.now(),
      ad: ad.trim().toLocaleUpperCase("tr"),
      lat: m.lat,
      lng: m.lng,
      tarih: new Date().toLocaleString("tr-TR")
    });
    await this.kayitliKatmanlariCiz();
    Kopru.bildir(`ÖZEL YER KAYDEDİLDİ: ${ad.toLocaleUpperCase("tr")}`);
  },

  async karaNoktaEkleMerkez() {
    const m = this.harita ? this.harita.getCenter() : { lat: 39.9334, lng: 32.8597 };
    const ad = prompt("KARA NOKTA AÇIKLAMASI (ÖR: DİK YOKUŞ / TEHLİKELİ VİRAJ):", "DİKKAT NOKTASI");
    if (!ad) return;
    await Depolama.koy("kara_noktalar", {
      id: "kara_" + Date.now(),
      ad: ad.trim().toLocaleUpperCase("tr"),
      lat: m.lat,
      lng: m.lng,
      tarih: new Date().toLocaleString("tr-TR")
    });
    await this.kayitliKatmanlariCiz();
    Kopru.bildir("KARA NOKTA İŞARETLENDİ.");
  },

  fotografTetikle() {
    document.getElementById("gizli-foto-giris")?.click();
  },

  gorselRaporIndir(paylas = false) {
    const modAd = (ARAC_MODLARI[this.aracModu] || ARAC_MODLARI.binek).ad;
    DisaAktar.raporPngUret("KKS GÖÇEBE AKTİF ROTA", this.aktifRotaNoktalari, modAd, paylas);
  },

  async kayitliKatmanlariCiz() {
    if (!this.harita) return;
    this.katmanGruplari.yerler.clearLayers();
    this.katmanGruplari.karaNoktalar.clearLayers();
    this.katmanGruplari.fotograflar.clearLayers();

    const yerler = await Depolama.hepsiniAl("ozel_yerler");
    yerler.forEach((y) => {
      L.circleMarker([y.lat, y.lng], { radius: 8, color: "#19a974", fillColor: "#19a974", fillOpacity: 0.85 })
        .bindPopup(`<strong>${y.ad}</strong><br/>${y.lat.toFixed(5)}, ${y.lng.toFixed(5)}<br/><button onclick="Gocebe.gideceginNoktaYap(${y.lat},${y.lng})">ROTA ÇİZ</button>`)
        .addTo(this.katmanGruplari.yerler);
    });

    const karalar = await Depolama.hepsiniAl("kara_noktalar");
    karalar.forEach((k) => {
      L.circleMarker([k.lat, k.lng], { radius: 8, color: "#e04f5f", fillColor: "#000000", fillOpacity: 0.95, weight: 3 })
        .bindPopup(`<strong>KARA NOKTA: ${k.ad}</strong><br/>${k.tarih}`)
        .addTo(this.katmanGruplari.karaNoktalar);
    });

    const fotolar = await Depolama.hepsiniAl("fotograflar");
    fotolar.forEach((f) => {
      L.circleMarker([f.lat, f.lng], { radius: 7, color: "#1f8ef1", fillColor: "#fff", fillOpacity: 0.9 })
        .bindPopup(`<strong>${f.ad}</strong><br/><img src="${f.veriUrl}" style="width:160px;border-radius:6px;margin-top:4px;"/>`)
        .addTo(this.katmanGruplari.fotograflar);
    });
  },

  katmanAcKapa(ad, acik) {
    this.katmanGorunur[ad] = acik;
    const grup = this.katmanGruplari[ad];
    if (!this.harita || !grup) return;
    if (acik) grup.addTo(this.harita);
    else this.harita.removeLayer(grup);
  },

  tumKatmanlarDurum(acik) {
    ["arama", "yerler", "karaNoktalar", "fotograflar"].forEach((k) => this.katmanAcKapa(k, acik));
    this.cekmeceAc("katman");
    Kopru.bildir(acik ? "TÜM KATMANLAR GÖSTERİLİYOR." : "TÜM KATMANLAR GİZLENDİ.");
  },

  aracGostergesiniGuncelle() {
    const mod = ARAC_MODLARI[this.aracModu] || ARAC_MODLARI.binek;
    const el = document.getElementById("gosterge-arac");
    if (el) el.textContent = `ARAÇ: ${mod.ad}`;
  },

  /* ================== SAĞ ÇEKMECE PANELLERİ ================== */
  cekmeceKapat() {
    document.getElementById("gocebe-cekmece")?.classList.remove("acik");
  },

  async cekmeceAc(sekme) {
    this.aktifCekmece = sekme;
    const cekmece = document.getElementById("gocebe-cekmece");
    const icerik = document.getElementById("cekmece-icerik");
    if (!cekmece || !icerik) return;
    cekmece.classList.add("acik");

    document.querySelectorAll(".cekmece-sekmeler button").forEach((b) => {
      b.classList.toggle("etkin", b.dataset.sekme === sekme);
    });

    if (sekme === "rota") this.panelRota(icerik);
    else if (sekme === "katman") this.panelKatman(icerik);
    else if (sekme === "cevrimdisi") await this.panelCevrimdisi(icerik);
    else if (sekme === "ucboyut") await this.panelUcBoyut(icerik);
    else if (sekme === "yerler") await this.panelYerlerVeSistem(icerik);
  },

  panelRota(icerik) {
    const modSecenekleri = Object.entries(ARAC_MODLARI).map(([k, v]) =>
      `<option value="${k}" ${this.aracModu === k ? "selected" : ""}>${v.ad}</option>`
    ).join("");

    icerik.innerHTML = `
      <div class="bolum-kutu">
        <h3>ARAÇ VE ETKİNLİK MODU (7 TÜR)</h3>
        <select id="sel-arac-modu" onchange="Gocebe.aracModuSec(this.value)">${modSecenekleri}</select>
        <div class="satir-iki">
          <label>UZUNLUK (M)<input type="number" step="0.1" id="inp-uz" value="${this.aracBoyut.uzunluk}" /></label>
          <label>GENİŞLİK (M)<input type="number" step="0.1" id="inp-gen" value="${this.aracBoyut.genislik}" /></label>
          <label>YÜKSEKLİK (M)<input type="number" step="0.1" id="inp-yuk" value="${this.aracBoyut.yukseklik}" /></label>
          <label>AĞIRLIK (TON)<input type="number" step="0.5" id="inp-ag" value="${this.aracBoyut.agirlik}" /></label>
        </div>
        <button class="birincil" onclick="Gocebe.aracBoyutKaydet()">ARAÇ KISITLARINI KAYDET</button>
      </div>

      <div class="bolum-kutu">
        <h3>ARA NOKTALAR VE ROTA ÇİZİMİ</h3>
        <div class="satir">
          <button onclick="Gocebe.araNoktaModuDegistir()">${this._araNoktaEklemeModu ? "ARA NOKTA EKLEME: AÇIK" : "HARİTADAN ARA NOKTA EKLE"}</button>
          <button class="kirmizi" onclick="Gocebe.araNoktalariTemizle()">ARA NOKTALARI TEMİZLE</button>
        </div>
        <div style="font-size:12px;color:#9fb2c5;">MEVCUT ARA NOKTA SAYISI: ${this.araNoktalar.length}</div>
      </div>

      <div class="bolum-kutu">
        <h3>ROTA GÖRÜNÜMÜ VE KKS METİN AYARLARI</h3>
        <label>RENKLENDİRME ÖLÇÜTÜ
          <select onchange="Gocebe.renklendirmeSec(this.value)">
            <option value="egim" ${this.renklendirmeTuru === "egim" ? "selected" : ""}>EĞİME GÖRE (OTOMATİK)</option>
            <option value="yukseklik" ${this.renklendirmeTuru === "yukseklik" ? "selected" : ""}>YÜKSEKLİĞE GÖRE</option>
            <option value="hiz" ${this.renklendirmeTuru === "hiz" ? "selected" : ""}>HIZA GÖRE</option>
            <option value="sabit" ${this.renklendirmeTuru === "sabit" ? "selected" : ""}>SABİT MAVİ</option>
          </select>
        </label>
        <div class="renk-olcek"></div>
        <label>ÇİZGİ KALINLIĞI (${this.cizgiKalinlik} PX)
          <input type="range" min="1" max="12" value="${this.cizgiKalinlik}" oninput="Gocebe.cizgiKalinlikDegistir(this.value)" style="width:100%;" />
        </label>
        <label>KKS / KMS METİN RENGİ
          <input type="color" value="${this.kksMetinRengi}" onchange="Gocebe.kksRenkDegistir(this.value)" />
        </label>
      </div>

      <div class="bolum-kutu">
        <h3>SINIRSIZ İZLEME ZAMANLAYICISI</h3>
        <div id="gocebe-teker-alani"></div>
        <div class="satir">
          <button class="yesil" onclick="Gocebe.izlemeZamanlayiciKur()">ZAMANLI KAYDI BAŞLAT</button>
          <button class="kirmizi" onclick="Gocebe.izlemeZamanlayiciIptal()">DURDUR</button>
        </div>
      </div>
    `;
    this._gocebeTeker = new TekerZamanlayici("gocebe-teker-alani", 1, 0);
  },

  async aracModuSec(mod) {
    this.aracModu = mod;
    await Depolama.ayarKaydet("arac_modu", mod);
    this.aracGostergesiniGuncelle();
    Kopru.bildir("ARAÇ MODU: " + ARAC_MODLARI[mod].ad);
  },

  async aracBoyutKaydet() {
    this.aracBoyut = {
      uzunluk: Number(document.getElementById("inp-uz").value),
      genislik: Number(document.getElementById("inp-gen").value),
      yukseklik: Number(document.getElementById("inp-yuk").value),
      agirlik: Number(document.getElementById("inp-ag").value)
    };
    await Depolama.ayarKaydet("arac_boyut", this.aracBoyut);
    Kopru.bildir("ARAÇ BOYUT VE AĞIRLIK KISITLARI KAYDEDİLDİ.");
  },

  araNoktaModuDegistir() {
    this._araNoktaEklemeModu = !this._araNoktaEklemeModu;
    this.cekmeceAc("rota");
    Kopru.bildir(this._araNoktaEklemeModu ? "HARİTAYA DOKUNARAK ARA NOKTA EKLEYİN." : "ARA NOKTA EKLEME KAPATILDI.");
  },

  araNoktalariTemizle() {
    this.araNoktalar = [];
    this.katmanGruplari.araNoktalar?.clearLayers();
    this.cekmeceAc("rota");
  },

  async renklendirmeSec(t) {
    this.renklendirmeTuru = t;
    await Depolama.ayarKaydet("renklendirme_turu", t);
    this.rotayiCiz();
  },

  async cizgiKalinlikDegistir(v) {
    this.cizgiKalinlik = Number(v);
    await Depolama.ayarKaydet("cizgi_kalinlik", this.cizgiKalinlik);
    this.rotayiCiz();
  },

  async kksRenkDegistir(renk) {
    this.kksMetinRengi = renk;
    await Depolama.ayarKaydet("kks_metin_rengi", renk);
    this.merkezVeOlcekGuncelle();
  },

  izlemeZamanlayiciKur() {
    const sn = this._gocebeTeker ? this._gocebeTeker.toplamSaniye() : 0;
    if (sn <= 0) { Kopru.bildir("EN AZ 1 DAKİKA SEÇİN."); return; }
    if (!this.izlemeAcik) this.izlemeDegistir();
    clearTimeout(this.izlemeZamanlayici);
    this.izlemeZamanlayici = setTimeout(() => {
      if (this.izlemeAcik) this.izlemeDegistir();
      Kopru.bildir("İZLEME ZAMANLAYICISI DOLDU VE KAYIT DURDURULDU.");
    }, sn * 1000);
    Kopru.bildir(`İZLEME ZAMANLAYICISI KURULDU (${Math.round(sn / 60)} DAKİKA).`);
  },

  izlemeZamanlayiciIptal() {
    clearTimeout(this.izlemeZamanlayici);
    Kopru.bildir("İZLEME ZAMANLAYICISI İPTAL EDİLDİ.");
  },

  panelKatman(icerik) {
    icerik.innerHTML = `
      <div class="bolum-kutu">
        <h3>HARİTA ALTYAPISI VE GÖRÜNÜMÜ</h3>
        <div class="satir">
          <button class="${this.aktifKatmanAdi === "google_hibrit" ? "birincil" : ""}" onclick="Gocebe.haritaKatmaniSec('google_hibrit');Gocebe.cekmeceAc('katman')">GOOGLE HİBRİT</button>
          <button class="${this.aktifKatmanAdi === "google_uydu" ? "birincil" : ""}" onclick="Gocebe.haritaKatmaniSec('google_uydu');Gocebe.cekmeceAc('katman')">GOOGLE UYDU</button>
          <button class="${this.aktifKatmanAdi === "google_rolyef" ? "birincil" : ""}" onclick="Gocebe.haritaKatmaniSec('google_rolyef');Gocebe.cekmeceAc('katman')">YER ŞEKİLLERİ (RÖLYEF)</button>
          <button class="${this.aktifKatmanAdi === "google_yol" ? "birincil" : ""}" onclick="Gocebe.haritaKatmaniSec('google_yol');Gocebe.cekmeceAc('katman')">GOOGLE YOL</button>
          <button class="${this.aktifKatmanAdi === "yerel_topo" ? "birincil" : ""}" onclick="Gocebe.haritaKatmaniSec('yerel_topo');Gocebe.cekmeceAc('katman')">YEREL / ÇEVRİM DIŞI</button>
        </div>
      </div>

      <div class="bolum-kutu">
        <h3>HARİTA KATMAN SEÇENEKLERİ</h3>
        <div class="satir">
          <button class="yesil" onclick="Gocebe.tumKatmanlarDurum(true)">TÜMÜNÜ GÖSTER</button>
          <button class="kirmizi" onclick="Gocebe.tumKatmanlarDurum(false)">TÜMÜNÜ GİZLE</button>
        </div>
        <label><input type="checkbox" ${this.katmanGorunur.arama ? "checked" : ""} onchange="Gocebe.katmanAcKapa('arama', this.checked)" /> TÜM ARAMA NOKTALARI</label>
        <label><input type="checkbox" ${this.katmanGorunur.yerler ? "checked" : ""} onchange="Gocebe.katmanAcKapa('yerler', this.checked)" /> ÖZEL KAYITLI YERLER (EV, İŞ VB.)</label>
        <label><input type="checkbox" ${this.katmanGorunur.karaNoktalar ? "checked" : ""} onchange="Gocebe.katmanAcKapa('karaNoktalar', this.checked)" /> KARA NOKTALAR (DİKKAT / TEHLİKE)</label>
        <label><input type="checkbox" ${this.katmanGorunur.fotograflar ? "checked" : ""} onchange="Gocebe.katmanAcKapa('fotograflar', this.checked)" /> KONUM FOTOĞRAFLARI</label>
      </div>
    `;
  },

  async panelCevrimdisi(icerik) {
    const indirilenler = await CevrimdisiHarita.indirilenleriAl();
    const indirilenMap = Object.fromEntries(indirilenler.map((x) => [x.id, x]));

    icerik.innerHTML = `
      <div class="bolum-kutu">
        <h3>GÜNCELLEME VE BELLEK YÖNETİMİ</h3>
        <label><input type="checkbox" ${CevrimdisiHarita.sadeceWifi ? "checked" : ""} onchange="Gocebe.wifiAyariDegistir(this.checked)" /> YALNIZCA WI-FI ÜZERİNDEN İNDİR / GÜNCELLE</label>
        <div class="satir">
          <button class="kirmizi" onclick="Gocebe.tumCevrimdisiSil()">TÜM BÖLGELERİ TOPLU SİL</button>
        </div>
        <div id="indirme-ilerleme" style="font-size:12px;color:#19a974;"></div>
      </div>

      <div class="bolum-kutu">
        <h3>ÜLKE VE BÖLGE LİSTESİ (PARÇA PARÇA İNDİRME)</h3>
        ${CevrimdisiHarita.bolgeler.map((b) => {
          const kayit = indirilenMap[b.id];
          return `
            <div class="liste-kart">
              <div><strong>${b.ad}</strong> <span class="etiket">${b.tip}</span></div>
              <div style="color:#9fb2c5;">${b.ulke} • ${kayit ? `İNDİRİLDİ (${kayit.boyutMb} MB • ${kayit.sonGuncelleme})` : `TAHMİNİ ~${b.tahminiMb} MB`}</div>
              <div class="satir">
                ${kayit
                  ? `<button class="birincil" onclick="Gocebe.bolgeIndirBaslat('${b.id}', true)">SİLMEDEN GÜNCELLE</button>
                     <button class="kirmizi" onclick="Gocebe.bolgeSilBaslat('${b.id}')">SİL</button>`
                  : `<button class="yesil" onclick="Gocebe.bolgeIndirBaslat('${b.id}', false)">İNDİR</button>`}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  async wifiAyariDegistir(acik) {
    CevrimdisiHarita.sadeceWifi = acik;
    await Depolama.ayarKaydet("cevrimdisi_wifi", acik);
  },

  async bolgeIndirBaslat(id, guncelle) {
    const el = document.getElementById("indirme-ilerleme");
    await CevrimdisiHarita.bolgeIndir(id, guncelle, (yapilan, toplam) => {
      if (el) el.textContent = `İŞLENİYOR: ${yapilan} / ${toplam} KARO (%${Math.round((yapilan / toplam) * 100)})`;
    });
    await this.cekmeceAc("cevrimdisi");
  },

  async bolgeSilBaslat(id) {
    await CevrimdisiHarita.bolgeSil(id);
    await this.cekmeceAc("cevrimdisi");
  },

  async tumCevrimdisiSil() {
    await CevrimdisiHarita.tumunuSil();
    await this.cekmeceAc("cevrimdisi");
  },

  async panelUcBoyut(icerik) {
    const kayitliRotalar = await Depolama.hepsiniAl("rotalar");
    const kiyasSecenek = `<option value="">KIYASLAMA YOK</option>` +
      kayitliRotalar.map((r) => `<option value="${r.id}">${r.ad}</option>`).join("");

    icerik.innerHTML = `
      <div class="bolum-kutu">
        <h3>3B ARAZİ, ROTA KIYASLAMA VE VİDEO</h3>
        <canvas id="tuval-3b"></canvas>
        <div style="font-size:11px;color:#9fb2c5;">PARMAKLA SÜRÜKLEYEREK DÖNDÜRÜN / EĞİN</div>
        <div class="satir">
          <label><input type="checkbox" ${UcBoyutVeVideo.mesafeGoster ? "checked" : ""} onchange="UcBoyutVeVideo.mesafeGoster=this.checked;UcBoyutVeVideo.ciz(document.getElementById('tuval-3b'))" /> MESAFE GÖSTERGESİ</label>
          <label><input type="checkbox" ${UcBoyutVeVideo.yukseklikGoster ? "checked" : ""} onchange="UcBoyutVeVideo.yukseklikGoster=this.checked;UcBoyutVeVideo.ciz(document.getElementById('tuval-3b'))" /> YÜKSEKLİK GÖSTERGESİ</label>
        </div>
        <label>KIYASLANACAK KAYITLI ROTA
          <select onchange="Gocebe.kiyasRotaSec(this.value)">${kiyasSecenek}</select>
        </label>
        <div class="satir">
          <button class="birincil" onclick="UcBoyutVeVideo.rotaVideosuUret('tuval-3b')">ROTA VİDEOSU OLUŞTUR (.WEBM)</button>
          <button class="yesil" onclick="Gocebe.mevcutRotayiKaydet()">AKTİF ROTAYI KAYDET</button>
        </div>
      </div>
    `;
    UcBoyutVeVideo.anaRota = this.aktifRotaNoktalari;
    UcBoyutVeVideo.tuvaliBagla("tuval-3b");
    UcBoyutVeVideo.ciz(document.getElementById("tuval-3b"));
  },

  async kiyasRotaSec(id) {
    UcBoyutVeVideo.kiyasRota = id ? await Depolama.al("rotalar", id) : null;
    UcBoyutVeVideo.ciz(document.getElementById("tuval-3b"));
  },

  async panelYerlerVeSistem(icerik) {
    const yerler = await Depolama.hepsiniAl("ozel_yerler");
    const rotalar = await Depolama.hepsiniAl("rotalar");

    icerik.innerHTML = `
      <div class="bolum-kutu">
        <h3>PİL YÖNETİMİ VE ARKA PLAN KAYDI</h3>
        <div class="satir">
          <button class="sari" onclick="Kopru.pilAyariniAc('HONOR')">HONOR PİL AYARI</button>
          <button class="birincil" onclick="Kopru.pilAyariniAc('SAMSUNG')">SAMSUNG PİL AYARI</button>
        </div>
      </div>

      <div class="bolum-kutu">
        <h3>DIŞA AKTARMA, DOSYA AÇMA VE YEDEKLEME</h3>
        <div class="satir">
          <button onclick="Gocebe.disaAktarFormat('gpx')">GPX İNDİR</button>
          <button onclick="Gocebe.disaAktarFormat('kml')">KML İNDİR</button>
          <button onclick="Gocebe.disaAktarFormat('geojson')">GEOJSON İNDİR</button>
          <button onclick="Gocebe.gorselRaporIndir(false)">RAPOR PNG</button>
          <button onclick="Gocebe.gorselRaporIndir(true)">PAYLAŞ</button>
        </div>
        <div class="satir">
          <button class="yesil" onclick="document.getElementById('gizli-dosya-ac').click()">DOSYA AÇ (GPX/KML/JSON)</button>
          <button class="birincil" onclick="Gocebe.tamYedekAl()">GOOGLE / KLASÖR YEDEĞİ AL</button>
          <button class="kirmizi" onclick="Gocebe.onbellekTemizle()">ÖNBELLEĞİ TEMİZLE</button>
        </div>
      </div>

      <div class="bolum-kutu">
        <h3>ÖZEL KAYITLI YERLER (${yerler.length})</h3>
        ${yerler.length === 0 ? `<div style="color:#9fb2c5;font-size:12px;">HENÜZ ÖZEL YER KAYDEDİLMEDİ.</div>` :
          yerler.map((y) => `
            <div class="liste-kart">
              <strong>${y.ad}</strong>
              <span style="color:#9fb2c5;">${y.lat.toFixed(5)}, ${y.lng.toFixed(5)}</span>
              <div class="satir">
                <button onclick="Gocebe.harita && Gocebe.harita.setView([${y.lat},${y.lng}],16)">GİT</button>
                <button class="kirmizi" onclick="Depolama.sil('ozel_yerler','${y.id}').then(()=>{Gocebe.kayitliKatmanlariCiz();Gocebe.cekmeceAc('yerler');})">SİL</button>
              </div>
            </div>
          `).join("")}
      </div>

      <div class="bolum-kutu">
        <h3>KAYITLI ROTALAR (${rotalar.length})</h3>
        ${rotalar.length === 0 ? `<div style="color:#9fb2c5;font-size:12px;">HENÜZ ROTA KAYDEDİLMEDİ.</div>` :
          rotalar.map((r) => `
            <div class="liste-kart">
              <strong>${r.ad}</strong>
              <span style="color:#9fb2c5;">${r.tarih} • ${(r.noktalar || []).length} NOKTA</span>
              <div class="satir">
                <button class="birincil" onclick="Gocebe.kayitliRotaYukle('${r.id}')">HARİTADA AÇ</button>
                <button class="kirmizi" onclick="Depolama.sil('rotalar','${r.id}').then(()=>Gocebe.cekmeceAc('yerler'))">SİL</button>
              </div>
            </div>
          `).join("")}
      </div>
    `;
  },

  async kayitliRotaYukle(id) {
    const r = await Depolama.al("rotalar", id);
    if (!r) return;
    this.aktifRotaNoktalari = r.noktalar || [];
    this.rotayiCiz();
    if (this.harita && this.aktifRotaNoktalari.length >= 2) {
      this.harita.fitBounds(L.latLngBounds(this.aktifRotaNoktalari.map((n) => [n.lat, n.lng])), { padding: [30, 30] });
    }
    Kopru.bildir(`ROTA YÜKLENDİ: ${r.ad}`);
  },

  disaAktarFormat(bicim) {
    const rota = { ad: "KKS_GOCEBE_ROTA", aracModu: this.aracModu, tarih: new Date().toISOString(), noktalar: this.aktifRotaNoktalari };
    if (bicim === "gpx") DisaAktar.indir(DisaAktar.gpxUret(rota), "KKS_Gocebe_Rota.gpx", "application/gpx+xml");
    else if (bicim === "kml") DisaAktar.indir(DisaAktar.kmlUret(rota), "KKS_Gocebe_Rota.kml", "application/vnd.google-earth.kml+xml");
    else DisaAktar.indir(DisaAktar.geojsonUret(rota), "KKS_Gocebe_Rota.geojson", "application/geo+json");
    Kopru.bildir(`${bicim.toUpperCase()} DOSYASI İNDİRİLDİ.`);
  },

  async tamYedekAl() {
    const paket = await Depolama.tumYedegiAl();
    DisaAktar.indir(JSON.stringify(paket, null, 2), `KKS_Gocebe_Tam_Yedek_${Date.now()}.json`, "application/json");
    Kopru.bildir("TÜM ROTA, YER VE FOTOĞRAF YEDEĞİ İNDİRİLDİ (GOOGLE DRIVE'A YÜKLENEBİLİR).");
  },

  async onbellekTemizle() {
    if ("caches" in window) {
      const adlar = await caches.keys();
      await Promise.all(adlar.map((a) => caches.delete(a)));
    }
    Kopru.bildir("UYGULAMA ÖNBELLEĞİ TEMİZLENDİ.");
  }
};

/* ================== BAŞLATMA ================== */
window.addEventListener("DOMContentLoaded", async () => {
  await Depolama.ac();
  await MedyaModulu.baslat();
  await Gocebe.baslat();

  const saatGuncelle = () => {
    const el = document.getElementById("ana-saat-tarih");
    if (el) el.textContent = new Date().toLocaleString("tr-TR", { dateStyle: "full", timeStyle: "medium" }).toLocaleUpperCase("tr");
  };
  saatGuncelle();
  setInterval(saatGuncelle, 1000);

  const agGuncelle = () => {
    const b = document.getElementById("baglanti-durum");
    if (b) b.textContent = navigator.onLine ? "ÇEVRİMİÇİ" : "ÇEVRİM DIŞI";
  };
  window.addEventListener("online", agGuncelle);
  window.addEventListener("offline", agGuncelle);
  agGuncelle();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
});
