import type { AspectRatioId, FrameStyleId, SpringPresetId, WebcamCorner } from "../engine/types";

export type Locale = "tr" | "en";

export interface Translations {
  meta: {
    title: string;
  };
  common: {
    skipToMain: string;
    lowRam: string;
    lowRamTitle: string;
    lowRamAria: string;
    openStudio: string;
    studioShort: string;
    close: string;
    delete: string;
    save: string;
    remove: string;
    reset: string;
    switchToLight: string;
    switchToDark: string;
    switchToLightTitle: string;
    switchToDarkTitle: string;
    languageSwitchAria: string;
    languageSwitchTitle: string;
  };
  landing: {
    badgeFree: string;
    badgeMit: string;
    heroTitle: string;
    heroBodyBefore: string;
    heroBodyAfter: string;
    ctaDemo: string;
    ctaRecord: string;
    ctaImport: string;
    statNoLimit: string;
    statZeroUpload: string;
    statOutputs: string;
    previewLive: string;
    previewEngine: string;
    previewAria: string;
    previewFooterTags: string;
    previewEditBtn: string;
    galleryTitle: string;
    gallerySubtitle: string;
    galleryHint: string;
    galleryStartBtn: string;
    galleryPresets: Record<
      "launch-16-9" | "readme-gif" | "reels-9-16" | "square-1-1",
      { badge: string; title: string; desc: string }
    >;
    capabilitiesTitle: string;
    capabilitiesSubtitle: string;
    features: Array<{ title: string; body: string }>;
    footerDeveloperLabel: string;
    footerLicense: string;
  };
  studio: {
    backToLandingAria: string;
    backToLandingTitle: string;
    projectNameAria: string;
    recordingBadge: string;
    recordScreen: string;
    stopRecording: string;
    importVideo: string;
    importVideoTitle: string;
    demoScene: string;
    demoSceneTitle: string;
    aspectRatioAria: string;
    undoAria: string;
    redoAria: string;
    exportBtn: string;
    focusPickBanner: string;
    webcamDraggableHint: string;
    canvasAria: string;
    dropOverlayTitle: string;
    dropOverlaySubtitle: string;
  };
  aspectRatios: Record<AspectRatioId, { label: string; shortLabel: string }>;
  inspector: {
    asideAria: string;
    tabsAria: string;
    tabs: {
      background: { label: string; title: string };
      frame: { label: string; title: string };
      camera: { label: string; title: string };
      webcam: { label: string; title: string };
      layers: { label: string; title: string };
    };
    background: {
      curatedTitle: string;
      solidTitle: string;
      solidNames: Record<"solid-pure-white" | "solid-warm-paper" | "solid-oled-charcoal", string>;
      customTitle: string;
      uploadBtn: string;
      grainToggle: string;
      wallpaperAriaPrefix: string;
    };
    frame: {
      styleTitle: string;
      styles: Record<FrameStyleId, string>;
      browserUrlLabel: string;
      windowTitleLabel: string;
      padding: string;
      borderRadius: string;
      shadowDepth: string;
      tiltSectionTitle: string;
      tiltX: string;
      tiltY: string;
    };
    camera: {
      springTitle: string;
      springs: Record<SpringPresetId, string>;
      selectedBlockPrefix: string;
      zoomBlockFallback: string;
      addZoomBtn: string;
      scaleLabel: string;
      focusXLabel: string;
      focusYLabel: string;
      pickFocusActive: string;
      pickFocusIdle: string;
      emptyZoomHint: string;
      autoSuggestBtn: string;
      clickRippleToggle: string;
      cursorHighlightToggle: string;
    };
    webcam: {
      enableToggle: string;
      liveCloseBtn: string;
      liveOpenBtn: string;
      shapeLabel: string;
      shapeCircle: string;
      shapeRounded: string;
      cornerLabel: string;
      corners: Record<Exclude<WebcamCorner, "custom">, string>;
      sizeLabel: string;
      speakingRingToggle: string;
      audioTitle: string;
      micToggle: string;
      systemAudioToggle: string;
    };
    layers: {
      hudTitle: string;
      hudEnableAria: string;
      keysPlaceholder: string;
      keysAria: string;
      captionPlaceholder: string;
      captionAria: string;
      addAtPlayheadBtn: string;
      addClickBtn: string;
      addClickTitle: string;
      deleteHudAriaSuffix: string;
      clickRipplesLabel: string;
      deleteClickAria: string;
      templatesTitle: string;
      templateNameAria: string;
      templatePlaceholder: string;
      templatesEmpty: string;
      deleteTemplateAriaSuffix: string;
      backupTitle: string;
      exportJsonBtn: string;
      importJsonBtn: string;
    };
  };
  timeline: {
    sectionAria: string;
    playAria: string;
    pauseAria: string;
    fpsTitle: string;
    addZoomBtn: string;
    addCutBtn: string;
    addCutTitle: string;
    speedGroupAria: string;
    outputLabel: string;
    secUnit: string;
    tracks: {
      time: string;
      videoTrim: string;
      cameraZoom: string;
      hudClick: string;
      audioWave: string;
    };
    trimStartAria: string;
    trimEndAria: string;
    cutTooltip: string;
    removeCutAria: string;
    zoomTrackTooltip: string;
    clickPinPrefix: string;
  };
  exportModal: {
    title: string;
    subtitle: string;
    closeAria: string;
    frameProgress: string;
    cancelBtn: string;
    downloadedPrefix: string;
    produceBtn: string;
    secUnit: string;
    formats: {
      "gif-readme": { title: string; badge: string; metaSuffix: string; desc: string };
      webm: { title: string; metaSuffix: string; desc: string };
      mp4: { title: string; metaSuffix: string; desc: string };
      "png-4k": { title: string; badgeSuffix: string; meta: string; desc: string };
    };
  };
  notices: {
    importedVideo: (name: string) => string;
    importVideoError: string;
    recordingFinished: (dur: string) => string;
    recordingStarted: string;
    recordingCancelled: string;
    recordingFailed: string;
    webcamDenied: string;
    noZoomSlot: string;
    needClickForAutoZoom: string;
    autoZoomCreated: (count: number) => string;
    middleCutHint: string;
    exportFailed: string;
    jsonExported: string;
    jsonRestored: (name: string) => string;
    jsonError: string;
    focusPicked: (xPct: number, yPct: number) => string;
    templateSaved: (name: string) => string;
    templateApplied: (name: string) => string;
    templateDefaultName: (n: number) => string;
    recordingDefaultName: (time: string) => string;
    importedDefaultName: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  tr: {
    meta: {
      title: "KonPLR · BozkırEdu Ekran Stüdyosu — Çevrimdışı Sinematik Ekran Kaydedici ve Demo GIF",
    },
    common: {
      skipToMain: "Ana içeriğe atla",
      lowRam: "Düşük RAM",
      lowRamTitle: "Animasyonları ve cam efektlerini kapatan düşük RAM modu",
      lowRamAria: "Animasyonsuz ve Düşük RAM Modu",
      openStudio: "Stüdyoyu Aç",
      studioShort: "Stüdyo",
      close: "Kapat",
      delete: "Sil",
      save: "Kaydet",
      remove: "Kaldır",
      reset: "Sıfırla",
      switchToLight: "Aydınlık temaya geç",
      switchToDark: "Koyu temaya geç",
      switchToLightTitle: "Aydınlık tema (Beyaz / Siyah)",
      switchToDarkTitle: "Koyu tema (OLED Siyah)",
      languageSwitchAria: "İngilizce diline geç",
      languageSwitchTitle: "Switch to English (EN)",
    },
    landing: {
      badgeFree: "Ücretsiz · Reklamsız · Filigransız",
      badgeMit: "MIT · Çevrimdışı PWA",
      heroTitle: "Sinematik ekran kaydı ve README demo GIF stüdyosu.",
      heroBodyBefore: "Ekranınızı kaydedin veya elinizdeki ",
      heroBodyAfter:
        " videosunu bırakın. Yay fizikli kamera yakınlaştırma, pencere çerçevesi, tıklama halkası, tuş vuruşu katmanı ve 960×540 demo GIF çıktısını hiçbir sunucuya yüklemeden doğrudan tarayıcınızda üretin.",
      ctaDemo: "Hazır Demo ile Stüdyoyu Dene",
      ctaRecord: "Yeni Ekran Kaydet",
      ctaImport: "Video İçe Aktar",
      statNoLimit: "Süre sınırı: Yok",
      statZeroUpload: "Sunucu yüklemesi: 0 KB",
      statOutputs: "Çıktı: WebM · MP4 · GIF · 4K PNG",
      previewLive: "CANLI ÖNİZLEME · 8.0s YERLEŞİK DEMO",
      previewEngine: "60 FPS Canvas2D",
      previewAria: "Yerleşik demo sahnesini stüdyoda aç",
      previewFooterTags: "Zoom Blokları · Keystroke HUD · Webcam Balonu",
      previewEditBtn: "Stüdyoda Düzenle",
      galleryTitle: "Hazır Stüdyo Şablonları",
      gallerySubtitle:
        "Bir en-boy oranı seçin; yerleşik demo projesi doğrudan seçtiğiniz sahne düzeniyle açılsın.",
      galleryHint: "İzin vermeden anında deneyin",
      galleryStartBtn: "Bu Şablonla Başla",
      galleryPresets: {
        "launch-16-9": {
          badge: "16:9 Lansman",
          title: "Ürün Tanıtım Videosu",
          desc: "Tarayıcı adres çubuğu, kritik sönümlü yay kamera yakınlaştırması ve 4K kapak çıktısı.",
        },
        "readme-gif": {
          badge: "960×540 README GIF",
          title: "GitHub README Demo GIF",
          desc: "Median-Cut 256 renk paletli, düşük dosya boyutlu ama cam gibi net otomatik döngülü GIF.",
        },
        "reels-9-16": {
          badge: "9:16 Dikey",
          title: "Reels ve Shorts Akışı",
          desc: "Dikey mobil ekranlar için ortalanmış 3D eğimli pencere, tuş vuruşu hapı ve webcam balonu.",
        },
        "square-1-1": {
          badge: "1:1 Kare",
          title: "Editoryal Kare Sunum",
          desc: "LinkedIn ve dokümantasyon kartları için sıcak kâğıt zemin üzerinde macOS çerçeveli demo.",
        },
      },
      capabilitiesTitle: "Masaüstü stüdyo ergonomisi, tarayıcı gizliliği",
      capabilitiesSubtitle:
        "Öğrenciler, öğretmenler ve açık kaynak geliştiriciler için sade, hızlı ve tamamen yerel üretim hattı.",
      features: [
        {
          title: "Kritik sönümlü yay kamerası",
          body: "Doğrusal ve sert yakınlaştırma yerine analitik yay fiziği ile hedef koordinata ipek gibi kayar ve geri açılır.",
        },
        {
          title: "Tıklama halkası ve Keystroke HUD",
          body: "Zaman çizelgesine tıklama dalgaları ve Ctrl + K · Komut Paleti gibi kısayol açıklamaları ekleyin.",
        },
        {
          title: "Ses halkalı webcam balonu",
          body: "Daire veya yuvarlatılmış kare kamera balonunu sahnede istediğiniz yere sürükleyin; konuşurken ses halkası canlı tepki versin.",
        },
        {
          title: "Mevcut .mp4 / .webm kayıtları düzenle",
          body: "Yeni kayıt almadan elinizdeki herhangi bir ekran videosunu bırakın; aynı çerçeve, arka plan ve zoom motoruyla işleyin.",
        },
        {
          title: "Sıfır sunucu, %100 tarayıcı içi",
          body: "Hiçbir kare, ses veya görsel sunucuya gönderilmez. Kayıtlar ve şablonlar yalnızca kendi cihazınızda kalır.",
        },
        {
          title: "Çevrimdışı PWA ve düşük RAM modu",
          body: "Ana ekrana kurulur, okul ağlarında ve internetsiz ortamlarda harici CDN isteği atmadan çalışır.",
        },
      ],
      footerDeveloperLabel: "Geliştirici:",
      footerLicense: "Lisans: MIT",
    },
    studio: {
      backToLandingAria: "Tanıtım sayfasına dön",
      backToLandingTitle: "KonPLR — BozkırEdu Ekran Stüdyosu Ana Sayfa",
      projectNameAria: "Proje adı",
      recordingBadge: "KAYITTA",
      recordScreen: "Ekran Kaydet",
      stopRecording: "Kaydı Durdur",
      importVideo: "Video İçe Aktar",
      importVideoTitle: "Mevcut .mp4 veya .webm ekran kaydını içe aktar",
      demoScene: "Demo Sahne",
      demoSceneTitle: "Yerleşik 8 saniyelik BozkırEdu demo sahnesini yükle",
      aspectRatioAria: "En-boy oranı seçici",
      undoAria: "Geri al (Ctrl+Z)",
      redoAria: "Yinele (Ctrl+Shift+Z)",
      exportBtn: "Dışa Aktar",
      focusPickBanner: "Odak seçmek için tuvale tıklayın",
      webcamDraggableHint: "Webcam balonu sürüklenebilir",
      canvasAria: "Sinematik ekran sahne monitörü",
      dropOverlayTitle: ".MP4 veya .WebM kaydını bırakın",
      dropOverlaySubtitle: "Dosya sunucuya yüklenmez, doğrudan tarayıcıda işlenir.",
    },
    aspectRatios: {
      "16:9": { label: "16:9 Lansman", shortLabel: "16:9" },
      "9:16": { label: "9:16 Dikey", shortLabel: "9:16" },
      "1:1": { label: "1:1 Kare", shortLabel: "1:1" },
      "readme-gif": { label: "960×540 README GIF", shortLabel: "GIF 960" },
    },
    inspector: {
      asideAria: "Tasarım Denetçisi",
      tabsAria: "Tasarım Denetçisi Sekmeleri",
      tabs: {
        background: { label: "Zemin", title: "Arka Plan ve Duvar Kâğıdı" },
        frame: { label: "Çerçeve", title: "Pencere Çerçevesi ve Gölge" },
        camera: { label: "Kamera", title: "Kamera Zoom ve İmleç Fiziği" },
        webcam: { label: "Webcam", title: "Webcam Balonu ve Ses" },
        layers: { label: "Katman", title: "Tuş Vuruşu, Şablon ve Yedek" },
      },
      background: {
        curatedTitle: "16 Küratörlü Duvar Kâğıdı",
        solidTitle: "Düz Editoryal Renkler",
        solidNames: {
          "solid-pure-white": "Saf Beyaz",
          "solid-warm-paper": "Sıcak Kâğıt",
          "solid-oled-charcoal": "OLED Kömür",
        },
        customTitle: "Özel Arka Plan Görseli",
        uploadBtn: "Görsel Yükle",
        grainToggle: "İnce nokta dokusu (Editoryal doku)",
        wallpaperAriaPrefix: "Duvar kâğıdı:",
      },
      frame: {
        styleTitle: "Pencere Çerçevesi",
        styles: {
          macos: "macOS Trafik Işığı",
          browser: "Tarayıcı Adres Çubuğu",
          glass: "Çerçevesiz Cam",
          none: "Saf Görüntü",
        },
        browserUrlLabel: "Düzenlenebilir Alan Adı",
        windowTitleLabel: "Pencere Başlığı",
        padding: "İç Boşluk (Padding)",
        borderRadius: "Köşe Yuvarlatma",
        shadowDepth: "Çok Katmanlı Derinlik Gölgesi",
        tiltSectionTitle: "3D İzometrik Sunum Eğimi",
        tiltX: "Dikey Eğim (Tilt X)",
        tiltY: "Yatay Perspektif (Tilt Y)",
      },
      camera: {
        springTitle: "Kritik Sönümlü Yay Fiziği",
        springs: {
          cinematic: "Sinematik (Yumuşak)",
          snappy: "Keskin (Hızlı)",
          silk: "İpek (Ağır)",
          instant: "Anlık (Animasyonsuz)",
        },
        selectedBlockPrefix: "Seçili Blok",
        zoomBlockFallback: "Zoom Bloğu",
        addZoomBtn: "Zoom Ekle",
        scaleLabel: "Yakınlaştırma Çarpanı",
        focusXLabel: "Odak Noktası X",
        focusYLabel: "Odak Noktası Y",
        pickFocusActive: "Tuvale Tıklayın (Aktif)",
        pickFocusIdle: "Tuvalden Hedef Odak Seç",
        emptyZoomHint:
          "Zaman çizelgesinde henüz zoom bloğu yok. Yukarıdan ekleyin veya tıklamalardan otomatik önerin.",
        autoSuggestBtn: "Tıklamalardan Akıllı Zoom Öner",
        clickRippleToggle: "Canlı tıklama halkası (Click Ripple)",
        cursorHighlightToggle: "İmleç odak halesi",
      },
      webcam: {
        enableToggle: "Webcam Balonunu Göster",
        liveCloseBtn: "Canlı Kamerayı Kapat",
        liveOpenBtn: "Canlı Webcam Bağla (getUserMedia)",
        shapeLabel: "Balon Biçimi",
        shapeCircle: "Daire",
        shapeRounded: "Yuvarlatılmış Kare",
        cornerLabel: "Köşe Konumu (veya tuvalde sürükleyin)",
        corners: {
          "top-left": "Sol Üst",
          "top-right": "Sağ Üst",
          "bottom-left": "Sol Alt",
          "bottom-right": "Sağ Alt",
        },
        sizeLabel: "Balon Boyutu",
        speakingRingToggle: "Konuşma anı ses halkası",
        audioTitle: "Ses Kaydı Tercihleri",
        micToggle: "Mikrofon sesi kaydet",
        systemAudioToggle: "Sekme / sistem sesi yakala",
      },
      layers: {
        hudTitle: "Tuş Vuruşu / Başlık Katmanı (HUD)",
        hudEnableAria: "Tuş vuruşu katmanını etkinleştir",
        keysPlaceholder: "Ctrl + K",
        keysAria: "Klavye kısayolu",
        captionPlaceholder: "Komut Paleti",
        captionAria: "Adım açıklaması",
        addAtPlayheadBtn: "Oynatma Anına Ekle",
        addClickBtn: "+ Tıklama",
        addClickTitle: "Oynatma anına tıklama halkası ekle",
        deleteHudAriaSuffix: "katmanını sil",
        clickRipplesLabel: "Tıklama Halkaları",
        deleteClickAria: "Tıklama halkasını sil",
        templatesTitle: "Ayar Şablonları (IndexedDB)",
        templateNameAria: "Yeni şablon adı",
        templatePlaceholder: "Örn: GitHub Koyu Lansman",
        templatesEmpty:
          "Mevcut duvar kâğıdı, çerçeve ve kamera ayarlarını tek tıkla geri çağırmak için şablon kaydedin.",
        deleteTemplateAriaSuffix: "şablonunu sil",
        backupTitle: "Proje JSON Yedeği",
        exportJsonBtn: ".JSON İndir",
        importJsonBtn: ".JSON Yükle",
      },
    },
    timeline: {
      sectionAria: "Çok İzli Zaman Çizelgesi",
      playAria: "Oynat (Boşluk)",
      pauseAria: "Duraklat (Boşluk)",
      fpsTitle: "Canlı sahne kare hızı",
      addZoomBtn: "Zoom Bloğu",
      addCutBtn: "Ara Kes",
      addCutTitle: "Oynatma çubuğu çevresinde ara kesme (atlanacak aralık) ekle",
      speedGroupAria: "Klip hızı",
      outputLabel: "Çıktı:",
      secUnit: "sn",
      tracks: {
        time: "ZAMAN",
        videoTrim: "Video / Kırpma",
        cameraZoom: "Kamera Zoom",
        hudClick: "HUD / Tıklama",
        audioWave: "Ses Dalga",
      },
      trimStartAria: "Başlangıç kırpma tutamacı",
      trimEndAria: "Bitiş kırpma tutamacı",
      cutTooltip: "Ara kesme (dışa aktarımda atlanır)",
      removeCutAria: "Ara kesmeyi kaldır",
      zoomTrackTooltip: "Çift tıklayarak bu saniyeye Zoom Bloğu ekleyin",
      clickPinPrefix: "Tıklama halkası",
    },
    exportModal: {
      title: "Filigransız Dışa Aktar",
      subtitle: "Tüm kareler yalnızca tarayıcınızda işlenir; hiçbir sunucuya yüklenmez.",
      closeAria: "Dışa aktarma penceresini kapat",
      frameProgress: "Kare",
      cancelBtn: "İşlemi İptal Et",
      downloadedPrefix: "İndirildi:",
      produceBtn: "Üret",
      secUnit: "sn",
      formats: {
        "gif-readme": {
          title: "GitHub README demo.gif",
          badge: "960×540 · Median-Cut 256",
          metaSuffix: "12 FPS · Döngülü",
          desc: "GitHub README ve belge sayfaları için renk nicemlemeli, cam gibi net ve düşük boyutlu animasyonlu GIF.",
        },
        webm: {
          title: "Filigransız WebM Video",
          metaSuffix: "VP9/VP8 · Sıfır sunucu",
          desc: "Ürün lansmanları ve web siteleri için yüksek bit hızlı, sıfır filigranlı açık kaynak WebM video çıktısı.",
        },
        mp4: {
          title: "Filigransız MP4 Video",
          metaSuffix: "Sosyal medya uyumlu",
          desc: "Tarayıcı destekliyorsa doğrudan H.264 MP4, değilse otomatik yüksek uyumlu WebM olarak kaydeder.",
        },
        "png-4k": {
          title: "4K PNG Kapak Görseli",
          badgeSuffix: "Kayıpsız",
          meta: "Mevcut oynatma karesi · Anında",
          desc: "YouTube küçük resmi, lansman kapağı veya sosyal medya paylaşımı için anlık 4K yüksek çözünürlüklü PNG.",
        },
      },
    },
    notices: {
      importedVideo: (name) => `"${name}" tarayıcıya yüklendi — sıfır sunucu aktarımı.`,
      importVideoError: "Video dosyası okunamadı. Geçerli bir .mp4 veya .webm dosyası seçin.",
      recordingFinished: (dur) => `Kayıt tamamlandı (${dur} sn). Zoom ve çerçeve düzenlemeye hazır.`,
      recordingStarted: "Canlı kayıt başladı. Sahneye tıklayarak akıllı odak noktaları işaretleyebilirsiniz.",
      recordingCancelled:
        "Ekran paylaşımı izni iptal edildi. Hazır demo sahnesiyle çalışmaya devam edebilirsiniz.",
      recordingFailed: "Ekran kaydı başlatılamadı.",
      webcamDenied: "Kamera izni verilmedi. Demo sunucu balonuyla devam ediliyor.",
      noZoomSlot: "Zaman çizelgesinde yeni zoom bloğu için boş aralık kalmadı.",
      needClickForAutoZoom: "Öneri üretmek için zaman çizelgesinde en az bir tıklama olayı gerekir.",
      autoZoomCreated: (count) => `${count} akıllı kamera zoom bloğu oluşturuldu.`,
      middleCutHint: "Ara kesme eklemek için oynatma çubuğunu klibin orta kısmına getirin.",
      exportFailed: "Dışa aktarma başarısız oldu.",
      jsonExported: "Proje ayarları .json yedeği olarak indirildi.",
      jsonRestored: (name) => `"${name}" proje yedeği başarıyla geri yüklendi.`,
      jsonError: "Proje yedeği okunamadı.",
      focusPicked: (x, y) => `Kamera odağı (%${x}, %${y}) olarak ayarlandı.`,
      templateSaved: (name) => `"${name}" şablonu IndexedDB deposuna kaydedildi.`,
      templateApplied: (name) => `"${name}" şablonu uygulandı.`,
      templateDefaultName: (n) => `Şablon ${n}`,
      recordingDefaultName: (time) => `Ekran Kaydı ${time}`,
      importedDefaultName: "İçe Aktarılan Kayıt",
    },
  },

  en: {
    meta: {
      title: "KonPLR · BozkırEdu Screen Studio — Offline Cinematic Screen Recorder & Demo GIF",
    },
    common: {
      skipToMain: "Skip to main content",
      lowRam: "Low RAM",
      lowRamTitle: "Low-RAM mode that disables animations and glass blur",
      lowRamAria: "No-Animation / Low-RAM Mode",
      openStudio: "Open Studio",
      studioShort: "Studio",
      close: "Close",
      delete: "Delete",
      save: "Save",
      remove: "Remove",
      reset: "Reset",
      switchToLight: "Switch to light theme",
      switchToDark: "Switch to dark theme",
      switchToLightTitle: "Light theme (White / Black)",
      switchToDarkTitle: "Dark theme (OLED Black)",
      languageSwitchAria: "Switch language to Turkish",
      languageSwitchTitle: "Türkçe diline geç (TR)",
    },
    landing: {
      badgeFree: "Free · Ad-Free · No Watermark",
      badgeMit: "MIT · Offline PWA",
      heroTitle: "Cinematic screen recorder and README demo GIF studio.",
      heroBodyBefore: "Record your screen or drop an existing ",
      heroBodyAfter:
        " clip. Add spring-physics camera zoom, window frames, click ripples, keystroke HUD overlays, and export crisp 960×540 README demo GIFs entirely inside your browser with zero server uploads.",
      ctaDemo: "Try Studio with Built-in Demo",
      ctaRecord: "Record New Screen",
      ctaImport: "Import Video",
      statNoLimit: "Time limit: None",
      statZeroUpload: "Server uploads: 0 KB",
      statOutputs: "Export: WebM · MP4 · GIF · 4K PNG",
      previewLive: "LIVE PREVIEW · 8.0s BUILT-IN DEMO",
      previewEngine: "60 FPS Canvas2D",
      previewAria: "Open built-in demo scene in the studio",
      previewFooterTags: "Zoom Blocks · Keystroke HUD · Webcam Bubble",
      previewEditBtn: "Edit in Studio",
      galleryTitle: "Ready-Made Studio Presets",
      gallerySubtitle:
        "Pick an aspect ratio to launch the built-in demo directly in that stage layout.",
      galleryHint: "Try instantly with zero permissions",
      galleryStartBtn: "Start with Preset",
      galleryPresets: {
        "launch-16-9": {
          badge: "16:9 Launch",
          title: "Product Launch Video",
          desc: "Browser address bar, critically-damped spring camera zoom, and 4K cover export.",
        },
        "readme-gif": {
          badge: "960×540 README GIF",
          title: "GitHub README Demo GIF",
          desc: "Median-Cut 256-color quantized looping GIF with small footprint and crisp text.",
        },
        "reels-9-16": {
          badge: "9:16 Vertical",
          title: "Reels & Shorts Feed",
          desc: "Centered 3D-tilted window, keystroke pill, and webcam bubble built for vertical screens.",
        },
        "square-1-1": {
          badge: "1:1 Square",
          title: "Editorial Square Showcase",
          desc: "macOS window frame on warm paper background for LinkedIn and documentation cards.",
        },
      },
      capabilitiesTitle: "Desktop studio ergonomics, browser privacy",
      capabilitiesSubtitle:
        "A fast, local-first production pipeline for students, educators, and open-source developers.",
      features: [
        {
          title: "Critically-damped spring camera",
          body: "Glides smoothly into target coordinates and settles back without harsh linear cuts or overshoot.",
        },
        {
          title: "Click ripples & Keystroke HUD",
          body: "Place click waves and bottom-center shortcut pills like Ctrl + K · Command Palette along the timeline.",
        },
        {
          title: "Voice-reactive webcam bubble",
          body: "Drag a circular or rounded-square camera bubble anywhere on stage with a live audio speaking ring.",
        },
        {
          title: "Edit existing .mp4 / .webm clips",
          body: "Drop any screen recording without starting a new capture and style it with the same zoom and frame engine.",
        },
        {
          title: "Zero server, 100% in-browser",
          body: "No video frames, audio tracks, or images ever leave your device. Projects and templates stay local.",
        },
        {
          title: "Offline PWA & Low-RAM mode",
          body: "Installable to your desktop or home screen; works offline without external CDN requests.",
        },
      ],
      footerDeveloperLabel: "Developer:",
      footerLicense: "License: MIT",
    },
    studio: {
      backToLandingAria: "Back to landing page",
      backToLandingTitle: "KonPLR — BozkırEdu Screen Studio Home",
      projectNameAria: "Project name",
      recordingBadge: "REC",
      recordScreen: "Record Screen",
      stopRecording: "Stop Recording",
      importVideo: "Import Video",
      importVideoTitle: "Import an existing .mp4 or .webm screen recording",
      demoScene: "Demo Scene",
      demoSceneTitle: "Load built-in 8-second BozkırEdu demo scene",
      aspectRatioAria: "Aspect ratio selector",
      undoAria: "Undo (Ctrl+Z)",
      redoAria: "Redo (Ctrl+Shift+Z)",
      exportBtn: "Export",
      focusPickBanner: "Click on canvas to pick focus target",
      webcamDraggableHint: "Webcam bubble is draggable",
      canvasAria: "Cinematic screen stage monitor",
      dropOverlayTitle: "Drop an .MP4 or .WebM recording",
      dropOverlaySubtitle: "Processed locally in your browser with zero uploads.",
    },
    aspectRatios: {
      "16:9": { label: "16:9 Launch", shortLabel: "16:9" },
      "9:16": { label: "9:16 Vertical", shortLabel: "9:16" },
      "1:1": { label: "1:1 Square", shortLabel: "1:1" },
      "readme-gif": { label: "960×540 README GIF", shortLabel: "GIF 960" },
    },
    inspector: {
      asideAria: "Design Inspector",
      tabsAria: "Design Inspector Tabs",
      tabs: {
        background: { label: "Backdrop", title: "Background & Wallpaper" },
        frame: { label: "Frame", title: "Window Frame & Shadow" },
        camera: { label: "Camera", title: "Camera Zoom & Cursor Physics" },
        webcam: { label: "Webcam", title: "Webcam Bubble & Audio" },
        layers: { label: "Layers", title: "Keystrokes, Templates & Backup" },
      },
      background: {
        curatedTitle: "16 Curated Wallpapers",
        solidTitle: "Editorial Solid Colors",
        solidNames: {
          "solid-pure-white": "Pure White",
          "solid-warm-paper": "Warm Paper",
          "solid-oled-charcoal": "OLED Charcoal",
        },
        customTitle: "Custom Background Image",
        uploadBtn: "Upload Image",
        grainToggle: "Subtle dot grain (Editorial texture)",
        wallpaperAriaPrefix: "Wallpaper:",
      },
      frame: {
        styleTitle: "Window Chrome",
        styles: {
          macos: "macOS Traffic Lights",
          browser: "Browser Address Bar",
          glass: "Frameless Glass",
          none: "Raw Screen",
        },
        browserUrlLabel: "Editable Domain URL",
        windowTitleLabel: "Window Title",
        padding: "Stage Padding",
        borderRadius: "Corner Radius",
        shadowDepth: "Multi-Layer Depth Shadow",
        tiltSectionTitle: "3D Isometric Presentation Tilt",
        tiltX: "Vertical Tilt (X)",
        tiltY: "Horizontal Perspective (Y)",
      },
      camera: {
        springTitle: "Critically-Damped Spring Physics",
        springs: {
          cinematic: "Cinematic (Smooth)",
          snappy: "Snappy (Fast)",
          silk: "Silk (Heavy)",
          instant: "Instant (No Motion)",
        },
        selectedBlockPrefix: "Selected Block",
        zoomBlockFallback: "Zoom Block",
        addZoomBtn: "Add Zoom",
        scaleLabel: "Zoom Multiplier",
        focusXLabel: "Focus Point X",
        focusYLabel: "Focus Point Y",
        pickFocusActive: "Click Canvas to Pick (Active)",
        pickFocusIdle: "Pick Focus Target on Canvas",
        emptyZoomHint:
          "No zoom blocks on the timeline yet. Add one above or auto-suggest from clicks.",
        autoSuggestBtn: "Auto-Suggest Zooms from Clicks",
        clickRippleToggle: "Live click ripple rings",
        cursorHighlightToggle: "Cursor focus halo",
      },
      webcam: {
        enableToggle: "Show Webcam Bubble",
        liveCloseBtn: "Disconnect Live Camera",
        liveOpenBtn: "Connect Live Webcam (getUserMedia)",
        shapeLabel: "Bubble Shape",
        shapeCircle: "Circle",
        shapeRounded: "Rounded Square",
        cornerLabel: "Corner Preset (or drag on canvas)",
        corners: {
          "top-left": "Top Left",
          "top-right": "Top Right",
          "bottom-left": "Bottom Left",
          "bottom-right": "Bottom Right",
        },
        sizeLabel: "Bubble Size",
        speakingRingToggle: "Voice-reactive speaking ring",
        audioTitle: "Audio Capture Preferences",
        micToggle: "Record microphone audio",
        systemAudioToggle: "Capture tab / system audio",
      },
      layers: {
        hudTitle: "Keystroke / Step Caption Overlay (HUD)",
        hudEnableAria: "Enable keystroke overlay",
        keysPlaceholder: "Ctrl + K",
        keysAria: "Keyboard shortcut",
        captionPlaceholder: "Command Palette",
        captionAria: "Step caption",
        addAtPlayheadBtn: "Add at Playhead",
        addClickBtn: "+ Click",
        addClickTitle: "Add a click ripple at the current playhead",
        deleteHudAriaSuffix: "overlay delete",
        clickRipplesLabel: "Click Ripples",
        deleteClickAria: "Delete click ripple",
        templatesTitle: "Style Templates (IndexedDB)",
        templateNameAria: "New template name",
        templatePlaceholder: "e.g. GitHub Dark Launch",
        templatesEmpty:
          "Save your current wallpaper, frame, and camera setup to reuse with one click.",
        deleteTemplateAriaSuffix: "template delete",
        backupTitle: "Project JSON Backup",
        exportJsonBtn: "Download .JSON",
        importJsonBtn: "Restore .JSON",
      },
    },
    timeline: {
      sectionAria: "Multi-Track Timeline",
      playAria: "Play (Space)",
      pauseAria: "Pause (Space)",
      fpsTitle: "Live stage frame rate",
      addZoomBtn: "Zoom Block",
      addCutBtn: "Split Cut",
      addCutTitle: "Add a skipped middle cut around the playhead",
      speedGroupAria: "Clip playback speed",
      outputLabel: "Output:",
      secUnit: "s",
      tracks: {
        time: "TIME",
        videoTrim: "Video / Trim",
        cameraZoom: "Camera Zoom",
        hudClick: "HUD / Clicks",
        audioWave: "Waveform",
      },
      trimStartAria: "Trim start handle",
      trimEndAria: "Trim end handle",
      cutTooltip: "Excluded cut (skipped on export)",
      removeCutAria: "Remove cut",
      zoomTrackTooltip: "Double-click to insert a Zoom Block at this timestamp",
      clickPinPrefix: "Click ripple",
    },
    exportModal: {
      title: "Watermark-Free Export",
      subtitle: "Every frame is rendered locally in your browser; nothing is uploaded.",
      closeAria: "Close export dialog",
      frameProgress: "Frame",
      cancelBtn: "Cancel Export",
      downloadedPrefix: "Downloaded:",
      produceBtn: "Export",
      secUnit: "s",
      formats: {
        "gif-readme": {
          title: "GitHub README demo.gif",
          badge: "960×540 · Median-Cut 256",
          metaSuffix: "12 FPS · Looping",
          desc: "Color-quantized looping animated GIF tailored for crisp, lightweight GitHub README showcases.",
        },
        webm: {
          title: "Watermark-Free WebM Video",
          metaSuffix: "VP9/VP8 · Zero server",
          desc: "High-bitrate open WebM video output for product launches and web hero sections.",
        },
        mp4: {
          title: "Watermark-Free MP4 Video",
          metaSuffix: "Social-ready",
          desc: "Exports native H.264 MP4 when supported by your browser, or falls back to high-compatibility WebM.",
        },
        "png-4k": {
          title: "4K PNG Cover Thumbnail",
          badgeSuffix: "Lossless",
          meta: "Current playhead frame · Instant",
          desc: "Instant 4K high-resolution PNG cover image for YouTube thumbnails and launch posts.",
        },
      },
    },
    notices: {
      importedVideo: (name) => `Loaded "${name}" locally — zero server upload.`,
      importVideoError: "Could not read video file. Please choose a valid .mp4 or .webm file.",
      recordingFinished: (dur) => `Recording complete (${dur}s). Ready for zoom and frame styling.`,
      recordingStarted: "Live recording started. Click the stage to mark smart focus points.",
      recordingCancelled:
        "Screen sharing permission was cancelled. You can keep editing with the built-in demo.",
      recordingFailed: "Could not start screen recording.",
      webcamDenied: "Camera permission was denied. Continuing with the studio presenter bubble.",
      noZoomSlot: "No free gap left on the timeline for another zoom block.",
      needClickForAutoZoom: "At least one click event on the timeline is needed to suggest zooms.",
      autoZoomCreated: (count) => `Created ${count} smart camera zoom blocks.`,
      middleCutHint: "Move the playhead toward the middle of the clip to insert a split cut.",
      exportFailed: "Export failed.",
      jsonExported: "Downloaded project settings as a .json backup.",
      jsonRestored: (name) => `Restored "${name}" project backup.`,
      jsonError: "Could not read project backup JSON.",
      focusPicked: (x, y) => `Camera focus set to (${x}%, ${y}%).`,
      templateSaved: (name) => `Saved "${name}" template to IndexedDB.`,
      templateApplied: (name) => `Applied "${name}" template.`,
      templateDefaultName: (n) => `Template ${n}`,
      recordingDefaultName: (time) => `Screen Recording ${time}`,
      importedDefaultName: "Imported Recording",
    },
  },
};
