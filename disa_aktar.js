/* ========================================================================
   DIŞA AKTARMA, DOSYA AÇMA (GPX/KML/GeoJSON), PNG RAPOR VE GOOGLE YEDEK
   ======================================================================== */
const DisaAktar = {
  indir(metin, dosyaAdi, mime) {
    const blob = new Blob([metin], { type: mime || "application/octet-stream" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = dosyaAdi;
    a.click();
  },

  gpxUret(rota) {
    const ad = (rota.ad || "KKS_GOCEBE_ROTA").replace(/[<>&]/g, "");
    const noktalar = (rota.noktalar || []).map((n) =>
      `      <trkpt lat="${n.lat}" lon="${n.lng}"><ele>${n.ele || 0}</ele><time>${new Date(n.zaman || Date.now()).toISOString()}</time></trkpt>`
    ).join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="KKS - GOCEBE">
  <metadata><name>${ad}</name></metadata>
  <trk><name>${ad}</name><trkseg>
${noktalar}
  </trkseg></trk>
</gpx>`;
  },

  kmlUret(rota) {
    const ad = (rota.ad || "KKS_GOCEBE_ROTA").replace(/[<>&]/g, "");
    const koord = (rota.noktalar || []).map((n) => `${n.lng},${n.lat},${n.ele || 0}`).join(" ");
    return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${ad}</name>
    <Placemark>
      <name>${ad}</name>
      <LineString><altitudeMode>absolute</altitudeMode><coordinates>${koord}</coordinates></LineString>
    </Placemark>
  </Document>
</kml>`;
  },

  geojsonUret(rota) {
    return JSON.stringify({
      type: "FeatureCollection",
      features: [{
        type: "Feature",
        properties: { ad: rota.ad, aracModu: rota.aracModu, tarih: rota.tarih },
        geometry: {
          type: "LineString",
          coordinates: (rota.noktalar || []).map((n) => [n.lng, n.lat, n.ele || 0])
        }
      }]
    }, null, 2);
  },

  dosyaCozumle(dosyaAdi, icerik) {
    const kucuk = dosyaAdi.toLowerCase();
    const noktalar = [];
    if (kucuk.endsWith(".gpx")) {
      const eslesme = [...icerik.matchAll(/<trkpt[^>]*lat="([^"]+)"[^>]*lon="([^"]+)"[^>]*>([\s\S]*?)<\/trkpt>/gi)];
      eslesme.forEach((m) => {
        const eleM = m[3].match(/<ele>([^<]+)<\/ele>/i);
        noktalar.push({ lat: Number(m[1]), lng: Number(m[2]), ele: eleM ? Number(eleM[1]) : 0, hiz: 0, zaman: Date.now() });
      });
    } else if (kucuk.endsWith(".kml")) {
      const m = icerik.match(/<coordinates>([\s\S]*?)<\/coordinates>/i);
      if (m) {
        m[1].trim().split(/\s+/).forEach((satir) => {
          const [lng, lat, ele] = satir.split(",").map(Number);
          if (!isNaN(lat) && !isNaN(lng)) noktalar.push({ lat, lng, ele: ele || 0, hiz: 0, zaman: Date.now() });
        });
      }
    } else {
      const json = JSON.parse(icerik);
      if (json.rotalar && json.uygulama) {
        return { yedekPaketi: json };
      }
      const geom = json.features ? json.features[0]?.geometry : json.geometry;
      if (geom && Array.isArray(geom.coordinates)) {
        geom.coordinates.forEach(([lng, lat, ele]) => {
          noktalar.push({ lat, lng, ele: ele || 0, hiz: 0, zaman: Date.now() });
        });
      }
    }
    return { ad: dosyaAdi.replace(/\.[^.]+$/, "").toLocaleUpperCase("tr"), noktalar };
  },

  raporPngUret(rotaAdi, noktalar, aracModuAd, paylasilsinMi = false) {
    const ozet = EgimVeArac.rotaCozumle(noktalar);
    const tuval = document.createElement("canvas");
    tuval.width = 960;
    tuval.height = 540;
    const ctx = tuval.getContext("2d");

    ctx.fillStyle = "#0c1218";
    ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = "#141e27";
    ctx.fillRect(24, 24, 912, 492);
    ctx.strokeStyle = "#1f8ef1";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 912, 492);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("KKS – GÖÇEBE • ROTA VE EĞİM RAPORU", 48, 72);

    ctx.fillStyle = "#9fb2c5";
    ctx.font = "bold 17px sans-serif";
    ctx.fillText(`ROTA ADI: ${rotaAdi || "ADSIZ ROTA"}   •   ARAÇ: ${aracModuAd}`, 48, 108);
    ctx.fillText(`TARİH: ${new Date().toLocaleString("tr-TR")}`, 48, 136);

    const kutular = [
      ["TOPLAM MESAFE", `${(ozet.mesafeM / 1000).toFixed(2)} KM`],
      ["TOPLAM TIRMANIŞ", `+${Math.round(ozet.tirmanisM)} M`],
      ["TOPLAM İNİŞ", `-${Math.round(ozet.inisM)} M`],
      ["EN DİK EĞİM", `%${ozet.maksEgimYuzde.toFixed(1)}`]
    ];
    kutular.forEach(([b, d], i) => {
      const x = 48 + i * 218;
      ctx.fillStyle = "#0e161d";
      ctx.fillRect(x, 160, 204, 82);
      ctx.strokeStyle = "#2a3c4d";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, 160, 204, 82);
      ctx.fillStyle = "#9fb2c5";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(b, x + 14, 188);
      ctx.fillStyle = "#19a974";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(d, x + 14, 224);
    });

    ctx.fillStyle = "#090f15";
    ctx.fillRect(48, 266, 864, 210);
    if (ozet.profiller.length >= 2) {
      const minE = Math.min(...ozet.profiller.map((p) => p.ele));
      const maxE = Math.max(...ozet.profiller.map((p) => p.ele));
      const aralik = Math.max(10, maxE - minE);
      const topM = Math.max(1, ozet.profiller[ozet.profiller.length - 1].kumulatifM);
      for (let i = 1; i < ozet.profiller.length; i++) {
        const p0 = ozet.profiller[i - 1], p1 = ozet.profiller[i];
        const x0 = 64 + (p0.kumulatifM / topM) * 832;
        const y0 = 456 - ((p0.ele - minE) / aralik) * 165;
        const x1 = 64 + (p1.kumulatifM / topM) * 832;
        const y1 = 456 - ((p1.ele - minE) / aralik) * 165;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = EgimVeArac.renkOlcegi(Math.abs(p1.egimYuzde), 0, 15);
        ctx.stroke();
      }
    }

    tuval.toBlob((blob) => {
      if (!blob) return;
      const dosyaAdi = `KKS_Gocebe_Rapor_${Date.now()}.png`;
      if (paylasilsinMi) {
        Kopru.paylas("KKS – GÖÇEBE ROTA RAPORU", `${rotaAdi} - ${(ozet.mesafeM / 1000).toFixed(2)} KM`, blob, dosyaAdi);
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = dosyaAdi;
        a.click();
        Kopru.bildir("RAPOR GÖRSELİ (PNG) KAYDEDİLDİ.");
      }
    }, "image/png");
  }
};
