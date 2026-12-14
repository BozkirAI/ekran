<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/bozkiredu-white.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./public/brand/bozkiredu-black.svg" />
    <img alt="BozkırEdu × KonPLR" src="./public/brand/bozkiredu-black.svg" width="380" />
  </picture>
</p>

<h3 align="center">KonPLR · BozkırEdu Ekran Stüdyosu — Ücretsiz, reklamsız, filigransız ve %100 tarayıcı içi sinematik ekran kaydedici ve demo GIF stüdyosu</h3>

<p align="center">
  <strong>Canlı Uygulama:</strong> <a href="https://ekran.bozkiredu.org">https://ekran.bozkiredu.org</a> ·
  <strong>Depo:</strong> <a href="https://github.com/BozkirAI/ekran">github.com/BozkirAI/ekran</a> ·
  <strong>Ekosistem:</strong> <a href="https://mtal.bozkiredu.org">mtal.bozkiredu.org</a> ·
  <strong>Geliştirici:</strong> Deniz Çınar Güven (BozkırAI / BozkırEdu)
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Sunucu-S%C4%B1f%C4%B1r%20Y%C3%BCkleme-000000?style=flat-square" alt="Sıfır Sunucu Yüklemesi" />
  <img src="https://img.shields.io/badge/Filigran-Yok-000000?style=flat-square" alt="Filigran Yok" />
  <img src="https://img.shields.io/badge/S%C3%BCre%20S%C4%B1n%C4%B1r%C4%B1-Yok-000000?style=flat-square" alt="Süre Sınırı Yok" />
  <img src="https://img.shields.io/badge/PWA-%C3%87evrimd%C4%B1%C5%9F%C4%B1%20Haz%C4%B1r-000000?style=flat-square" alt="Çevrimdışı PWA" />
  <img src="https://img.shields.io/badge/%C3%87%C4%B1kt%C4%B1-WebM%20%C2%B7%20MP4%20%C2%B7%20GIF%20%C2%B7%204K%20PNG-000000?style=flat-square" alt="Çıktı Formatları" />
  <img src="https://img.shields.io/badge/Lisans-MIT-000000?style=flat-square" alt="MIT Lisansı" />
</p>

<p align="center">
  <img src="./docs/assets/demo.gif" alt="BozkırEdu Ekran Stüdyosu 960x540 sinematik demo GIF önizlemesi" width="840" />
</p>

> **Amaç:** Öğrencilerin, öğretmenlerin ve açık kaynak geliştiricilerin hiçbir sunucuya video yüklemeden, süre sınırı veya filigran olmadan ürün lansman videoları, ders anlatımları ve 960×540 GitHub README demo GIF dosyaları üretebilmesi.

**BozkırEdu Ekran Stüdyosu**, **Deniz Çınar Güven (BozkırAI / BozkırEdu)** tarafından geliştirilen açık kaynaklı ve MIT lisanslı bir web uygulamasıdır. Ekran kaydı, kamera yakınlaştırma hesapları, çerçeveleme, ses halkalı webcam yerleşimi ve GIF/video kodlama adımlarının tamamı kendi tarayıcınızda çalışır. Cihazınızdan dışarı tek bir kare ya da ses verisi gönderilmez.

Ekran paylaşımı izni vermeden tüm araçları denemek isterseniz karşılama ekranındaki **Hazır Demo ile Stüdyoyu Dene** düğmesiyle yerleşik 8 saniyelik BozkırEdu uygulama kaydını hemen açabilir, zoom bloklarını kaydırabilir ve gerçek bir `960×540` GIF dosyası indirebilirsiniz.

## İçinde neler var

### Kayıt ve içe aktarma
- `getDisplayMedia` ile ekran, pencere veya tarayıcı sekmesi; `getUserMedia` ile mikrofon ve isteğe bağlı webcam kaydı alır.
- Kaydı başlatırken ekran ortasında 3–2–1 dairesel SVG geri sayım halkası ve üst çubukta yumuşak kayıt göstergesi sunar.
- Yeni kayıt açmadan elinizdeki herhangi bir `.mp4` veya `.webm` dosyasını tuvale sürükleyip bırakarak aynı çerçeve ve kamera yakınlaştırma motoruyla işleyebilirsiniz.

### Sinematik kamera, çerçeve ve duvar kâğıdı
- **Kritik sönümlü yay kamerası:** Zaman çizelgesindeki mavi ve bakır Zoom Bloklarına girip çıkarken sert doğrusal hareket yerine analitik kritik sönümlü yay fiziği ile hedef noktaya yaklaşır (`1.3×` – `3.0×`). Tuvale tıklayarak hedef odak noktasını doğrudan seçebilirsiniz.
- **16 duvar kâğıdı ve 3 editoryal renk:** Canvas2D ile yerel çizilen 16 gradyan duvar kâğıdı, Saf Beyaz / Sıcak Kâğıt / OLED Kömür düz zeminleri veya kendi özel arka plan görseliniz desteklenir.
- **Pencere çerçevesi ve 3D eğim:** macOS trafik ışıklı pencere çubuğu, düzenlenebilir alan adlı sade tarayıcı adres çubuğu (örneğin `dershane.bozkiredu.org`), çerçevesiz cam veya saf görünüm; canlı 60 FPS iç boşluk, köşe yuvarlatma, çok katmanlı gölge ve 3D izometrik eğim ayarları bulunur.
- **En-boy oranı seçici:** `16:9 Lansman` (`1920×1080`), `9:16 Dikey Reels/Shorts` (`1080×1920`), `1:1 Kare` (`1080×1080`) ve `960×540 README GIF` arasında FLIP geçişiyle anında geçiş yapar.

### Etkileşim katmanları ve dışa aktarma
- **Canlı tıklama halkası ve Keystroke HUD:** Zaman çizelgesine tıklama dalgaları ve alt ortada yay fiziğiyle belirip sönen `Ctrl + K · Komut Paleti` benzeri tuş vuruşu rozetleri ekleyebilirsiniz.
- **Sürüklenebilir webcam balonu:** Daire veya yuvarlatılmış kare olarak dört köşeye sabitlenebilir ya da tuval üzerinde serbestçe sürüklenebilir; Web Audio `AnalyserNode` konuşma anında ses halkasını canlı büyütür.
- **Çok izli zaman çizelgesi:** Baş/son kırpma tutamaçları, ara kesme (atlanacak aralık ekleme), `1× / 1.25× / 1.5× / 2×` hız ayarı, tıklamalardan akıllı zoom önerisi ve ses dalga formu izi içerir. Oynatma çubuğu React yeniden çizimi tetiklemeden doğrudan GPU `translate3d` ile sürülür.
- **Tek tıkla filigransız dışa aktarma:** Yüksek bit hızlı WebM/MP4 video, GitHub README için sıfır bağımlılıklı **Median-Cut 256 renk paletli LZW GIF89a (`960×540`)** ve mevcut kareden **4K PNG kapak görseli** üretir.

### Çevrimdışı PWA, temalar ve şablonlar
- Aydınlık ve koyu temalar arasında tıklanan koordinattan yayılan View Transitions API dairesel dalgasıyla geçer.
- `prefers-reduced-motion` tercihini ve tek tıkla açılan **Animasyonsuz / Düşük RAM** modunu destekler.
- Özel şablonlar `IndexedDB` ve `localStorage` içinde saklanır; tüm proje ayarları `.json` yedeği olarak dışa aktarılıp başka bir cihaza geri yüklenebilir.
- Fontlar (`Plus Jakarta Sans Variable` ve `JetBrains Mono Variable`) uygulama paketine gömülüdür ve `public/sw.js` ile çevrimdışı önbelleklenir.

## Kullanılan teknolojiler

React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Motion (`motion/react`), Lucide ikonları, yerleşik Canvas2D, MediaRecorder, Web Audio API, IndexedDB, Service Worker ve sıfır bağımlılıklı TypeScript GIF89a kodlayıcı.

## Yerel geliştirme ve doğrulama

```bash
npm install
npm run dev
```

Üretim derlemesi, tip denetimi, birim testleri ve paket boyutu bütçesi kontrolü:

```bash
npm run typecheck
npm test
npm run build
npm run check:budget
```

## Proje yapısı

```text
src/
  engine/
    springCamera.ts    # Analitik kritik sönümlü yay kamera çözücüsü
    layoutMath.ts      # En-boy oranı, çerçeve ve ters zoom koordinat matematiği
    timelineLogic.ts   # Zoom bloğu çakışma, kırpma, ara kesme ve hız eşleme
    demoScene.ts       # 8 saniyelik yerleşik BozkırEdu uygulama demo sahnesi
    sceneRenderer.ts   # 60 FPS yüksek DPI Canvas2D sahne birleştirici
    gifEncoder.ts      # Median-Cut paletli saf TypeScript GIF89a + LZW kodlayıcı
    videoExporter.ts   # WebM / MP4 / 960x540 GIF / 4K PNG dışa aktarma hattı
    recorder.ts        # getDisplayMedia + mikrofon + webcam yakalama motoru
    storage.ts         # IndexedDB şablon deposu ve JSON proje yedekleme
  components/          # Editoryal tanıtım sayfası ve Screen Studio arayüzü
tests/                 # Vitest birim testleri (5 dosya, 20 test)
public/                # PWA manifest, sw.js, robots.txt, sitemap.xml, _headers
docs/assets/demo.gif   # Uygulama motoruyla üretilmiş 960x540 örnek GIF
```

## Lisans

Bu proje **MIT Lisansı** ile yayımlanmıştır. Ayrıntılar için [LICENSE](./LICENSE) dosyasına bakın.

Geliştirici: **Deniz Çınar Güven** (BozkırAI / BozkırEdu)
