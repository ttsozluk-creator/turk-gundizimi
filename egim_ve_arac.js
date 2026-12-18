/* ========================================================================
   EĞİM (% VE °), YÜKSEKLİK PROFİLİ VE 7 ARAÇ MODU HESAPLAYICISI
   ======================================================================== */
const ARAC_MODLARI = {
  yuruyus:    { ad: "YÜRÜYÜŞ",         osrm: "foot",    varsayilanHiz: 5,  boyutGerekli: false, maksEgim: 35 },
  bisiklet:   { ad: "BİSİKLET",        osrm: "bike",    varsayilanHiz: 18, boyutGerekli: false, maksEgim: 18 },
  motosiklet: { ad: "MOTOSİKLET",      osrm: "driving", varsayilanHiz: 75, boyutGerekli: false, maksEgim: 22 },
  binek:      { ad: "BİNEK ARAÇ",      osrm: "driving", varsayilanHiz: 85, boyutGerekli: false, maksEgim: 20 },
  otobus:     { ad: "OTOBÜS",          osrm: "driving", varsayilanHiz: 70, boyutGerekli: true,  maksEgim: 12 },
  kamyon:     { ad: "KAMYON",          osrm: "driving", varsayilanHiz: 65, boyutGerekli: true,  maksEgim: 10 },
  tir:        { ad: "TIR (AĞIR ARAÇ)", osrm: "driving", varsayilanHiz: 60, boyutGerekli: true,  maksEgim: 8 }
};

const EgimVeArac = {
  haversineMetre(a, b) {
    const R = 6371000;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLng = (b.lng - a.lng) * Math.PI / 180;
    const lat1 = a.lat * Math.PI / 180;
    const lat2 = b.lat * Math.PI / 180;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  },

  egimHesapla(yukseklikFarkiM, yatayMesafeM) {
    if (!yatayMesafeM || yatayMesafeM < 1) {
      return { yuzde: 0, derece: 0 };
    }
    const oran = yukseklikFarkiM / yatayMesafeM;
    const yuzde = oran * 100;
    const derece = Math.atan(oran) * (180 / Math.PI);
    return {
      yuzde: Number(yuzde.toFixed(1)),
      derece: Number(derece.toFixed(1))
    };
  },

  rotaCozumle(noktalar) {
    if (!noktalar || noktalar.length === 0) {
      return { mesafeM: 0, tirmanisM: 0, inisM: 0, maksEgimYuzde: 0, profiller: [] };
    }
    let mesafeM = 0;
    let tirmanisM = 0;
    let inisM = 0;
    let maksEgimYuzde = 0;
    const profiller = [];

    for (let i = 0; i < noktalar.length; i++) {
      const n = noktalar[i];
      let d = 0;
      let egim = { yuzde: 0, derece: 0 };
      if (i > 0) {
        const onceki = noktalar[i - 1];
        d = this.haversineMetre(onceki, n);
        mesafeM += d;
        const dh = (n.ele || 0) - (onceki.ele || 0);
        if (dh > 0) tirmanisM += dh;
        else inisM += Math.abs(dh);
        egim = this.egimHesapla(dh, d);
        if (Math.abs(egim.yuzde) > maksEgimYuzde) maksEgimYuzde = Math.abs(egim.yuzde);
      }
      profiller.push({
        indeks: i,
        lat: n.lat,
        lng: n.lng,
        ele: Number((n.ele || 0).toFixed(1)),
        hiz: Number((n.hiz || 0).toFixed(1)),
        kumulatifM: mesafeM,
        egimYuzde: egim.yuzde,
        egimDerece: egim.derece
      });
    }
    return { mesafeM, tirmanisM, inisM, maksEgimYuzde, profiller };
  },

  aracUygunlukDenetle(modAnahtar, aracBoyut, ozet) {
    const mod = ARAC_MODLARI[modAnahtar] || ARAC_MODLARI.binek;
    const uyarilar = [];
    if (ozet.maksEgimYuzde > mod.maksEgim) {
      uyarilar.push(`DİKKAT: ROTA ÜZERİNDE %${ozet.maksEgimYuzde.toFixed(1)} EĞİM VAR (${mod.ad} SINIRI %${mod.maksEgim}).`);
    }
    if (mod.boyutGerekli && aracBoyut) {
      if (Number(aracBoyut.yukseklik) > 4.0) {
        uyarilar.push(`YÜKSEKLİK UYARISI (${aracBoyut.yukseklik} M): ALÇAK KÖPRÜ VE GEÇİTLERİ KONTROL EDİN.`);
      }
      if (Number(aracBoyut.agirlik) > 20) {
        uyarilar.push(`AĞIRLIK UYARISI (${aracBoyut.agirlik} TON): AĞIR TAŞIT YASAKLI KENT İÇİ YOLLARDAN KAÇININ.`);
      }
    }
    return uyarilar;
  },

  renkOlcegi(deger, minD, maxD) {
    const oran = maxD === minD ? 0.5 : Math.max(0, Math.min(1, (deger - minD) / (maxD - minD)));
    if (oran < 0.5) {
      const t = oran * 2;
      const r = Math.round(25 + (230 - 25) * t);
      const g = Math.round(169 + (167 - 169) * t);
      const b = Math.round(116 - 116 * t);
      return `rgb(${r},${g},${b})`;
    } else {
      const t = (oran - 0.5) * 2;
      const r = Math.round(230 + (224 - 230) * t);
      const g = Math.round(167 - (167 - 79) * t);
      const b = Math.round(0 + 95 * t);
      return `rgb(${r},${g},${b})`;
    }
  },

  grafikCiz(tuval, profiller, seciliIndeks, tiklamaGeriCagirim) {
    if (!tuval) return;
    const dpr = window.devicePixelRatio || 1;
    const gen = tuval.clientWidth || 320;
    const yuk = tuval.clientHeight || 76;
    tuval.width = gen * dpr;
    tuval.height = yuk * dpr;
    const ctx = tuval.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, gen, yuk);

    if (!profiller || profiller.length < 2) {
      ctx.fillStyle = "#9fb2c5";
      ctx.font = "11px sans-serif";
      ctx.fillText("EĞİM VE YÜKSEKLİK GRAFİĞİ İÇİN ROTA ÇİZİN VEYA KAYIT BAŞLATIN", 10, yuk / 2 + 4);
      return;
    }

    const minEle = Math.min(...profiller.map((p) => p.ele));
    const maxEle = Math.max(...profiller.map((p) => p.ele));
    const aralikEle = Math.max(10, maxEle - minEle);
    const toplamM = Math.max(1, profiller[profiller.length - 1].kumulatifM);
    const padX = 8, padY = 10;

    // Dolgu
    ctx.beginPath();
    profiller.forEach((p, i) => {
      const x = padX + (p.kumulatifM / toplamM) * (gen - padX * 2);
      const y = yuk - padY - ((p.ele - minEle) / aralikEle) * (yuk - padY * 2);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(gen - padX, yuk - padY);
    ctx.lineTo(padX, yuk - padY);
    ctx.closePath();
    ctx.fillStyle = "rgba(31, 142, 241, 0.22)";
    ctx.fill();

    // Eğime göre renkli çizgi parçaları
    for (let i = 1; i < profiller.length; i++) {
      const p0 = profiller[i - 1];
      const p1 = profiller[i];
      const x0 = padX + (p0.kumulatifM / toplamM) * (gen - padX * 2);
      const y0 = yuk - padY - ((p0.ele - minEle) / aralikEle) * (yuk - padY * 2);
      const x1 = padX + (p1.kumulatifM / toplamM) * (gen - padX * 2);
      const y1 = yuk - padY - ((p1.ele - minEle) / aralikEle) * (yuk - padY * 2);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = this.renkOlcegi(Math.abs(p1.egimYuzde), 0, 15);
      ctx.stroke();
    }

    // Seçili nokta dikey çizgisi
    if (typeof seciliIndeks === "number" && profiller[seciliIndeks]) {
      const p = profiller[seciliIndeks];
      const x = padX + (p.kumulatifM / toplamM) * (gen - padX * 2);
      const y = yuk - padY - ((p.ele - minEle) / aralikEle) * (yuk - padY * 2);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, yuk);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#e6a700";
      ctx.fill();
    }

    // Etkileşim (fare / parmak)
    if (!tuval._bagli) {
      tuval._bagli = true;
      const sec = (clientX) => {
        if (!tuval._sonProfiller || tuval._sonProfiller.length < 2) return;
        const rect = tuval.getBoundingClientRect();
        const oran = Math.max(0, Math.min(1, (clientX - rect.left - padX) / (rect.width - padX * 2)));
        const idx = Math.round(oran * (tuval._sonProfiller.length - 1));
        if (tuval._geriCagirim) tuval._geriCagirim(idx, tuval._sonProfiller[idx]);
      };
      tuval.addEventListener("mousemove", (e) => sec(e.clientX));
      tuval.addEventListener("touchmove", (e) => {
        if (e.touches[0]) sec(e.touches[0].clientX);
      }, { passive: true });
      tuval.addEventListener("click", (e) => sec(e.clientX));
    }
    tuval._sonProfiller = profiller;
    tuval._geriCagirim = tiklamaGeriCagirim;
  }
};
