# İstanbul’un Kayıp Saatleri

İstanbul’da geçen, tamamen ücretsiz bir **3D bulmaca ve keşif oyunu** (Expo SDK 54 + Three.js / `expo-gl` + TypeScript).

## Öne Çıkanlar

- **Eski Vapur Bileti ile Canlı Zaman Geçişi:** Alt kısımdaki 1987 Şehir Hatları biletini parmağınla kaydırarak `00:00` (Donmuş Gece) ile `1987` (Altın Yaz Akşamı) arasında kesintisiz geçiş yap.
- **Üç 3D Boğaz Dioraması:**
  1. **Bölüm I — Kadıköy İskelesi:** Bilet gişesi, iki dönemli sinema panosu, saatli kilitli iskele feneri, donmuş saat kulesi, havada asılı martılar ve M/V Kalender.
  2. **Bölüm II — M/V Kalender:** Makine dairesi buhar kazanı, paslı alet dolabı, buharla çözülen pusula ve etkileşimli köprüüstü makine telgrafı.
  3. **Bölüm III — Fener Adası & Kız Kulesi:** Dede Rıfat, 1987 kağıt vapuru, Kız Kulesi fener merceği ve Şehir Zaman Çarkı.
- **İki Oynanabilir Final:** *Geçmişin Feneri (1987)* ve *Şafak Düdüğü (00:01)*.
- **Tamamen Ücretsiz:** Uygulama içi satın alma, abonelik, reklam veya hesap zorunluluğu yok.
- **Windows’tan EAS Build & TestFlight:** Doğrudan `eas build --platform ios --profile production` ve `eas submit --platform ios --profile production` akışıyla yayınlanmaya hazır.

## Komutlar

```powershell
# TypeScript kontrolü
npm run typecheck

# Oyun motoru ve iki final uçtan uca testleri
npm test

# Expo yapılandırma sağlığı
npm run doctor

# Yerel geliştirme (Expo)
npm start
```

> Not: İlk kez bulut derlemesi ve TestFlight gönderimi için adım adım talimatlar [APP_STORE_RELEASE.md](APP_STORE_RELEASE.md) dosyasındadır.
