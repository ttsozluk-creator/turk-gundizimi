# ARI TÜRK SÖZLÜĞÜ — RESMÎ KULLANIM KILAVUZU (v5.2)

> **Sürüm:** `v2026.12.25_22.35.00` • **Tarih:** 25 Aralık 2026 • **Aktif Veri Seti:** **28 Dil** • **4.597.780 Kayıt** (`521,78 MiB`) • **Çapraz Köprü (`kopru/`):** **262.438 Kavram Düğümü** (`11` parça • `25,32 MiB`)

---

## 1. Proje Kimliği ve Temel Mimari

**ARI Türk Sözlüğü**, Türkiye Türkçesi ve Kazan Tatarcası çekirdeği çevresinde Türk dünyası dilleri ile bölgesel ve uluslararası dilleri tek bir **Kavram Merkezi (Concept-Hub)** çatısında birleştiren; reklamsız, çevrimdışı çalışabilen ve çok abeceli dijital sözlük sistemidir.

* **Sürüm Ailesi:**
  * **ARI Yalın:** Düşük depolama alanına sahip cihazlar için hafif çekirdek (`tr` ↔ `tt`) + isteğe bağlı İndir–Kullan–Sil dil paketleri.
  * **ARI Ulu:** Tam kapsamlı yan yana çift anlamlar, örnek tümceler, paralel Latin/Kiril/Arap/Gürcü abece katmanları, 32 TDK ek verisi ve genişletilmiş çapraz kavram köprüsü.
* **Sıfır Kasma Veri Motoru:** Uygulamalarda Excel kullanılmaz. Tüm sözlükler **Gzip-9** sıkıştırılmış, her biri `< 2,70 MB` parçalara bölünmüş `.jsonl.gz` akışları hâlinde dağıtılır. HTML/PWA sürümünde tarayıcının yerleşik **IndexedDB** deposu, Android APK sürümünde **SQLite FTS5** tam metin motoru milisaniyeler içinde internetsiz arama sunar.
* **Öz Türkçe Adlandırma İlkesi:** Arayüz ve belgelerde *alfabe* yerine **Abece**, *mavi* yerine **Gök** (Turkuaz `#0099CC`) kullanılır; görsel kimlik **TÜRK GÜNDİZİMİ** ailesiyle tam uyumludur.

---

## 2. Aktif 28 Dil ve Çapraz Köprü Tam Envanteri

| # | Kod | Dil Adı | Abece / Yazım Yapısı | Katman | Parça | Kayıt | Boyut | Sürüm |
| :-: | :-: | :--- | :--- | :--- | :-: | --: | --: | :-: |
| 1 | `tr` | Türkiye Türkçesi | Latin (29 harf) + 32 TDK ek veri | Çekirdek | 12 | 225.996 | 25,27 MiB | `2026.12.25_16.35.00` |
| 2 | `tt` | Tatarca | Kiril (39 harf) + Kazan Latin | Çekirdek (ARI+TDK) | 14 | 158.314 | 32,26 MiB | `2026.12.25_21.40.00` |
| 3 | `ady` | Batı Çerkesçe (Adıgece) | Kiril + paralel Latin | TDK v3 | 9 | 98.723 | 18,81 MiB | `2026.12.25_17.00.00` |
| 4 | `alt` | Altayca | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 18,17 MiB | `2026.12.25_17.00.00` |
| 5 | `av` | Avarca | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 18,69 MiB | `2026.12.25_17.00.00` |
| 6 | `az` | Azerbaycan Türkçesi | Latin (32 harf) | TDK v3 | 5 | 98.723 | 10,48 MiB | `2026.12.25_17.15.00` |
| 7 | `ba` | Başkurtça | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 18,62 MiB | `2026.12.25_17.15.00` |
| 8 | `chg` | Çağatayca | Arap (RTL) + paralel Latin | Tarihî (%100 TR) | 1 | 599 | 0,03 MiB | `2026.12.25_17.15.00` |
| 9 | `crh` | Kırım Tatarcası | Çift Abece: Latin + Kiril | TDK v3 Birleşik | 8 | 98.723 | 17,41 MiB | `2026.12.25_17.15.00` |
| 10 | `cv` | Çuvaşça | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 18,17 MiB | `2026.12.25_17.35.00` |
| 11 | `en` | İngilizce | Latin (A–Z tam arşiv) | Tam Arşiv | 24 | 1.498.982 | 64,41 MiB | `2026.12.25_19.45.00` |
| 12 | `fi` | Fince | Latin | TDK v3 | 5 | 98.723 | 11,06 MiB | `2026.12.25_17.35.00` |
| 13 | `ka` | Gürcüce | Gürcü (Mhedruli) + paralel Latin | TDK v3 | 8 | 98.723 | 18,88 MiB | `2026.12.25_17.35.00` |
| 14 | `kjh` | Hakasça | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 17,92 MiB | `2026.12.25_17.35.00` |
| 15 | `kk` | Kazakça | Çift Abece: Kiril + Latin | TDK v3 Birleşik | 8 | 98.723 | 18,26 MiB | `2026.12.25_17.50.00` |
| 16 | `krc` | Karaçay-Balkarca | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 17,52 MiB | `2026.12.25_17.50.00` |
| 17 | `ky` | Kırgızca | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 18,04 MiB | `2026.12.25_18.30.00` |
| 18 | `mhr` | Ova Marice | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 17,89 MiB | `2026.12.25_18.30.00` |
| 19 | `mn` | Moğolca | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 18,31 MiB | `2026.12.25_18.30.00` |
| 20 | `mrj` | Dağ Marice | Kiril + paralel Latin | TDK v3 | 7 | 98.723 | 17,03 MiB | `2026.12.25_18.45.00` |
| 21 | `nog` | Nogayca | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 17,61 MiB | `2026.12.25_18.45.00` |
| 22 | `ru` | Rusça | Kiril (А–Я tam arşiv) | Tam Arşiv | 3 | 443.260 | 5,52 MiB | `2026.12.25_20.55.00` |
| 23 | `sah` | Yakutça (Sahaca) | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 18,36 MiB | `2026.12.25_18.45.00` |
| 24 | `tk` | Türkmence | Latin | TDK v3 | 5 | 98.723 | 10,51 MiB | `2026.12.25_19.00.00` |
| 25 | `tyv` | Tuvaca | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 18,57 MiB | `2026.12.25_19.00.00` |
| 26 | `udm` | Udmurtça | Kiril + paralel Latin | TDK v3 | 8 | 98.723 | 18,16 MiB | `2026.12.25_19.00.00` |
| 27 | `ug` | Uygurca | Arap (RTL) + ULY Latin | TDK v3 | 8 | 98.723 | 17,74 MiB | `2026.12.25_19.15.00` |
| 28 | `uz` | Özbekçe | Çift Abece: Latin + Kiril | TDK v3 Birleşik | 8 | 98.723 | 18,09 MiB | `2026.12.25_19.15.00` |
| — | **`kopru`** | **Çapraz Kavram Köprüsü** | **Çok Dilli Concept-Hub (`v3`)** | **Köprü** | **11** | **262.438** | **25,32 MiB** | **`2026.12.25_22.35.00`** |

**Genel Toplam (28 Dil):** **4.597.780 kayıt** • **521,78 MiB** (`547.129.135` bayt) + **`kopru/`**: **262.438 kavram** • **25,32 MiB** (`26.548.979` bayt).

*(Not: Sistem 62+ dil ve çoklu abece genişlemesine hazırdır. Çift abeceli `crh`+`crh_lat`, `kk`+`kazlat` ve `uz`+`uzbcyr` dilleri tekil klasörlerde birleştirilmiştir.)*

---

## 3. Arayüz, Arama ve Çoklu Abece Kullanımı

* **3'lü Dil Çubuğu ve Anlık Yer Değiştirme (`⇄`):** Kaynak dil, hedef dil ve karşılaştırma dili yan yana seçilir; tek dokunuşla çeviri yönü tersine çevrilir.
* **Yan Yana Çift Anlam Görünümü (JSON v3):** TDK tabanlı tüm dillerde her kayıt; Türkiye Türkçesi açıklaması (`m_tr`), hedef dil açıklaması (`m`), paralel Latin okunuşu (`h_l`, `m_l`, `ex_l`), hedef sözcük kalın vurgulu (`«...»`) örnek tümceler ve çapraz dizin (`x`) ile sunulur.
* **Çoklu Abece ve Sağdan Sola (RTL) Destek:** Latin, Kiril, Arap (`dir="rtl"` — Uygurca ve Çağatayca) ve Gürcü (Mhedruli) abeceleri arasında tek dokunuşla geçiş yapılır. Klavye hoşgörülü arama sayesinde özel harfler (`ә, ө, ү, җ, ң, һ, ä, ñ, q, ğ, ş`) yazılmadan düz klavyeyle aranan sözcükler de eksiksiz bulunur.
* **Göktürk ve Yeni Göktürk Damga Dönüştürücü:** Aranan madde başı veya seçili metin tek tıkla Göktürk damgalarına (ör. `TÜRK` → `𐱅𐰇𐰼𐰰`) dönüştürülür ve panoya kopyalanır.
* **Ayrı Argo / Kaba Söz Süzgeci:** Kaba ve argo maddeler `tip: "argo"` etiketiyle genel söz varlığından ayrılmıştır. Ayarlar menüsünden varsayılan olarak gizli tutulur; araştırmacılar isteğe bağlı olarak görünür yapabilir.
* **Görünüm ve Erişilebilirlik:** Gök (`#0099CC`), koyu lacivert (`#0B192C`) ve altın (`#D4AF37`) renk kimliği; otomatik Açık/Koyu sistem teması; `%10–%400` yazı boyutu (`A- / %100 / A+`), Tam Ekran, Uyanık Tut (Wake Lock), Geri Al ve Büleş (Paylaş) düğmeleri.

---

## 4. Klasör Yapısı ve Akıllı Güncelleme Protokolü

```text
dict/
├── sozluk_dizini.json          # Ana dizin (~6 KB — 28 dil + kopru sürüm ve bayt tablosu)
├── kopru/
│   ├── dict_manifest.json      # Köprü manifesti (262.438 kavram, 11 parça)
│   └── kopru_parca_01..11.jsonl.gz
├── tr/                         # Türkiye Türkçesi (12 parça + 32 TDK ek verisi)
├── tt/                         # Tatarca (ari_tt_parca_01..05 + tt_parca_01..09 = 158.314 kayıt)
└── <dil>/                      # Her dil klasöründe dict_manifest.json + <dil>_parca_XX.jsonl.gz
```

### Akıllı Güncelleme Nasıl Çalışır?
1. Uygulama internete bağlandığında yalnızca **`dict/sozluk_dizini.json`** dosyasını okur.
2. Cihazdaki yerel sürüm damgalarını (`version`) dizindeki sürümle karşılaştırır.
3. Yalnızca sürümü değişen dilin veya `kopru/` klasörünün parçalarını indirir; değişmeyen dillere dokunmaz.
4. Her `.jsonl.gz` parçası GitHub ve tarayıcı aktarımı için **`< 2,70 MB`**, her dağıtım ZIP'i **`< 3,00 MiB`** sınırında tutulur.

---

## 5. İndir–Kullan–Sil Yönetimi, Yedekleme ve Güvenlik

* **İndir–Kullan–Sil Dil Yöneticisi:** Çekirdek (`tr` + `tt`) internetsiz çalışır; diğer diller boyut bilgisi görülerek tek dokunuşla indirilir veya yer açmak için silinir.
* **Eşyazımlı (False-Friend) Çakışma Kalkanı:** Çapraz köprüde İngilizce ve Türkçe yazımı aynı ama anlamı farklı sözcükler (ör. `son` = *oğul* ile `son (tr)` = *bitim*; `at` = *-de/-da* ile `at (tr)` = *binek hayvanı*) ayrı kavram düğümlerinde tutularak yanlış eşleme engellenmiştir (**1.550** ayrıştırılmış düğüm).
* **Yedekleme (`.aribackup`):** Favoriler, çalışma listeleri, notlar ve çevrimdışı paket önbelleği tek tuşla yerel dosyaya yedeklenip yeni cihaza kayıpsız aktarılır.
* **Çift Silme Kilidi:** Dil paketi, favori veya kişisel not silerken yanlışlıkla veri kaybını önlemek için açık uyarı ve ikinci onay adımı uygulanır.

---

## 6. GitHub Kurulum ve Bakım Kontrol Listesi

1. Her yeni toplu güncelleme sonrasında **`dict/` kökündeki `sozluk_dizini.json`** dosyasını daima en son sürümle (`dict_241.zip` → `v2026.12.25_22.35.00`) değiştirin.
2. Parça sayısı değişen bir klasörü güncellerken (ör. `dict/tt/` veya `dict/kopru/`) önce eski klasör içindeki parçaları silip yeni sürümün tüm parçalarını + `dict_manifest.json` dosyasını birlikte yükleyin.
3. Yeni bir 29.+ dil eklendiğinde veya ilk 6 dilin (`ady, alt, av, az, ba, crh`) tam TDK köprü yükseltmesi yapıldığında yalnızca ilgili klasör, `kopru/` ve `sozluk_dizini.json` güncellenir.
