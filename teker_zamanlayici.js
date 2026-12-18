/* ========================================================================
   SINIRSIZ KAYDIRILABİLİR SAAT / DAKİKA TEKERİ
   Sabit süreli düğmeler olmadan esnek saat (00–99) ve dakika (00–59) seçimi.
   ======================================================================== */
class TekerZamanlayici {
  constructor(kapsayiciId, varsayilanSaat = 0, varsayilanDakika = 30) {
    this.kapsayici = document.getElementById(kapsayiciId);
    this.saat = varsayilanSaat;
    this.dakika = varsayilanDakika;
    if (this.kapsayici) this.olustur();
  }

  olustur() {
    const saatOgeleri = [];
    for (let s = 0; s <= 99; s++) {
      const yazi = String(s).padStart(2, "0");
      saatOgeleri.push(`<div class="teker-oge${s === this.saat ? " etkin" : ""}" data-deger="${s}">${yazi}</div>`);
    }
    const dkOgeleri = [];
    for (let d = 0; d <= 59; d++) {
      const yazi = String(d).padStart(2, "0");
      dkOgeleri.push(`<div class="teker-oge${d === this.dakika ? " etkin" : ""}" data-deger="${d}">${yazi}</div>`);
    }

    this.kapsayici.innerHTML = `
      <div class="teker-kapsayici">
        <div class="teker-sutun">
          <div class="teker-baslik">SAAT (KAYDIR)</div>
          <div class="teker-liste" data-tur="saat">
            <div class="teker-oge" style="visibility:hidden">00</div>
            ${saatOgeleri.join("")}
            <div class="teker-oge" style="visibility:hidden">00</div>
          </div>
        </div>
        <div class="teker-ayirac">:</div>
        <div class="teker-sutun">
          <div class="teker-baslik">DAKİKA (KAYDIR)</div>
          <div class="teker-liste" data-tur="dakika">
            <div class="teker-oge" style="visibility:hidden">00</div>
            ${dkOgeleri.join("")}
            <div class="teker-oge" style="visibility:hidden">00</div>
          </div>
        </div>
      </div>
    `;

    this.saatListe = this.kapsayici.querySelector('[data-tur="saat"]');
    this.dkListe = this.kapsayici.querySelector('[data-tur="dakika"]');

    this._bagla(this.saatListe, "saat");
    this._bagla(this.dkListe, "dakika");
    this.konumlan();
  }

  _bagla(liste, alan) {
    const satirYukseklik = 38;
    liste.addEventListener("scroll", () => {
      const indeks = Math.round(liste.scrollTop / satirYukseklik);
      const maxDeger = alan === "saat" ? 99 : 59;
      const yeni = Math.max(0, Math.min(maxDeger, indeks));
      this[alan] = yeni;
      liste.querySelectorAll(".teker-oge[data-deger]").forEach((el) => {
        el.classList.toggle("etkin", Number(el.dataset.deger) === yeni);
      });
    });

    liste.addEventListener("click", (e) => {
      const oge = e.target.closest(".teker-oge[data-deger]");
      if (!oge) return;
      const deger = Number(oge.dataset.deger);
      this[alan] = deger;
      liste.scrollTo({ top: deger * satirYukseklik, behavior: "smooth" });
    });
  }

  konumlan() {
    if (this.saatListe) this.saatListe.scrollTop = this.saat * 38;
    if (this.dkListe) this.dkListe.scrollTop = this.dakika * 38;
  }

  toplamSaniye() {
    return (this.saat * 3600) + (this.dakika * 60);
  }
}
