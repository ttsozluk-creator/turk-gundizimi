/* ========================================================================
   3B (3D) ARAZİ / ROTA GÖRSELLEŞTİRME, KIYASLAMA VE ROTA VİDEOSU (WebM)
   - Perspektif 3B yükselti ızgarası + döndürme / eğme / yakınlaştırma
   - İki rotayı 3B üzerinde yan yana/üst üste kıyaslama
   - Mesafe ve yükseklik göstergelerini açıp kapatma
   - Google benzeri canlandırmalı rota videosu (WebM) üretip indirme
   ======================================================================== */
const UcBoyutVeVideo = {
  aciYatay: 0.65,
  aciDikey: 0.55,
  yakinlik: 1.0,
  mesafeGoster: true,
  yukseklikGoster: true,
  surukleniyor: false,
  sonX: 0,
  sonY: 0,
  anaRota: [],
  kiyasRota: null,
  videoKaydediyor: false,

  tuvaliBagla(tuvalId) {
    const tuval = document.getElementById(tuvalId);
    if (!tuval || tuval._3bBagli) return;
    tuval._3bBagli = true;

    tuval.addEventListener("mousedown", (e) => {
      this.surukleniyor = true;
      this.sonX = e.clientX;
      this.sonY = e.clientY;
    });
    window.addEventListener("mouseup", () => { this.surukleniyor = false; });
    window.addEventListener("mousemove", (e) => {
      if (!this.surukleniyor) return;
      this.aciYatay += (e.clientX - this.sonX) * 0.01;
      this.aciDikey = Math.max(0.15, Math.min(1.4, this.aciDikey + (e.clientY - this.sonY) * 0.01));
      this.sonX = e.clientX;
      this.sonY = e.clientY;
      this.ciz(tuval);
    });
    tuval.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.yakinlik = Math.max(0.5, Math.min(2.5, this.yakinlik - e.deltaY * 0.001));
      this.ciz(tuval);
    }, { passive: false });

    tuval.addEventListener("touchstart", (e) => {
      if (e.touches[0]) {
        this.surukleniyor = true;
        this.sonX = e.touches[0].clientX;
        this.sonY = e.touches[0].clientY;
      }
    }, { passive: true });
    tuval.addEventListener("touchmove", (e) => {
      if (!this.surukleniyor || !e.touches[0]) return;
      this.aciYatay += (e.touches[0].clientX - this.sonX) * 0.012;
      this.aciDikey = Math.max(0.15, Math.min(1.4, this.aciDikey + (e.touches[0].clientY - this.sonY) * 0.012));
      this.sonX = e.touches[0].clientX;
      this.sonY = e.touches[0].clientY;
      this.ciz(tuval);
    }, { passive: true });
    tuval.addEventListener("touchend", () => { this.surukleniyor = false; });
  },

  izdusum(x, y, z, gen, yuk) {
    const cosY = Math.cos(this.aciYatay), sinY = Math.sin(this.aciYatay);
    const cosX = Math.cos(this.aciDikey), sinX = Math.sin(this.aciDikey);
    const rx = x * cosY - y * sinY;
    const ry = x * sinY + y * cosY;
    const rz = z;
    const py = ry * cosX - rz * sinX;
    const pz = ry * sinX + rz * cosX;
    const olcek = (Math.min(gen, yuk) * 0.58 * this.yakinlik) / (3.2 + py * 0.35);
    return { sx: gen / 2 + rx * olcek, sy: yuk * 0.58 - pz * olcek };
  },

  ciz(tuval, animasyonOrani = 1.0) {
    if (!tuval) return;
    const gen = tuval.clientWidth || 340;
    const yuk = tuval.clientHeight || 250;
    if (tuval.width !== gen || tuval.height !== yuk) {
      tuval.width = gen;
      tuval.height = yuk;
    }
    const ctx = tuval.getContext("2d");
    ctx.fillStyle = "#070d12";
    ctx.fillRect(0, 0, gen, yuk);

    // 3B Arazi Izgarası
    ctx.strokeStyle = "rgba(42, 60, 77, 0.55)";
    ctx.lineWidth = 1;
    const izgara = 8;
    for (let i = -izgara; i <= izgara; i += 2) {
      const a = this.izdusum(i / izgara, -1, 0, gen, yuk);
      const b = this.izdusum(i / izgara, 1, 0, gen, yuk);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();

      const c = this.izdusum(-1, i / izgara, 0, gen, yuk);
      const d = this.izdusum(1, i / izgara, 0, gen, yuk);
      ctx.beginPath(); ctx.moveTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.stroke();
    }

    const tumNoktalar = [...(this.anaRota || []), ...((this.kiyasRota && this.kiyasRota.noktalar) || [])];
    if (tumNoktalar.length < 2) {
      ctx.fillStyle = "#9fb2c5";
      ctx.font = "12px sans-serif";
      ctx.fillText("3B GÖRÜNÜM İÇİN HARİTADA ROTA OLUŞTURUN VEYA KAYIT SEÇİN", 14, yuk / 2);
      return;
    }

    const minLat = Math.min(...tumNoktalar.map((n) => n.lat));
    const maxLat = Math.max(...tumNoktalar.map((n) => n.lat));
    const minLng = Math.min(...tumNoktalar.map((n) => n.lng));
    const maxLng = Math.max(...tumNoktalar.map((n) => n.lng));
    const minEle = Math.min(...tumNoktalar.map((n) => n.ele || 0));
    const maxEle = Math.max(...tumNoktalar.map((n) => n.ele || 0));
    const spanXY = Math.max(0.0005, maxLat - minLat, maxLng - minLng);
    const spanZ = Math.max(20, maxEle - minEle);

    const rotaCiz = (noktalar, renk, oran, baslik) => {
      if (!noktalar || noktalar.length < 2) return;
      const son = Math.max(2, Math.floor(noktalar.length * oran));

      // Yükseklik destek dikmeleri
      if (this.yukseklikGoster) {
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 1;
        const adim = Math.max(1, Math.floor(son / 14));
        for (let i = 0; i < son; i += adim) {
          const n = noktalar[i];
          const nx = ((n.lng - (minLng + maxLng) / 2) / spanXY) * 1.6;
          const ny = ((n.lat - (minLat + maxLat) / 2) / spanXY) * 1.6;
          const nz = ((n.ele || 0) - minEle) / spanZ * 0.9;
          const taban = this.izdusum(nx, ny, 0, gen, yuk);
          const tepe = this.izdusum(nx, ny, nz, gen, yuk);
          ctx.beginPath(); ctx.moveTo(taban.sx, taban.sy); ctx.lineTo(tepe.sx, tepe.sy); ctx.stroke();
        }
      }

      // 3B Rota çizgisi
      ctx.beginPath();
      let sonEkran = null;
      for (let i = 0; i < son; i++) {
        const n = noktalar[i];
        const nx = ((n.lng - (minLng + maxLng) / 2) / spanXY) * 1.6;
        const ny = ((n.lat - (minLat + maxLat) / 2) / spanXY) * 1.6;
        const nz = ((n.ele || 0) - minEle) / spanZ * 0.9;
        const p = this.izdusum(nx, ny, nz, gen, yuk);
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
        sonEkran = { p, n };
      }
      ctx.strokeStyle = renk;
      ctx.lineWidth = 3;
      ctx.stroke();

      if (sonEkran) {
        ctx.beginPath();
        ctx.arc(sonEkran.p.sx, sonEkran.p.sy, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        if (this.yukseklikGoster) {
          ctx.fillStyle = renk;
          ctx.font = "bold 11px sans-serif";
          ctx.fillText(`${baslik}: ${Math.round(sonEkran.n.ele || 0)} M`, sonEkran.p.sx + 7, sonEkran.p.sy - 4);
        }
      }
    };

    rotaCiz(this.anaRota, "#1f8ef1", animasyonOrani, "ANA");
    if (this.kiyasRota && this.kiyasRota.noktalar) {
      rotaCiz(this.kiyasRota.noktalar, "#e6a700", animasyonOrani, "KIYAS");
    }

    // Üst bilgi katmanı
    ctx.fillStyle = "rgba(12,18,24,0.78)";
    ctx.fillRect(8, 8, gen - 16, 26);
    ctx.fillStyle = "#edf3f8";
    ctx.font = "bold 11px sans-serif";
    const ozet = EgimVeArac.rotaCozumle(this.anaRota);
    const parcalar = ["KKS – GÖÇEBE 3B"];
    if (this.mesafeGoster) parcalar.push(`MESAFE: ${(ozet.mesafeM / 1000).toFixed(2)} KM`);
    if (this.yukseklikGoster) parcalar.push(`TIRMANIŞ: +${Math.round(ozet.tirmanisM)} M`);
    ctx.fillText(parcalar.join("  •  "), 14, 25);
  },

  async rotaVideosuUret(tuvalId) {
    const tuval = document.getElementById(tuvalId);
    if (!tuval || !this.anaRota || this.anaRota.length < 2) {
      Kopru.bildir("VİDEO İÇİN EN AZ 2 NOKTALI BİR ROTA GEREKLİ.");
      return;
    }
    if (typeof MediaRecorder === "undefined" || !tuval.captureStream) {
      Kopru.bildir("BU TARAYICIDA VİDEO KAYDI DESTEKLENMİYOR.");
      return;
    }
    if (this.videoKaydediyor) return;
    this.videoKaydediyor = true;
    Kopru.bildir("ROTA VİDEOSU OLUŞTURULUYOR (4 SANİYE)...");

    const akis = tuval.captureStream(30);
    const parcalar = [];
    const mr = new MediaRecorder(akis, { mimeType: "video/webm" });
    mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) parcalar.push(e.data); };
    mr.onstop = () => {
      const blob = new Blob(parcalar, { type: "video/webm" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `KKS_Gocebe_Rota_Videosu_${Date.now()}.webm`;
      a.click();
      this.videoKaydediyor = false;
      Kopru.bildir("ROTA VİDEOSU (.WEBM) İNDİRİLDİ.");
    };

    mr.start();
    const baslangicAci = this.aciYatay;
    const toplamKare = 120;
    let kare = 0;

    const adim = () => {
      kare++;
      const oran = kare / toplamKare;
      this.aciYatay = baslangicAci + oran * Math.PI * 1.2;
      this.ciz(tuval, oran);
      if (kare < toplamKare) {
        requestAnimationFrame(adim);
      } else {
        mr.stop();
      }
    };
    requestAnimationFrame(adim);
  }
};
