# buddygo.co — 3D ürün sitesi

**Canlı:** https://feaksel.github.io/buddygo-site/
**Kaynak:** https://github.com/feaksel/buddygo-site

Köpek gezdirme / yatılı bakım / günlük bakım hizmetleri için tek sayfalık ürün sitesi.
Scroll, sahnedeki köpeğin mahallede yürüyüşünü sürer: kamera yol boyunca ilerler, her bölüm
yürüyüşün bir anına denk gelir.

## Stack

- **Three.js** — prosedürel low-poly sahne (ev, ağaç, lamba, yol, pati izleri, köpek), harici model yok
- **GSAP + ScrollTrigger** — scroll koreografisi ve metin açılışları
- **Lenis** — yumuşak kaydırma
- **Vite** — build

## Komutlar

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # dist/
npm run preview  # dist'i 4173'te servis eder
```

## Performans notları

- `devicePixelRatio` 1.8'de sınırlı (mobilde 1.4)
- 700 px altında gölgeler kapanır, FOV büyür
- `prefers-reduced-motion` → kamera sabit, animasyonlar kapalı
- Sahne tamamen prosedürel: indirilen asset yok, ilk yüklemede ağ isteği sadece font

## Yapı

```
index.html
src/main.js        # boot, Lenis + GSAP, dot nav, cursor
src/style.css      # tasarım sistemi
src/gl/world.js    # sahne, kamera rig, ışıklar
src/gl/dog.js      # prosedürel köpek + yürüyüş animasyonu
```

Tasarım referansı: bagajpark.com (koyu zemin, turuncu aksan, ortalanmış 3D, nokta navigasyonu).
