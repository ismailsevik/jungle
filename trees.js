/**
 * Jungle — Web Ormanı
 * Custom Forest-style SVG Tree Species Catalog
 */

window.JUNGLE_SPECIES = [
  {
    id: 'pine',
    name: 'Çam',
    accent: '#2f855a',
    bg: '#e6f5ec',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="22" ry="7" fill="#173826" opacity="0.22"/>
        <rect x="44.5" y="79" width="11" height="26" rx="3.5" fill="#7c5238"/>
        <rect x="50" y="79" width="5.5" height="26" rx="2" fill="#633e28" opacity="0.6"/>
        <path d="M50 38 L83 84 Q84 87 80 87 H20 Q16 87 17 84 Z" fill="#2b6e49"/>
        <path d="M50 38 L83 84 Q84 87 80 87 H50 Z" fill="#21593a" opacity="0.55"/>
        <path d="M50 23 L77 64 Q78 67 74 67 H26 Q22 67 23 64 Z" fill="#3a8d5e"/>
        <path d="M50 23 L77 64 Q78 67 74 67 H50 Z" fill="#2d744c" opacity="0.5"/>
        <path d="M50 9 L70 43 Q71 46 67 46 H33 Q29 46 30 43 Z" fill="#52b077"/>
        <path d="M50 9 L70 43 Q71 46 67 46 H50 Z" fill="#3f9460" opacity="0.45"/>
        <circle cx="43" cy="54" r="2.2" fill="#89dfa4" opacity="0.7"/>
        <circle cx="56" cy="72" r="2" fill="#89dfa4" opacity="0.45"/>
      </svg>`
  },
  {
    id: 'sakura',
    name: 'Kiraz Çiçeği',
    accent: '#d96b96',
    bg: '#fdecf3',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="23" ry="7.5" fill="#442437" opacity="0.18"/>
        <path d="M46 104 Q47 85 45 70 L36 58 L41 55 L48 64 L54 54 L59 57 L53 70 Q54 86 55 104 Z" fill="#774d44"/>
        <circle cx="31" cy="54" r="19" fill="#f59bbd"/>
        <circle cx="69" cy="55" r="18" fill="#ea7ea7"/>
        <circle cx="50" cy="36" r="23" fill="#ffb6d0"/>
        <circle cx="50" cy="56" r="21" fill="#f48fb6"/>
        <circle cx="39" cy="39" r="12" fill="#ffd2e3" opacity="0.8"/>
        <circle cx="63" cy="46" r="10" fill="#e26e9b" opacity="0.45"/>
        <circle cx="29" cy="48" r="2.5" fill="#fff5f8"/>
        <circle cx="54" cy="27" r="2.8" fill="#fff5f8"/>
        <circle cx="68" cy="54" r="2.2" fill="#ffe1ec"/>
        <circle cx="44" cy="59" r="2" fill="#fff5f8"/>
        <circle cx="26" cy="86" r="2.2" fill="#f7a8c5" opacity="0.85"/>
        <circle cx="74" cy="91" r="2" fill="#f7a8c5" opacity="0.75"/>
      </svg>`
  },
  {
    id: 'oak',
    name: 'Meşe',
    accent: '#4a934a',
    bg: '#eaf6e6',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="24" ry="7.5" fill="#173826" opacity="0.22"/>
        <path d="M44 104 Q46 84 44 68 H56 Q54 84 57 104 Z" fill="#825638"/>
        <path d="M50 68 H56 Q54 84 57 104 H50 Z" fill="#684229" opacity="0.55"/>
        <circle cx="31" cy="57" r="18" fill="#5da853"/>
        <circle cx="69" cy="57" r="18" fill="#43893f"/>
        <circle cx="50" cy="34" r="22" fill="#77c364"/>
        <circle cx="50" cy="54" r="22" fill="#54a24d"/>
        <circle cx="41" cy="34" r="11" fill="#95db7f" opacity="0.65"/>
        <circle cx="64" cy="60" r="10" fill="#357335" opacity="0.45"/>
        <circle cx="33" cy="52" r="2.4" fill="#b4ef9e" opacity="0.75"/>
        <circle cx="56" cy="40" r="2" fill="#b4ef9e" opacity="0.65"/>
      </svg>`
  },
  {
    id: 'maple',
    name: 'Akçaağaç',
    accent: '#d96b38',
    bg: '#fdf0e6',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="22" ry="7" fill="#462516" opacity="0.2"/>
        <rect x="45" y="72" width="10" height="33" rx="4" fill="#784a32"/>
        <path d="M50 13 C64 13 78 27 81 45 C84 62 72 78 50 78 C28 78 16 62 19 45 C22 27 36 13 50 13 Z" fill="#e8743b"/>
        <path d="M50 13 C64 13 78 27 81 45 C84 62 72 78 50 78 Z" fill="#cf5727" opacity="0.5"/>
        <circle cx="37" cy="37" r="14" fill="#f7984d" opacity="0.8"/>
        <circle cx="61" cy="52" r="12" fill="#c74b24" opacity="0.45"/>
        <circle cx="45" cy="27" r="3" fill="#ffd28a" opacity="0.85"/>
        <circle cx="31" cy="56" r="2.4" fill="#ffd28a" opacity="0.7"/>
        <ellipse cx="29" cy="96" rx="4" ry="2" fill="#e8743b" opacity="0.75" transform="rotate(-18 29 96)"/>
        <ellipse cx="71" cy="94" rx="3.5" ry="1.8" fill="#f49d46" opacity="0.75" transform="rotate(14 71 94)"/>
      </svg>`
  },
  {
    id: 'cypress',
    name: 'Servi',
    accent: '#287a68',
    bg: '#e3f4f0',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="17" ry="6" fill="#173826" opacity="0.22"/>
        <rect x="46" y="84" width="8" height="21" rx="3" fill="#785038"/>
        <path d="M50 8 C63 26 69 55 66 76 C64 87 58 91 50 91 C42 91 36 87 34 76 C31 55 37 26 50 8 Z" fill="#2e8570"/>
        <path d="M50 8 C63 26 69 55 66 76 C64 87 58 91 50 91 Z" fill="#216a59" opacity="0.5"/>
        <path d="M46 25 C40 42 39 62 42 78" stroke="#56b89e" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.55"/>
        <circle cx="45" cy="46" r="2.2" fill="#8de3cb" opacity="0.65"/>
      </svg>`
  },
  {
    id: 'palm',
    name: 'Palmiye',
    accent: '#5ca342',
    bg: '#eef7e4',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="20" ry="6.5" fill="#173826" opacity="0.2"/>
        <path d="M47 104 Q43 72 53 42 L60 44 Q52 74 56 104 Z" fill="#9c6c46"/>
        <path d="M50 88 H55 M49 75 H54 M50 62 H55 M52 50 H57" stroke="#784f30" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        <path d="M56 41 Q34 25 14 42 Q32 42 54 46 Z" fill="#4e9e45"/>
        <path d="M56 41 Q38 14 22 22 Q41 28 55 43 Z" fill="#6cc055"/>
        <path d="M57 41 Q78 24 90 42 Q73 41 56 46 Z" fill="#3f883a"/>
        <path d="M57 40 Q74 14 86 24 Q69 29 57 43 Z" fill="#5eb34c"/>
        <path d="M56 42 Q55 15 51 10 Q62 21 58 42 Z" fill="#7fd063"/>
        <circle cx="52" cy="46" r="4" fill="#6b442a"/>
        <circle cx="59" cy="47" r="3.8" fill="#593620"/>
      </svg>`
  },
  {
    id: 'willow',
    name: 'Söğüt',
    accent: '#3e9c8c',
    bg: '#e5f7f4',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="24" ry="7.5" fill="#173826" opacity="0.2"/>
        <path d="M44 104 Q46 82 47 60 H54 Q55 82 57 104 Z" fill="#7a5743"/>
        <path d="M22 46 C22 24 35 16 50 16 C65 16 78 24 78 46 C80 65 78 78 73 86 C69 78 67 65 65 56 C63 70 61 82 56 89 C52 80 51 68 50 58 C49 68 48 80 44 89 C39 82 37 70 35 56 C33 65 31 78 27 86 C22 78 20 65 22 46 Z" fill="#4ab39c"/>
        <path d="M50 16 C65 16 78 24 78 46 C80 65 78 78 73 86 C69 78 67 65 65 56 C63 70 61 82 56 89 C52 80 51 68 50 58 Z" fill="#359480" opacity="0.45"/>
        <path d="M35 30 Q32 54 30 74 M46 26 Q45 52 44 76 M62 30 Q65 54 68 74" stroke="#8de6d0" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.65"/>
      </svg>`
  },
  {
    id: 'cactus',
    name: 'Çöl Fidanı',
    accent: '#4a9e67',
    bg: '#e9f6ed',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="18" ry="6" fill="#173826" opacity="0.2"/>
        <rect x="42" y="28" width="16" height="76" rx="8" fill="#4ba368"/>
        <rect x="50" y="28" width="8" height="76" rx="4" fill="#3b8855" opacity="0.5"/>
        <path d="M42 66 H31 Q25 66 25 60 V48 Q25 43 30 43 Q35 43 35 48 V56 H42 Z" fill="#58b576"/>
        <path d="M58 58 H69 Q75 58 75 52 V41 Q75 36 70 36 Q65 36 65 41 V48 H58 Z" fill="#3d8e58"/>
        <line x1="47" y1="36" x2="47" y2="96" stroke="#79d696" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        <circle cx="50" cy="24" r="5" fill="#f77f98"/>
        <circle cx="46" cy="26" r="3.5" fill="#ff9eb2"/>
        <circle cx="54" cy="26" r="3.5" fill="#ff9eb2"/>
        <circle cx="50" cy="25" r="2.2" fill="#ffe169"/>
      </svg>`
  },
  {
    id: 'bamboo',
    name: 'Bambu',
    accent: '#4aa35a',
    bg: '#e7f6e9',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="21" ry="6.5" fill="#173826" opacity="0.2"/>
        <!-- Back left stalk -->
        <rect x="33" y="34" width="7" height="70" rx="3" fill="#469652"/>
        <path d="M33 52 H40 M33 70 H40 M33 88 H40" stroke="#2d6e38" stroke-width="2" opacity="0.65"/>
        <!-- Back right stalk -->
        <rect x="60" y="42" width="7" height="62" rx="3" fill="#3c8748"/>
        <path d="M60 58 H67 M60 76 H67 M60 92 H67" stroke="#265c30" stroke-width="2" opacity="0.65"/>
        <!-- Center tall stalk -->
        <rect x="45.5" y="16" width="9" height="88" rx="3.5" fill="#63bd6b"/>
        <rect x="50" y="16" width="4.5" height="88" rx="2" fill="#4aa154" opacity="0.55"/>
        <path d="M45.5 34 H54.5 M45.5 52 H54.5 M45.5 70 H54.5 M45.5 88 H54.5" stroke="#2f7038" stroke-width="2.2" opacity="0.65"/>
        <!-- Bamboo leaves -->
        <path d="M46 26 Q28 16 20 26 Q34 31 46 29 Z" fill="#77d176"/>
        <path d="M54 24 Q72 12 82 22 Q68 29 54 27 Z" fill="#59b55f"/>
        <path d="M34 46 Q18 39 14 49 Q26 52 34 49 Z" fill="#6cc76d"/>
        <path d="M66 52 Q82 44 88 54 Q75 58 66 55 Z" fill="#4fa657"/>
        <path d="M50 17 Q46 5 55 4 Q57 12 52 18 Z" fill="#8ae082"/>
      </svg>`
  },
  {
    id: 'olive',
    name: 'Zeytin',
    accent: '#6b8e6b',
    bg: '#edf3ec',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="24" ry="7.5" fill="#173826" opacity="0.2"/>
        <!-- Gnarled trunk -->
        <path d="M42 104 Q47 86 43 70 L34 59 L39 55 L48 64 L57 54 L62 58 L54 71 Q56 87 60 104 Z" fill="#7c6352"/>
        <path d="M50 66 L57 54 L62 58 L54 71 Q56 87 60 104 H50 Z" fill="#5e493b" opacity="0.45"/>
        <!-- Silvery-sage canopy -->
        <circle cx="30" cy="54" r="17" fill="#87a982"/>
        <circle cx="70" cy="54" r="17" fill="#6f926c"/>
        <circle cx="50" cy="34" r="21" fill="#9dbc96"/>
        <circle cx="50" cy="52" r="21" fill="#7fa27b"/>
        <circle cx="40" cy="34" r="11" fill="#bcd6b6" opacity="0.7"/>
        <!-- Olives -->
        <ellipse cx="33" cy="58" rx="2.4" ry="3.2" fill="#3a4a35"/>
        <ellipse cx="56" cy="44" rx="2.4" ry="3.2" fill="#3a4a35"/>
        <ellipse cx="66" cy="59" rx="2.3" ry="3" fill="#2e3b2a"/>
        <ellipse cx="44" cy="48" rx="2.2" ry="3" fill="#4b5e43"/>
      </svg>`
  },
  {
    id: 'baobab',
    name: 'Baobab',
    accent: '#9c6644',
    bg: '#f7efe8',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="26" ry="7.5" fill="#2b1e14" opacity="0.22"/>
        <!-- Iconic bottle trunk -->
        <path d="M35 104 C33 84 37 64 40 48 L26 36 L31 32 L44 43 L49 30 L54 31 L56 43 L69 32 L74 36 L60 48 C63 64 67 84 65 104 Z" fill="#9c6a4a"/>
        <path d="M50 31 L54 31 L56 43 L69 32 L74 36 L60 48 C63 64 67 84 65 104 H50 Z" fill="#7c5035" opacity="0.48"/>
        <!-- Wide flat crown -->
        <ellipse cx="28" cy="30" rx="16" ry="10" fill="#5da64f"/>
        <ellipse cx="72" cy="30" rx="16" ry="10" fill="#468c3e"/>
        <ellipse cx="50" cy="24" rx="24" ry="13" fill="#74bd5e"/>
        <ellipse cx="43" cy="21" rx="12" ry="6" fill="#95d979" opacity="0.65"/>
        <circle cx="38" cy="29" r="2.2" fill="#c2f09c" opacity="0.7"/>
        <circle cx="62" cy="27" r="2" fill="#c2f09c" opacity="0.55"/>
      </svg>`
  },
  {
    id: 'ginkgo',
    name: 'Ginkgo',
    accent: '#d4a017',
    bg: '#fdf6dc',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="22" ry="7" fill="#3d3012" opacity="0.2"/>
        <path d="M45 104 Q47 84 46 68 H54 Q53 84 56 104 Z" fill="#7d583c"/>
        <path d="M50 68 H54 Q53 84 56 104 H50 Z" fill="#61422b" opacity="0.5"/>
        <circle cx="31" cy="54" r="18" fill="#efc135"/>
        <circle cx="69" cy="54" r="18" fill="#d9a51e"/>
        <circle cx="50" cy="32" r="22" fill="#f7d54e"/>
        <circle cx="50" cy="52" r="21" fill="#e6b629"/>
        <circle cx="40" cy="32" r="11" fill="#ffe97d" opacity="0.8"/>
        <circle cx="60" cy="48" r="9" fill="#c99114" opacity="0.4"/>
        <circle cx="32" cy="48" r="2.5" fill="#fff6b8"/>
        <circle cx="55" cy="26" r="2.6" fill="#fff6b8"/>
        <ellipse cx="27" cy="95" rx="3.8" ry="2" fill="#f2c438" opacity="0.85" transform="rotate(-14 27 95)"/>
        <ellipse cx="72" cy="93" rx="3.4" ry="1.8" fill="#e6b022" opacity="0.8" transform="rotate(16 72 93)"/>
      </svg>`
  },
  {
    id: 'campfire',
    name: 'Kamp Ateşi',
    category: 'object',
    glow: 'warm',
    accent: '#e86a2c',
    bg: '#fdeee5',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg object-svg campfire-svg" aria-hidden="true">
        <ellipse cx="50" cy="103" rx="28" ry="9" fill="#2b190e" opacity="0.24"/>
        <!-- Stone ring -->
        <ellipse cx="30" cy="99" rx="6" ry="4" fill="#8b9499"/>
        <ellipse cx="42" cy="104" rx="6.5" ry="4" fill="#778187"/>
        <ellipse cx="58" cy="104" rx="6.5" ry="4" fill="#687278"/>
        <ellipse cx="70" cy="99" rx="6" ry="4" fill="#7d878c"/>
        <ellipse cx="36" cy="92" rx="5.5" ry="3.5" fill="#7c858a"/>
        <ellipse cx="64" cy="92" rx="5.5" ry="3.5" fill="#70797e"/>
        <!-- Crossed firewood logs -->
        <rect x="27" y="88" width="46" height="8" rx="4" fill="#7a4c2d" transform="rotate(16 50 92)"/>
        <rect x="27" y="88" width="46" height="8" rx="4" fill="#633b21" transform="rotate(-16 50 92)"/>
        <!-- Outer flame -->
        <path class="flame-outer" d="M50 38 C64 56 71 71 65 86 C60 95 40 95 35 86 C29 71 36 56 50 38 Z" fill="#f06429"/>
        <!-- Mid flame -->
        <path class="flame-mid" d="M50 51 C59 64 63 75 59 85 C56 91 44 91 41 85 C37 75 41 64 50 51 Z" fill="#f9a02a"/>
        <!-- Core flame -->
        <path class="flame-core" d="M50 64 C55 72 56 80 54 86 C52 89 48 89 46 86 C44 80 45 72 50 64 Z" fill="#fff099"/>
        <!-- Rising embers -->
        <circle cx="42" cy="40" r="2.2" fill="#ffbe4f" opacity="0.85"/>
        <circle cx="59" cy="34" r="1.8" fill="#ffd875" opacity="0.8"/>
        <circle cx="52" cy="24" r="1.5" fill="#ff9f43" opacity="0.7"/>
      </svg>`
  },
  {
    id: 'lantern',
    name: 'Taş Fener',
    category: 'object',
    glow: 'warm',
    accent: '#d49a3a',
    bg: '#f8f2e4',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg object-svg lantern-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="20" ry="6.5" fill="#1b2621" opacity="0.22"/>
        <!-- Pedestal -->
        <path d="M35 103 L40 93 H60 L65 103 Z" fill="#8b9694"/>
        <rect x="44" y="69" width="12" height="25" rx="2" fill="#9da8a6"/>
        <rect x="50" y="69" width="6" height="25" rx="1" fill="#7f8b89" opacity="0.5"/>
        <!-- Mid shelf -->
        <rect x="35" y="64" width="30" height="6" rx="2.5" fill="#879290"/>
        <!-- Glowing firebox -->
        <rect x="39" y="45" width="22" height="19" rx="2" fill="#7f8a88"/>
        <rect x="43" y="48" width="14" height="13" rx="1.5" fill="#ffe694"/>
        <circle cx="50" cy="55" r="5" fill="#fff7cc"/>
        <line x1="50" y1="48" x2="50" y2="61" stroke="#7f8a88" stroke-width="1.6"/>
        <line x1="43" y1="54.5" x2="57" y2="54.5" stroke="#7f8a88" stroke-width="1.6"/>
        <!-- Curved roof -->
        <path d="M26 46 Q50 28 74 46 Q62 49 50 48 Q38 49 26 46 Z" fill="#778482"/>
        <path d="M50 36 Q62 39 74 46 Q62 49 50 48 Z" fill="#606d6b" opacity="0.5"/>
        <circle cx="50" cy="34" r="4" fill="#8f9c9a"/>
        <!-- Moss accent -->
        <ellipse cx="38" cy="41" rx="5" ry="2.2" fill="#63a35c" opacity="0.8"/>
      </svg>`
  },
  {
    id: 'signpost',
    name: 'Tabela',
    category: 'object',
    accent: '#9a6842',
    bg: '#f5ece3',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg object-svg" aria-hidden="true">
        <ellipse cx="50" cy="105" rx="19" ry="6" fill="#173826" opacity="0.2"/>
        <!-- Post -->
        <rect x="45.5" y="28" width="9" height="76" rx="3" fill="#7c5234"/>
        <rect x="50" y="28" width="4.5" height="76" rx="2" fill="#623e25" opacity="0.55"/>
        <!-- Top arrow plank (right) -->
        <path d="M26 36 H70 L81 44.5 L70 53 H26 Q23 53 23 50 V39 Q23 36 26 36 Z" fill="#b88254"/>
        <line x1="30" y1="42" x2="64" y2="42" stroke="#855834" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
        <line x1="30" y1="47.5" x2="54" y2="47.5" stroke="#855834" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
        <!-- Lower arrow plank (left) -->
        <path d="M74 58 H30 L19 66.5 L30 75 H74 Q77 75 77 72 V61 Q77 58 74 58 Z" fill="#a37044"/>
        <line x1="36" y1="64" x2="68" y2="64" stroke="#754c2c" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        <line x1="42" y1="69.5" x2="68" y2="69.5" stroke="#754c2c" stroke-width="2" stroke-linecap="round" opacity="0.45"/>
        <!-- Base grass tuft -->
        <path d="M40 103 Q43 95 46 103 M54 103 Q57 94 60 103" stroke="#53a353" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      </svg>`
  },
  {
    id: 'pond',
    name: 'Gölet',
    category: 'object',
    accent: '#3a96b8',
    bg: '#e5f5fa',
    svg: (size = 84) => `
      <svg viewBox="0 0 100 116" width="${size}" height="${Math.round(size * 1.16)}" class="tree-svg object-svg" aria-hidden="true">
        <!-- Outer shore -->
        <ellipse cx="50" cy="89" rx="39" ry="18" fill="#68ad67" opacity="0.45"/>
        <!-- Water rim -->
        <ellipse cx="50" cy="88" rx="34" ry="15" fill="#46a3c7"/>
        <!-- Deeper water -->
        <ellipse cx="51" cy="89" rx="28" ry="11.5" fill="#62bee0"/>
        <!-- Water shimmer -->
        <path d="M32 85 Q42 82 50 85" stroke="#c8f1ff" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.75"/>
        <path d="M54 93 Q63 91 69 93" stroke="#c8f1ff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.6"/>
        <!-- Lily pads -->
        <path d="M36 91 A6.5 4.2 0 1 1 39 87.2 L35 90 Z" fill="#4fa85b"/>
        <path d="M62 84 A5.5 3.6 0 1 1 60 87.5 L62 84.5 Z" fill="#5cb866"/>
        <!-- Tiny lotus flower -->
        <circle cx="35" cy="88" r="2.6" fill="#ff9ec2"/>
        <circle cx="35" cy="88" r="1.1" fill="#ffe66d"/>
        <!-- Shore stones & reeds -->
        <ellipse cx="22" cy="86" rx="5" ry="3.2" fill="#8b9699"/>
        <ellipse cx="77" cy="91" rx="5.5" ry="3.4" fill="#7c878a"/>
        <path d="M72 82 Q74 68 77 62 M76 84 Q80 72 83 68" stroke="#478f4b" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="77" cy="63" rx="2" ry="4" fill="#784f32" transform="rotate(14 77 63)"/>
      </svg>`
  }
];

window.getSpeciesById = function (id) {
  return (
    window.JUNGLE_SPECIES.find((s) => s.id === id) || window.JUNGLE_SPECIES[0]
  );
};
