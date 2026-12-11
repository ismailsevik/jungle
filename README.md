# Jungle — Web Ormanı

Sonsuz izometrik orman haritasında insanların fidan dikebildiği ve ağaçlara dokunarak **Ad Soyad**, **Web Sitesi**, **E-posta** ve **Not** bilgilerini keşfedebildiği etkileşimli web ormanı.

## Özellikler
- **Sonsuz Kareli Orman Haritası**: Sınırsız sayıda izometrik kareden oluşan, her yöne sürüklenip yakınlaştırılabilen web ormanı.
- **12 Ağaç & 4 Mini Obje**: Çam, Kiraz Çiçeği, Meşe, Akçaağaç, Servi, Palmiye, Söğüt, Çöl Fidanı, Bambu, Zeytin, Baobab, Ginkgo + **Kamp Ateşi, Taş Fener, Tabela, Gölet**.
- **Mevsime Tepki & Canlı Senkron**: Kar, sonbahar ve geceye tepki veren ağaçlar; yerel saat & Open-Meteo hava senkronizasyonu.
- **6 Kanallı Ortam Sesi Mikseri**: Yağmur, Fırtına, Rüzgar, Kamp Ateşi, Doğa ve Rüzgar Çanı kanallarını canlı karıştırma.
- **Anında SVG QR Paylaşım & PIN Koruması**: Harici kütüphanesiz taranabilir SVG QR kod indirme/paylaşım; yalnızca PIN tanımlı ağaçlar düzenlenebilir veya silinebilir.
- **Dinamik RSS Akışı (`rss.xml`)**: Ormana eklenen blog ve web siteleri otomatik olarak `rss.xml` akışına eklenir ve GitHub Actions ile canlı sitede güncellenir.

## GitHub Pages Dağıtımı
1. Bu klasörü GitHub reponuza (`main` dalına) yükleyin.
2. Repo ayarlarında **Settings → Pages → Source** bölümünden **GitHub Actions** (veya `Deploy from a branch -> main / root`) seçin.
3. [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) yalnızca statik dosyaları otomatik olarak yayınlar.
4. *(İsteğe bağlı — ortak çok kullanıcılı veritabanı için)* [supabase/schema.sql](supabase/schema.sql) dosyasını Supabase SQL Editor'da çalıştırıp [config.js](config.js) içindeki `supabase.url` ve `supabase.anonKey` alanlarını doldurun.

## Yerel Sunucu
```bash
python3 server.py --port 8090
```
Tarayıcıdan `http://localhost:8090` adresini açın.

## Telefon Eşitleme
```bash
python3 sync_to_phone.py
```
