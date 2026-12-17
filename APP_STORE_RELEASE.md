# İstanbul’un Kayıp Saatleri — Windows → Expo EAS → TestFlight & App Store Rehberi

Bu proje **Expo SDK 54 (`react-native 0.81.5`)** + **`expo-gl` / Three.js 3D** ile hazırlanmıştır. Vitrivo’dakiyle aynı **Windows → EAS Build (bulut iOS derlemesi) → EAS Submit → TestFlight** akışıyla Mac veya Xcode olmadan App Store Connect’e gönderilebilir.

## 1. Kimlik ve Ücretsiz Yayın Politikası

| Alan | Değer |
|---|---|
| Uygulama Adı | `İstanbul'un Kayıp Saatleri` (`CFBundleDisplayName`: `Kayıp Saatler`) |
| Expo Owner | `@hakankuvan1` |
| Expo Slug | `istanbulun-kayip-saatleri` |
| iOS Bundle ID | `com.hakankuvan.istanbulunkayipsaatleri` |
| Fiyat / IAP / Abonelik | **Tamamen ücretsiz.** Uygulama içi satın alma, abonelik, reklam veya ödeme ekranı yoktur. |
| Giriş / Hesap | Gerekmez (App Review demo hesabı gerekmez). |
| Şifreleme | `usesNonExemptEncryption: false` (`ITSAppUsesNonExemptEncryption = false`). |
| Veri Toplama (App Privacy) | **Data Not Collected** (`NSPrivacyTracking: false`, yalnızca yerel `AsyncStorage` kayıt). |

## 2. İlk Kurulum (Tek Seferlik)

1. **App Store Connect** → *Apps* → **+** → *New App*:
   - Platform: **iOS**
   - Name: `İstanbul’un Kayıp Saatleri`
   - Primary Language: **Turkish**
   - Bundle ID: `com.hakankuvan.istanbulunkayipsaatleri` (yoksa Developer Portal → Identifiers’dan oluşturun)
   - SKU: `istanbulun-kayip-saatleri-ios`
   - Oluşan **Apple ID (ASC App ID)** numarasını not edin ve `eas.json` içindeki `submit.production.ios.ascAppId` alanına yazın.
2. Proje kökünde EAS projesini bağlayın:
   ```powershell
   eas init
   ```
   (Bu komut `app.json` içine yeni `extra.eas.projectId` değerini yazar.)

## 3. Windows’tan TestFlight’a Gönderim Akışı

```powershell
# 1) Gönderim öncesi yerel doğrulama
npm run typecheck ; npm test ; npm run doctor

# 2) Bulutta iOS production derlemesi (Mac gerekmez)
eas build --platform ios --profile production

# 3) Çıkan .ipa derlemesini App Store Connect / TestFlight'a yükle
eas submit --platform ios --profile production
```

4. Apple derlemeyi işledikten sonra **App Store Connect → TestFlight** ekranından test grubuna ekleyin.

## 4. App Store Listeleme Metinleri (Hazır)

- **Ad:** İstanbul’un Kayıp Saatleri
- **Alt Başlık (30 karakter):** Boğaz’da 3D Zaman Bulmacası
- **Kategori:** Games → Puzzle / Adventure
- **Yaş Derecesi:** 4+
- **Kısa Tanıtım Metni:**
  > Gece yarısı 00:00’da duran İstanbul’da eski bir vapur biletini kaydır, 1987 ile bu gece arasında geçiş yap ve son seferi tamamla.
- **Açıklama:**
  > Gece yarısı Karaköy’den kalkan son vapur Kadıköy’e yanaştığında saat hâlâ 00:00’dır. Martılar havada asılı kalmış, çay bardaklarının buharı donmuştur. Vapur makinisti Defne, kıyıda yıllar önce kaybettiği dedesi Kaptan Rıfat’ın pirinç fenerini görür.
  >
  > Dedesinden kalan 1987 tarihli eski vapur biletini parmağınla kaydırdıkça 3D İstanbul dioramaları gözünün önünde değişir:
  > • Bölüm I — Kadıköy İskelesi: Neon tabelalar 1987’nin sıcak sinema ışıklarına dönüşür, donmuş iskele yolcularla dolar.
  > • Bölüm II — M/V Kalender: 1987’de açtığın buhar vanası gece yarısındaki buz tutmuş pusulayı çözer.
  > • Bölüm III — Fener Adası & Kız Kulesi: İki zaman arasında fener ışığını hizala ve iki farklı finalden birini seç.
  >
  > Tamamen ücretsizdir. Tüm bölümler, bulmacalar ve iki final hiçbir ödeme ekranı, abonelik veya reklam olmadan oynanabilir.
- **Anahtar Kelimeler:** `istanbul,bulmaca,3d,vapur,kadıköy,kız kulesi,hikaye,keşif,zaman,ücretsiz`
