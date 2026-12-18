# Türk Gündizimi & KKS – Göçebe (GitHub Otomatik APK + Web)

Bu depo doğrudan **GitHub Actions** ile otomatik `.apk` derlemek ve **GitHub Pages** üzerinden web sürümünü yayınlamak için düzenlenmiştir. Bilgisayara Android Studio kurmanıza gerek yoktur.

## GitHub'da 3 Adımda APK Alma ve Web Yayınlama

1. **Dosyaları Yükle:** Bu ZIP dosyasını bir klasöre çıkarın; klasörün içindeki tüm dosya ve klasörleri (`index.html`, `css`, `js`, `veri`, `app`, `build.gradle`, `settings.gradle`, `gradle.properties` ve `.github`) GitHub deponuzun `main` dalına yükleyin.
   - *Önemli Not:* Tarayıcıdan sürükle-bırak yaparken `.github` klasörü gizli olduğu için bazen yüklenmeyebilir. Yükleme sonrası depoda `.github/workflows/build-apk.yml` görünmüyorsa, GitHub'da **Add file > Create new file** yolunu açıp dosya adını `.github/workflows/build-apk.yml` yazarak ZIP içindeki aynı dosyanın içeriğini yapıştırıp **Commit** edin.
2. **APK İndir:** Üstteki **Actions** sekmesine girin. **"APK Derle (Türk Gündizimi - KKS Göçebe)"** işinin yeşil tik olmasını (yaklaşık 2–3 dakika) bekleyin. Sayfanın altındaki **Artifacts** bölümünden `TurkGundizimi-KKS-Gocebe-APK` arşivini indirip içindeki `.apk` dosyasını telefonunuza kurun.
3. **Web Sürümünü Aç:** **Settings > Pages** bölümünde Source olarak **Deploy from a branch**, dal olarak **main** ve klasör olarak **`/ (root)`** seçip kaydedin. Birkaç dakika içinde web adresiniz açılır.
