/**
 * Jungle — Web Ormanı
 * Yayınlama, Paylaşılan Orman & RSS Yapılandırması
 *
 * Depolama önceliği:
 *  1) Supabase (burada veya yerel yapılandırmada tanımlıysa)
 *  2) Python Sunucu API (apiBaseUrl veya yerel /api/trees)
 *  3) GitHub Pages Paylaşılan Orman (data/trees.json + GitHub Issues + Dinamik RSS)
 *  4) Tarayıcı LocalStorage (çevrimdışı / file:// açıldığında)
 */
window.JUNGLE_CONFIG = {
  // Statik siteyi uzak bir Python sunucusuna bağlamak için sunucu adresini girin.
  apiBaseUrl: "",

  // Supabase ile sunucusuz ortak veritabanı kullanmak için doldurun.
  supabase: {
    url: "",
    anonKey: ""
  },

  // GitHub Pages paylaşılan orman & dinamik RSS ayarları.
  github: {
    owner: "ismailsevik",
    repo: "jungle",
    branch: "main",
    siteUrl: "https://ismailsevik.github.io/jungle"
  }
};
