/**
 * Jungle — Web Ormanı
 * Yayınlama & Bulut Depolama Yapılandırması
 *
 * Depolama önceliği:
 *  1) Supabase (burada veya uygulama içi Bulut Ayarları ekranında tanımlıysa)
 *  2) Python Sunucu API (apiBaseUrl veya aynı alan adındaki /api/trees)
 *  3) Tarayıcı LocalStorage (çevrimdışı / doğrudan index.html açıldığında)
 */
window.JUNGLE_CONFIG = {
  // Statik siteyi (Netlify/GitHub Pages/Vercel) uzak bir Python sunucusuna
  // (ör. Render/Fly.io/Railway) bağlamak için sunucu adresini girin.
  // Aynı sunucudan çalışıyorsanız boş ("") bırakın.
  apiBaseUrl: "",

  // Supabase ile sunucusuz ortak veritabanı kullanmak için doldurun.
  // Şema kurulumu için supabase/schema.sql dosyasını Supabase SQL Editor'da çalıştırın.
  supabase: {
    url: "",
    anonKey: ""
  }
};
