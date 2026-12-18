/* ========================================================================
   YEREL VERİTABANI (IndexedDB)
   Tüm veriler ücretsiz olarak cihazda saklanır:
   - rotalar, ozel_yerler, kara_noktalar, fotograflar,
     cevrimdisi_bolgeler, harita_karolari, ayarlar
   ======================================================================== */
const Depolama = {
  db: null,
  DB_ADI: "KKS_Gocebe_Yerel_DB",
  SURUM: 1,

  ac() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((resolve, reject) => {
      const istek = indexedDB.open(this.DB_ADI, this.SURUM);
      istek.onupgradeneeded = (e) => {
        const db = e.target.result;
        const tablolar = [
          "rotalar",
          "ozel_yerler",
          "kara_noktalar",
          "fotograflar",
          "cevrimdisi_bolgeler",
          "harita_karolari",
          "ayarlar"
        ];
        tablolar.forEach((ad) => {
          if (!db.objectStoreNames.contains(ad)) {
            db.createObjectStore(ad, { keyPath: "id" });
          }
        });
      };
      istek.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };
      istek.onerror = () => reject(istek.error);
    });
  },

  async koy(tablo, kayit) {
    const db = await this.ac();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(tablo, "readwrite");
      tx.objectStore(tablo).put(kayit);
      tx.oncomplete = () => resolve(kayit);
      tx.onerror = () => reject(tx.error);
    });
  },

  async al(tablo, id) {
    const db = await this.ac();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(tablo, "readonly");
      const req = tx.objectStore(tablo).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  },

  async hepsiniAl(tablo) {
    const db = await this.ac();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(tablo, "readonly");
      const req = tx.objectStore(tablo).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async sil(tablo, id) {
    const db = await this.ac();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(tablo, "readwrite");
      tx.objectStore(tablo).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async tabloyuTemizle(tablo) {
    const db = await this.ac();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(tablo, "readwrite");
      tx.objectStore(tablo).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async ayarAl(anahtar, varsayilan) {
    const kayit = await this.al("ayarlar", anahtar);
    return kayit ? kayit.deger : varsayilan;
  },

  async ayarKaydet(anahtar, deger) {
    return this.koy("ayarlar", { id: anahtar, deger, guncellendi: Date.now() });
  },

  async tumYedegiAl() {
    return {
      uygulama: "TÜRK GÜNDİZİMİ – KKS GÖÇEBE",
      tarih: new Date().toISOString(),
      rotalar: await this.hepsiniAl("rotalar"),
      ozel_yerler: await this.hepsiniAl("ozel_yerler"),
      kara_noktalar: await this.hepsiniAl("kara_noktalar"),
      fotograflar: await this.hepsiniAl("fotograflar"),
      ayarlar: await this.hepsiniAl("ayarlar")
    };
  },

  async yedektenYukle(paket) {
    const listeler = ["rotalar", "ozel_yerler", "kara_noktalar", "fotograflar", "ayarlar"];
    for (const tablo of listeler) {
      if (Array.isArray(paket[tablo])) {
        for (const oge of paket[tablo]) {
          if (oge && oge.id) await this.koy(tablo, oge);
        }
      }
    }
  }
};
