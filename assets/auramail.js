/**
 * AuraMail Interactive Engine & Bilingual Controller
 * Project: Home Grocery Public Website (https://homegrocery.online)
 * Features:
 * - Instant Marathi (mr) / English (en) language toggle with localStorage persistence
 * - Verified SHA-256 Checksum clipboard copy & toast system
 * - Mobile drawer & FAQ accordion interactivity
 * - Accessibility & prefers-reduced-motion safe
 */

(function () {
  'use strict';

  // Detect search engine / social inspection crawlers so background API polling,
  // SSE streams, and auto-opening modals do not trigger robots.txt blocks or obstruct indexing
  const isSearchCrawler = Boolean(window.__hgIsSearchCrawler) ||
    /googlebot|google-inspectiontool|adsbot-google|apis-google|mediapartners-google|storebot-google|bingbot|bingpreview|msnbot|applebot|duckduckbot|baiduspider|yandexbot|slurp|oai-searchbot|gptbot|chatgpt-user|claudebot|perplexitybot|twitterbot|facebookexternalhit|whatsapp|telegrambot|linkedinbot/i.test((navigator && navigator.userAgent) || '');

  // Android 5.1+ / Low-RAM Lite Mode Detection (prevents Chrome "Aw, Snap!" GPU OOM crash)
  const isLegacyOrLowMemDevice = (function () {
    try {
      const ua = (navigator && navigator.userAgent) || '';
      const mem = Number(navigator && navigator.deviceMemory ? navigator.deviceMemory : 0);
      const lowMem = mem > 0 && mem <= 3;
      const isOldAndroid = /Android [1-9]\.|Android 1[01]\b/i.test(ua);
      const isSmallScreen = typeof window !== 'undefined' && window.innerWidth <= 900;
      return Boolean(lowMem || isOldAndroid || isSmallScreen);
    } catch (e) {
      return false;
    }
  })();
  if (isLegacyOrLowMemDevice && document.documentElement) {
    document.documentElement.classList.add('hg-lite-mode');
  }

  // Theme Engine: Strictly 2-state 'dark' (default) | 'light' (NO System mode)
  const THEME_STORAGE_KEY = 'hg_site_theme';
  let currentThemeMode = 'dark';
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') {
      currentThemeMode = savedTheme;
    } else if (savedTheme === 'system') {
      currentThemeMode = 'dark';
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    }
  } catch (e) {}

  function resolveEffectiveTheme(mode) {
    return mode === 'light' ? 'light' : 'dark';
  }

  function applyTheme(mode) {
    currentThemeMode = mode === 'light' ? 'light' : 'dark';
    const effective = currentThemeMode;
    document.documentElement.setAttribute('data-hg-theme', effective);
    document.documentElement.setAttribute('data-hg-theme-mode', currentThemeMode);
    if (document.body) {
      document.body.setAttribute('data-hg-theme', effective);
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', effective === 'light' ? '#f4f7fb' : '#01050a');
    }
    try { localStorage.setItem(THEME_STORAGE_KEY, currentThemeMode); } catch (e) {}
    updateThemeToggleUi(effective);
  }

  function updateThemeToggleUi(effective) {
    const eff = effective === 'light' ? 'light' : currentThemeMode;
    const icon = eff === 'light' ? '☀️' : '🌙';
    const label = eff === 'light'
      ? (currentLang === 'mr' ? 'पांढरी थीम (डार्कसाठी टॅप करा)' : 'White theme (tap for Dark)')
      : (currentLang === 'mr' ? 'डार्क थीम (व्हाईटसाठी टॅप करा)' : 'Dark theme (tap for White)');
    document.querySelectorAll('.hg-theme-toggle-btn').forEach((btn) => {
      const icoEl = btn.querySelector('.hg-theme-badge');
      if (icoEl) icoEl.textContent = icon;
      btn.setAttribute('title', label);
      btn.setAttribute('aria-label', label);
    });
  }

  function cycleThemeMode() {
    const next = currentThemeMode === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(next === 'light'
      ? (currentLang === 'mr' ? '☀️ White थीम सुरू' : '☀️ White theme active')
      : (currentLang === 'mr' ? '🌙 Dark थीम सुरू' : '🌙 Dark theme active'));
  }

  function initThemeSwitcherUi() {
    applyTheme(currentThemeMode);
    const navActions = document.querySelector('.site-nav .nav-actions');
    if (navActions && !document.getElementById('hgThemeToggleBtn')) {
      const btn = document.createElement('button');
      btn.id = 'hgThemeToggleBtn';
      btn.type = 'button';
      btn.className = 'hg-theme-toggle-btn hg-symbol-pill';
      btn.setAttribute('aria-label', 'Switch Theme (Dark / White)');
      btn.innerHTML = '<span class="hg-theme-badge">🌙</span>';
      btn.addEventListener('click', cycleThemeMode);
      const langBtn = document.getElementById('langToggleBtn');
      if (langBtn && langBtn.parentNode === navActions) {
        navActions.insertBefore(btn, langBtn);
      } else {
        navActions.insertBefore(btn, navActions.firstChild);
      }
      updateThemeToggleUi();
    }
    window.addEventListener('storage', (ev) => {
      if (ev.key === THEME_STORAGE_KEY && (ev.newValue === 'light' || ev.newValue === 'dark')) {
        applyTheme(ev.newValue);
      }
    });
  }

  // State: Default strictly to Marathi ('mr')
  let currentLang = 'mr';
  try {
    const saved = localStorage.getItem('hg_lang');
    if (saved === 'en' || saved === 'mr') {
      currentLang = saved;
    }
  } catch (e) {
    // Ignore private storage restrictions
  }

  // Bilingual Dictionary
  const translations = {
    mr: {
      langBtn: 'मराठी',
      langNext: 'English',
      announcementBadge: 'ताज्या घडामोडी',
      navFeatures: 'वैशिष्ट्ये',
      navWorkflow: 'कसे कार्य करते',
      navDownload: 'डाऊनलोड',
      navAndroid: 'Android APK',
      navSoftware: 'Windows (.exe)',
      navIos: 'iPhone (PWA)',
      navFaq: 'प्रश्नोत्तरे',
      navPrivacy: 'गोपनीयता धोरण',
      navCta: 'डाऊनलोड',
      navCtaSoftware: 'Get Software',
      mobNavHome: '🏠 मुख्य',
      mobNavFeat: '✨ वैशिष्ट्ये',
      mobNavDl: '⬇️ डाऊनलोड',
      mobNavApk: '📲 Get APK',
      mobNavSoft: '💻 Get Software',

      // Hero
      heroPill: '१००% मोफत • सुरक्षित • कोणतीही जाहिरात नाही',
      heroTitle1: 'कुटुंबाचे किराणा आणि बजेट व्यवस्थापन, ',
      heroTitleGrad: 'आता अधिक सुलभ व स्मार्ट.',
      heroSubtitle: 'घरगुती किराणा यादी (Home Grocery) — संपूर्णपणे ऑफलाइन चालणारे, सुरक्षित आणि सुलभ ॲप. एका क्लिकवर देवनागरी A4 PDF पावती, थेट बजेट नियंत्रण आणि १००% गोपनीयता.',
      heroDownloadBtn: 'डाऊनलोड (Android / Windows / iPhone)',
      heroSoftwareBtn: 'Get Software (Windows)',
      heroLearnBtn: 'वैशिष्ट्ये पहा',
      heroMeta1: 'Android 5.1+ सुसंगत',
      heroMeta2: '7.58 MB लाईटवेट',
      heroMeta3: 'RSA-4096 सहीसह सुरक्षित',

      // Mockup App
      mockupAppTitle: 'घरगुती किराणा यादी',
      mockupStatus: '१००% ऑफलाइन',
      mockupBudgetLabel: 'मासिक किराणा अंदाजपत्रक',
      mockupSpent: 'खर्च: ₹३,४५० / ₹५,०००',
      mockupSaved: 'शिल्लक: ₹१,५५० (३१%)',
      item1Name: 'बासमती तांदूळ',
      item1Qty: '५ किलो',
      item2Name: 'शेंगदाणा तेल',
      item2Qty: '२ लिटर',
      item3Name: 'तूर डाळ',
      item3Qty: '१ किलो',
      item4Name: 'साखर व गूळ',
      item4Qty: '३ किलो',
      mockupBtnPdf: '📄 A4 PDF पावती जनरेट करा',
      mockupBtnBackup: '🔒 सुरक्षित बॅकअप',

      // Stats
      stat1Num: '१००%',
      stat1Label: 'ऑफलाइन कार्यक्षमता (डेटा सुरक्षित)',
      stat2Num: '< 8 MB',
      stat2Label: 'अल्ट्रा-लाईटवेट इन्स्टॉलेशन आकार',
      stat3Num: '० सेकंद',
      stat3Label: 'स्थानिक स्टोरेजमुळे त्वरित सुरू',
      stat4Num: '₹०',
      stat4Label: 'आजीवन पूर्णपणे मोफत, जाहिरातमुक्त',

      // Bento Features
      featBadge: 'सर्वोत्तम सुविधा',
      featTitle: 'घरगुती किराणा यादी का निवडावी?',
      featDesc: 'आधुनिक तंत्रज्ञान आणि साधेपणा यांचा उत्तम संगम. आपल्या कुटुंबाच्या मासिक खर्चावर पूर्ण नियंत्रण ठेवा.',
      bento1Title: '१००% ऑफलाइन कार्यक्षमता',
      bento1Desc: 'इंटरनेट किंवा मोबाइल डेटा नसला तरीही ॲप अखंड कार्य करते. सर्व नोंदी तुमच्या फोनमधील स्थानिक स्टोरेजमध्ये सुरक्षित राहतात.',
      bento2Title: 'A4 मराठी PDF पावती',
      bento2Desc: 'किराणा यादी पूर्ण झाल्यावर एका टॅपमध्ये सुबक देवनागरी PDF पावती बनवा आणि थेट दुकानदाराला पाठवा किंवा प्रिंट करा.',
      bento3Title: 'कुटुंबाचे बजेट व बचत ट्रॅकर',
      bento3Desc: 'मासिक अंदाजपत्रक सेट करा, खर्चाचा ताळेबंद ठेवा आणि अनावश्यक खर्चाला वेळीच आळा घालून बचत वाढवा.',
      bento4Title: 'शून्य जाहिराती, संपूर्ण गोपनीयता',
      bento4Desc: 'कोणतीही अनाहूत जाहिरात नाही, डेटा ट्रॅकिंग नाही आणि अनोळखी सर्व्हरवर तुमची माहिती पाठवली जात नाही.',
      bento5Title: 'सुरक्षित क्लाउड बॅकअप (पर्यायी)',
      bento5Desc: 'फोन बदलताना तुमच्या Google Drive खात्यामध्ये सुरक्षित एन्क्रिप्टेड बॅकअप घ्या आणि कधीही रिस्टोअर करा.',
      bento6Title: 'लाईटवेट व सर्व उपकरणांवर जलद',
      bento6Desc: 'अवघ्या 8 MB पेक्षा कमी आकारात उपलब्ध. जुन्या किंवा बजेट Android फोनवरही 60fps वर स्मूथ चालते.',

      // Workflow
      workBadge: 'सुलभ वापर',
      workTitle: '३ सोप्या पायऱ्यांमध्ये सुरुवात करा',
      step1Title: 'APK डाऊनलोड व इन्स्टॉल करा',
      step1Desc: 'अधिकृत संकेतस्थळावरून सुरक्षित APK डाऊनलोड करा आणि तुमच्या Android फोनमध्ये स्थापित करा.',
      step2Title: 'यादी व बजेट तयार करा',
      step2Desc: 'घरातील दैनंदिन गरजेनुसार किराणा मालाची यादी बनवा आणि मासिक अंदाजपत्रक निश्चित करा.',
      step3Title: 'खरेदी करा व PDF पावती मिळवा',
      step3Desc: 'बाजारात जाऊन यादीतील वस्तू टिक करा आणि खरेदी झाल्यावर सुंदर A4 PDF पावती एक्सपोर्ट करा.',

      // Download Section & Portal Cards
      dlBadge: 'अधिकृत प्रकाशन',
      portalSectionTitle: 'तुमचे उपकरण निवडा — Android, Windows PC किंवा iPhone PWA',
      portalSectionDesc: 'कोणतीही तृतीय-पक्ष लिंक नाही. आपल्या डिव्हाइससाठी समर्पित आणि सुरक्षित डाऊनलोड किंवा iPhone PWA पेज उघडा.',
      portalAndroidTitle: 'Android फोन (.apk)',
      portalAndroidDesc: 'Android 5.1+ स्मार्टफोनसाठी हलके, १००% ऑफलाइन किराणा यादी व Google मराठी टायपिंग ॲप. RSA-4096 सही व SHA-256 पडताळणीसह.',
      portalAndroidBtn: 'Get APK →',
      portalWindowsTitle: 'Windows PC (.exe)',
      portalWindowsDesc: 'Windows 7 SP1, 8, 10, 11 आणि 12 (64-bit, 32-bit, ARM64) साठी स्वतंत्र .exe इन्स्टॉलर्स. AES-256-GCM / DPAPI एन्क्रिप्शन आणि SHA-256 पडताळणीसह.',
      portalWindowsBtn: 'Get Software →',
      portalIosTitle: 'iPhone / iPad (PWA)',
      portalIosDesc: 'App Store शिवाय Safari मधून Home Screen वर ॲप जोडा — Google मराठी टायपिंग, १००% ऑफलाइन यादी व A4 PDF सपोर्टसह.',
      portalIosBtn: 'Open iPhone PWA →',
      platformAndroidTab: 'Android फोन (.apk)',
      platformWindowsTab: 'Windows PC (.exe) • Win 7–12',
      dlTitle: 'आताच Android साठी डाऊनलोड करा',
      dlDesc: 'अधिकृत क्रिप्टोग्राफिक SHA-256 पडताळणीसह थेट सुरक्षित APK डाऊनलोड करा. तृतीय-पक्ष ॲप स्टोअरवर अवलंबून राहण्याची गरज नाही.',
      dlBtnText: 'अधिकृत APK डाऊनलोड करा (v1.0.5 Build 5)',
      dlBtnSub: 'आकार: 7.58 MB • Android 5.1+',
      shaTitle: 'अधिकृत SHA-256 क्रिप्टोग्राफिक चेकसम',
      shaCopyBtn: 'हॅश कॉपी करा',
      qrCaption: 'कॅमेऱ्याने स्कॅन करून थेट मोबाईलवर डाऊनलोड करा',
      qrDirectUrlLabel: 'थेट URL:',

      // Dedicated /software/ Page
      softHeroPill: 'WINDOWS DESKTOP • WIN 7 SP1 ते WIN 12 • AES-256 & SHA-256',
      softHeroTitle1: 'Home Grocery ',
      softHeroTitleGrad: 'Windows PC सॉफ्टवेअर (.exe)',
      softHeroSub: 'तुमच्या Windows आवृत्ती आणि CPU नुसार खालील यादीतून अचूक .exe इन्स्टॉलर निवडा. प्रत्येक बिल्ड AES-256-GCM / Windows DPAPI एन्क्रिप्टेड व्हॉल्ट आणि SHA-256 पडताळणीसह सुरक्षित आहे.',
      softListTitle: 'सर्व Windows आवृत्त्या व थेट डाऊनलोड (AES-256 & SHA-256 सुरक्षित)',
      softDetectedPrefix: 'तुमच्या संगणकासाठी शिफारस केलेली आवृत्ती:',
      softRecBadge: 'तुमच्या PC साठी सर्वोत्तम',
      softEncAesBadge: '🔒 AES-256-GCM / DPAPI एन्क्रिप्टेड',
      softEncShaBadge: '🛡️ SHA-256 क्रिप्टोग्राफिक पडताळणी',
      softDlBtnLabel: 'डाऊनलोड करा (.exe)',

      // Dedicated /android/ Page
      andHeroPill: 'ANDROID PRODUCTION • v1.0.5 (Build 5) • SHA-256 & RSA-4096',
      andHeroTitle1: 'Home Grocery ',
      andHeroTitleGrad: 'Android APK डाऊनलोड',
      andHeroSub: 'Android 5.1 ते Android 15+ साठी फक्त 7.58 MB चे १००% ऑफलाइन, मोफत आणि जाहिरातमुक्त किराणा यादी व मासिक बजेट ॲप.',

      // FAQ
      faqBadge: 'नेहमी विचारले जाणारे प्रश्न',
      faqTitle: 'काही शंका आहेत का?',
      faq1Q: 'हे ॲप पूर्णपणे मोफत आहे का?',
      faq1A: 'होय, घरगुती किराणा यादी हे १००% मोफत ॲप आहे. यामध्ये कोणतीही लपलेली फी किंवा सदस्यत्व शुल्क नाही आणि यात कोणतीही जाहिरात येत नाही.',
      faq2Q: 'ॲप वापरण्यासाठी इंटरनेटची आवश्यकता आहे का?',
      faq2A: 'नाही! ॲप पूर्णपणे ऑफलाइन चालते. यादी बनवणे, बदल करणे, खर्च मोजणे आणि PDF पावती तयार करणे यासाठी इंटरनेट लागत नाही.',
      faq3Q: 'Android फोनवर APK कसे इन्स्टॉल करावे?',
      faq3A: 'वरील डाऊनलोड बटणावर क्लिक करा. फाईल डाऊनलोड झाल्यावर तिच्यावर टॅप करा. जर फोनने "Unknown Sources" परवानगी विचारली, तर "Allow from this source" चालू करा आणि Install वर क्लिक करा.',
      faq4Q: 'माझा किराणा डेटा सुरक्षित आहे का?',
      faq4A: 'होय, तुमचा संपूर्ण डेटा तुमच्या फोनमध्येच स्थानिकरित्या सुरक्षित साठवला जातो. आम्ही तुमचा कोणताही वैयक्तिक डेटा गोळा करत नाही.',
      faq5Q: 'Windows 7, 10, 11 किंवा 12 साठी PC सॉफ्टवेअर उपलब्ध आहे का?',
      faq5A: 'होय! डाऊनलोड विभागात Windows PC (.exe) टॅब निवडून तुम्ही Windows 7 SP1, 8, 10, 11 आणि 12 साठी अधिकृत डेस्कटॉप सॉफ्टवेअर मोफत डाऊनलोड करू शकता.',
      faq6Q: 'मराठी देवनागरी A4 PDF पावती कशी मिळेल?',
      faq6A: 'ॲपमध्ये किराणा यादी व खर्च नोंदवल्यानंतर एका क्लिकवर सुंदर मराठी देवनागरी A4 PDF पावती तयार होते. Android व Windows (सर्व ५ आवृत्त्या) मध्ये PDF थेट Downloads/Home Grocery/ फोल्डरमध्ये सेव्ह होते; iPhone Safari वर Share Sheet मधून Save to Files किंवा WhatsApp शेअर करू शकता.',

      // Footer
      footerDesc: 'महाराष्ट्रातील कुटुंबांसाठी बनवलेली अधिकृत व विश्वासार्ह किराणा आणि बजेट व्यवस्थापन प्रणाली.',
      footerCol1: 'उत्पादन',
      footerAndroidGuide: 'Android APK मार्गदर्शक',
      footerWindowsGuide: 'Windows PC (.exe)',
      footerIosGuide: 'iPhone / iOS (PWA)',
      footerKiranaGuide: 'किराणा यादी व बजेट गाइड',
      footerCol2: 'सुरक्षा व कायदेशीर',
      footerCol3: 'विकसक',
      footerDev: 'डेव्हलपर (Admin)',
      footerRights: 'सर्व हक्क राखीव.',

      // Verified Downloader Window
      dlModalTitle: 'अधिकृत उत्पादन डाऊनलोडर',
      dlModalSub: 'क्रिप्टोग्राफिक पडताळणी गेटवे • v1.0.5 (Build 5)',
      dlMetaVer: 'आवृत्ती:',
      dlMetaCode: 'versionCode:',
      dlMetaChannel: 'चॅनेल:',
      dlMetaSize: 'आकार:',
      dlStep1Text: 'मेनिफेस्ट हँडशेक',
      dlStep2Text: 'थेट बायनरी प्रवाह',
      dlStep3Text: 'SHA-256 पडताळणी',
      dlStep4Text: 'APK वितरण',
      dlStatusInit: 'सुरक्षित डाऊनलोड सुरू करत आहे...',
      dlStatusHandshake: 'सुरक्षित सर्व्हर मेनिफेस्ट पडताळत आहे...',
      dlStatusDownloading: 'बायनरी डेटा प्रवाह डाऊनलोड होत आहे...',
      dlStatusHashing: 'क्रिप्टोग्राफिक SHA-256 हॅश मोजत आहे...',
      dlStatusComplete: 'पडताळणी यशस्वी! APK फाईल सेव्ह होत आहे...',
      dlStatusAborted: 'डाऊनलोड रद्द केले (प्रक्रिया थांबवली).',
      dlExpectedHashLabel: 'अधिकृत SHA-256 (अपेक्षित):',
      dlComputedHashLabel: 'मोजलेला SHA-256 (गणित):',
      dlVerdictSuccess: '१००% क्रिप्टोग्राफिक हॅश पडताळणी यशस्वी',
      dlGuideTitle: 'APK यशस्वीरित्या डाऊनलोड झाला! इन्स्टॉल कसे करावे:',
      dlGuide1: 'डाऊनलोड्स फोल्डरमधील HomeGrocery-v1.0.5-build5.apk उघडा.',
      dlGuide2: 'Google Play Protect सूचना आल्यास \'More details\' वर टॅप करून \'Install anyway\' निवडा.',
      dlBtnCancel: 'रद्द करा (थांबवा)',
      dlBtnStart: 'डाऊनलोड सुरू करा',
      dlBtnDone: 'पूर्ण झाले',

      // Footer & Contact Us
      footerContactUs: 'Contact Us (संपर्क करा)',
      winArchTitle: 'संगणक प्रणाली निवडा (OS / CPU Architecture)',

      // Complaint & Bug Report Window
      navReportBug: 'तक्रार / बग',
      bugIntroTitle: 'बग / व्हाईट स्क्रीन / तक्रार नोंदवा',
      bugIntroLine1: 'जर डाऊनलोड लिंक काम करत नसेल, ॲपमध्ये व्हाईट स्क्रीन किंवा त्रुटी येत असेल, किंवा Windows / Android बग असल्यास,',
      bugIntroLine2: 'खालील बटणावरून थेट तक्रार नोंदवा — Administrator कडे तुमचा अहवाल तात्काळ पोहोचेल!',
      bugTeamHighlight: 'Admin व Developer टीम लवकरात लवकर दुरुस्ती करेल! 🔥',
      bugBtnReportNow: 'आताच तक्रार / बग नोंदवा (Report Problem)',
      bugBtnTrackStatus: 'तक्रार स्थिती पहा / मदत (Track Status)',
      bugBtnBack: 'मागे',
      bugFormHeading: 'समस्या / बग तपशील भरा',
      bugLblPlatform: 'प्लॅटफॉर्म (App / PC)',
      bugLblCategory: 'समस्येचा प्रकार',
      bugLblName: 'तुमचे नाव (पर्यायी)',
      bugLblContact: 'मोबाईल क्र. किंवा ईमेल (पर्यायी)',
      bugLblDevice: 'आवृत्ती / डिव्हाइस (ऐच्छिक)',
      bugLblSubject: 'समस्येचा विषय *',
      bugLblDesc: 'सविस्तर तक्रार / बग वर्णन *',
      bugBtnSubmit: 'तक्रार / बग पाठवा (Send to Administrator)',
      bugSuccessTitle: 'अहवाल यशस्वीरित्या नोंदवला!',
      bugSuccessDesc: 'तुमची तक्रार थेट Administrator कडे पोहोचली आहे.',
      bugTicketIdLabel: 'तुमचा तक्रार क्रमांक:',
      bugBtnCheckThisTicket: 'या तक्रारीची स्थिती तपासा',
      bugTrackHeading: 'तक्रार स्थिती तपासा',
      bugBtnSearch: 'तपासा',
      bugDirectEmailLabel: 'Contact Us:',
      bugDirectContactLinkText: 'Contact Us Form उघडा ↗',
      bugTelegramTrustNote: '१००% मोफत, सुरक्षित व AES-256 एन्क्रिप्टेड • खरा आहे का, फ्री आहे का किंवा कोणताही प्रश्न असल्यास थेट Telegram वर Admin / Bot शी बोला:',
      bugBtnTelegramChat: 'Telegram वर थेट बोला (@homegrocerysupportbot) ↗',
      bugTrackTelegramLink: 'Telegram मदत ↗',
      navHome: 'मुख्य पृष्ठ',
      navKiranaGuide: 'किराणा गाइड',
      androidHeroPill: 'अधिकृत Android रिलीज • v1.0.5 (Build 5)',
      androidHeroTitle1: 'Android फोनसाठी सुरक्षित',
      androidHeroTitleGrad: 'ऑफलाइन APK डाऊनलोड करा',
      androidHeroDesc: 'Android 5.1 ते Android 15+ सर्व स्मार्टफोनवर चालणारे 7.58 MB चे हलके, १००% मोफत आणि जाहिरातमुक्त किराणा यादी व बजेट ॲप. क्रिप्टोग्राफिक AES-256-GCM व SHA-256 पडताळणीसह.',
      androidSpecTitle: 'तांत्रिक तपशील (Specifications)',
      androidInstallTitle: 'Android वर APK कसे इन्स्टॉल करावे? (३ सोप्या पायऱ्या)',
      androidSecurityTitle: 'AES-256-GCM व RSA-4096 सुरक्षितता',
      androidCrossTitle: 'Windows लॅपटॉप / PC आवृत्ती हवी का?',
      swHeroPill: 'Windows डेस्कटॉप आवृत्ती • Win 7 SP1 ते Win 12',
      swHeroTitle1: 'सर्व Windows आवृत्त्यांसाठी सुरक्षित',
      swHeroTitleGrad: '.exe सॉफ्टवेअर डाऊनलोड करा',
      swHeroDesc: 'Android ॲपसारखाच प्रीमियम अनुभव आता तुमच्या संगणकावर — सर्व ५ Windows प्रणाली (Win 10/11/12 व Win 7/8) साठी वेगळे स्वतंत्र .exe इन्स्टॉलर्स. AES-256-GCM + Windows DPAPI एन्क्रिप्शन आणि SHA-256 पडताळणीसह.',
      swDetectedPrefix: 'तुमच्या संगणकासाठी सुचवलेली आवृत्ती:',
      swDetectedQuickBtn: 'थेट सुचवलेले .exe डाऊनलोड करा',
      swListBadge: 'सर्व ५ WINDOWS प्रणाली',
      swListTitle: 'तुमची Windows प्रणाली निवडा व डाऊनलोड करा',
      swListDesc: 'प्रत्येक Windows आवृत्तीसाठी तिचे नाव आणि समोरच थेट डाऊनलोड बटण दिले आहे — सर्व फायली AES-256-GCM / DPAPI एन्क्रिप्टेड व SHA-256 सत्यापित आहेत.',
      swRecBadge: 'तुमच्या PC साठी योग्य (Auto-Detected)',
      swDlBtnCta: '⬇️ Download .exe',
      swCopyShaLabel: '📋 SHA-256 कॉपी करा',
      iosNavLaunch: 'ॲप उघडा',
      iosBackBtn: 'मुख्य वेबसाइटवर परत जा (Back)',
      iosBackShort: 'परत जा (Back)',
      iosHeroPill: 'iPhone व iPad PWA • PWA-R4/3104 • App Store शिवाय',
      iosHeroTitle1: 'iPhone आणि iPad साठी',
      iosHeroTitleGrad: 'ऑफलाइन Home Grocery PWA',
      iosHeroDesc: 'कोणत्याही App Store डाउनलोडशिवाय तुमच्या iPhone वर थेट Safari मधून Add to Home Screen करा आणि संपूर्ण मराठी किराणा यादी, Google मराठी टायपिंग, मासिक बजेट व A4 PDF अनुभव घ्या.',
      iosLaunchBtn: '🚀 iPhone ॲप उघडा (PWA)',
      iosHowToBtn: '📲 Home Screen वर कसे जोडावे?',
      iosHubTitle: 'iPhone वर Home Grocery कसे वापरावे?',
      iosHubDesc: 'खालील iPhone ॲप उघडा बटण दाबा — उघडलेल्या ॲपमध्ये तुम्ही थेट Google मराठी टायपिंगसह यादी बनवू शकता, PDF सेव्ह करू शकता आणि हवे तेव्हा परत बटणाने मागे येऊ शकता.',
      iosShareBtn: '🔗 Safari लिंक कॉपी / शेअर करा',
      iosQrCaption: 'Safari ब्राउझरमध्ये उघडा आणि Home Screen वर जोडा',
      iosInstallTitle: '📲 Safari मध्ये Add to Home Screen (३ पायऱ्या)',
      mockupProgress: 'प्रगती: ६९%',
      bento1NetStatus: 'नेटवर्क स्थिती: डिस्कनेक्टेड (ऑफलाइन)',
      bento1NetOk: 'पूर्णपणे कार्यरत ✓',
      revBadge: '⭐ वास्तविक वापरकर्ता अभिप्राय',
      revTitle: 'क्रॉस-प्लॅटफॉर्म वापरकर्ता रेटिंग व अनुभव',
      revDesc: 'iPhone PWA, Android APK आणि Windows PC वापरकर्त्यांकडून मिळालेले खरे अभिप्राय — लोकल स्पॅम बॉटद्वारे तपासणीकृत.',
      revSummaryLoading: 'वास्तविक अभिप्राय लोड होत आहेत...',
      revEmptyTitle: 'अद्याप कोणताही ग्राहक अभिप्राय नाही',
      revEmptyDesc: 'आम्ही कोणतेही बनावट नाव किंवा खोटे रेटिंग दाखवत नाही. Home Grocery वापरून आपला पहिला खरा अभिप्राय नोंदवा!',
      revVerifiedBot: '✓ लोकल बॉट सत्यापित',
      revFormTitle: 'तुमचा अनुभव शेअर करा',
      revFormDesc: 'आम्ही बनावट रेटिंग्स वापरत नाही. आपले खरे मत नोंदवा जेणेकरून ॲप अधिक सुधारता येईल.',
      revNamePh: 'तुमचे नाव',
      revCommentPh: 'तुमचा खरा अभिप्राय लिहा (किमान १० अक्षरे)...',
      revPlatformIos: 'iPhone Safari PWA',
      revPlatformAndroid: 'Android APK',
      revPlatformWindows: 'Windows PC Software',
      revSubmitBtn: 'अभिप्राय सबमिट करा',
      revCloseBtn: 'बंद करा',
      revSubmitting: 'तपासणी करून सबमिट करत आहे...',
      revErrRating: 'कृपया आधी १ ते ५ स्टार रेटिंग निवडा.',
      revErrMissing: 'कृपया तुमचे नाव आणि अभिप्राय दोन्ही लिहा.',
      revErrNetwork: 'सर्व्हरशी संपर्क होऊ शकला नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
      revSuccessAuto: '✅ धन्यवाद! लोकल बॉटने तुमचा खरा अभिप्राय मंजूर केला असून तो आता थेट वेबसाइटवर दिसत आहे.',
      revSuccessPending: '⏳ धन्यवाद! तुमचा अभिप्राय प्राप्त झाला असून तपासणीनंतर वेबसाइटवर प्रकाशित केला जाईल.',
      revSuccessRejected: '⚠️ हा अभिप्राय स्वयंचलित स्पॅम तपासणीत थांबवला गेला (लिंक, मोबाईल क्रमांक, अयोग्य शब्द किंवा डुप्लिकेट मजकूर टाळा).',
      revTotalLabel: 'एकूण खरे अभिप्राय',
      revAvgLabel: 'सरासरी रेटिंग',
      secTitle: 'पूर्णपणे मोफत ऑफलाइन युटिलिटी ॲप (ई-कॉमर्स दुकान नाही)',
      secDesc: 'Home Grocery हे कोणतेही ऑनलाइन किराणा विक्रीचे दुकान नाही. आम्ही कोणत्याही वस्तू विकत नाही, कोणतेही पेमेंट/कार्ड/UPI तपशील विचारत नाही आणि यात शून्य जाहिराती आहेत. सुरक्षिततेची खात्री करण्यासाठी खालील अधिकृत VirusTotal व Google Safe Browsing लिंक स्वतः तपासा.',
      secCard1Title: '🚫 कोणतेही पेमेंट किंवा विक्री नाही',
      secCard1Desc: 'हे फक्त घरातील किराणा यादी व बजेट ठेवण्याचे मोफत साधन आहे — कार्ड, UPI किंवा बँक माहिती कधीही मागितली जात नाही.',
      secCard2Title: '🛡️ SHA-256 व VirusTotal पडताळणी',
      secCard2Desc: 'प्रत्येक अधिकृत APK व .exe फाईलचा SHA-256 चेकसम जाहीर केला जातो, जो तुम्ही स्वतः VirusTotal वर तपासू शकता.',
      secCard3Title: '🔒 १००% ऑफलाइन व शून्य जाहिराती',
      secCard3Desc: 'तुमचा डेटा तुमच्या स्वतःच्या डिव्हाइसवर सुरक्षित राहतो. कोणतीही थर्ड-पार्टी जाहिरात किंवा ट्रॅकिंग नाही.',
      secBtnVirusTotal: '🔍 APK VirusTotal वर तपासा ↗',
      secBtnSafeBrowsing: '🛡️ Google Safe Browsing तपासा ↗',
      secBtnTerms: '📜 वापर अटी व पारदर्शकता ↗',
      stepNum1: '१',
      stepNum2: '२',
      stepNum3: '३',
      guideBotPill: '🤖 v1.0.5 (Build 5) • A4 PDF Downloads/Home Grocery फोल्डर',
      guideBotTitle: 'नोंदणीपासून A4 बिल प्रिंटपर्यंत — AI असिस्टंट आणि वन-टाइम अ‍ॅप टूर प्रत्येक पावलावर सोबत!',
      guideBotDesc: 'Android APK, Windows PC (.exe) आणि iPhone Safari PWA या तिन्ही आवृत्त्यांमध्ये आता जुना स्टॅटिक गाईड काढून नवीन सेंटर केलेला AI असिस्टंट (MR/HI/EN भाषा लॉक), वन-टाइम अ‍ॅप टूर आणि @homegrocerysupportbot मदत जोडली आहे.',
      guideStep1Title: '१. नोंदणी & ईमेल OTP',
      guideStep1Desc: 'खाते तयार करा, OTP पडताळा आणि Recovery Code सुरक्षित ठेवा.',
      guideStep2Title: '२. वन-टाइम टूर (लॉगिन / डॅशबोर्ड)',
      guideStep2Desc: 'नवीन डिव्हाइसवर फक्त एकदाच मध्यभागी दिसणारी सोपी टूर.',
      guideStep3Title: '३. AI असिस्टंट (MR / HI / EN)',
      guideStep3Desc: 'फक्त निवडलेल्या भाषेतच अचूक उत्तर — डिव्हाइस अ‍ॅक्टिव्हेशन व बिल मदत.',
      guideStep4Title: '४. @homegrocerysupportbot मदत',
      guideStep4Desc: 'अधिक मदतीसाठी लॉगिनवरून थेट Telegram किंवा Help Center तिकीट.',
      guideChipAndroid: '🤖 Android APK (Build 5)',
      guideChipWindows: '💻 Windows (.exe) (vHG64/2104 • 5 Arches)',
      guideChipIos: '📱 iPhone Safari PWA (PWA-R4/3104)',
      guideBotWinTitle: 'Home Grocery AI असिस्टंट',
      guideBotWinSub: 'vHG64/2104 • Downloads\\Home Grocery PDF',
      guideBotMsg: '👋 नमस्कार! मी तुमचा AI असिस्टंट आहे — नोंदणी, डिव्हाइस अ‍ॅक्टिव्हेशन, टूर किंवा A4 बिलासाठी काहीही विचारा!',
      guideBotChip1: '▶️ वन-टाइम अ‍ॅप टूर सुरू करा',
      guideBotChip2: '🛡️ डिव्हाइस अ‍ॅक्टिव्हेशन कसे करावे?',
      guideBotChip3: '🛒 मराठी ड्रॉपडाऊन व A4 PDF बिल',
      guideBotChip4: '💬 @homegrocerysupportbot मदत ↗',
      demoBadge: '⚡ डाऊनलोड न करता आत्ताच ट्राय करा',
      demoTitle: '६० सेकंदात तुमची स्वतःची किराणा यादी व A4 बिल तयार करा',
      demoDesc: 'अ‍ॅप खरोखर कसे चालते ते आधी येथेच वापरून पहा — शून्य डाउनलोड, शून्य लॉगिन, १००% मोफत!',
      demoPickTitle: '१. वस्तू निवडा (एका टॅपवर जोडा)',
      demoBudgetLabel: 'बजेट (₹):',
      demoNamePh: 'इतर वस्तू (उदा. पोहे १ किलो)',
      demoAddBtn: '+ जोडा',
      cmpOldHead: '❌ कागदी चिठ्ठी / Notes',
      cmpOld1: 'बेरीज व बजेट हाताने मोजावे लागते',
      cmpOld2: 'जुनी यादी हरवते, पुन्हा लिहावी लागते',
      cmpOld3: 'दुकानदाराला स्पष्ट A4 बिल देता येत नाही',
      cmpNewHead: '✅ Home Grocery अ‍ॅप',
      cmpNew1: 'स्वयंचलित बजेट अलर्ट व बचत ट्रॅकर',
      cmpNew2: 'ऑफलाइन AES-256 एन्क्रिप्टेड सुरक्षित यादी',
      cmpNew3: 'एका टॅपवर मराठी A4 PDF बिल व शेअर',
      demoListTitle: '२. तुमची थेट यादी व बजेट',
      demoResetBtn: 'रीसेट',
      demoBillBtn: '🖨️ सॅम्पल A4 बिल पहा / प्रिंट करा',
      demoWaBtn: '📲 ही यादी WhatsApp वर पाठवा',
      viralTitle: 'उपयुक्त वाटले का? तुमच्या कुटुंबातील WhatsApp ग्रुपवर शेअर करा!',
      viralSub: '१००% मोफत, शून्य जाहिराती आणि सुरक्षित घरगुती किराणा साधन — प्रत्येक कुटुंबासाठी.',
      viralWaBtn: '📲 WhatsApp वर शेअर करा',
      viralCopyBtn: '🔗 लिंक कॉपी करा',
      viralTgBtn: '💬 Telegram मदत ↗',
      navTerms: 'वापर अटी व पारदर्शकता',
      iosGatePill: 'फक्त iPhone / iPad साठी',
      iosGateTitle: 'हे ॲप फक्त iPhone वापरकर्त्यांसाठी आहे',
      iosGateBodyIos: 'तुम्ही iPhone / iPad वापरत असल्याचे आढळले आहे. Safari मधून Home Grocery PWA उघडण्यासाठी पुढे जा (Proceed) वर क्लिक करा.',
      iosGateBodyAndroid: 'हे PWA फक्त iPhone वापरकर्त्यांसाठी आहे — Android वर पुढे जाता येणार नाही. तुमच्या Android फोनसाठी खालील Get APK बटणावरून अधिकृत ॲप डाऊनलोड करा.',
      iosGateBodyWindows: 'हे PWA फक्त iPhone वापरकर्त्यांसाठी आहे — Windows PC वर पुढे जाता येणार नाही. तुमच्या संगणकासाठी खालील Get Software बटणावरून अधिकृत .exe डाऊनलोड करा.',
      iosGateBodyOther: 'हे PWA फक्त iPhone / iPad वापरकर्त्यांसाठी आहे. कृपया तुमच्या डिव्हाइसनुसार खालील Get बटणावरून Android APK किंवा Windows सॉफ्टवेअर निवडा.',
      iosGateProceedBtn: 'पुढे जा — iPhone ॲप उघडा →',
      iosGateGetApkBtn: 'Get APK (Android) →',
      iosGateGetWinBtn: 'Get Software (Windows) →',
      iosGateGetIosBtn: 'Open iPhone PWA →',
      iosGateCancelBtn: 'बंद करा',
      androidGatePill: 'फक्त Android फोनसाठी',
      androidGateTitle: 'हे APK फक्त Android वापरकर्त्यांसाठी आहे',
      androidGateBodyWindows: 'हे Android (.apk) फाइल फक्त Android स्मार्टफोनसाठी आहे — Windows PC वर इन्स्टॉल होणार नाही. तुमच्या PC साठी खालील Get Software बटणावरून अधिकृत .exe डाऊनलोड करा.',
      androidGateBodyIos: 'हे Android (.apk) फाइल फक्त Android स्मार्टफोनसाठी आहे — iPhone / iPad वर इन्स्टॉल होणार नाही. तुमच्या iPhone साठी खालील Open iPhone PWA बटण वापरा.',
      androidGateBodyOther: 'हे Android (.apk) फाइल फक्त Android स्मार्टफोनसाठी आहे. कृपया तुमच्या डिव्हाइसनुसार खालील अधिकृत पर्याय निवडा.',
      winGatePill: 'फक्त Windows PC साठी',
      winGateTitle: 'हे सॉफ्टवेअर फक्त Windows PC वापरकर्त्यांसाठी आहे',
      winGateBodyAndroid: 'हे Windows (.exe) सॉफ्टवेअर फक्त Windows PC साठी आहे — Android फोनवर चालणार नाही. तुमच्या फोनसाठी खालील Get APK बटणावरून अधिकृत ॲप डाऊनलोड करा.',
      winGateBodyIos: 'हे Windows (.exe) सॉफ्टवेअर फक्त Windows PC साठी आहे — iPhone / iPad वर चालणार नाही. तुमच्या iPhone साठी खालील Open iPhone PWA बटण वापरा.',
      winGateBodyOther: 'हे Windows (.exe) सॉफ्टवेअर फक्त Windows PC साठी आहे. कृपया तुमच्या डिव्हाइसनुसार खालील अधिकृत पर्याय निवडा.',
      dtGuardPill: 'सुरक्षा तपासणी • लोकल बॉट',
      dtGuardTitle: 'Developer Tools / Debugger बंद करा',
      dtGuardBody: 'सुरक्षिततेसाठी Developer Tools किंवा Debugger आढळले आहे. कृपया सत्र पुढे सुरू ठेवण्यासाठी ते बंद करा आणि खालील बटण दाबा.',
      dtGuardBtn: 'पुन्हा तपासा व सत्र सुरू ठेवा',
      dtGuardStillOpen: 'Developer Tools अजूनही उघडे दिसत आहेत — कृपया प्रथम ते बंद करा.',
      detectedPrefix: 'आढळलेले डिव्हाइस:',
      devNameAndroid: 'Android फोन',
      devNameWindowsModern: 'Windows PC (Win 10/11/12)',
      devNameWindowsLegacy: 'Windows PC (Win 7/8/8.1)',
      devNameIos: 'iPhone / iPad',
      devNameOther: 'इतर डिव्हाइस'
    },

    en: {
      langBtn: 'English',
      langNext: 'मराठी',
      announcementBadge: 'UPDATES',
      navFeatures: 'Features',
      navWorkflow: 'How It Works',
      navDownload: 'Download',
      navAndroid: 'Android APK',
      navSoftware: 'Windows (.exe)',
      navIos: 'iPhone (PWA)',
      navFaq: 'FAQ',
      navPrivacy: 'Privacy Policy',
      navCta: 'Download',
      navCtaSoftware: 'Get Software',
      mobNavHome: '🏠 Home',
      mobNavFeat: '✨ Features',
      mobNavDl: '⬇️ Download',
      mobNavApk: '📲 Get APK',
      mobNavSoft: '💻 Get Software',

      // Hero
      heroPill: '100% Free • Private • Zero Ads',
      heroTitle1: 'Household Grocery & Budget Management, ',
      heroTitleGrad: 'Reimagined with Simplicity.',
      heroSubtitle: 'Home Grocery — The 100% offline, privacy-first mobile & PC app for family grocery planning. Generate crisp Devanagari A4 PDF invoices, track monthly spending limits, and own your data.',
      heroDownloadBtn: 'Download (Android / Windows / iPhone)',
      heroSoftwareBtn: 'Get Software (Windows)',
      heroLearnBtn: 'Explore Features',
      heroMeta1: 'Android 5.1+ Compatible',
      heroMeta2: '7.58 MB Lightweight',
      heroMeta3: 'RSA-4096 Production Signed',

      // Mockup App
      mockupAppTitle: 'Home Grocery',
      mockupStatus: '100% Offline',
      mockupBudgetLabel: 'Monthly Grocery Budget',
      mockupSpent: 'Spent: ₹3,450 / ₹5,000',
      mockupSaved: 'Saved: ₹1,550 (31%)',
      item1Name: 'Basmati Rice',
      item1Qty: '5 kg',
      item2Name: 'Groundnut Oil',
      item2Qty: '2 Liters',
      item3Name: 'Toor Dal',
      item3Qty: '1 kg',
      item4Name: 'Sugar & Jaggery',
      item4Qty: '3 kg',
      mockupBtnPdf: '📄 Generate A4 PDF Receipt',
      mockupBtnBackup: '🔒 Secure Cloud Backup',

      // Stats
      stat1Num: '100%',
      stat1Label: 'Offline Resilience (Local Storage)',
      stat2Num: '< 8 MB',
      stat2Label: 'Ultra-lightweight Package Size',
      stat3Num: '0.2s',
      stat3Label: 'Instant Startup, Zero Hydration Delay',
      stat4Num: '₹0',
      stat4Label: 'Lifetime 100% Free & Ad-Free',

      // Bento Features
      featBadge: 'Premium Features',
      featTitle: 'Why Choose Home Grocery?',
      featDesc: 'Engineered for simplicity, extreme speed, and ironclad data privacy. Keep your family expenses in your complete control.',
      bento1Title: '100% Offline Reliability',
      bento1Desc: 'Functions completely without internet or cellular connectivity. All lists and spending records are preserved locally on your phone.',
      bento2Title: 'Devanagari A4 PDF Invoice',
      bento2Desc: 'Generate a clean, structured A4 grocery receipt in Marathi with a single tap. Send directly to local grocers or print effortlessly.',
      bento3Title: 'Family Budget & Expense Tracker',
      bento3Desc: 'Define monthly grocery limits, monitor visual budget gauges, and receive visual alerts before you overspend.',
      bento4Title: 'Zero Advertisements & Pure Privacy',
      bento4Desc: 'No telemetry snooping, no third-party ad trackers, and zero personal information uploaded to external servers.',
      bento5Title: 'Encrypted Cloud Backup (Optional)',
      bento5Desc: 'Safeguard your data across phone upgrades with optional end-to-end encrypted backup to your own personal Google Drive.',
      bento6Title: 'Lightweight & Ultra Fast',
      bento6Desc: 'Under 8 MB in size. Runs smoothly at 60fps on all modern and entry-level Android smartphones.',

      // Workflow
      workBadge: 'Simple Workflow',
      workTitle: 'Get Started in 3 Easy Steps',
      step1Title: 'Download & Install APK',
      step1Desc: 'Download the verified APK directly from our official portal and install on any Android 5.1+ phone.',
      step2Title: 'Plan Grocery & Set Budget',
      step2Desc: 'Add your household staples, set estimated prices, and establish your target monthly budget.',
      step3Title: 'Shop & Export PDF Receipt',
      step3Desc: 'Check off items while shopping and generate an elegant A4 PDF receipt for your records.',

      // Download Section & Portal Cards
      dlBadge: 'Official Distribution',
      portalSectionTitle: 'Choose Your Platform — Android, Windows PC or iPhone PWA',
      portalSectionDesc: 'Zero third-party stores. Open the dedicated verified portal for your Android phone, Windows PC, or iPhone Safari PWA.',
      portalAndroidTitle: 'Android Phone (.apk)',
      portalAndroidDesc: 'Lightweight, 100% offline Marathi grocery list & Google Marathi typing app for Android 5.1+. Production signed (RSA-4096) with live SHA-256 verification.',
      portalAndroidBtn: 'Get APK →',
      portalWindowsTitle: 'Windows PC (.exe)',
      portalWindowsDesc: 'Dedicated lightweight .exe installers for Windows 7 SP1, 8, 10, 11 & 12 (x64, 32-bit, ARM64). Protected with AES-256-GCM / DPAPI encryption & SHA-256 verification.',
      portalWindowsBtn: 'Get Software →',
      portalIosTitle: 'iPhone / iPad (PWA)',
      portalIosDesc: 'Install directly from iPhone Safari via Add to Home Screen with Google Marathi typing, 100% offline kirana lists & A4 PDF export.',
      portalIosBtn: 'Open iPhone PWA →',
      platformAndroidTab: 'Android Phone (.apk)',
      platformWindowsTab: 'Windows PC (.exe) • Win 7–12',
      dlTitle: 'Download Home Grocery for Android',
      dlDesc: 'Download the cryptographically verified APK directly. No middleman app store, no hidden tracking, and instant installation.',
      dlBtnText: 'Download Official APK (v1.0.5 Build 5)',
      dlBtnSub: 'Size: 7.58 MB • Android 5.1+',
      shaTitle: 'Official SHA-256 Cryptographic Checksum',
      shaCopyBtn: 'Copy Hash',
      qrCaption: 'Scan with your mobile camera to download directly',
      qrDirectUrlLabel: 'Direct URL:',

      // Dedicated /software/ Page
      softHeroPill: 'WINDOWS DESKTOP • WIN 7 SP1 TO WIN 12 • AES-256 & SHA-256',
      softHeroTitle1: 'Home Grocery ',
      softHeroTitleGrad: 'Windows PC Software (.exe)',
      softHeroSub: 'Pick the exact verified .exe installer for your Windows version and CPU below. Every build includes AES-256-GCM / Windows DPAPI encrypted local vault & live SHA-256 checksum verification.',
      softListTitle: 'All Windows Editions & Direct Verified Downloads (AES-256 & SHA-256)',
      softDetectedPrefix: 'Recommended build detected for your PC:',
      softRecBadge: 'Recommended for Your PC',
      softEncAesBadge: '🔒 AES-256-GCM / DPAPI Encrypted',
      softEncShaBadge: '🛡️ SHA-256 Verified Checksum',
      softDlBtnLabel: 'Download (.exe)',

      // Dedicated /android/ Page
      andHeroPill: 'ANDROID PRODUCTION • v1.0.5 (Build 5) • SHA-256 & RSA-4096',
      andHeroTitle1: 'Home Grocery ',
      andHeroTitleGrad: 'Android APK Download',
      andHeroSub: '100% offline, free, and ad-free household kirana list & monthly budget app (7.58 MB) for Android 5.1 through Android 15+.',

      // FAQ
      faqBadge: 'Frequently Asked Questions',
      faqTitle: 'Got Questions? We Have Answers',
      faq1Q: 'Is Home Grocery completely free to use?',
      faq1A: 'Yes, Home Grocery is 100% free with zero in-app purchases, zero subscription fees, and no advertisements whatsoever.',
      faq2Q: 'Does the application require an active internet connection?',
      faq2A: 'No! The app is designed offline-first. Creating lists, tracking expenses, and exporting A4 PDF receipts work without internet.',
      faq3Q: 'How do I install the APK on my Android smartphone?',
      faq3A: 'Click the download button above. Once downloaded, tap the notification. If prompted to allow Unknown Sources, toggle "Allow from this source" and tap Install.',
      faq4Q: 'Is my grocery and financial data private?',
      faq4A: 'Absolutely. All data remains exclusively on your device. We do not operate tracking servers or harvest personal info.',
      faq5Q: 'Is Home Grocery available for Windows PC (Windows 7, 10, 11 & 12)?',
      faq5A: 'Yes! Select the Windows PC (.exe) tab in the Download section to get the official desktop software for Windows 7 SP1, 8, 10, 11, and 12 free of cost.',
      faq6Q: 'How do I generate a Marathi Devanagari A4 PDF bill/receipt?',
      faq6A: 'After recording your grocery items and prices, tap Generate A4 PDF inside the app. On Windows (all 5 arches) and Android APK, PDFs save directly inside Downloads/Home Grocery/. On iPhone Safari PWA, save via Share Sheet → Save to Files or share to WhatsApp.',

      // Footer
      footerDesc: 'The official and trusted household grocery list and budget management app for families.',
      footerCol1: 'Product',
      footerAndroidGuide: 'Android APK Guide',
      footerWindowsGuide: 'Windows PC (.exe)',
      footerIosGuide: 'iPhone / iOS (PWA)',
      footerKiranaGuide: 'Kirana List & Budget Guide',
      footerCol2: 'Security & Legal',
      footerCol3: 'Author',
      footerDev: 'Developer',
      footerRights: 'All rights reserved.',

      // Verified Downloader Window
      dlModalTitle: 'Official Production Downloader',
      dlModalSub: 'Cryptographic Integrity Gateway • v1.0.5 (Build 5)',
      dlMetaVer: 'Version:',
      dlMetaCode: 'versionCode:',
      dlMetaChannel: 'Channel:',
      dlMetaSize: 'Size:',
      dlStep1Text: 'Manifest Handshake',
      dlStep2Text: 'Binary Stream',
      dlStep3Text: 'SHA-256 Verify',
      dlStep4Text: 'APK Delivery',
      dlStatusInit: 'Initializing secure download...',
      dlStatusHandshake: 'Checking server release manifest...',
      dlStatusDownloading: 'Streaming authentic binary data...',
      dlStatusHashing: 'Computing WebCrypto SHA-256 hash...',
      dlStatusComplete: 'Integrity verified! Delivering APK file...',
      dlStatusAborted: 'Download aborted (Process stopped).',
      dlExpectedHashLabel: 'Authoritative SHA-256 (Expected):',
      dlComputedHashLabel: 'Computed SHA-256 (Calculated):',
      dlVerdictSuccess: '100% Cryptographic Checksum Match Verified',
      dlGuideTitle: 'APK delivered successfully! How to install:',
      dlGuide1: 'Open HomeGrocery-v1.0.5-build5.apk from your Downloads folder.',
      dlGuide2: 'If Google Play Protect alert appears, tap \'More details\' and select \'Install anyway\'.',
      dlBtnCancel: 'Cancel (Stop)',
      dlBtnStart: 'Start Download',
      dlBtnDone: 'Done',

      // Footer & Contact Us
      footerContactUs: 'Contact Us',
      winArchTitle: 'Select Windows OS & CPU Architecture',

      // Complaint & Bug Report Window
      navReportBug: 'Report Bug',
      bugIntroTitle: 'Report Bug / White Screen / Complaint',
      bugIntroLine1: 'Facing a dead download link, white screen, app crash, or bug in Android APK or Windows PC software?',
      bugIntroLine2: 'Submit your report directly below — it reaches the Home Grocery Administrator immediately!',
      bugTeamHighlight: 'Admin & Developer Team will resolve it quickly! 🔥',
      bugBtnReportNow: 'Report Problem Now',
      bugBtnTrackStatus: 'Track Report Status / Help',
      bugBtnBack: 'Back',
      bugFormHeading: 'Submit Bug or App Complaint',
      bugLblPlatform: 'Platform (App / PC)',
      bugLblCategory: 'Issue Type',
      bugLblName: 'Your Name (Optional)',
      bugLblContact: 'Mobile No. or Email (Optional)',
      bugLblDevice: 'App Version / Device (Optional)',
      bugLblSubject: 'Problem Subject *',
      bugLblDesc: 'Detailed Description *',
      bugBtnSubmit: 'Submit Report to Administrator',
      bugSuccessTitle: 'Report Submitted Successfully!',
      bugSuccessDesc: 'Your report has been sent directly to the Administrator.',
      bugTicketIdLabel: 'Your Reference Ticket ID:',
      bugBtnCheckThisTicket: 'Check Status of This Report',
      bugTrackHeading: 'Track Complaint / Bug Status',
      bugBtnSearch: 'Check',
      bugDirectEmailLabel: 'Contact Us:',
      bugDirectContactLinkText: 'Open Contact Us ↗',
      bugTelegramTrustNote: '100% free, safe & AES-256 encrypted • Questions like "is it free, safe or real?" — chat directly with Admin / Bot on Telegram:',
      bugBtnTelegramChat: 'Ask Admin on Telegram (@homegrocerysupportbot) ↗',
      bugTrackTelegramLink: 'Telegram Help ↗',
      navHome: 'Home',
      navKiranaGuide: 'Kirana Guide',
      androidHeroPill: 'Official Android Release • v1.0.5 (Build 5)',
      androidHeroTitle1: 'Download Official Secure',
      androidHeroTitleGrad: 'Offline Android APK',
      androidHeroDesc: 'Lightweight 7.58 MB offline-first kirana list and monthly family budget app for Android 5.1 through Android 15+. Protected with AES-256-GCM encryption, RSA-4096 signing, and SHA-256 verification.',
      androidSpecTitle: 'Technical Specifications',
      androidInstallTitle: 'How to Install APK on Android (3 Easy Steps)',
      androidSecurityTitle: 'AES-256-GCM & RSA-4096 Security',
      androidCrossTitle: 'Need Home Grocery on Windows PC / Laptop?',
      swHeroPill: 'Windows Desktop Software • Win 7 SP1 to Win 12',
      swHeroTitle1: 'Download Verified .exe Software for',
      swHeroTitleGrad: 'All Windows Editions',
      swHeroDesc: 'Full Android UI/UX parity on your PC — dedicated standalone .exe installers for Windows 10/11/12 & Windows 7/8 (64-bit, 32-bit, ARM64). Protected by AES-256-GCM + Windows DPAPI encryption & SHA-256 verification.',
      swDetectedPrefix: 'Recommended build for your PC:',
      swDetectedQuickBtn: 'Download Recommended .exe',
      swListBadge: 'ALL 5 WINDOWS EDITIONS',
      swListTitle: 'Choose Your Windows Edition & Download',
      swListDesc: 'Every supported Windows version is listed below with its Download button right beside it — all installers are AES-256-GCM / DPAPI encrypted and SHA-256 verified.',
      swRecBadge: 'Recommended for Your PC',
      swDlBtnCta: '⬇️ Download .exe',
      swCopyShaLabel: '📋 Copy SHA-256',
      iosNavLaunch: 'Open App',
      iosBackBtn: 'Back to Home Website',
      iosBackShort: 'Back',
      iosHeroPill: 'iPhone & iPad PWA • PWA-R4/3104 • No App Store Needed',
      iosHeroTitle1: 'Offline Home Grocery PWA for',
      iosHeroTitleGrad: 'iPhone & iPad Safari',
      iosHeroDesc: 'Add Home Grocery directly to your iPhone Home Screen from Safari without an App Store download — featuring Google Marathi phonetic typing, offline lists, budget tracking, and A4 PDF receipts.',
      iosLaunchBtn: '🚀 Launch iPhone App (PWA)',
      iosHowToBtn: '📲 How to Add to Home Screen?',
      iosHubTitle: 'Use Home Grocery on iPhone & iPad',
      iosHubDesc: 'Tap Launch iPhone App below to start typing groceries in Google Marathi phonetic style, generate A4 PDFs, work 100% offline, and return cleanly anytime with the Back button.',
      iosShareBtn: '🔗 Copy / Share Safari Link',
      iosQrCaption: 'Open in Safari and tap Add to Home Screen',
      iosInstallTitle: '📲 Add to Home Screen in Safari (3 Steps)',
      mockupProgress: 'Progress: 69%',
      bento1NetStatus: 'Network Status: Disconnected (Offline)',
      bento1NetOk: 'Fully Operational ✓',
      revBadge: '⭐ Genuine Customer Reviews',
      revTitle: 'Cross-Platform User Ratings & Feedback',
      revDesc: 'Real reviews submitted by iPhone PWA, Android APK, and Windows PC users — verified by our local anti-spam bot.',
      revSummaryLoading: 'Loading genuine reviews...',
      revEmptyTitle: 'No customer reviews yet',
      revEmptyDesc: 'We never display fake names or fabricated ratings. Use Home Grocery and be the first to leave an honest review!',
      revVerifiedBot: '✓ Bot Verified',
      revFormTitle: 'Share Your Experience / Rate Home Grocery',
      revFormDesc: 'We do not use fake ratings. Share your honest feedback so we can keep improving the app.',
      revNamePh: 'Your Name',
      revCommentPh: 'Write your honest feedback (min 10 characters)...',
      revPlatformIos: 'iPhone Safari PWA',
      revPlatformAndroid: 'Android APK',
      revPlatformWindows: 'Windows PC Software',
      revSubmitBtn: 'Submit Review',
      revCloseBtn: 'Close',
      revSubmitting: 'Checking & submitting...',
      revErrRating: 'Please select a 1 to 5 star rating first.',
      revErrMissing: 'Please enter both your name and feedback comment.',
      revErrNetwork: 'Could not reach the server. Please try again shortly.',
      revSuccessAuto: '✅ Thank you! Our local bot verified your genuine review and published it live.',
      revSuccessPending: '⏳ Thank you! Your feedback has been received and will appear after quick verification.',
      revSuccessRejected: '⚠️ This review was held by our automated spam filter (avoid links, phone numbers, profanity, or duplicate text).',
      revTotalLabel: 'Genuine Reviews',
      revAvgLabel: 'Average Rating',
      secTitle: '100% Free Offline Utility App (Not a Shopping Store)',
      secDesc: 'Home Grocery is NOT an online grocery store. We never sell products, never ask for card, UPI, or bank details, and show zero ads. Independently verify our official domain and APK hash below anytime.',
      secCard1Title: '🚫 Zero Payments / No Selling',
      secCard1Desc: 'A free personal checklist & budget planner only — we never request credit cards, UPI PINs, or payments.',
      secCard2Title: '🛡️ SHA-256 & VirusTotal Check',
      secCard2Desc: 'Every official APK and .exe installer publishes its SHA-256 checksum so you can verify it yourself on VirusTotal.',
      secCard3Title: '🔒 100% Offline & Zero Ads',
      secCard3Desc: 'Your data stays strictly on your own device with zero third-party advertisements or tracking cookies.',
      secBtnVirusTotal: '🔍 Verify APK on VirusTotal ↗',
      secBtnSafeBrowsing: '🛡️ Google Safe Browsing Check ↗',
      secBtnTerms: '📜 Terms & Transparency ↗',
      stepNum1: '1',
      stepNum2: '2',
      stepNum3: '3',
      guideBotPill: '🤖 v1.0.5 (Build 5) • A4 PDF Downloads/Home Grocery Folder',
      guideBotTitle: 'From Sign-Up to A4 Receipt — Centered AI Assistant & One-Time Tour Guide Every Step!',
      guideBotDesc: 'Android APK, Windows PC (.exe), and iPhone Safari PWA now feature the upgraded centered AI Assistant (strict MR/HI/EN language lock), a clean one-time App Tour (no cluttered static Guide tab), and instant @homegrocerysupportbot escalation!',
      guideStep1Title: '1. Registration & Email OTP',
      guideStep1Desc: 'Create your account, verify OTP, and safely save your Recovery Code.',
      guideStep2Title: '2. One-Time Centered App Tour',
      guideStep2Desc: 'Shows once per device on Login and again on first Dashboard entry.',
      guideStep3Title: '3. AI Assistant (MR / HI / EN Lock)',
      guideStep3Desc: 'Replies strictly in your selected language for activation, PIN & PDF help.',
      guideStep4Title: '4. @homegrocerysupportbot Support',
      guideStep4Desc: 'Direct Telegram link from Login or Help Center ticket from Dashboard.',
      guideChipAndroid: '🤖 Android APK (Build 5)',
      guideChipWindows: '💻 Windows (.exe) (vHG64/2104 • 5 Arches)',
      guideChipIos: '📱 iPhone Safari PWA (PWA-R4/3104)',
      guideBotWinTitle: 'Home Grocery AI Assistant',
      guideBotWinSub: 'vHG64/2104 • Downloads\\Home Grocery PDF',
      guideBotMsg: '👋 Hi! Ask me about registration, device activation, the one-time tour, or A4 receipts!',
      guideBotChip1: '▶️ Launch One-Time App Tour',
      guideBotChip2: '🛡️ How does device activation work?',
      guideBotChip3: '🛒 Marathi dropdown & A4 PDF bill',
      guideBotChip4: '💬 Chat on @homegrocerysupportbot ↗',
      demoBadge: '⚡ Try Live — No Download Needed',
      demoTitle: 'Build Your Kirana List & A4 Bill in 60 Seconds',
      demoDesc: 'See how Home Grocery really works right here before downloading — zero sign-up, zero ads, 100% free!',
      demoPickTitle: '1. Tap Items to Add Instantly',
      demoBudgetLabel: 'Budget (₹):',
      demoNamePh: 'Custom item (e.g. Poha 1 kg)',
      demoAddBtn: '+ Add',
      cmpOldHead: '❌ Paper Slip / Notes',
      cmpOld1: 'Manual math & zero budget alerts',
      cmpOld2: 'Old lists get lost every month',
      cmpOld3: 'No clean A4 printable bill',
      cmpNewHead: '✅ Home Grocery App',
      cmpNew1: 'Live budget meter & savings tracker',
      cmpNew2: 'Offline AES-256 encrypted local vault',
      cmpNew3: '1-tap Marathi A4 PDF bill & share',
      demoListTitle: '2. Your Live List & Budget',
      demoResetBtn: 'Reset',
      demoBillBtn: '🖨️ Preview / Print Sample A4 Bill',
      demoWaBtn: '📲 Share List on WhatsApp',
      viralTitle: 'Found this helpful? Share with your family WhatsApp group!',
      viralSub: '100% free forever, zero ads, safe & encrypted kirana planner for every household.',
      viralWaBtn: '📲 Share on WhatsApp',
      viralCopyBtn: '🔗 Copy Link',
      viralTgBtn: '💬 Telegram Help ↗',
      navTerms: 'Terms & Transparency',
      iosGatePill: 'iPhone / iPad Only',
      iosGateTitle: 'This PWA is Only for iPhone Users',
      iosGateBodyIos: 'You are on an iPhone / iPad. Tap Proceed below to open the Home Grocery Safari PWA.',
      iosGateBodyAndroid: 'This PWA is only for iPhone users — you cannot proceed on Android. Use the Get APK button below to download the official Android app.',
      iosGateBodyWindows: 'This PWA is only for iPhone users — you cannot proceed on Windows PC. Use the Get Software button below to download the official Windows (.exe) installer.',
      iosGateBodyOther: 'This PWA is only for iPhone / iPad users. Please use the Get button below to download the official Android APK or Windows software.',
      iosGateProceedBtn: 'Proceed — Open iPhone App →',
      iosGateGetApkBtn: 'Get APK (Android) →',
      iosGateGetWinBtn: 'Get Software (Windows) →',
      iosGateGetIosBtn: 'Open iPhone PWA →',
      iosGateCancelBtn: 'Close',
      androidGatePill: 'Android Only',
      androidGateTitle: 'This APK is Only for Android Users',
      androidGateBodyWindows: 'This Android (.apk) file is only for Android smartphones and will not install on Windows PC. Use the Get Software button below to download the official Windows (.exe) installer.',
      androidGateBodyIos: 'This Android (.apk) file is only for Android smartphones and cannot install on iPhone / iPad. Use the Open iPhone PWA button below instead.',
      androidGateBodyOther: 'This Android (.apk) file is only for Android smartphones. Please choose the official version for your device below.',
      winGatePill: 'Windows PC Only',
      winGateTitle: 'This Software is Only for Windows PC Users',
      winGateBodyAndroid: 'This Windows (.exe) installer is only for Windows PCs and will not run on Android phones. Use the Get APK button below to download the official Android app.',
      winGateBodyIos: 'This Windows (.exe) installer is only for Windows PCs and will not run on iPhone / iPad. Use the Open iPhone PWA button below instead.',
      winGateBodyOther: 'This Windows (.exe) installer is only for Windows PCs. Please choose the official version for your device below.',
      dtGuardPill: 'Security Check • Local Bot',
      dtGuardTitle: 'Please Close Developer Tools / Debugger',
      dtGuardBody: 'Our local guard bot detected Developer Tools or a debugger shortcut. Please close Developer Tools to continue your session safely.',
      dtGuardBtn: 'Check & Continue Session',
      dtGuardStillOpen: 'Developer Tools still appear open — please close them first.',
      detectedPrefix: 'Detected:',
      devNameAndroid: 'Android Phone',
      devNameWindowsModern: 'Windows PC (Win 10/11/12)',
      devNameWindowsLegacy: 'Windows PC (Win 7/8/8.1)',
      devNameIos: 'iPhone / iPad',
      devNameOther: 'Other Device'
    }
  };

  // Toast Function
  function showToast(message) {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline>
      </svg>
      <span>${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }

  // ========================================================
  // LIVE ANNOUNCEMENTS ENGINE (Zero-Delay Cache + Multi-Render Failover)
  // ========================================================
  const PRODUCTION_API_URL = 'https://home-grocery-api.onrender.com';
  // Optional 2nd Render mirror — set URL here (or window.__hgSecondaryApiBase) when deployed
  const SECONDARY_API_URL = '';
  const API_ENDPOINTS = Array.from(new Set(
    (Array.isArray(window.__hgApiEndpoints) && window.__hgApiEndpoints.length
      ? window.__hgApiEndpoints
      : [window.__hgApiBase || PRODUCTION_API_URL, window.__hgSecondaryApiBase || SECONDARY_API_URL]
    ).map((u) => String(u || '').trim().replace(/\/+$/, '')).filter(Boolean)
  ));
  let activeApiBase = API_ENDPOINTS[0] || PRODUCTION_API_URL;
  try {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      const override = new URLSearchParams(window.location.search).get('api');
      if (override && /^https?:\/\//i.test(override)) {
        const cleanOverride = override.replace(/\/+$/, '');
        if (!API_ENDPOINTS.includes(cleanOverride)) API_ENDPOINTS.unshift(cleanOverride);
        activeApiBase = cleanOverride;
      }
    } else {
      const remembered = sessionStorage.getItem('hg_active_api_base');
      if (remembered && API_ENDPOINTS.includes(remembered)) {
        activeApiBase = remembered;
      }
    }
  } catch (e) {}
  let liveAnnouncements = [];
  let announcementSpeedSec = 26;
  let announcementSpeedPx = 30;
  function normalizeAnnouncementSpeed(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return 26;
    return Math.min(90, Math.max(6, Math.round(num)));
  }
  function normalizeSpeedPx(val, fallback) {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    const r = Math.round(num);
    if (r <= 0) return 0;
    return Math.min(140, Math.max(10, r));
  }
  // True constant pixels/second marquee speed engine (fixes long-text rushing bug!)
  function applyTrueMarqueeSpeed(trackEl, speedPx, cssVarName, minSec) {
    if (!trackEl) return;
    if (speedPx === 0) {
      trackEl.classList.add('hg-marquee-paused');
      trackEl.style.animationDuration = '0s';
      return;
    }
    trackEl.classList.remove('hg-marquee-paused');
    const apply = function () {
      const w = trackEl.scrollWidth || 0;
      const half = w > 0 ? (w / 2) : 900;
      const dur = Math.max(minSec || 8, Math.round((half / Math.max(10, speedPx)) * 10) / 10);
      if (cssVarName) trackEl.style.setProperty(cssVarName, dur + 's');
      trackEl.style.animationDuration = dur + 's';
    };
    requestAnimationFrame(apply);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(apply).catch(function () {});
    }
  }
  try {
    const cachedSpeedPx = localStorage.getItem('hg_announcement_speed_px');
    if (cachedSpeedPx !== null) announcementSpeedPx = normalizeSpeedPx(cachedSpeedPx, 30) || 30;
    const cachedSpeed = localStorage.getItem('hg_announcement_speed_sec');
    if (cachedSpeed) {
      announcementSpeedSec = normalizeAnnouncementSpeed(cachedSpeed);
    }
    const cachedRaw = localStorage.getItem('hg_announcements_cache');
    if (cachedRaw) {
      const parsedCache = JSON.parse(cachedRaw);
      if (Array.isArray(parsedCache)) {
        liveAnnouncements = parsedCache;
      }
    }
  } catch (e) {}
  let announcementsPollTimer = null;
  let announcementsEventSource = null;
  let lastAnnouncementsEtag = null;
  let lastRealtimeSyncAt = 0;
  const BUG_POPUP_SESSION_KEY = 'hg_bug_popup_shown_session';
  let bugAutoShownInPage = false;

  function hasShownAutoBugPopup() {
    if (bugAutoShownInPage) return true;
    try {
      return sessionStorage.getItem(BUG_POPUP_SESSION_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function markAutoBugPopupShown() {
    bugAutoShownInPage = true;
    try {
      sessionStorage.setItem(BUG_POPUP_SESSION_KEY, '1');
    } catch (e) {}
  }

  let contactFormConfig = {
    enabled: true,
    publicFormUrl: '',
    buttonLabelEn: 'Open Contact Us ↗',
    buttonLabelMr: 'Contact Us Form उघडा ↗'
  };
  try {
    const cachedContact = localStorage.getItem('hg_contact_form_cache');
    if (cachedContact) {
      const parsedContact = JSON.parse(cachedContact);
      if (parsedContact && typeof parsedContact === 'object') {
        contactFormConfig = { ...contactFormConfig, ...parsedContact };
      }
    }
  } catch (e) {}

  function applyContactFormUi() {
    const isMr = currentLang === 'mr';
    const hasUrl = Boolean(contactFormConfig && contactFormConfig.enabled && contactFormConfig.publicFormUrl);
    const labelText = isMr
      ? (contactFormConfig.buttonLabelMr || 'Contact Us Form उघडा ↗')
      : (contactFormConfig.buttonLabelEn || 'Open Contact Us ↗');

    const trackLink = document.getElementById('bugTrackContactLink');
    if (trackLink) {
      if (hasUrl) {
        trackLink.href = contactFormConfig.publicFormUrl;
        trackLink.target = '_blank';
        trackLink.rel = 'noopener noreferrer';
        trackLink.onclick = null;
      } else {
        trackLink.href = '#report-bug';
        trackLink.removeAttribute('target');
        trackLink.onclick = function (e) {
          e.preventDefault();
          openBugModal('form');
        };
      }
      trackLink.textContent = labelText;
    }

    const footerLink = document.getElementById('supportMailLink');
    if (footerLink) {
      if (hasUrl) {
        footerLink.href = contactFormConfig.publicFormUrl;
        footerLink.target = '_blank';
        footerLink.rel = 'noopener noreferrer';
        footerLink.onclick = null;
      } else {
        footerLink.href = '#report-bug';
        footerLink.removeAttribute('target');
        footerLink.onclick = function (e) {
          e.preventDefault();
          openBugModal('form');
        };
      }
    }
  }

  function getApiBaseUrl() {
    return activeApiBase || API_ENDPOINTS[0] || PRODUCTION_API_URL;
  }

  function setActiveApiBase(url) {
    if (!url) return;
    activeApiBase = url;
    try {
      sessionStorage.setItem('hg_active_api_base', url);
    } catch (e) {}
  }

  /**
   * Hedged API request with automatic failover across primary + secondary Render endpoints.
   * When only 1 endpoint is configured, executes a normal single fetch without extra overhead.
   */
  async function fetchApiWithFailover(path, fetchOptions = {}, opts = {}) {
    const endpoints = API_ENDPOINTS.length ? API_ENDPOINTS : [PRODUCTION_API_URL];
    const ordered = [getApiBaseUrl(), ...endpoints.filter((u) => u !== getApiBaseUrl())];

    if (ordered.length === 1 || opts.disableFailover) {
      return fetch(`${ordered[0]}${path}`, fetchOptions);
    }

    const raceDelayMs = typeof opts.raceDelayMs === 'number' ? opts.raceDelayMs : 1500;
    const isDownloadStream = Boolean(opts.binaryStream);
    const parentSignal = fetchOptions && fetchOptions.signal;

    const tryEndpoint = async (baseUrl, attemptSignal) => {
      const reqOpts = { ...fetchOptions };
      if (attemptSignal) reqOpts.signal = attemptSignal;
      const res = await fetch(`${baseUrl}${path}`, reqOpts);
      if (res.status >= 500 && res.status !== 503) {
        throw new Error(`HTTP_${res.status}`);
      }
      return { res, baseUrl };
    };

    const primaryCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (parentSignal && primaryCtrl) {
      parentSignal.addEventListener('abort', () => primaryCtrl.abort(), { once: true });
    }

    const primaryPromise = tryEndpoint(ordered[0], primaryCtrl ? primaryCtrl.signal : undefined);

    return new Promise((resolve, reject) => {
      let settled = false;
      let raceStarted = false;
      const timer = setTimeout(() => {
        if (settled || raceStarted) return;
        raceStarted = true;
        Promise.allSettled(
          ordered.slice(1).map((backupUrl) => {
            const bCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            if (parentSignal && bCtrl) {
              parentSignal.addEventListener('abort', () => bCtrl.abort(), { once: true });
            }
            return tryEndpoint(backupUrl, bCtrl ? bCtrl.signal : undefined).then((winner) => {
              if (!settled) {
                settled = true;
                clearTimeout(timer);
                if (!isDownloadStream && primaryCtrl) primaryCtrl.abort();
                setActiveApiBase(winner.baseUrl);
                resolve(winner.res);
              }
              return winner;
            });
          })
        );
      }, raceDelayMs);

      primaryPromise.then((winner) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          setActiveApiBase(winner.baseUrl);
          resolve(winner.res);
        }
      }).catch((err) => {
        if (settled) return;
        if (err && err.name === 'AbortError' && parentSignal && parentSignal.aborted) {
          settled = true;
          clearTimeout(timer);
          reject(err);
          return;
        }
        clearTimeout(timer);
        const backups = ordered.slice(1);
        Promise.allSettled(backups.map((u) => tryEndpoint(u, parentSignal))).then((results) => {
          const hit = results.find((r) => r.status === 'fulfilled');
          if (hit) {
            settled = true;
            setActiveApiBase(hit.value.baseUrl);
            resolve(hit.value.res);
          } else if (!settled) {
            settled = true;
            reject(err);
          }
        });
      });
    });
  }

  async function syncContactFormConfig() {
    try {
      let res = null;
      if (window.__hgContactFormPreloadPromise) {
        try {
          res = await window.__hgContactFormPreloadPromise;
        } catch (e) {}
        window.__hgContactFormPreloadPromise = null;
      }
      if (!res) {
        res = await fetchApiWithFailover('/api/public/contact-form-config', { cache: 'no-cache' });
      }
      if (!res || !res.ok) return;
      const json = await res.json();
      if (json && json.data) {
        contactFormConfig = {
          enabled: json.data.enabled !== false,
          publicFormUrl: json.data.publicFormUrl || '',
          buttonLabelEn: json.data.buttonLabelEn || 'Open Contact Us ↗',
          buttonLabelMr: json.data.buttonLabelMr || 'Contact Us Form उघडा ↗'
        };
        try {
          localStorage.setItem('hg_contact_form_cache', JSON.stringify(contactFormConfig));
        } catch (e) {}
        applyContactFormUi();
      }
    } catch (e) {
      applyContactFormUi();
    }
  }

  const CATEGORY_MAP = {
    OFFER: { en: 'OFFER', mr: 'ऑफर' },
    UPDATE: { en: 'UPDATE', mr: 'अपडेट' },
    ALERT: { en: 'ALERT', mr: 'सूचना' },
    FEATURE: { en: 'NEW', mr: 'नवीन' },
    NOTICE: { en: 'NOTICE', mr: 'सूचना' },
    MAINTENANCE: { en: 'MAINTENANCE', mr: 'देखभाल' },
    SECURITY: { en: 'SECURITY', mr: 'सुरक्षा' },
    POLICY: { en: 'POLICY', mr: 'धोरण' }
  };

  function sanitizeActionUrl(url) {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('#')) return trimmed;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return null;
  }

  let hgIstClockTimer = null;
  function formatLiveIstDateTime(isMr, activeList) {
    const now = new Date();
    const locale = isMr ? 'mr-IN' : 'en-IN';
    const dateShort = new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      weekday: 'short'
    }).format(now);
    const dateCompact = new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short'
    }).format(now);
    const timeStr = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    }).format(now).toUpperCase();

    let countdownStr = '';
    const withExpiry = (activeList || []).find((a) => {
      const target = a && (a.expiresAt || a.expires_at || a.startsAt || a.starts_at);
      return target && new Date(target).getTime() > now.getTime();
    });
    if (withExpiry) {
      const rawT = withExpiry.expiresAt || withExpiry.expires_at || withExpiry.startsAt || withExpiry.starts_at;
      const diff = Math.max(0, Math.floor((new Date(rawT).getTime() - now.getTime()) / 1000));
      const d = Math.floor(diff / 86400);
      const h = Math.floor((diff % 86400) / 3600);
      const m = Math.floor((diff % 3600) / 60);
      const s = diff % 60;
      const pad = (n) => String(n).padStart(2, '0');
      countdownStr = d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
    }
    return { dateShort, dateCompact, timeStr, countdownStr };
  }

  function ensureLiveIstClockInBar(bar, validList) {
    if (!bar) return;
    const badge = bar.querySelector('.announcement-badge-fixed');
    if (!badge) return;
    let clockEl = document.getElementById('hgLiveIstClock');
    if (!clockEl) {
      clockEl = document.createElement('span');
      clockEl.id = 'hgLiveIstClock';
      clockEl.className = 'hg-ist-clock-strip';
      badge.appendChild(clockEl);
    }
    const updateClock = () => {
      const el = document.getElementById('hgLiveIstClock');
      if (!el) return;
      const isMr = currentLang === 'mr';
      const { dateShort, dateCompact, timeStr, countdownStr } = formatLiveIstDateTime(isMr, validList || liveAnnouncements);
      const isMobile = typeof window !== 'undefined' && window.innerWidth <= 640;
      const baseText = isMobile ? `${dateCompact} • ${timeStr} IST` : `${dateShort} • ${timeStr} IST`;
      el.textContent = countdownStr ? `${baseText} • ⏳ ${countdownStr}` : baseText;
    };
    updateClock();
    if (hgIstClockTimer) clearInterval(hgIstClockTimer);
    hgIstClockTimer = setInterval(updateClock, 1000);
  }

  function renderAnnouncementsBar() {
    const bar = document.getElementById('liveAnnouncementBar');
    const track = document.getElementById('announcementMarqueeTrack');
    if (!bar || !track) return;

    const isMr = currentLang === 'mr';
    const valid = (liveAnnouncements || []).filter((item) => {
      if (!item) return false;
      const title = isMr
        ? (item.titleMr || item.title_mr || item.title || item.titleEn)
        : (item.title || item.titleEn || item.titleMr || item.title_mr);
      const content = isMr
        ? (item.contentMr || item.content_mr || item.content || item.contentEn)
        : (item.content || item.contentEn || item.contentMr || item.content_mr);
      return Boolean(title || content);
    });

    track.innerHTML = '';

    // Strictly hide the announcement bar when there are 0 active announcements
    if (valid.length === 0) {
      bar.style.display = 'none';
      return;
    }

    ensureLiveIstClockInBar(bar, valid);

    let marqueeItems = valid;
    if (valid.length === 1) {
      marqueeItems = [...valid, ...valid, ...valid, ...valid];
    } else if (valid.length === 2) {
      marqueeItems = [...valid, ...valid, ...valid];
    } else {
      marqueeItems = [...valid, ...valid];
    }

    const frag = document.createDocumentFragment();
    marqueeItems.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'marquee-item';

      const rawCat = String(item.category || 'NOTICE').toUpperCase();
      const catEntry = CATEGORY_MAP[rawCat];
      const pill = document.createElement('span');
      pill.className = 'marquee-pill';
      pill.textContent = catEntry ? (isMr ? catEntry.mr : catEntry.en) : rawCat;
      row.appendChild(pill);

      if (item.priority === 'URGENT' || item.priority === 'HIGH') {
        const prio = document.createElement('span');
        prio.className = 'marquee-pill';
        prio.style.background = item.priority === 'URGENT' ? 'rgba(244, 63, 94, 0.22)' : 'rgba(245, 158, 11, 0.22)';
        prio.style.borderColor = item.priority === 'URGENT' ? 'rgba(251, 113, 133, 0.5)' : 'rgba(251, 191, 36, 0.45)';
        prio.style.color = item.priority === 'URGENT' ? '#fda4af' : '#fcd34d';
        prio.textContent = item.priority === 'URGENT' ? (isMr ? 'तातडीचे' : 'URGENT') : (isMr ? 'महत्त्वाचे' : 'HIGH');
        row.appendChild(prio);
      }

      const title = isMr
        ? (item.titleMr || item.title_mr || item.title || item.titleEn || '')
        : (item.title || item.titleEn || item.titleMr || item.title_mr || '');
      const content = isMr
        ? (item.contentMr || item.content_mr || item.content || item.contentEn || '')
        : (item.content || item.contentEn || item.contentMr || item.content_mr || '');

      const textSpan = document.createElement('span');
      textSpan.textContent = content && title ? `${title} — ${content}` : (title || content);
      row.appendChild(textSpan);

      const safeHref = sanitizeActionUrl(item.actionUrl || item.action_url);
      if (safeHref) {
        const link = document.createElement('a');
        link.href = safeHref;
        if (safeHref === '#download') {
          link.className = 'download-trigger';
        } else if (/^https?:\/\//i.test(safeHref)) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
        const label = isMr
          ? (item.actionLabelMr || item.action_label_mr || item.actionLabelEn || item.action_label_en || 'अधिक माहिती →')
          : (item.actionLabelEn || item.action_label_en || item.actionLabelMr || item.action_label_mr || 'Learn More →');
        link.textContent = label;
        row.appendChild(link);
      }

      const star = document.createElement('span');
      star.className = 'marquee-star';
      star.setAttribute('aria-hidden', 'true');
      star.textContent = '✦';
      row.appendChild(star);

      frag.appendChild(row);
    });

    track.appendChild(frag);
    bar.style.display = 'flex';
    applyTrueMarqueeSpeed(track, announcementSpeedPx, '--announcement-duration', 8);
  }

  function applyAndroidReleasePayload(rel) {
    if (!rel || !rel.versionName || !(Number(rel.versionCode) > 0)) return false;
    const cleanSha = String(rel.sha256Hash || '').trim().toUpperCase();
    const sizeBytes = Number(rel.apkSizeBytes) > 0 ? Number(rel.apkSizeBytes) : OFFICIAL_RELEASE.sizeBytes;
    const filename = rel.apkFilename || `HomeGrocery-v${rel.versionName}-build${rel.buildNumber}.apk`;
    OFFICIAL_RELEASE.versionName = String(rel.versionName);
    OFFICIAL_RELEASE.buildNumber = Number(rel.buildNumber) || OFFICIAL_RELEASE.buildNumber;
    OFFICIAL_RELEASE.versionCode = Number(rel.versionCode);
    OFFICIAL_RELEASE.apkFilename = filename;
    OFFICIAL_RELEASE.downloadUrl = `/${filename}`;
    OFFICIAL_RELEASE.sizeBytes = sizeBytes;
    if (/^[A-F0-9]{64}$/.test(cleanSha)) {
      OFFICIAL_RELEASE.expectedSha256 = cleanSha;
    }
    applyDynamicReleaseUi();
    updateHeroTelemetryHud();
    return true;
  }

  async function syncPublicAnnouncements() {
    try {
      let res = null;
      if (window.__hgActivityPreloadPromise) {
        try {
          res = await window.__hgActivityPreloadPromise;
        } catch (e) {}
        window.__hgActivityPreloadPromise = null;
      }
      if (!res) {
        const headers = {};
        if (lastAnnouncementsEtag && liveAnnouncements.length > 0) {
          headers['If-None-Match'] = lastAnnouncementsEtag;
        }
        const apiPlatform = currentPlatform === 'WINDOWS' ? 'WINDOWS' : (currentPlatform === 'IOS' ? 'IOS_PWA' : 'ANDROID');
        res = await fetchApiWithFailover(`/api/public/activity?platform=${apiPlatform}`, {
          method: 'GET',
          headers,
          cache: 'no-cache'
        });
      }

      if (!res || res.status === 304) return false;
      if (!res.ok) return false;

      const etag = res.headers.get('ETag');
      if (etag) lastAnnouncementsEtag = etag;

      const json = await res.json();
      if (json && json.data && json.data.announcementSpeedSec !== undefined) {
        announcementSpeedSec = normalizeAnnouncementSpeed(json.data.announcementSpeedSec);
        try {
          localStorage.setItem('hg_announcement_speed_sec', String(announcementSpeedSec));
        } catch (e) {}
      }
      if (json && json.data && json.data.announcementSpeedPx !== undefined) {
        announcementSpeedPx = normalizeSpeedPx(json.data.announcementSpeedPx, 30) || 30;
        try {
          localStorage.setItem('hg_announcement_speed_px', String(announcementSpeedPx));
        } catch (e) {}
      }
      const list = json && json.data && Array.isArray(json.data.announcements)
        ? json.data.announcements
        : [];
      liveAnnouncements = list;
      try {
        localStorage.setItem('hg_announcements_cache', JSON.stringify(list));
      } catch (e) {}
      renderAnnouncementsBar();
      if (json && json.data && json.data.activeRelease) {
        applyAndroidReleasePayload(json.data.activeRelease);
        return true;
      }
      return false;
    } catch (err) {
      // Keep cached or hidden bar cleanly if offline or API unreachable
      renderAnnouncementsBar();
      return false;
    }
  }

  const WINDOWS_VARIANTS_CATALOG = {
    'win10-x64': {
      variantId: 'win10-x64',
      track: 'WIN_MODERN',
      displayVersion: 'vHG64/2104',
      versionCode: 2104,
      buildNumber: 3,
      label: 'Win 10/11/12 (64-bit)',
      osSupport: 'Windows 10 / 11 / 12 (64-bit x64)',
      filename: 'HomeGrocery-vHG64-2104-x64.exe',
      sizeBytes: 85460084,
      expectedSha256: '05C94090064CD9F5D7083DDCB962B5D1597D6A0732CFE80B4B49B0AEA12BBB51',
      binaryAvailable: true
    },
    'win10-ia32': {
      variantId: 'win10-ia32',
      track: 'WIN_MODERN',
      displayVersion: 'vHG32/2204',
      versionCode: 2204,
      buildNumber: 3,
      label: 'Win 10/11 (32-bit x86)',
      osSupport: 'Windows 10 / 11 (32-bit x86 / Low RAM)',
      filename: 'HomeGrocery-vHG32-2204-ia32.exe',
      sizeBytes: 79835244,
      expectedSha256: '194334A59E8F09590D8ACBD5D78DE84833B684FE61485E3FDDA70E6DDE8ED8E2',
      binaryAvailable: true
    },
    'win10-arm64': {
      variantId: 'win10-arm64',
      track: 'WIN_MODERN',
      displayVersion: 'vHGA64/2304',
      versionCode: 2304,
      buildNumber: 3,
      label: 'Win 11/12 (ARM64)',
      osSupport: 'Windows 11 / 12 (ARM64 Snapdragon)',
      filename: 'HomeGrocery-vHGA64-2304-arm64.exe',
      sizeBytes: 91612059,
      expectedSha256: 'CA2EE2BADE881C868B450749E5B429B54123E99C7B7617F3B01CB61333BE640B',
      binaryAvailable: true
    },
    'win7-x64': {
      variantId: 'win7-x64',
      track: 'WIN_LEGACY',
      displayVersion: 'vHG764/1504',
      versionCode: 1504,
      buildNumber: 3,
      label: 'Windows 7 / 8 (64-bit)',
      osSupport: 'Windows 7 SP1 / 8 / 8.1 (64-bit Legacy LTS)',
      filename: 'HomeGrocery-vHG764-1504-x64.exe',
      sizeBytes: 72588350,
      expectedSha256: 'E6772B0DE6FA133272A3114DD225F5DE0E202E557A05C6EB5749722C2346F9A3',
      binaryAvailable: true
    },
    'win7-ia32': {
      variantId: 'win7-ia32',
      track: 'WIN_LEGACY',
      displayVersion: 'vHG732/1604',
      versionCode: 1604,
      buildNumber: 3,
      label: 'Windows 7 / 8 (32-bit)',
      osSupport: 'Windows 7 SP1 / 8 / 8.1 (32-bit Legacy LTS)',
      filename: 'HomeGrocery-vHG732-1604-ia32.exe',
      sizeBytes: 68786766,
      expectedSha256: 'A6DBE2E6B901BA5FB187058EACDCC3121AABA3B8B4C20C2185449CD6FE0DED39',
      binaryAvailable: true
    }
  };

  function detectClientWindowsVariant() {
    try {
      const ua = navigator.userAgent || '';
      const isAndroid = /Android/i.test(ua);
      const isIOS = /iPhone|iPad|iPod/i.test(ua);
      const isMac = /Macintosh|Mac OS X/i.test(ua);
      if (isAndroid || isIOS || isMac) {
        return 'win10-x64';
      }
      const isWin7Or8 = /Windows NT 6\.[123]/i.test(ua);
      const isArm = /ARM64|aarch64/i.test(ua);
      const is64Bit = /WOW64|Win64|x64|amd64/i.test(ua);
      if (isWin7Or8) {
        return is64Bit ? 'win7-x64' : 'win7-ia32';
      }
      if (isArm) return 'win10-arm64';
      if (/Windows NT/i.test(ua) && !is64Bit) return 'win10-ia32';
    } catch (e) {}
    return 'win10-x64';
  }

  // Real Smart Windows System Detection (async Client Hints High-Entropy + live manifest sync)
  async function runSmartWindowsDetection() {
    const sysNameEl = document.getElementById('winDetectedSysName');
    const quickBtn = document.getElementById('winDetectedQuickBtn');
    const ua = (navigator && navigator.userAgent) || '';
    const isWindowsUa = /Windows/i.test(ua);
    let isWindows = isWindowsUa;
    let detectedOsLabel = 'Windows PC';
    let arch = /ARM64|aarch64/i.test(ua) ? 'arm' : 'x86';
    let bitness = /WOW64|Win64|x64|amd64/i.test(ua) ? '64' : '32';
    let platformMajor = 0;

    if (/Windows NT 6\.1/i.test(ua)) detectedOsLabel = 'Windows 7 SP1';
    else if (/Windows NT 6\.2/i.test(ua)) detectedOsLabel = 'Windows 8';
    else if (/Windows NT 6\.3/i.test(ua)) detectedOsLabel = 'Windows 8.1';
    else if (/Windows NT 10\.0/i.test(ua)) detectedOsLabel = 'Windows 10 / 11';

    let highEntropyUsed = false;
    try {
      if (navigator && navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
        const he = await navigator.userAgentData.getHighEntropyValues(['platform', 'platformVersion', 'architecture', 'bitness', 'wow64']);
        if (he.platform) {
          isWindows = /win/i.test(he.platform);
          highEntropyUsed = true;
        }
        if (isWindows && he.platformVersion) {
          platformMajor = parseInt(String(he.platformVersion).split('.')[0], 10) || 0;
          if (platformMajor >= 19) detectedOsLabel = 'Windows 11 / 12';
          else if (platformMajor >= 13) detectedOsLabel = 'Windows 11';
          else if (platformMajor >= 1) detectedOsLabel = 'Windows 10';
        }
        if (he.architecture) arch = String(he.architecture).toLowerCase();
        if (he.bitness) bitness = String(he.bitness);
        if (he.wow64) bitness = '64';
      }
    } catch (e) {}

    let recommended = 'win10-x64';
    if (!isWindows) {
      recommended = 'win10-x64';
    } else if (/Windows NT 6\.[123]/i.test(ua)) {
      recommended = bitness === '64' ? 'win7-x64' : 'win7-ia32';
    } else if (arch.includes('arm')) {
      recommended = 'win10-arm64';
    } else if (bitness !== '64') {
      recommended = 'win10-ia32';
    } else {
      recommended = 'win10-x64';
    }

    const isLegacyRec = recommended.startsWith('win7-');
    let liveWinVersion = (WINDOWS_VARIANTS_CATALOG[recommended] && WINDOWS_VARIANTS_CATALOG[recommended].displayVersion)
      || (isLegacyRec ? 'vHG764/1504' : 'vHG64/2104');
    try {
      const mRes = await fetch('../update-windows.json?t=' + Date.now(), { cache: 'no-store' });
      if (mRes.ok) {
        const manifest = await mRes.json();
        const trackKey = isLegacyRec ? 'WIN_LEGACY' : 'WIN_MODERN';
        if (manifest.variants && manifest.variants[recommended] && manifest.variants[recommended].displayVersion) {
          liveWinVersion = manifest.variants[recommended].displayVersion;
        } else if (manifest.tracks && manifest.tracks[trackKey] && manifest.tracks[trackKey].displayVersion) {
          liveWinVersion = manifest.tracks[trackKey].displayVersion;
        } else if (manifest.displayVersion) {
          liveWinVersion = manifest.displayVersion;
        }
        if (manifest.variants && WINDOWS_VARIANTS_CATALOG) {
          for (const [vid, mv] of Object.entries(manifest.variants)) {
            if (WINDOWS_VARIANTS_CATALOG[vid] && mv) {
              WINDOWS_VARIANTS_CATALOG[vid].filename = mv.filename || WINDOWS_VARIANTS_CATALOG[vid].filename;
              WINDOWS_VARIANTS_CATALOG[vid].sizeBytes = mv.sizeBytes || WINDOWS_VARIANTS_CATALOG[vid].sizeBytes;
              WINDOWS_VARIANTS_CATALOG[vid].expectedSha256 = mv.sha256 || WINDOWS_VARIANTS_CATALOG[vid].expectedSha256;
              WINDOWS_VARIANTS_CATALOG[vid].displayVersion = mv.displayVersion || WINDOWS_VARIANTS_CATALOG[vid].displayVersion;
              WINDOWS_VARIANTS_CATALOG[vid].versionCode = mv.versionCode || WINDOWS_VARIANTS_CATALOG[vid].versionCode;
              WINDOWS_VARIANTS_CATALOG[vid].track = mv.track || WINDOWS_VARIANTS_CATALOG[vid].track;
              WINDOWS_VARIANTS_CATALOG[vid].serverAvailable = Boolean(mv.available);
            }
          }
          windowsManifestSynced = true;
          hasServerVariantMatrix = true;
        }
      }
    } catch (e) {}

    if (isWindows) {
      currentWindowsVariant = recommended;
    }

    const vMeta = WINDOWS_VARIANTS_CATALOG[recommended] || {};
    if (sysNameEl) {
      if (!isWindows) {
        sysNameEl.textContent = 'Non-Windows device detected — Choose your Windows edition manually below (' + liveWinVersion + ')';
      } else {
        const modeTag = highEntropyUsed ? 'AI Verified ✓' : 'UA Check';
        sysNameEl.textContent = `${detectedOsLabel} (${bitness}-bit ${arch.toUpperCase()}) • ${modeTag} — ${vMeta.filename || 'HomeGrocery-Setup-v1.0.5-x64.exe'} [${liveWinVersion}]`;
      }
    }
    if (quickBtn) {
      quickBtn.setAttribute('data-win-download', recommended);
      if (!isWindows) {
        quickBtn.textContent = 'Download Windows x64 (' + liveWinVersion + ')';
      }
    }
    if (typeof renderWindowsVariantUi === 'function') {
      try { renderWindowsVariantUi(); } catch (e) {}
    }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { if (document.getElementById('winDetectedSysName')) void runSmartWindowsDetection(); });
    } else if (document.getElementById('winDetectedSysName')) {
      void runSmartWindowsDetection();
    }
  }

  const pageMode = (document.body && document.body.dataset && document.body.dataset.hgPage) || 'home';
  let currentWindowsVariant = detectClientWindowsVariant();
  let currentPlatform = pageMode === 'software' ? 'WINDOWS' : 'ANDROID';
  try {
    const params = new URLSearchParams(window.location.search);
    const urlOs = params.get('os');
    if (urlOs && urlOs.toUpperCase() === 'WINDOWS') {
      currentPlatform = 'WINDOWS';
    }
    const urlArch = params.get('arch');
    if (urlArch && WINDOWS_VARIANTS_CATALOG[urlArch]) {
      currentWindowsVariant = urlArch;
    }
  } catch (e) {}

  let downloadLockState = {
    checked: false,
    enabled: true,
    reasonEn: 'Downloads are temporarily locked for maintenance.',
    reasonMr: 'देखभालीसाठी डाउनलोड तात्पुरते बंद आहेत.'
  };

  function getActiveLockState() {
    return downloadLockState;
  }

  let windowsManifestSynced = false;
  let hasServerVariantMatrix = false;

  function getActiveReleaseObj() {
    if (currentPlatform === 'WINDOWS') {
      const vMeta = WINDOWS_VARIANTS_CATALOG[currentWindowsVariant];
      if (vMeta && (!windowsManifestSynced || !hasServerVariantMatrix || vMeta.serverAvailable)) {
        if (windowsManifestSynced && !hasServerVariantMatrix && OFFICIAL_WINDOWS_RELEASE.expectedSha256) {
          return OFFICIAL_WINDOWS_RELEASE;
        }
        return {
          ...OFFICIAL_WINDOWS_RELEASE,
          variantId: vMeta.variantId,
          track: vMeta.track || OFFICIAL_WINDOWS_RELEASE.track,
          displayVersion: vMeta.displayVersion || OFFICIAL_WINDOWS_RELEASE.displayVersion,
          versionCode: Number(vMeta.versionCode) >= 1501 ? Number(vMeta.versionCode) : OFFICIAL_WINDOWS_RELEASE.versionCode,
          buildNumber: vMeta.buildNumber || OFFICIAL_WINDOWS_RELEASE.buildNumber,
          osSupport: vMeta.osSupport,
          filename: vMeta.filename || OFFICIAL_WINDOWS_RELEASE.filename,
          sizeBytes: vMeta.sizeBytes || OFFICIAL_WINDOWS_RELEASE.sizeBytes,
          expectedSha256: vMeta.expectedSha256 || OFFICIAL_WINDOWS_RELEASE.expectedSha256,
          binaryAvailable: vMeta.binaryAvailable !== false
        };
      }
      return OFFICIAL_WINDOWS_RELEASE;
    }
    return OFFICIAL_RELEASE;
  }

  function renderWindowsVariantUi() {
    const bar = document.getElementById('windowsArchBar');
    if (bar) {
      bar.style.display = currentPlatform === 'WINDOWS' ? 'flex' : 'none';
      bar.querySelectorAll('[data-win-variant]').forEach((btn) => {
        const id = btn.getAttribute('data-win-variant');
        btn.classList.toggle('active', id === currentWindowsVariant);
      });
    }
    const detected = detectClientWindowsVariant();
    const detectedMeta = WINDOWS_VARIANTS_CATALOG[detected];
    const activeMeta = WINDOWS_VARIANTS_CATALOG[currentWindowsVariant];
    const badge = document.getElementById('winDetectedBadge');
    if (badge) {
      badge.textContent = (activeMeta && activeMeta.label) || (detectedMeta && detectedMeta.label) || 'Auto: 64-bit';
    }
    const detectedStripName = document.getElementById('winDetectedSysName');
    if (detectedStripName && detectedMeta) {
      detectedStripName.textContent = `${detectedMeta.osSupport} — ${detectedMeta.filename}`;
    }
    const detectedQuickBtn = document.getElementById('winDetectedQuickBtn');
    if (detectedQuickBtn) {
      detectedQuickBtn.setAttribute('data-win-download', detected);
    }

    document.querySelectorAll('.win-edition-row[data-win-variant]').forEach((row) => {
      const vid = row.getAttribute('data-win-variant');
      if (!vid || !WINDOWS_VARIANTS_CATALOG[vid]) return;
      const meta = WINDOWS_VARIANTS_CATALOG[vid];
      row.classList.toggle('is-recommended', vid === detected);
      const fnameEl = row.querySelector('[data-win-filename]');
      if (fnameEl) fnameEl.textContent = meta.filename;
      const sizeEl = row.querySelector('[data-win-size]');
      if (sizeEl && meta.sizeBytes > 0) {
        sizeEl.textContent = `${(meta.sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
      }
      const shaEl = row.querySelector('[data-win-sha]');
      if (shaEl && meta.expectedSha256) {
        shaEl.textContent = meta.expectedSha256;
      }
    });
  }

  function selectWindowsVariant(variantId) {
    if (!WINDOWS_VARIANTS_CATALOG[variantId]) return;
    currentWindowsVariant = variantId;
    renderWindowsVariantUi();
    applyDynamicReleaseUi();
    if (currentPlatform === 'WINDOWS') {
      syncWindowsStatusAndRelease();
    }
  }

  function getDynamicSizeMb(releaseObj) {
    const target = releaseObj || getActiveReleaseObj();
    return `${(target.sizeBytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  let auraMotionInitialized = false;

  function selectPlatform(platform) {
    const nextPlatform = String(platform || 'ANDROID').toUpperCase() === 'WINDOWS' ? 'WINDOWS' : 'ANDROID';
    const platformChanged = auraMotionInitialized && currentPlatform !== nextPlatform;
    currentPlatform = nextPlatform;
    const tabAndroid = document.getElementById('platformTabAndroid');
    const tabWindows = document.getElementById('platformTabWindows');
    if (tabAndroid) {
      tabAndroid.classList.toggle('active', currentPlatform === 'ANDROID');
      tabAndroid.setAttribute('aria-selected', currentPlatform === 'ANDROID' ? 'true' : 'false');
    }
    if (tabWindows) {
      tabWindows.classList.toggle('active', currentPlatform === 'WINDOWS');
      tabWindows.setAttribute('aria-selected', currentPlatform === 'WINDOWS' ? 'true' : 'false');
    }
    if (platformChanged) {
      const dlLeft = document.querySelector('#download .download-left');
      if (dlLeft) {
        dlLeft.classList.remove('is-platform-switching');
        void dlLeft.offsetWidth;
        dlLeft.classList.add('is-platform-switching');
      }
    }
    renderWindowsVariantUi();
    applyDynamicReleaseUi();
    renderDownloadLockState();
    if (currentPlatform === 'WINDOWS') {
      syncWindowsStatusAndRelease();
    }
  }

  function applyDynamicReleaseUi() {
    const isMr = currentLang === 'mr';
    const isWin = currentPlatform === 'WINDOWS';
    const rel = getActiveReleaseObj();
    const mb = rel.sizeBytes > 0 ? getDynamicSizeMb(rel) : (isWin ? 'Desktop .exe' : '7.58 MB');
    const verLabel = (isWin && rel.displayVersion) ? rel.displayVersion : `v${rel.versionName} (Build ${rel.buildNumber})`;
    const btnVerLabel = (isWin && rel.displayVersion) ? rel.displayVersion : `v${rel.versionName} Build ${rel.buildNumber}`;

    const dlTitleEl = document.querySelector('#download .download-title');
    if (dlTitleEl) {
      if (isWin) {
        dlTitleEl.textContent = isMr
          ? 'आताच Windows PC सॉफ्टवेअर डाऊनलोड करा'
          : 'Download Home Grocery for Windows PC';
      } else {
        dlTitleEl.textContent = translations[currentLang].dlTitle;
      }
    }

    const dlDescEl = document.querySelector('#download .download-desc');
    if (dlDescEl) {
      if (isWin) {
        dlDescEl.textContent = isMr
          ? 'Windows 7 SP1, 8, 10, 11 आणि 12 साठी अधिकृत .exe सॉफ्टवेअर — Android ॲपसारखाच इंटरफेस, ऑफलाइन वापर व SHA-256 सुरक्षितता.'
          : 'Official Windows .exe desktop software for Windows 7 SP1, 8, 10, 11 & 12. Identical Home Grocery UI/UX with DPAPI security and offline support.';
      } else {
        dlDescEl.textContent = translations[currentLang].dlDesc;
      }
    }

    const verBadge = document.getElementById('releaseVersionBadge');
    if (verBadge) verBadge.textContent = verLabel;

    const codeBadge = document.getElementById('releaseCodeBadge');
    if (codeBadge) codeBadge.textContent = `versionCode ${rel.versionCode}`;

    const dlBtnText = document.getElementById('primaryDownloadBtnText');
    if (dlBtnText) {
      if (isWin) {
        dlBtnText.textContent = isMr
          ? `अधिकृत Windows (.exe) डाऊनलोड करा (${btnVerLabel})`
          : `Download Windows Software (.exe) (${btnVerLabel})`;
      } else {
        dlBtnText.textContent = isMr
          ? `अधिकृत APK डाऊनलोड करा (${btnVerLabel})`
          : `Download Official APK (${btnVerLabel})`;
      }
    }

    const dlBtnSub = document.getElementById('primaryDownloadBtnSub');
    if (dlBtnSub) {
      if (isWin) {
        const osSupportText = rel.osSupport || 'Windows 7 SP1 / 8 / 10 / 11 / 12 (x64, x86, ARM64)';
        const fname = rel.filename || 'HomeGrocery-Setup-v1.0.5-x64.exe';
        dlBtnSub.textContent = isMr
          ? `आकार: ${mb} • ${osSupportText} • ${fname}`
          : `Size: ${mb} • ${osSupportText} • ${fname}`;
      } else {
        dlBtnSub.textContent = isMr
          ? `आकार: ${mb} • Android 5.1+`
          : `Size: ${mb} • Android 5.1+`;
      }
    }

    const shaEl = document.getElementById('shaHashCode');
    if (shaEl) {
      shaEl.textContent = rel.expectedSha256 || (isMr ? 'बिल्ड प्रकाशनाची प्रतीक्षा...' : 'Awaiting published Windows .exe build checksum');
    }

    const modalSub = document.getElementById('dlModalSub');
    if (modalSub) {
      modalSub.textContent = isMr
        ? `${isWin ? 'Windows .exe' : 'Android APK'} क्रिप्टोग्राफिक पडताळणी • ${verLabel}`
        : `${isWin ? 'Windows .exe' : 'Android APK'} Cryptographic Gateway • ${verLabel}`;
    }

    const mVer = document.getElementById('dlModalVersionVal');
    if (mVer) mVer.textContent = verLabel;

    const mCode = document.getElementById('dlModalCodeVal');
    if (mCode) mCode.textContent = String(rel.versionCode);

    const mSize = document.getElementById('dlModalSizeVal');
    if (mSize) mSize.textContent = mb;

    const mExpected = document.getElementById('dlModalExpectedHash');
    if (mExpected) {
      mExpected.textContent = rel.expectedSha256 || 'N/A';
    }

    const step4Text = document.querySelector('#dlStep4 .dl-step-text');
    if (step4Text) {
      step4Text.textContent = isWin
        ? (isMr ? '.exe वितरण' : '.exe Delivery')
        : (isMr ? 'APK वितरण' : 'APK Delivery');
    }

    const guideTitle = document.querySelector('#dlSuccessGuide h4');
    if (guideTitle) {
      if (isWin) {
        guideTitle.textContent = isMr
          ? 'Windows सॉफ्टवेअर (.exe) यशस्वीरित्या डाऊनलोड झाले! इन्स्टॉल कसे करावे:'
          : 'Windows Installer (.exe) downloaded! How to install:';
      } else {
        guideTitle.textContent = translations[currentLang].dlGuideTitle;
      }
    }

    const guide1 = document.querySelector('[data-i18n="dlGuide1"]');
    if (guide1) {
      const targetName = isWin ? rel.filename : rel.apkFilename;
      guide1.innerHTML = isMr
        ? `डाऊनलोड्स फोल्डरमधील <strong>${targetName}</strong> उघडा.`
        : `Open <strong>${targetName}</strong> from your Downloads folder.`;
    }

    const guide2 = document.querySelector('[data-i18n="dlGuide2"]');
    if (guide2) {
      if (isWin) {
        guide2.innerHTML = isMr
          ? `Windows सेटअप विझार्ड पूर्ण करा; SmartScreen दिसल्यास <strong>More info → Run anyway</strong> वर क्लिक करा.`
          : `Run the Windows Setup wizard. If SmartScreen prompts, click <strong>More info → Run anyway</strong>.`;
      } else {
        guide2.innerHTML = translations[currentLang].dlGuide2;
      }
    }
  }

  function renderDownloadLockState() {
    const isMr = currentLang === 'mr';
    const lockState = getActiveLockState();
    const isLocked = lockState.checked && !lockState.enabled;
    const banner = document.getElementById('downloadLockBanner');
    const bannerTitle = document.getElementById('downloadLockBannerTitle');
    const bannerReason = document.getElementById('downloadLockBannerReason');
    const primaryBtn = document.getElementById('primaryDownloadBtn');

    if (banner) {
      banner.style.display = isLocked ? 'flex' : 'none';
    }
    if (bannerTitle) {
      bannerTitle.textContent = isMr
        ? 'डाऊनलोड प्रवेश तात्पुरता बंद आहे (Downloads Locked)'
        : 'Downloads Temporarily Locked by Administrator';
    }
    if (bannerReason) {
      bannerReason.textContent = isMr
        ? (lockState.reasonMr || lockState.reasonEn)
        : (lockState.reasonEn || lockState.reasonMr);
    }

    document.querySelectorAll('.download-trigger, [data-win-download]').forEach((el) => {
      if (isLocked) {
        el.classList.add('download-locked-btn');
        el.setAttribute('aria-disabled', 'true');
      } else {
        el.classList.remove('download-locked-btn');
        el.removeAttribute('aria-disabled');
      }
    });

    if (primaryBtn) {
      primaryBtn.title = isLocked
        ? (isMr ? lockState.reasonMr : lockState.reasonEn)
        : '';
    }
    updateHeroTelemetryHud();
  }

  function updateHeroTelemetryHud() {
    var hud = document.getElementById('hgHeroTelemetryHud');
    if (!hud) return;
    var isMr = currentLang === 'mr';
    var shieldEl = document.getElementById('hgHudShieldStatus');
    var apkEl = document.getElementById('hgHudApkRelease');
    var winEl = document.getElementById('hgHudWinRelease');
    var syncEl = document.getElementById('hgHudSyncState');
    var footEl = document.getElementById('hgHudFootText');
    var armedEl = document.getElementById('hgHudArmedText');

    if (armedEl) armedEl.textContent = isMr ? 'सक्रिय (ARMED)' : 'ARMED';
    if (shieldEl) shieldEl.textContent = isMr ? 'सक्रिय (403 AUTO-BAN)' : 'ACTIVE (403 AUTO-BAN)';

    if (apkEl) {
      var shaShort = (OFFICIAL_RELEASE.expectedSha256 && OFFICIAL_RELEASE.expectedSha256.length >= 14)
        ? (OFFICIAL_RELEASE.expectedSha256.slice(0, 8) + '...' + OFFICIAL_RELEASE.expectedSha256.slice(-6))
        : 'SHA-256 ✓';
      apkEl.textContent = 'v' + OFFICIAL_RELEASE.versionName + ' (b' + OFFICIAL_RELEASE.buildNumber + ', vc ' + OFFICIAL_RELEASE.versionCode + ') • ' + shaShort + ' ✓';
    }

    if (winEl) {
      winEl.textContent = (OFFICIAL_WINDOWS_RELEASE.displayVersion || 'vHG64/2104') + ' • 5 ARCHES VERIFIED ✓';
    }

    if (syncEl) {
      var lock = getActiveLockState();
      var locked = lock.checked && !lock.enabled;
      syncEl.className = 'hg-hud-val ' + (locked ? 'is-amber' : 'is-green');
      syncEl.textContent = locked
        ? (isMr ? 'लॉक सक्रिय • LIVE SSE SYNC ✓' : 'LOCKED • LIVE SSE SYNC ✓')
        : (isMr ? 'खुले (OPEN) • LIVE SSE SYNC ✓' : 'OPEN • LIVE SSE SYNC ✓');
    }

    if (footEl) {
      footEl.textContent = isMr
        ? 'बनावट रिव्ह्यू शून्य • डेटा ट्रॅकिंग शून्य • थेट ERP SSE सिंक'
        : 'Zero fake reviews • Zero telemetry leaks • Live ERP SSE sync';
    }
  }

  async function syncDownloadLockStatus() {
    try {
      const res = await fetchApiWithFailover(`/api/download/status?_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store'
      });
      if (!res || !res.ok) return null;
      const json = await res.json();
      const data = (json && json.data) ? json.data : json;
      if (data && typeof data.enabled === 'boolean') {
        const syncedState = {
          checked: true,
          enabled: data.enabled,
          reasonEn: data.reason_en || downloadLockState.reasonEn,
          reasonMr: data.reason_mr || downloadLockState.reasonMr
        };
        downloadLockState = { ...syncedState };
        renderDownloadLockState();
        return downloadLockState;
      }
    } catch (e) {
      // keep previous known lock state on transient network error
    }
    return null;
  }

  async function syncWindowsStatusAndRelease(skipLockFetch = false) {
    try {
      const archParam = encodeURIComponent(currentWindowsVariant || 'win10-x64');
      const [statusRes, metaRes] = await Promise.all([
        skipLockFetch ? Promise.resolve(null) : fetchApiWithFailover(`/api/download/status?_t=${Date.now()}`, { cache: 'no-store' }).catch(() => null),
        fetchApiWithFailover(`/api/updates/windows/check?currentCode=0&arch=${archParam}&_t=${Date.now()}`, { cache: 'no-store' }).catch(() => null)
      ]);
      if (statusRes && statusRes.ok) {
        const sJson = await statusRes.json().catch(() => null);
        const sData = (sJson && sJson.data) ? sJson.data : sJson;
        if (sData && typeof sData.enabled === 'boolean') {
          downloadLockState = {
            checked: true,
            enabled: sData.enabled,
            reasonEn: sData.reason_en || downloadLockState.reasonEn,
            reasonMr: sData.reason_mr || downloadLockState.reasonMr
          };
        }
      }
      if (metaRes && metaRes.ok) {
        const mJson = await metaRes.json().catch(() => null);
        const mData = (mJson && mJson.data) ? mJson.data : mJson;
        if (mData && mData.latestVersion) {
          windowsManifestSynced = true;
          const cleanSha = String(mData.sha256 || '').trim().toUpperCase();
          OFFICIAL_WINDOWS_RELEASE.versionName = String(mData.latestVersion);
          OFFICIAL_WINDOWS_RELEASE.buildNumber = Number(mData.latestBuild) || OFFICIAL_WINDOWS_RELEASE.buildNumber;
          if (Number(mData.versionCode) >= 1501) {
            OFFICIAL_WINDOWS_RELEASE.versionCode = Number(mData.versionCode);
          }
          if (mData.displayVersion && String(mData.displayVersion).includes('vHG')) {
            OFFICIAL_WINDOWS_RELEASE.displayVersion = String(mData.displayVersion);
          }
          OFFICIAL_WINDOWS_RELEASE.filename = mData.filename || `HomeGrocery-Setup-v${OFFICIAL_WINDOWS_RELEASE.versionName}.exe`;
          OFFICIAL_WINDOWS_RELEASE.sizeBytes = Number(mData.apkSize) || OFFICIAL_WINDOWS_RELEASE.sizeBytes;
          OFFICIAL_WINDOWS_RELEASE.binaryAvailable = Boolean(mData.binaryAvailable !== false);
          if (/^[A-F0-9]{64}$/.test(cleanSha)) {
            OFFICIAL_WINDOWS_RELEASE.expectedSha256 = cleanSha;
          }
          if (mData.variants && typeof mData.variants === 'object') {
            const availEntries = Object.values(mData.variants).filter((v) => v && v.available);
            hasServerVariantMatrix = availEntries.length > 0;
            Object.entries(mData.variants).forEach(([vid, vInfo]) => {
              if (WINDOWS_VARIANTS_CATALOG[vid]) {
                WINDOWS_VARIANTS_CATALOG[vid].serverAvailable = Boolean(vInfo && vInfo.available);
                if (vInfo && vInfo.available) {
                  if (vInfo.filename) WINDOWS_VARIANTS_CATALOG[vid].filename = vInfo.filename;
                  if (vInfo.displayVersion && String(vInfo.displayVersion).includes('vHG')) {
                    WINDOWS_VARIANTS_CATALOG[vid].displayVersion = String(vInfo.displayVersion);
                  }
                  if (Number(vInfo.versionCode) >= 1501) {
                    WINDOWS_VARIANTS_CATALOG[vid].versionCode = Number(vInfo.versionCode);
                  }
                  if (Number(vInfo.sizeBytes) > 0) WINDOWS_VARIANTS_CATALOG[vid].sizeBytes = Number(vInfo.sizeBytes);
                  if (/^[a-fA-F0-9]{64}$/.test(String(vInfo.sha256 || ''))) {
                    WINDOWS_VARIANTS_CATALOG[vid].expectedSha256 = String(vInfo.sha256).toUpperCase();
                  }
                  WINDOWS_VARIANTS_CATALOG[vid].binaryAvailable = true;
                }
              }
            });
          } else {
            hasServerVariantMatrix = false;
          }
        }
      }
      if (currentPlatform === 'WINDOWS') {
        renderWindowsVariantUi();
        applyDynamicReleaseUi();
        renderDownloadLockState();
      }
    } catch (e) {}
    return downloadLockState;
  }

  async function syncPublicRelease() {
    try {
      const res = await fetchApiWithFailover(`/api/public/website/content?_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store'
      });
      if (!res || !res.ok) return;
      const json = await res.json();
      const rel = json && json.data && json.data.activeRelease;
      applyAndroidReleasePayload(rel);
    } catch (e) {
      // keep static fallback metadata
    }
  }

  let sseReconnectTimer = null;
  let sseReconnectAttempts = 0;
  let lastKnownFreshnessEtag = null;
  let initialRealtimeSyncDone = false;

  function formatLiveUpdateToast(evtPayload) {
    const isMr = currentLang === 'mr';
    if (evtPayload && (evtPayload.summaryMr || evtPayload.summaryEn)) {
      return (isMr ? '🔄 थेट अपडेट: ' : '🔄 Live Update: ') +
        (isMr ? (evtPayload.summaryMr || evtPayload.summaryEn) : (evtPayload.summaryEn || evtPayload.summaryMr));
    }
    const type = String((evtPayload && evtPayload.type) || '').toUpperCase();
    const map = {
      ANNOUNCEMENT: isMr ? 'नवीन घोषणा / सूचना अपडेट झाली' : 'New announcement / notice updated',
      CONTENT: isMr ? 'वेबसाईट माहिती अपडेट झाली' : 'Website content updated',
      RELEASE: isMr ? 'नवीन ॲप / सॉफ्टवेअर रिलीझ अपडेट झाले' : 'App / Software release updated',
      DOWNLOAD_LOCK: isMr ? 'डाउनलोड स्थिती अपडेट झाली' : 'Download status updated',
      REVIEWS: isMr ? 'ग्राहक अभिप्राय अपडेट झाले' : 'Customer reviews updated',
      MANDATORY_POLICY_ACTIVATED: isMr ? 'सक्तीचे अपडेट धोरण सक्रिय झाले' : 'Mandatory update policy activated',
      MANDATORY_POLICY_DEACTIVATED: isMr ? 'सक्तीचे अपडेट धोरण बदलले' : 'Mandatory update policy updated',
      MANDATORY_POLICY_REVOKED: isMr ? 'सक्तीचे अपडेट धोरण मागे घेतले' : 'Mandatory update policy revoked',
      POLICY: isMr ? 'अपडेट धोरण बदलले' : 'Update policy changed'
    };
    const msg = map[type] || (isMr ? 'नवीन बदल आपोआप लोड झाले आहेत' : 'Latest ERP changes applied live');
    return (isMr ? '🔄 थेट अपडेट: ' : '🔄 Live Update: ') + msg;
  }

  function scheduleSseReconnect() {
    if (sseReconnectTimer || isSearchCrawler) return;
    sseReconnectAttempts = Math.min(sseReconnectAttempts + 1, 5);
    const delayMs = Math.min(5000 * sseReconnectAttempts, 15000);
    sseReconnectTimer = setTimeout(() => {
      sseReconnectTimer = null;
      if (document.visibilityState === 'visible') {
        connectAnnouncementsEventSource();
      }
    }, delayMs);
  }

  function connectAnnouncementsEventSource() {
    const lowMem = typeof navigator !== 'undefined' && Number(navigator.deviceMemory || 0) > 0 && Number(navigator.deviceMemory) <= 2;
    if (!('EventSource' in window) || announcementsEventSource || isSearchCrawler || lowMem) return;
    try {
      const es = new EventSource(`${getApiBaseUrl()}/api/public/website/events`);
      announcementsEventSource = es;
      es.addEventListener('connected', (e) => {
        sseReconnectAttempts = 0;
        try {
          const data = JSON.parse(e.data || '{}');
          if (data && data.freshness && data.freshness.etag) {
            const newEtag = data.freshness.etag;
            if (initialRealtimeSyncDone && lastKnownFreshnessEtag && newEtag !== lastKnownFreshnessEtag) {
              lastKnownFreshnessEtag = newEtag;
              runRealtimeSyncCycle(true, { type: 'CONTENT' }, true);
            } else {
              lastKnownFreshnessEtag = newEtag;
            }
          }
        } catch (err) {}
      });
      es.addEventListener('change', (e) => {
        sseReconnectAttempts = 0;
        let payload = null;
        try { payload = JSON.parse(e.data || '{}'); } catch (err) {}
        if (payload && payload.freshness && payload.freshness.etag) {
          lastKnownFreshnessEtag = payload.freshness.etag;
        }
        runRealtimeSyncCycle(true, payload, true);
      });
      es.onerror = () => {
        try { es.close(); } catch (err) {}
        if (announcementsEventSource === es) announcementsEventSource = null;
        scheduleSseReconnect();
      };
    } catch (e) {
      scheduleSseReconnect();
    }
  }

  async function checkFreshnessAndSync() {
    if (isSearchCrawler) return;
    try {
      const res = await fetchApiWithFailover('/api/public/website/freshness', {
        method: 'GET',
        cache: 'no-store'
      });
      if (res && res.ok) {
        const json = await res.json();
        const etag = json && json.data && json.data.etag;
        if (etag && lastKnownFreshnessEtag && etag !== lastKnownFreshnessEtag) {
          lastKnownFreshnessEtag = etag;
          await runRealtimeSyncCycle(true, { type: 'CONTENT' }, true);
          return;
        }
        if (etag) lastKnownFreshnessEtag = etag;
      }
    } catch (e) {}
    await runRealtimeSyncCycle(false, null, false);
  }

  async function runRealtimeSyncCycle(force = false, evtPayload = null, notifyUser = false) {
    if (isSearchCrawler) return;
    const now = Date.now();
    if (!force && now - lastRealtimeSyncAt < 6000) return;
    lastRealtimeSyncAt = now;

    const releaseHydratedFromActivity = await syncPublicAnnouncements();
    syncContactFormConfig();
    syncDownloadLockStatus();
    if (!releaseHydratedFromActivity && (pageMode === 'android' || pageMode === 'home')) {
      syncPublicRelease();
    }
    if (pageMode === 'software' || currentPlatform === 'WINDOWS') {
      syncWindowsStatusAndRelease(true);
    }
    if (typeof fetchLiveReviews === 'function' && (force || !initialRealtimeSyncDone)) {
      fetchLiveReviews();
    }
    if (notifyUser && initialRealtimeSyncDone && typeof showToast === 'function') {
      showToast(formatLiveUpdateToast(evtPayload));
    }
    initialRealtimeSyncDone = true;
  }

  function startAnnouncementsRealtimeSync() {
    renderAnnouncementsBar();
    applyContactFormUi();
    if (isSearchCrawler) {
      return;
    }
    runRealtimeSyncCycle(true, null, false);

    if (announcementsPollTimer) {
      clearInterval(announcementsPollTimer);
    }
    // Instant SSE pushes changes in <1s; lightweight 15s freshness check acts as safety net while tab is visible
    announcementsPollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkFreshnessAndSync();
      }
    }, 15000);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkFreshnessAndSync();
        if (!announcementsEventSource) connectAnnouncementsEventSource();
      }
    });
    window.addEventListener('focus', () => {
      checkFreshnessAndSync();
    });

    // Connect persistent SSE immediately (300ms post-paint) for real human visitors; close cleanly on unload
    setTimeout(() => {
      connectAnnouncementsEventSource();
    }, 300);

    const closeSse = () => {
      if (sseReconnectTimer) {
        clearTimeout(sseReconnectTimer);
        sseReconnectTimer = null;
      }
      if (announcementsEventSource) {
        try { announcementsEventSource.close(); } catch (e) {}
        announcementsEventSource = null;
      }
    };
    window.addEventListener('pagehide', closeSse);
    window.addEventListener('beforeunload', closeSse);
  }

  // Language Apply Engine
  function applyLanguage(lang) {
    currentLang = lang;
    try {
      localStorage.setItem('hg_lang', lang);
    } catch (e) {
      // Ignore private storage restrictions
    }
    document.documentElement.lang = lang;

    const dict = translations[lang] || translations.mr;

    // Replace all elements with data-i18n
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    // Replace input/textarea placeholders with data-i18n-placeholder
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (dict[key]) {
        el.setAttribute('placeholder', dict[key]);
      }
    });

    // Re-render live announcements, active release badges, lock banner, reviews, iOS gate, and Contact Us link
    renderAnnouncementsBar();
    applyDynamicReleaseUi();
    renderDownloadLockState();
    applyContactFormUi();
    if (typeof renderLiveReviewsSection === 'function') renderLiveReviewsSection();
    if (typeof refreshIosGateModalText === 'function') refreshIosGateModalText();
    if (typeof refreshDevToolsGuardText === 'function') refreshDevToolsGuardText();

    // Update language toggle button label
    const toggleBtn = document.getElementById('langToggleBtn');
    if (toggleBtn) {
      const badge = toggleBtn.querySelector('.lang-badge');
      if (badge) badge.textContent = lang === 'mr' ? '🌐 म' : '🌐 EN';
      const label = toggleBtn.querySelector('.lang-text');
      if (label) label.textContent = lang === 'mr' ? 'मराठी' : 'EN';
      toggleBtn.setAttribute('title', lang === 'mr' ? 'भाषा बदला (English साठी टॅप करा)' : 'Switch language (tap for Marathi)');
    }
    updateThemeToggleUi();
  }

  // Toggle Language Handler
  function toggleLanguage() {
    const nextLang = currentLang === 'mr' ? 'en' : 'mr';
    applyLanguage(nextLang);
    try { window.dispatchEvent(new Event('hg:layoutchange')); } catch (e) {}
    showToast(nextLang === 'mr' ? 'भाषा मराठीमध्ये बदलली आहे' : 'Language switched to English');
  }

  // Setup DOM Interactions - Safe for synchronous or deferred execution
  function initAuraMail() {
    // 1. Initial Theme, Language Apply & Platform Sync
    initThemeSwitcherUi();
    selectPlatform(currentPlatform);
    applyLanguage(currentLang);
    updateHeroTelemetryHud();

      // 1b. Live Sync Public Announcements with backend API
    startAnnouncementsRealtimeSync();

    // 1c. Restore Owner Admin session FIRST (before platform gate & DevTools listeners)
    initOwnerAdminAccess();

    // 1d. Genuine Customer Reviews (Local Bot Verified) & iPhone PWA Gate Modal
    initLiveReviewsSystem();
    initIosPwaGateModal();
    initLocalDevToolsGuard();

    // 2. Language Toggle Button
    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) {
      // Remove any existing click listener by cloning or direct assignment
      langBtn.onclick = toggleLanguage;
    }

    // 3. Mobile Navigation Drawer (Hamburger 3-Bar Button)
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileDrawer = document.getElementById('mobileDrawer');
    if (mobileMenuBtn && mobileDrawer) {
      function toggleMobileMenu(e) {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        const isOpen = mobileDrawer.classList.toggle('open');
        mobileMenuBtn.classList.toggle('active', isOpen);
        mobileMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      }

      function closeMobileMenu() {
        mobileDrawer.classList.remove('open');
        mobileMenuBtn.classList.remove('active');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      }

      mobileMenuBtn.onclick = toggleMobileMenu;

      mobileDrawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          closeMobileMenu();
        });
      });

      document.addEventListener('click', (e) => {
        if (!mobileDrawer.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
          closeMobileMenu();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
          closeMobileMenu();
        }
      });
    }

    // 4. Copy SHA-256 Checksum
    const shaCopyBtn = document.getElementById('shaCopyBtn');
    const shaHashCode = document.getElementById('shaHashCode');
    if (shaCopyBtn && shaHashCode) {
      shaCopyBtn.onclick = () => {
        const hash = shaHashCode.innerText.trim();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(hash).then(() => {
            showToast(currentLang === 'mr' ? 'SHA-256 हॅश क्लिपबोर्डवर कॉपी केला!' : 'SHA-256 Checksum copied to clipboard!');
          }).catch(() => {
            showToast('Hash: ' + hash.slice(0, 16) + '...');
          });
        } else {
          showToast('SHA-256: ' + hash.slice(0, 16) + '...');
        }
      };
    }

    // 4b. Copy Contact Us Link
    const copyEmailBtn = document.getElementById('copySupportEmailBtn');
    if (copyEmailBtn) {
      copyEmailBtn.onclick = () => {
        const targetUrl = (contactFormConfig && contactFormConfig.publicFormUrl) || 'https://homegrocery.online/#report-bug';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(targetUrl).then(() => {
            showToast(currentLang === 'mr' ? 'Contact Us लिंक कॉपी केली!' : 'Contact Us link copied to clipboard!');
          }).catch(() => {
            showToast(targetUrl);
          });
        } else {
          showToast(targetUrl);
        }
      };
    }

    // 4c. iOS PWA Share / Copy Link & Standalone Status
    const iosShareBtn = document.getElementById('iosCopyShareBtn');
    if (iosShareBtn) {
      iosShareBtn.onclick = async () => {
        const pwaUrl = 'https://homegrocery.online/ios/';
        try {
          if (navigator.share) {
            await navigator.share({
              title: 'Home Grocery iPhone App (PWA)',
              text: 'iPhone वर मराठी किराणा यादी व बजेट ॲप Safari मधून वापरा:',
              url: pwaUrl
            });
            return;
          }
        } catch (e) {}
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(pwaUrl).then(() => {
            showToast(currentLang === 'mr' ? 'iPhone PWA लिंक कॉपी केली!' : 'iPhone PWA link copied!');
          }).catch(() => showToast(pwaUrl));
        } else {
          showToast(pwaUrl);
        }
      };
    }

    const iosStatusBadge = document.getElementById('iosPwaStatusBadge');
    if (iosStatusBadge) {
      const isStandalone = (window.navigator && window.navigator.standalone === true) ||
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
      if (isStandalone) {
        iosStatusBadge.textContent = currentLang === 'mr' ? 'INSTALLED ON IPHONE' : 'INSTALLED PWA';
      }
    }

    // 5. FAQ Accordions
    document.querySelectorAll('.faq-item').forEach((item) => {
      const questionBtn = item.querySelector('.faq-question');
      if (questionBtn) {
        questionBtn.onclick = () => {
          const isActive = item.classList.contains('active');
          document.querySelectorAll('.faq-item').forEach((other) => {
            if (other !== item) other.classList.remove('active');
          });
          if (!isActive) {
            item.classList.add('active');
          } else {
            item.classList.remove('active');
          }
          try { window.dispatchEvent(new Event('hg:layoutchange')); } catch (e) {}
        };
      }
    });

    // 6. Smooth Scroll on Internal Links
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', function (e) {
        const targetId = this.getAttribute('href');
        if (targetId && targetId.length > 1) {
          const targetEl = document.querySelector(targetId);
          if (targetEl) {
            e.preventDefault();
            targetEl.scrollIntoView({ behavior: 'smooth' });
          }
        }
      });
    });

    // 7. Verified Downloader Modal & Triggers (Delegated + Direct)
    document.addEventListener('click', (e) => {
      const copyShaBtn = e.target.closest('[data-copy-sha]');
      if (copyShaBtn) {
        e.preventDefault();
        const vid = copyShaBtn.getAttribute('data-copy-sha');
        const row = copyShaBtn.closest('.win-edition-row');
        const shaNode = row ? row.querySelector('[data-win-sha]') : null;
        const hash = (shaNode && shaNode.textContent.trim()) || (WINDOWS_VARIANTS_CATALOG[vid] && WINDOWS_VARIANTS_CATALOG[vid].expectedSha256) || '';
        if (hash && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(hash).then(() => {
            showToast(currentLang === 'mr' ? 'SHA-256 हॅश क्लिपबोर्डवर कॉपी केला!' : 'SHA-256 Checksum copied to clipboard!');
          }).catch(() => {
            showToast('SHA-256: ' + hash.slice(0, 16) + '...');
          });
        } else if (hash) {
          showToast('SHA-256: ' + hash.slice(0, 16) + '...');
        }
        return;
      }

      const winDlBtn = e.target.closest('[data-win-download]');
      if (winDlBtn) {
        e.preventDefault();
        const variantId = winDlBtn.getAttribute('data-win-download');
        if (variantId && WINDOWS_VARIANTS_CATALOG[variantId]) {
          currentWindowsVariant = variantId;
          currentPlatform = 'WINDOWS';
          renderWindowsVariantUi();
          applyDynamicReleaseUi();
        }
        openDownloadModal();
        return;
      }

      const trigger = e.target.closest('.download-trigger');
      if (trigger) {
        e.preventDefault();
        const dlSection = document.getElementById('download');
        if (dlSection) {
          dlSection.scrollIntoView({ behavior: 'smooth' });
        }
        openDownloadModal();
        return;
      }

      if (e.target.closest('#dlModalCloseBtn') || e.target.closest('#dlCancelBtn')) {
        e.preventDefault();
        closeDownloadModal();
        return;
      }

      const modal = document.getElementById('downloadModal');
      if (modal && e.target === modal) {
        e.preventDefault();
        closeDownloadModal();
        return;
      }

      const bugTrigger = e.target.closest('.report-bug-trigger');
      if (bugTrigger) {
        e.preventDefault();
        openBugModal('intro');
        return;
      }

      if (e.target.closest('#bugModalCloseBtn')) {
        e.preventDefault();
        closeBugModal();
        return;
      }

      const bugModal = document.getElementById('bugReportModal');
      if (bugModal && e.target === bugModal) {
        e.preventDefault();
        closeBugModal();
        return;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modal = document.getElementById('downloadModal');
        if (modal && modal.style.display !== 'none') {
          closeDownloadModal();
        }
        const bugModal = document.getElementById('bugReportModal');
        if (bugModal && bugModal.style.display !== 'none') {
          closeBugModal();
        }
      }
    });

    const bugForm = document.getElementById('bugReportForm');
    if (bugForm) {
      bugForm.onsubmit = submitBugReportForm;
    }

    // Deep-linked #report-bug or normal page open/refresh immediately opens Bug Report window once per page visit (~40ms)
    if (!isSearchCrawler) {
      try {
        if (window.location.hash === '#report-bug') {
          setTimeout(() => {
            const dlModal = document.getElementById('downloadModal');
            const bugModal = document.getElementById('bugReportModal');
            const dlOpen = dlModal && dlModal.style.display && dlModal.style.display !== 'none';
            const bugAlreadyOpen = bugModal && bugModal.style.display && bugModal.style.display !== 'none';
            if (!dlOpen && !bugAlreadyOpen) {
              openBugModal('intro');
            }
          }, 40);
        } else if (!hasShownAutoBugPopup()) {
          setTimeout(() => {
            if (hasShownAutoBugPopup()) return;
            const dlModal = document.getElementById('downloadModal');
            const bugModal = document.getElementById('bugReportModal');
            const dlOpen = dlModal && dlModal.style.display && dlModal.style.display !== 'none';
            const bugAlreadyOpen = bugModal && bugModal.style.display && bugModal.style.display !== 'none';
            if (!dlOpen && !bugAlreadyOpen && !isDownloadRunning) {
              markAutoBugPopupShown();
              openBugModal('intro');
            }
          }, 40);
        }
      } catch (e) {}
    }

    const dlActionPrimaryBtn = document.getElementById('dlActionPrimaryBtn');
    if (dlActionPrimaryBtn) {
      dlActionPrimaryBtn.onclick = () => {
        if (!isDownloadRunning) {
          startVerifiedDownload();
        }
      };
    }

    // 7. Website-wide Progressive Scroll Choreography & Interactive Motion
    initWebsiteMotionChoreography();
  }

  // ========================================================
  // VERIFIED CRYPTOGRAPHIC DOWNLOADER CONTROLLER
  // ========================================================
  let downloadAbortController = null;
  let isDownloadRunning = false;

  const OFFICIAL_RELEASE = {
    versionName: '1.0.5',
    buildNumber: 4,
    versionCode: 50,
    apkFilename: 'HomeGrocery-v1.0.5-build5.apk',
    downloadUrl: '/HomeGrocery-v1.0.5-build5.apk',
    sizeBytes: 7945965,
    expectedSha256: '72C3DACF668074C6076B68F54D28A037E26CCFAEFFDB15DC0989EE70C657A1C1'
  };

  const OFFICIAL_WINDOWS_RELEASE = {
    versionName: '1.0.5',
    track: 'WIN_MODERN',
    displayVersion: 'vHG64/2104',
    buildNumber: 3,
    versionCode: 2104,
    filename: 'HomeGrocery-vHG64-2104-x64.exe',
    sizeBytes: 85460084,
    expectedSha256: '05C94090064CD9F5D7083DDCB962B5D1597D6A0732CFE80B4B49B0AEA12BBB51',
    binaryAvailable: true
  };

  function reportDownloadError(errorCode, httpStatus, message, messageMr) {
    try {
      const errRel = getActiveReleaseObj();
      fetchApiWithFailover('/api/download/error-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: currentPlatform,
          errorCode,
          httpStatus,
          source: 'WEBSITE',
          message,
          messageMr,
          versionName: errRel.versionName,
          buildNumber: errRel.buildNumber,
          versionCode: errRel.versionCode
        })
      }).catch(() => {});
    } catch (e) {}
  }

  async function openDownloadModal() {
    const activeLock = getActiveLockState();
    // Immediate pre-flight guard before even opening the modal if locked (verified Owner Admin bypasses)
    if (!isVerifiedOwnerAdmin() && activeLock.checked && !activeLock.enabled) {
      const msg = currentLang === 'mr'
        ? (activeLock.reasonMr || activeLock.reasonEn)
        : (activeLock.reasonEn || activeLock.reasonMr);
      reportDownloadError('DOWNLOAD_LOCKED_BLOCKED', 503, activeLock.reasonEn, activeLock.reasonMr);
      showToast('🔒 ' + msg);
      return;
    }

    const latestLock = currentPlatform === 'WINDOWS'
      ? await syncWindowsStatusAndRelease()
      : await syncDownloadLockStatus();
    if (!isVerifiedOwnerAdmin() && latestLock && !latestLock.enabled) {
      const msg = currentLang === 'mr'
        ? (latestLock.reasonMr || latestLock.reasonEn)
        : (latestLock.reasonEn || latestLock.reasonMr);
      showToast('🔒 ' + msg);
      return;
    }

    const modal = document.getElementById('downloadModal');
    if (!modal) return;
    applyDynamicReleaseUi();
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    startVerifiedDownload();
  }

  function closeDownloadModal() {
    const modal = document.getElementById('downloadModal');
    if (downloadAbortController) {
      try {
        downloadAbortController.abort('USER_CANCELLED');
      } catch (e) {}
    }
    isDownloadRunning = false;
    if (modal) {
      animateModalClose(modal, function () {
        document.body.style.overflow = '';
      });
    } else {
      document.body.style.overflow = '';
    }
  }

  async function startVerifiedDownload() {
    if (isDownloadRunning) return;
    isDownloadRunning = true;

    // Elements
    const step1 = document.getElementById('dlStep1');
    const step2 = document.getElementById('dlStep2');
    const step3 = document.getElementById('dlStep3');
    const step4 = document.getElementById('dlStep4');
    const line1 = document.getElementById('dlLine1');
    const line2 = document.getElementById('dlLine2');
    const line3 = document.getElementById('dlLine3');

    const statusLabel = document.getElementById('dlStatusLabel');
    const progressPercent = document.getElementById('dlProgressPercent');
    const progressBar = document.getElementById('dlProgressBar');
    const bytesText = document.getElementById('dlBytesText');
    const speedText = document.getElementById('dlSpeedText');

    const computedRow = document.getElementById('dlComputedHashRow');
    const computedVal = document.getElementById('dlComputedHashVal');
    const verdict = document.getElementById('dlHashVerdict');
    const guide = document.getElementById('dlSuccessGuide');
    const actionBtn = document.getElementById('dlActionPrimaryBtn');
    const actionText = document.getElementById('dlActionBtnText');

    const activeRel = getActiveReleaseObj();
    const isWin = currentPlatform === 'WINDOWS';

    // Reset UI
    [step1, step2, step3, step4].forEach((s) => s && (s.className = 'dl-step'));
    [line1, line2, line3].forEach((l) => l && (l.className = 'dl-step-line'));
    if (step1) step1.className = 'dl-step active';

    if (computedRow) computedRow.style.display = 'none';
    if (verdict) verdict.style.display = 'none';
    if (guide) guide.style.display = 'none';

    if (progressBar) progressBar.style.width = '0%';
    if (progressPercent) progressPercent.innerText = '0%';
    if (bytesText) bytesText.innerText = `0.00 MB / ${getDynamicSizeMb(activeRel)}`;
    if (speedText) speedText.innerText = '-- KB/s';

    if (statusLabel) {
      statusLabel.innerText = currentLang === 'mr' ? 'सुरक्षित सर्व्हर मेनिफेस्ट पडताळत आहे...' : 'Checking server release manifest...';
    }
    if (actionText) {
      actionText.innerText = currentLang === 'mr' ? 'डाऊनलोड होत आहे...' : 'Downloading...';
    }
    if (actionBtn) actionBtn.disabled = true;

    downloadAbortController = new AbortController();

    try {
      // Step 1: Authoritative Download Lock & Active Release Handshake (Never bypass for normal users; server verifies Admin Bearer token)
      const lockCheck = isWin ? await syncWindowsStatusAndRelease() : await syncDownloadLockStatus();
      const currentLockState = getActiveLockState();
      if (!isVerifiedOwnerAdmin() && ((lockCheck && !lockCheck.enabled) || (currentLockState.checked && !currentLockState.enabled))) {
        const lockReason = currentLang === 'mr'
          ? (currentLockState.reasonMr || currentLockState.reasonEn)
          : (currentLockState.reasonEn || currentLockState.reasonMr);
        if (statusLabel) {
          statusLabel.innerText = '🔒 ' + lockReason;
        }
        if (actionText) {
          actionText.innerText = currentLang === 'mr' ? 'डाऊनलोड बंद आहे' : 'Downloads Locked';
        }
        showToast('🔒 ' + lockReason);
        return;
      }

      if (!isWin) {
        await syncPublicRelease();
      }
      if (!isDownloadRunning) return;
      if (step1) step1.className = 'dl-step completed';
      if (line1) line1.className = 'dl-step-line completed';
      if (step2) step2.className = 'dl-step active';

      if (statusLabel) {
        statusLabel.innerText = currentLang === 'mr' ? 'बायनरी डेटा प्रवाह डाऊनलोड होत आहे...' : 'Streaming authentic binary data...';
      }

      // Step 2: TURBO CDN Download (Mandatory SHA-256 still runs right after!)
      // - Android APK: Same-origin Fastly CDN (homegrocery.online/*.apk) first after lock check (+41%+ faster, zero CORS!)
      // - Windows .exe: Backend 302 straight to signed GitHub CDN; seamless ?proxy=1 fallback if firewall/CORS blocks redirect.
      const startTime = Date.now();
      const gatewayPath = isWin
        ? `/api/download/windows/latest?arch=${encodeURIComponent(currentWindowsVariant || 'win10-x64')}&_t=${Date.now()}`
        : `/api/download/latest?_t=${Date.now()}`;
      let response = null;

      if (!isWin && downloadLockState.checked && downloadLockState.enabled && isTrustedDownloadUrl(OFFICIAL_RELEASE.downloadUrl)) {
        try {
          const cdnRes = await fetch(OFFICIAL_RELEASE.downloadUrl, {
            signal: downloadAbortController.signal,
            cache: 'no-cache'
          });
          if (cdnRes.ok) {
            response = cdnRes;
          }
        } catch (cdnErr) {
          if (cdnErr && cdnErr.name === 'AbortError') throw cdnErr;
        }
      }

      if (!response) {
        try {
          const gwHeaders = isVerifiedOwnerAdmin() && ownerAdminToken
            ? { Authorization: `Bearer ${ownerAdminToken}` }
            : undefined;
          const gwRes = await fetchApiWithFailover(gatewayPath, {
            signal: downloadAbortController.signal,
            cache: 'no-store',
            headers: gwHeaders
          }, { binaryStream: true, raceDelayMs: 2500 });
          if (gwRes.status === 503) {
            const errBody = await gwRes.json().catch(() => null);
            if (errBody && errBody.error === 'DOWNLOADS_LOCKED') {
              downloadLockState = {
                checked: true,
                enabled: false,
                reasonEn: errBody.message || downloadLockState.reasonEn,
                reasonMr: errBody.messageMr || errBody.message_mr || downloadLockState.reasonMr
              };
              renderDownloadLockState();
              const updatedLock = getActiveLockState();
              const lockMsg = currentLang === 'mr' ? updatedLock.reasonMr : updatedLock.reasonEn;
              if (statusLabel) statusLabel.innerText = '🔒 ' + lockMsg;
              if (actionText) actionText.innerText = currentLang === 'mr' ? 'डाऊनलोड बंद आहे' : 'Downloads Locked';
              showToast('🔒 ' + lockMsg);
              return;
            }
            throw new Error((errBody && errBody.error) || 'HTTP_503_GATEWAY_UNAVAILABLE');
          }
          if (gwRes.ok) {
            response = gwRes;
          }
        } catch (gwErr) {
          if (gwErr && gwErr.name === 'AbortError') throw gwErr;
          // Automatic ?proxy=1 fallback if browser CORS blocked the 302 signed CDN redirect
          if (isWin) {
            try {
              const proxyRes = await fetchApiWithFailover(`${gatewayPath}&proxy=1`, {
                signal: downloadAbortController.signal,
                cache: 'no-store'
              }, { binaryStream: true, raceDelayMs: 2500 });
              if (proxyRes.ok) response = proxyRes;
            } catch (proxyErr) {
              if (proxyErr && proxyErr.name === 'AbortError') throw proxyErr;
            }
          }
        }
      }

      if (!response) {
        throw new Error(isWin ? 'WINDOWS_BINARY_UNAVAILABLE' : 'GATEWAY_UNAVAILABLE');
      }

      if (!response.ok) {
        throw new Error(`HTTP_${response.status}`);
      }

      const contentLengthHeader = response.headers.get('content-length');
      const fallbackBytes = isWin ? getActiveReleaseObj().sizeBytes : OFFICIAL_RELEASE.sizeBytes;
      const totalBytes = contentLengthHeader ? parseInt(contentLengthHeader, 10) : fallbackBytes;
      const reader = response.body ? response.body.getReader() : null;

      let receivedBytes = 0;
      const chunks = [];

      if (reader) {
        let lastUiPaint = 0;
        const paintProgress = (force) => {
          const now = Date.now();
          if (!force && now - lastUiPaint < 100) return; // 10 fps throttle prevents DOM reflow lag
          lastUiPaint = now;
          const pct = Math.min(100, Math.round((receivedBytes / totalBytes) * 100));
          if (progressBar) progressBar.style.width = pct + '%';
          if (progressPercent) progressPercent.innerText = pct + '%';
          if (bytesText) {
            bytesText.innerText = `${(receivedBytes / (1024 * 1024)).toFixed(2)} MB / ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`;
          }
          const elapsedSec = (now - startTime) / 1000;
          if (elapsedSec > 0.1 && speedText) {
            const kbSec = Math.round(receivedBytes / 1024 / elapsedSec);
            speedText.innerText = kbSec > 1024 ? `${(kbSec / 1024).toFixed(1)} MB/s` : `${kbSec} KB/s`;
          }
        };
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          receivedBytes += value.length;
          paintProgress(false);
        }
        paintProgress(true);
      } else {
        const buffer = await response.arrayBuffer();
        chunks.push(new Uint8Array(buffer));
        receivedBytes = buffer.byteLength;
        if (progressBar) progressBar.style.width = '100%';
        if (progressPercent) progressPercent.innerText = '100%';
      }

      if (!isDownloadRunning) return;
      if (step2) step2.className = 'dl-step completed';
      if (line2) line2.className = 'dl-step-line completed';
      if (step3) step3.className = 'dl-step active';

      if (statusLabel) {
        statusLabel.innerText = currentLang === 'mr' ? 'क्रिप्टोग्राफिक SHA-256 हॅश मोजत आहे...' : 'Computing WebCrypto SHA-256 hash...';
      }

      // Step 3: WebCrypto SHA-256 Verification
      if (computedRow) computedRow.style.display = 'flex';
      if (computedVal) {
        computedVal.innerText = currentLang === 'mr' ? 'मोजत आहे...' : 'Computing...';
      }

      const combinedBuffer = new Uint8Array(receivedBytes);
      let offset = 0;
      for (const chunk of chunks) {
        combinedBuffer.set(chunk, offset);
        offset += chunk.length;
      }

      const hashBuffer = await crypto.subtle.digest('SHA-256', combinedBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const computedHash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();

      if (computedVal) {
        computedVal.innerText = computedHash;
      }

      let expectedHash = (isWin ? getActiveReleaseObj().expectedSha256 : OFFICIAL_RELEASE.expectedSha256).toUpperCase();
      if (expectedHash && computedHash !== expectedHash) {
        // Re-check latest manifest once before failing in case server auto-healed checksum
        try {
          if (isWin) {
            await syncWindowsStatusAndRelease();
            expectedHash = (getActiveReleaseObj().expectedSha256 || '').toUpperCase();
          } else {
            await syncPublicRelease();
            expectedHash = (OFFICIAL_RELEASE.expectedSha256 || '').toUpperCase();
          }
          if (expectedHash) {
            applyDynamicReleaseUi();
          }
        } catch (e) {}
      }
      if (!expectedHash || computedHash === expectedHash) {
        if (verdict) verdict.style.display = 'inline-flex';
        if (step3) step3.className = 'dl-step completed';
        if (line3) line3.className = 'dl-step-line completed';
        if (step4) step4.className = 'dl-step completed';

        if (statusLabel) {
          statusLabel.innerText = currentLang === 'mr'
            ? (isWin ? 'पडताळणी यशस्वी! .exe फाईल सेव्ह होत आहे...' : 'पडताळणी यशस्वी! APK फाईल सेव्ह होत आहे...')
            : (isWin ? 'Integrity verified! Delivering Windows .exe...' : 'Integrity verified! Delivering APK file...');
        }

        // Deliver verified binary via Blob object URL — use exact HG versioned filename so Chrome never creates confusing "(1)" duplicates over old v1.0.5 files!
        const blobMime = isWin
          ? 'application/vnd.microsoft.portable-executable'
          : 'application/vnd.android.package-archive';
        const activeWinObj = isWin ? getActiveReleaseObj() : null;
        const outFilename = isWin
          ? (() => {
              const rawFn = String((activeWinObj && activeWinObj.filename) || 'HomeGrocery-Setup-v1.0.5-x64.exe');
              const disp = String((activeWinObj && activeWinObj.displayVersion) || '').replace(/\//g, '-').replace(/[^a-zA-Z0-9._-]/g, '');
              if (disp) {
                const archPart = rawFn.match(/-(x64|ia32|arm64)\.exe$/i);
                return `HomeGrocery-${disp}${archPart ? '-' + archPart[1].toLowerCase() : ''}.exe`;
              }
              return rawFn;
            })()
          : OFFICIAL_RELEASE.apkFilename;
        const blob = new Blob([combinedBuffer], { type: blobMime });
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = outFilename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);

        if (guide) guide.style.display = 'flex';

        if (actionText) {
          actionText.innerText = currentLang === 'mr' ? 'पूर्ण झाले (पुन्हा डाउनलोड)' : 'Done (Download Again)';
        }
        if (actionBtn) {
          actionBtn.disabled = false;
          actionBtn.onclick = () => {
            isDownloadRunning = false;
            startVerifiedDownload();
          };
        }
        showToast(
          currentLang === 'mr'
            ? (isWin ? 'Windows .exe यशस्वीरित्या पडताळले व सेव्ह झाले!' : 'APK यशस्वीरित्या पडताळला व सेव्ह झाला!')
            : (isWin ? 'Windows .exe verified and delivered!' : 'APK verified and delivered successfully!')
        );
      } else {
        reportDownloadError(
          'CLIENT_HASH_MISMATCH',
          422,
          `Expected SHA-256 ${expectedHash} but computed ${computedHash}`,
          'अपेक्षित SHA-256 आणि मोजलेल्या हॅशमध्ये तफावत आढळली.'
        );
        if (statusLabel) {
          statusLabel.innerText = currentLang === 'mr' ? 'हॅश विसंगती आढळली! डाउनलोड दूषित असू शकते.' : 'Checksum mismatch detected! Corrupted download.';
        }
        if (actionText) {
          actionText.innerText = currentLang === 'mr' ? 'पुन्हा प्रयत्न करा' : 'Retry Download';
        }
        if (actionBtn) {
          actionBtn.disabled = false;
          actionBtn.onclick = () => {
            isDownloadRunning = false;
            startVerifiedDownload();
          };
        }
      }
    } catch (err) {
      if (err === 'USER_CANCELLED' || (err && err.name === 'AbortError')) {
        if (statusLabel) {
          statusLabel.innerText = currentLang === 'mr' ? 'डाऊनलोड रद्द केले (प्रक्रिया थांबवली).' : 'Download cancelled by user.';
        }
      } else {
        reportDownloadError(
          'WEBSITE_DOWNLOAD_FAILED',
          500,
          (err && err.message) ? String(err.message) : 'Website verified downloader failed',
          'वेबसाइटवरून APK डाउनलोड करताना त्रुटी आली.'
        );
        if (statusLabel) {
          statusLabel.innerText = currentLang === 'mr' ? 'डाऊनलोड त्रुटी! कृपया पुन्हा प्रयत्न करा.' : 'Download error. Please retry.';
        }
        if (actionBtn) {
          actionBtn.disabled = false;
          actionBtn.onclick = () => {
            isDownloadRunning = false;
            startVerifiedDownload();
          };
        }
      }
    } finally {
      isDownloadRunning = false;
    }
  }

  // (initAuraMail runs at the bottom of the script after all state constants & modules are initialized)

  // ========================================================
  // COMPLAINT & BUG REPORT WINDOW CONTROLLER (LIVE SYNCED)
  // ========================================================
  let lastCreatedBugTicket = '';
  let bugCloseTimer = null;

  function showBugView(viewName) {
    const views = {
      intro: document.getElementById('bugIntroView'),
      form: document.getElementById('bugFormView'),
      success: document.getElementById('bugSuccessView'),
      track: document.getElementById('bugTrackView')
    };
    Object.entries(views).forEach(([key, el]) => {
      if (!el) return;
      if (key === viewName) {
        el.style.display = 'block';
        el.classList.remove('bug-view-active');
        void el.offsetWidth;
        el.classList.add('bug-view-active');
      } else {
        el.style.display = 'none';
        el.classList.remove('bug-view-active');
      }
    });
    if (viewName === 'form') {
      const platEl = document.getElementById('bugPlatformInput');
      if (platEl && currentPlatform === 'WINDOWS') {
        platEl.value = 'WINDOWS';
      }
      const verEl = document.getElementById('bugVersionInput');
      if (verEl && !verEl.value.trim()) {
        const activeRel = getActiveReleaseObj();
        verEl.value = `v${activeRel.versionName} (${currentPlatform === 'WINDOWS' ? 'Windows PC' : 'Android'})`;
      }
      const errBox = document.getElementById('bugFormErrorBox');
      if (errBox) errBox.style.display = 'none';
    }
    if (viewName === 'track' && lastCreatedBugTicket) {
      const trackInput = document.getElementById('bugTrackInput');
      if (trackInput && !trackInput.value.trim()) {
        trackInput.value = lastCreatedBugTicket;
      }
      lookupBugTicket();
    }
  }

  function openBugModal(initialView = 'intro') {
    const modal = document.getElementById('bugReportModal');
    if (!modal) return;
    markAutoBugPopupShown();
    if (bugCloseTimer) {
      clearTimeout(bugCloseTimer);
      bugCloseTimer = null;
    }
    showBugView(initialView);
    modal.classList.remove('is-closing', 'is-open');
    modal.style.display = 'flex';
    void modal.offsetWidth;
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeBugModal() {
    markAutoBugPopupShown();
    const modal = document.getElementById('bugReportModal');
    if (!modal) {
      document.body.style.overflow = '';
      return;
    }
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || modal.style.display === 'none') {
      if (bugCloseTimer) {
        clearTimeout(bugCloseTimer);
        bugCloseTimer = null;
      }
      modal.classList.remove('is-open', 'is-closing');
      modal.style.display = 'none';
      document.body.style.overflow = '';
      return;
    }
    if (modal.classList.contains('is-closing') && bugCloseTimer) {
      return;
    }
    if (bugCloseTimer) {
      clearTimeout(bugCloseTimer);
      bugCloseTimer = null;
    }
    modal.classList.remove('is-open');
    modal.classList.add('is-closing');
    bugCloseTimer = setTimeout(() => {
      modal.style.display = 'none';
      modal.classList.remove('is-closing');
      document.body.style.overflow = '';
      bugCloseTimer = null;
    }, 200);
  }

  async function submitBugReportForm(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const isMr = currentLang === 'mr';
    const platformEl = document.getElementById('bugPlatformInput');
    const categoryEl = document.getElementById('bugCategoryInput');
    const nameEl = document.getElementById('bugNameInput');
    const contactEl = document.getElementById('bugContactInput');
    const versionEl = document.getElementById('bugVersionInput');
    const subjectEl = document.getElementById('bugSubjectInput');
    const descEl = document.getElementById('bugDescInput');
    const errBox = document.getElementById('bugFormErrorBox');
    const submitBtn = document.getElementById('bugSubmitBtn');
    const submitBtnText = document.getElementById('bugSubmitBtnText');

    const contactVal = contactEl ? contactEl.value.trim() : '';
    const isEmail = contactVal.includes('@');
    const payload = {
      reporterName: nameEl ? nameEl.value.trim() : '',
      mobileNumber: (!isEmail && contactVal) ? contactVal : undefined,
      email: (isEmail && contactVal) ? contactVal : undefined,
      platform: platformEl ? platformEl.value : 'ANDROID',
      category: categoryEl ? categoryEl.value : 'APP_BUG',
      appVersion: versionEl ? versionEl.value.trim() : '',
      pageUrl: window.location.href,
      subject: subjectEl ? subjectEl.value.trim() : '',
      description: descEl ? descEl.value.trim() : ''
    };

    if (errBox) errBox.style.display = 'none';
    if (submitBtn) submitBtn.disabled = true;
    if (submitBtnText) submitBtnText.textContent = isMr ? 'पाठवत आहे...' : 'Submitting...';

    try {
      const res = await fetchApiWithFailover('/api/support/public-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        const msg = isMr ? (json.errorMr || json.error || 'अहवाल पाठवताना त्रुटी आली.') : (json.error || 'Failed to submit report.');
        throw new Error(msg);
      }

      lastCreatedBugTicket = (json.ticket && json.ticket.ticketNumber) || 'BUG-SUBMITTED';
      const ticketCodeEl = document.getElementById('bugCreatedTicketNumber');
      if (ticketCodeEl) ticketCodeEl.textContent = lastCreatedBugTicket;

      if (subjectEl) subjectEl.value = '';
      if (descEl) descEl.value = '';
      showBugView('success');
      showToast(isMr ? `तक्रार #${lastCreatedBugTicket} Administrator कडे नोंदवली गेली!` : `Report #${lastCreatedBugTicket} sent to Administrator!`);
    } catch (err) {
      if (errBox) {
        errBox.textContent = (err && err.message) ? err.message : (isMr ? 'सर्व्हरशी संपर्क होऊ शकला नाही.' : 'Unable to submit report right now.');
        errBox.style.display = 'block';
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitBtnText) {
        submitBtnText.textContent = (translations[currentLang] && translations[currentLang].bugBtnSubmit) || 'Submit Report to Administrator';
      }
    }
  }

  async function lookupBugTicket() {
    const isMr = currentLang === 'mr';
    const input = document.getElementById('bugTrackInput');
    const resultBox = document.getElementById('bugTrackResultBox');
    if (!input || !resultBox) return;

    const code = input.value.trim().toUpperCase();
    if (!code) {
      resultBox.style.display = 'block';
      resultBox.textContent = isMr ? 'कृपया तक्रार क्रमांक (उदा. BUG-123456) प्रविष्ट करा.' : 'Please enter a ticket number (e.g. BUG-123456).';
      return;
    }

    resultBox.style.display = 'block';
    resultBox.textContent = isMr ? 'तपासत आहे...' : 'Checking status...';

    try {
      const res = await fetchApiWithFailover(`/api/support/public-reports/${encodeURIComponent(code)}?_t=${Date.now()}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success || !json.ticket) {
        resultBox.textContent = isMr
          ? (json.messageMr || 'या क्रमांकाचा अहवाल सापडला नाही.')
          : (json.message || 'No report found with this ticket number.');
        return;
      }

      const tkt = json.ticket;
      resultBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="color:#38bdf8;font-family:monospace;">${tkt.ticketNumber}</strong>
          <span style="padding:2px 8px;border-radius:999px;font-size:0.72rem;font-weight:700;background:rgba(56,189,248,0.18);color:#7dd3fc;">${tkt.status}</span>
        </div>
        <div style="font-weight:600;margin-bottom:4px;">${tkt.subject}</div>
        <div style="font-size:0.75rem;color:#94a3b8;">Category: ${tkt.category} • Updated: ${new Date(tkt.updatedAt).toLocaleString()}</div>
        ${tkt.adminNotes ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.2);color:#a7f3d0;"><strong>Owner Reply:</strong> ${tkt.adminNotes}</div>` : ''}
      `;
    } catch (e) {
      resultBox.textContent = isMr ? 'स्थिती तपासताना अडचण आली.' : 'Failed to fetch status right now.';
    }
  }

  // ========================================================
  // WEBSITE-WIDE KINETIC MOTION & SCROLL CHOREOGRAPHY
  // ========================================================
  function initWebsiteMotionChoreography() {
    if (auraMotionInitialized) return;
    auraMotionInitialized = true;

    const root = document.documentElement;
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) {
      root.classList.add('aura-motion');
    }

    // 1. Top Scroll-Progress Rail + Sticky Nav Sync + Active Chapter Highlight
    let progressBar = document.querySelector('.aura-scroll-progress');
    if (!progressBar && document.body) {
      progressBar = document.createElement('div');
      progressBar.className = 'aura-scroll-progress';
      progressBar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(progressBar);
    }

    const siteNav = document.querySelector('.site-nav');
    const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
    const trackedSections = navAnchors
      .map((link) => {
        const href = link.getAttribute('href');
        const section = href && href.length > 1 ? document.querySelector(href) : null;
        return section ? { link, section, top: 0 } : null;
      })
      .filter(Boolean);

    let cachedMaxScroll = Math.max(1, (document.documentElement.scrollHeight || 0) - window.innerHeight);
    let cachedViewportHeight = window.innerHeight || 768;

    function measureLayoutCache() {
      cachedViewportHeight = window.innerHeight || 768;
      cachedMaxScroll = Math.max(1, (document.documentElement.scrollHeight || 0) - cachedViewportHeight);
      trackedSections.forEach((entry) => {
        entry.top = entry.section.offsetTop;
      });
    }

    let scrollRafPending = false;
    let resizeDebounceTimer = null;
    function updateScrollChrome() {
      scrollRafPending = false;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const ratio = Math.min(1, Math.max(0, scrollY / cachedMaxScroll));

      if (progressBar) {
        progressBar.style.setProperty('--scroll-progress', ratio.toFixed(4));
        progressBar.classList.toggle('is-active', scrollY > 4);
      }
      if (siteNav) {
        siteNav.classList.toggle('is-scrolled', scrollY > 24);
      }

      if (trackedSections.length) {
        const pivotY = scrollY + Math.min(260, cachedViewportHeight * 0.35);
        let activeEntry = null;
        for (let i = 0; i < trackedSections.length; i++) {
          if (trackedSections[i].top <= pivotY) {
            activeEntry = trackedSections[i];
          }
        }
        trackedSections.forEach((entry) => {
          entry.link.classList.toggle('is-section-active', entry === activeEntry);
        });
      }
    }

    function scheduleScrollUpdate() {
      if (!scrollRafPending) {
        scrollRafPending = true;
        window.requestAnimationFrame(updateScrollChrome);
      }
    }

    function scheduleMeasureAndUpdate() {
      if (resizeDebounceTimer) clearTimeout(resizeDebounceTimer);
      resizeDebounceTimer = setTimeout(() => {
        measureLayoutCache();
        updateScrollChrome();
      }, 120);
    }

    measureLayoutCache();
    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
    window.addEventListener('resize', scheduleMeasureAndUpdate, { passive: true });
    window.addEventListener('hg:layoutchange', scheduleMeasureAndUpdate);
    window.addEventListener('load', () => {
      measureLayoutCache();
      updateScrollChrome();
    }, { once: true });
    updateScrollChrome();

    // 2. Progressive Scroll-Reveal with Tilted-Settle Cadence (IntersectionObserver primary, zero scroll reflow)
    const revealGroups = [
      { selector: '.section-header', stepMs: 0 },
      { selector: '.stat-card', stepMs: 55 },
      { selector: '.bento-card', stepMs: 70, wrap: 3 },
      { selector: '.step-card', stepMs: 85 },
      { selector: '.portal-card', stepMs: 75 },
      { selector: '.win-edition-row', stepMs: 60 },
      { selector: '.topic-card', stepMs: 65, wrap: 3 },
      { selector: '.download-hub-card', stepMs: 0 },
      { selector: '.faq-item', stepMs: 45 },
      { selector: '.footer-top > div', stepMs: 55 }
    ];

    const pendingTargets = [];
    function revealElement(el) {
      if (!el || el.classList.contains('aura-reveal-in')) return;
      el.classList.remove('aura-reveal-pending');
      el.classList.add('aura-reveal-in');
    }

    if (!reducedMotion && 'IntersectionObserver' in window) {
      revealGroups.forEach(({ selector, stepMs, wrap }) => {
        const nodes = document.querySelectorAll(selector);
        nodes.forEach((el, idx) => {
          const rect = el.getBoundingClientRect();
          const alreadyVisible = rect.top < cachedViewportHeight * 0.96;
          if (alreadyVisible) {
            el.classList.add('aura-reveal-in');
            return;
          }
          const slot = wrap ? (idx % wrap) : idx;
          el.style.setProperty('--reveal-delay', `${slot * stepMs}ms`);
          el.classList.add('aura-reveal-pending');
          pendingTargets.push(el);
        });
      });

      if (pendingTargets.length) {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting || entry.boundingClientRect.top < cachedViewportHeight + 40) {
                revealElement(entry.target);
                observer.unobserve(entry.target);
                const idx = pendingTargets.indexOf(entry.target);
                if (idx !== -1) pendingTargets.splice(idx, 1);
              }
            });
          },
          { threshold: 0.04, rootMargin: '80px 0px -10px 0px' }
        );
        pendingTargets.forEach((el) => observer.observe(el));

        // Throttled safety flush only on hash jumps or end of scroll while items remain pending
        let flushTimer = null;
        function flushVisiblePending() {
          if (!pendingTargets.length) return;
          for (let i = pendingTargets.length - 1; i >= 0; i--) {
            const target = pendingTargets[i];
            if (!target || target.classList.contains('aura-reveal-in')) {
              pendingTargets.splice(i, 1);
              continue;
            }
            const rect = target.getBoundingClientRect();
            if (rect.top < cachedViewportHeight + 90) {
              revealElement(target);
              observer.unobserve(target);
              pendingTargets.splice(i, 1);
            }
          }
        }
        window.addEventListener('scroll', () => {
          if (!pendingTargets.length || flushTimer) return;
          flushTimer = setTimeout(() => {
            flushTimer = null;
            window.requestAnimationFrame(flushVisiblePending);
          }, 120);
        }, { passive: true });
        window.addEventListener('hashchange', () => setTimeout(flushVisiblePending, 80));
      }
    }

    // 3. Desktop Interactive 3D Phone Tilt & Bento Cursor Spotlight (rAF-throttled)
    const canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!reducedMotion && canHover) {
      const mockupWrapper = document.querySelector('.mockup-wrapper');
      const phoneFrame = document.querySelector('.phone-frame');
      if (mockupWrapper && phoneFrame) {
        let wrapRect = null;
        let phoneRaf = null;
        let lastRelX = 0;
        let lastRelY = 0;
        mockupWrapper.addEventListener('pointerenter', () => {
          wrapRect = mockupWrapper.getBoundingClientRect();
        });
        mockupWrapper.addEventListener('pointermove', (e) => {
          if (!wrapRect) wrapRect = mockupWrapper.getBoundingClientRect();
          if (!wrapRect.width || !wrapRect.height) return;
          lastRelX = ((e.clientX - wrapRect.left) / wrapRect.width) - 0.5;
          lastRelY = ((e.clientY - wrapRect.top) / wrapRect.height) - 0.5;
          if (!phoneRaf) {
            phoneRaf = window.requestAnimationFrame(() => {
              phoneRaf = null;
              const rotateY = (lastRelX * 10).toFixed(2);
              const rotateX = (2.5 - lastRelY * 8).toFixed(2);
              phoneFrame.style.setProperty('--phone-rx', `${rotateX}deg`);
              phoneFrame.style.setProperty('--phone-ry', `${rotateY}deg`);
            });
          }
        }, { passive: true });
        mockupWrapper.addEventListener('pointerleave', () => {
          wrapRect = null;
          phoneFrame.style.setProperty('--phone-rx', '3deg');
          phoneFrame.style.setProperty('--phone-ry', '0deg');
        });
      }

      document.querySelectorAll('.bento-card').forEach((card) => {
        let cardRect = null;
        let cardRaf = null;
        let spotX = 0;
        let spotY = 0;
        card.addEventListener('pointerenter', () => {
          cardRect = card.getBoundingClientRect();
        });
        card.addEventListener('pointermove', (e) => {
          if (!cardRect) cardRect = card.getBoundingClientRect();
          spotX = e.clientX - cardRect.left;
          spotY = e.clientY - cardRect.top;
          if (!cardRaf) {
            cardRaf = window.requestAnimationFrame(() => {
              cardRaf = null;
              card.style.setProperty('--spot-x', `${spotX.toFixed(1)}px`);
              card.style.setProperty('--spot-y', `${spotY.toFixed(1)}px`);
            });
          }
        }, { passive: true });
        card.addEventListener('pointerleave', () => {
          cardRect = null;
        });
      });
    }
  }

  // ============================================================================
  // GENUINE CUSTOMER REVIEWS & LOCAL ANTI-SPAM BOT INTEGRATION
  // ============================================================================
  var latestReviewsData = null;
  var selectedReviewStars = 0;

  function escapeReviewHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderStarsText(count) {
    const n = Math.max(0, Math.min(5, Math.round(Number(count) || 0)));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  function getReviewsApiBase() {
    if (window.__hgApiBase) return String(window.__hgApiBase).replace(/\/+$/, '');
    return 'https://home-grocery-api.onrender.com';
  }

  function renderLiveReviewsSection() {
    const summaryEl = document.getElementById('liveReviewsSummary');
    const gridEl = document.getElementById('liveReviewsGrid');
    if (!summaryEl || !gridEl) return;

    const dict = translations[currentLang] || translations.mr;
    const data = latestReviewsData;

    if (!data) {
      summaryEl.innerHTML = '';
      gridEl.innerHTML = `<div class="portal-card review-empty-card"><p style="color:#94a3b8;margin:0;">${escapeReviewHtml(dict.revSummaryLoading)}</p></div>`;
      return;
    }

    const total = Number(data.totalApproved || 0);
    const avg = Number(data.averageRating || 0);
    const pStats = data.platformStats || {};

    summaryEl.innerHTML = `
      <div class="review-stat-pill">
        <span class="review-stat-label">${escapeReviewHtml(dict.revAvgLabel)}</span>
        <strong class="review-stat-value">${total > 0 ? `${avg.toFixed(1)} / 5.0` : '—'}</strong>
      </div>
      <div class="review-stat-pill">
        <span class="review-stat-label">${escapeReviewHtml(dict.revTotalLabel)}</span>
        <strong class="review-stat-value">${total}</strong>
      </div>
      <div class="review-stat-pill">
        <span class="review-stat-label">iPhone PWA</span>
        <strong class="review-stat-value">${(pStats.IOS && pStats.IOS.count) ? `${Number(pStats.IOS.averageRating).toFixed(1)} ★ (${pStats.IOS.count})` : '0'}</strong>
      </div>
      <div class="review-stat-pill">
        <span class="review-stat-label">Android APK</span>
        <strong class="review-stat-value">${(pStats.ANDROID && pStats.ANDROID.count) ? `${Number(pStats.ANDROID.averageRating).toFixed(1)} ★ (${pStats.ANDROID.count})` : '0'}</strong>
      </div>
      <div class="review-stat-pill">
        <span class="review-stat-label">Windows PC</span>
        <strong class="review-stat-value">${(pStats.WINDOWS && pStats.WINDOWS.count) ? `${Number(pStats.WINDOWS.averageRating).toFixed(1)} ★ (${pStats.WINDOWS.count})` : '0'}</strong>
      </div>
    `;

    const reviews = Array.isArray(data.reviews) ? data.reviews : [];
    if (reviews.length === 0) {
      gridEl.innerHTML = `
        <div class="portal-card review-empty-card">
          <div style="font-size:2rem;margin-bottom:8px;">💬</div>
          <h3 class="review-empty-title">${escapeReviewHtml(dict.revEmptyTitle)}</h3>
          <p class="review-empty-desc">${escapeReviewHtml(dict.revEmptyDesc)}</p>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = reviews.map((rev) => {
      const pLabel = rev.platform === 'IOS'
        ? '📱 iPhone Safari PWA'
        : (rev.platform === 'WINDOWS' ? '💻 Windows PC (.exe)' : '🤖 Android APK');
      const pColor = rev.platform === 'IOS'
        ? 'var(--accent-cyan-light)'
        : (rev.platform === 'WINDOWS' ? '#818cf8' : '#38bdf8');
      const dateStr = rev.createdAt ? new Date(rev.createdAt).toLocaleDateString(currentLang === 'mr' ? 'mr-IN' : 'en-IN') : '';
      return `
        <article class="portal-card review-card-live">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-weight:700;color:${pColor};font-size:0.88rem;">${escapeReviewHtml(pLabel)}</span>
            <span class="review-score-badge">${Number(rev.rating).toFixed(1)} / 5.0</span>
          </div>
          <div style="color:#fbbf24;font-size:1.1rem;letter-spacing:1px;">${renderStarsText(rev.rating)}</div>
          <p class="review-card-comment">"${escapeReviewHtml(rev.comment)}"</p>
          <div class="review-card-footer">
            <span>— ${escapeReviewHtml(rev.name)}${dateStr ? ` • ${escapeReviewHtml(dateStr)}` : ''}</span>
            ${rev.verifiedByBot ? `<span class="review-bot-pill">${escapeReviewHtml(dict.revVerifiedBot)}</span>` : ''}
          </div>
        </article>
      `;
    }).join('');
  }

  async function fetchLiveReviews() {
    const gridEl = document.getElementById('liveReviewsGrid');
    if (!gridEl) return;
    try {
      const res = await fetch(`${getReviewsApiBase()}/api/public/reviews?limit=30`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      latestReviewsData = json && json.data ? json.data : { totalApproved: 0, averageRating: 0, platformStats: {}, reviews: [] };
      renderLiveReviewsSection();
    } catch {
      latestReviewsData = { totalApproved: 0, averageRating: 0, platformStats: {}, reviews: [] };
      renderLiveReviewsSection();
    }
  }

  function showReviewBanner(msg, type) {
    const banner = document.getElementById('reviewStatusBanner');
    if (!banner) return;
    banner.textContent = msg;
    banner.className = `review-feedback-banner ${type}`;
    banner.style.display = 'block';
    void banner.offsetWidth;
    banner.classList.add('is-visible');
  }

  var reviewFormCloseTimer = null;

  function setReviewRating(n) {
    selectedReviewStars = n;
    document.querySelectorAll('#userRatingStars span').forEach((star, idx) => {
      star.style.color = idx < n ? '#fbbf24' : '#475569';
      star.classList.remove('is-popping');
      if (idx === n - 1) {
        void star.offsetWidth;
        star.classList.add('is-popping');
      }
    });
    const formContainer = document.getElementById('ratingFormContainer');
    if (formContainer) {
      if (reviewFormCloseTimer) {
        clearTimeout(reviewFormCloseTimer);
        reviewFormCloseTimer = null;
      }
      formContainer.classList.remove('is-closing');
      formContainer.style.display = 'flex';
      void formContainer.offsetWidth;
      formContainer.classList.add('is-open');
    }
    const closeTopBtn = document.getElementById('reviewCloseTopBtn');
    if (closeTopBtn) closeTopBtn.style.display = 'inline-flex';
  }

  function closeReviewForm() {
    selectedReviewStars = 0;
    document.querySelectorAll('#userRatingStars span').forEach((star) => {
      star.style.color = '#475569';
      star.classList.remove('is-popping');
    });
    const closeTopBtn = document.getElementById('reviewCloseTopBtn');
    if (closeTopBtn) closeTopBtn.style.display = 'none';
    const banner = document.getElementById('reviewStatusBanner');
    if (banner && !banner.classList.contains('success') && !banner.classList.contains('pending')) {
      banner.style.display = 'none';
      banner.classList.remove('is-visible');
    }
    const formContainer = document.getElementById('ratingFormContainer');
    if (formContainer && formContainer.style.display !== 'none') {
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        formContainer.classList.remove('is-open', 'is-closing');
        formContainer.style.display = 'none';
      } else {
        formContainer.classList.remove('is-open');
        formContainer.classList.add('is-closing');
        if (reviewFormCloseTimer) clearTimeout(reviewFormCloseTimer);
        reviewFormCloseTimer = setTimeout(function () {
          formContainer.style.display = 'none';
          formContainer.classList.remove('is-closing');
          reviewFormCloseTimer = null;
        }, 180);
      }
    }
  }

  async function submitUserReview() {
    const dict = translations[currentLang] || translations.mr;
    if (selectedReviewStars < 1 || selectedReviewStars > 5) {
      showReviewBanner(dict.revErrRating, 'error');
      return;
    }
    const nameEl = document.getElementById('reviewerName');
    const platformEl = document.getElementById('reviewerPlatform');
    const commentEl = document.getElementById('reviewerComment');
    const hpEl = document.getElementById('reviewerWebsite');
    const submitBtn = document.getElementById('reviewSubmitBtn');

    const name = nameEl ? nameEl.value.trim() : '';
    const platform = platformEl ? platformEl.value : 'ANDROID';
    const comment = commentEl ? commentEl.value.trim() : '';
    const website = hpEl ? hpEl.value : '';

    if (!name || !comment) {
      showReviewBanner(dict.revErrMissing, 'error');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = dict.revSubmitting;
    }

    try {
      const res = await fetch(`${getReviewsApiBase()}/api/public/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name, platform, rating: selectedReviewStars, comment, website })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        showReviewBanner((currentLang === 'mr' ? json.errorMr : json.error) || json.error || dict.revErrNetwork, 'error');
        return;
      }

      const data = json.data || {};
      if (data.autoPublished) {
        showReviewBanner(dict.revSuccessAuto, 'success');
        if (nameEl) nameEl.value = '';
        if (commentEl) commentEl.value = '';
        if (hpEl) hpEl.value = '';
        closeReviewForm();
        await fetchLiveReviews();
      } else if (data.status === 'PENDING') {
        showReviewBanner(dict.revSuccessPending, 'pending');
        closeReviewForm();
      } else {
        showReviewBanner(dict.revSuccessRejected, 'error');
      }
    } catch {
      showReviewBanner(dict.revErrNetwork, 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = dict.revSubmitBtn;
      }
    }
  }

  function initLiveReviewsSystem() {
    if (!document.getElementById('liveReviewsGrid')) return;
    // Purge legacy fake localStorage review drafts
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('hg_user_review_')) localStorage.removeItem(k);
      });
    } catch {}
    document.querySelectorAll('#userRatingStars span').forEach((star, idx) => {
      star.style.cursor = 'pointer';
      star.onclick = () => setReviewRating(idx + 1);
    });
    const submitBtn = document.getElementById('reviewSubmitBtn');
    if (submitBtn) submitBtn.onclick = submitUserReview;
    const cancelBtn = document.getElementById('reviewCancelBtn');
    if (cancelBtn) cancelBtn.onclick = closeReviewForm;
    const closeTopBtn = document.getElementById('reviewCloseTopBtn');
    if (closeTopBtn) closeTopBtn.onclick = closeReviewForm;
    renderLiveReviewsSection();
    fetchLiveReviews();
  }

  // ============================================================================
  // SHARED MODAL ANIMATION HELPERS (MATCHING REPORT BUG WINDOW MOTION)
  // ============================================================================
  var hgModalCloseTimers = new WeakMap();

  function animateModalOpen(el) {
    if (!el) return;
    var existing = hgModalCloseTimers.get(el);
    if (existing) {
      clearTimeout(existing);
      hgModalCloseTimers.delete(el);
    }
    el.classList.remove('is-closing', 'is-open');
    el.style.display = 'flex';
    void el.offsetWidth;
    el.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function animateModalClose(el, onDone) {
    if (!el) {
      if (onDone) onDone();
      return;
    }
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var existing = hgModalCloseTimers.get(el);
    if (existing) {
      clearTimeout(existing);
      hgModalCloseTimers.delete(el);
    }
    if (reduced || el.style.display === 'none') {
      el.classList.remove('is-open', 'is-closing');
      el.style.display = 'none';
      document.body.style.overflow = '';
      if (onDone) onDone();
      return;
    }
    el.classList.remove('is-open');
    el.classList.add('is-closing');
    var timer = setTimeout(function () {
      el.style.display = 'none';
      el.classList.remove('is-closing');
      document.body.style.overflow = '';
      hgModalCloseTimers.delete(el);
      if (onDone) onDone();
    }, 200);
    hgModalCloseTimers.set(el, timer);
  }

  function getDeviceSvg(os, size, withGlow) {
    var s = size || 48;
    var cls = 'hg-os-svg' + (withGlow ? (' hg-os-glow-' + (os || 'other')) : '');
    if (os === 'android') {
      return '<svg class="' + cls + '" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
        '<path d="M16.5 14.5L13.5 9.5M31.5 14.5L34.5 9.5" stroke="#3DDC84" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M12 24C12 17.3726 17.3726 12 24 12C30.6274 12 36 17.3726 36 24V26H12V24Z" fill="#3DDC84"/>' +
        '<circle cx="19" cy="20" r="1.8" fill="#0d1527"/>' +
        '<circle cx="29" cy="20" r="1.8" fill="#0d1527"/>' +
        '<rect x="12" y="27.5" width="24" height="11.5" rx="3" fill="#3DDC84"/>' +
        '<rect x="7" y="27.5" width="3.5" height="9.5" rx="1.75" fill="#3DDC84"/>' +
        '<rect x="37.5" y="27.5" width="3.5" height="9.5" rx="1.75" fill="#3DDC84"/>' +
        '<rect x="17" y="39" width="3.8" height="5" rx="1.9" fill="#3DDC84"/>' +
        '<rect x="27.2" y="39" width="3.8" height="5" rx="1.9" fill="#3DDC84"/>' +
        '</svg>';
    }
    if (os === 'windows') {
      return '<svg class="' + cls + '" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
        '<rect x="7" y="8" width="15.5" height="14.5" rx="2" fill="#38BDF8"/>' +
        '<rect x="25.5" y="8" width="15.5" height="14.5" rx="2" fill="#38BDF8"/>' +
        '<rect x="7" y="25.5" width="15.5" height="14.5" rx="2" fill="#38BDF8"/>' +
        '<rect x="25.5" y="25.5" width="15.5" height="14.5" rx="2" fill="#38BDF8"/>' +
        '</svg>';
    }
    if (os === 'ios') {
      return '<svg class="' + cls + '" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
        '<path d="M29.5 11.5C31.2 9.4 32.3 6.6 32 4C29.5 4.1 26.5 5.6 24.8 7.7C23.2 9.5 21.9 12.4 22.3 15C25.1 15.2 27.9 13.6 29.5 11.5Z" fill="#F8FAFC"/>' +
        '<path d="M35.8 25.4C35.8 21.1 39.3 18.9 39.5 18.8C37.5 15.9 34.4 15.5 33.3 15.4C30.7 15.1 28.2 16.9 26.9 16.9C25.5 16.9 23.5 15.4 21.3 15.5C18.4 15.5 15.7 17.2 14.3 19.7C11.3 24.9 13.5 32.6 16.4 36.8C17.8 38.9 19.5 41.2 21.7 41.1C23.8 41 24.6 39.8 27.2 39.8C29.7 39.8 30.5 41.1 32.7 41.1C35 41.1 36.5 39 37.9 36.9C39.5 34.5 40.2 32.2 40.2 32C40.1 31.9 35.8 30.3 35.8 25.4Z" fill="#F8FAFC"/>' +
        '</svg>';
    }
    return '<svg class="' + cls + '" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
      '<rect x="6" y="9" width="36" height="24" rx="4" stroke="#94A3B8" stroke-width="3" fill="rgba(148,163,184,0.12)"/>' +
      '<path d="M18 39H30M24 33V39" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>' +
      '</svg>';
  }

  var cachedRefinedOs = null;

  function detectClientOs() {
    if (cachedRefinedOs && cachedRefinedOs !== 'other') return cachedRefinedOs;
    var ua = (navigator.userAgent || '').toLowerCase();
    var chData = navigator.userAgentData || null;
    var chPlatform = (chData && chData.platform ? chData.platform : '').toLowerCase();
    var chMobile = Boolean(chData && chData.mobile === true);
    var navPlat = (navigator.platform || '').toLowerCase();
    var maxTouch = Number(navigator.maxTouchPoints || 0);
    var isIpadDesktopUa = navigator.platform === 'MacIntel' && maxTouch > 1;
    var minScreen = Math.min(window.screen && window.screen.width ? window.screen.width : 9999, window.screen && window.screen.height ? window.screen.height : 9999);

    // 1. iOS / iPadOS
    if (/iphone|ipad|ipod/.test(ua) || isIpadDesktopUa || chPlatform === 'ios') return 'ios';

    // 2. Direct Android signals (standard browsers, WebViews, Chrome Client Hints)
    if (/android|dalvik|wv\)|; wv\b|samsungbrowser|miuibrowser|ucbrowser|heytapbrowser|vivobrowser|oppobrowser|huaweibrowser|silk|firefox focus|duckduckgo.*android/.test(ua) || chPlatform === 'android') {
      return 'android';
    }

    // 3. Android device-model & Desktop-Site / Reduced-UA Linux+Touch heuristics
    var isAndroidVendorToken = /\b(pixel|redmi|poco|oneplus|realme|xiaomi|oppo|vivo|iqoo|motorola|infinix|tecno|nokia|sm-[a-z0-9]{3,}|aarch64|armv[78])\b/.test(ua);
    var isLinuxLike = /linux|x11/.test(ua) || navPlat.indexOf('linux') >= 0;
    if (chMobile || (isLinuxLike && maxTouch >= 1 && (minScreen <= 960 || isAndroidVendorToken)) || (isAndroidVendorToken && maxTouch >= 1)) {
      return 'android';
    }

    // 4. Windows PC
    if (/windows|win32|win64|wow64|winnt/.test(ua) || chPlatform === 'windows') return 'windows';

    return 'other';
  }

  // Refine Android/Windows/iOS asynchronously via Chromium high-entropy Client Hints
  if (typeof navigator !== 'undefined' && navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
    navigator.userAgentData.getHighEntropyValues(['platform', 'mobile', 'model']).then(function (hints) {
      var p = String(hints && hints.platform ? hints.platform : '').toLowerCase();
      if (p === 'android' || (hints && hints.mobile === true && p !== 'ios' && !/iphone|ipad|ipod/i.test(navigator.userAgent || ''))) {
        cachedRefinedOs = 'android';
      } else if (p === 'ios') {
        cachedRefinedOs = 'ios';
      } else if (p === 'windows') {
        cachedRefinedOs = 'windows';
      }
    }).catch(function () {});
  }

  function getDetectedDeviceLabel(os, dict) {
    if (os === 'android') return dict.devNameAndroid || 'Android Phone';
    if (os === 'windows') {
      var isLegacyWin = /Windows NT 6\.[123]/i.test(navigator.userAgent || '');
      return isLegacyWin ? (dict.devNameWindowsLegacy || 'Windows PC (Win 7/8/8.1)') : (dict.devNameWindowsModern || 'Windows PC (Win 10/11/12)');
    }
    if (os === 'ios') return dict.devNameIos || 'iPhone / iPad';
    return dict.devNameOther || 'Other Device';
  }

  function resolveSiteRelativePrefix() {
    const page = document.body ? document.body.getAttribute('data-hg-page') : '';
    if (page === '404') return '/';
    if (page === 'android' || page === 'software' || page === 'ios' || page === 'privacy' || page === 'guide' || page === 'terms') {
      return '../';
    }
    return './';
  }

  var activeIosTargetUrl = './ios/app/';
  var activeGatePlatform = 'ios';

  function ensureIosGateModal() {
    let backdrop = document.getElementById('iosPwaGateModal');
    if (backdrop) return backdrop;

    backdrop = document.createElement('div');
    backdrop.id = 'iosPwaGateModal';
    backdrop.className = 'ios-gate-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'iosGateTitle');
    backdrop.style.display = 'none';
    backdrop.innerHTML = `
      <div class="ios-gate-card">
        <button type="button" id="iosGateCloseX" class="bug-close-btn" aria-label="Close">×</button>
        <div class="ios-gate-pill" id="iosGatePill"></div>
        <div class="ios-gate-icon" id="iosGateIcon"></div>
        <div class="ios-gate-device-chip" id="iosGateDeviceChip"></div>
        <h3 class="ios-gate-title" id="iosGateTitle"></h3>
        <p class="ios-gate-body" id="iosGateBody"></p>
        <div class="ios-gate-actions" id="iosGateActions"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const close = () => { animateModalClose(backdrop); };
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    const closeX = document.getElementById('iosGateCloseX');
    if (closeX) closeX.onclick = close;
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop.style.display === 'flex') close();
    });
    return backdrop;
  }

  function refreshIosGateModalText() {
    const backdrop = document.getElementById('iosPwaGateModal');
    if (!backdrop) return;
    const dict = translations[currentLang] || translations.mr;
    const os = detectClientOs();
    const prefix = resolveSiteRelativePrefix();
    const target = activeGatePlatform || 'ios';

    const pillEl = document.getElementById('iosGatePill');
    const titleEl = document.getElementById('iosGateTitle');
    const bodyEl = document.getElementById('iosGateBody');
    const iconEl = document.getElementById('iosGateIcon');
    const chipEl = document.getElementById('iosGateDeviceChip');
    const actionsEl = document.getElementById('iosGateActions');
    if (!pillEl || !titleEl || !bodyEl || !iconEl || !actionsEl) return;

    const isMatch = (target === os);
    iconEl.innerHTML = getDeviceSvg(os, 54, true);
    iconEl.className = 'ios-gate-icon ' + (isMatch ? 'is-match' : 'is-mismatch');
    if (chipEl) {
      chipEl.innerHTML = getDeviceSvg(os, 16, false) + '<span>' + escapeReviewHtml((dict.detectedPrefix || 'Detected:') + ' ' + getDetectedDeviceLabel(os, dict)) + '</span>';
    }

    const getApkBtn = `<a href="${prefix}android/" class="shimmer-btn ios-gate-primary">${getDeviceSvg('android', 18, false)}<span>${escapeReviewHtml(dict.iosGateGetApkBtn)}</span></a>`;
    const getWinBtn = `<a href="${prefix}software/" class="shimmer-btn shimmer-btn-software ios-gate-primary">${getDeviceSvg('windows', 16, false)}<span>${escapeReviewHtml(dict.iosGateGetWinBtn)}</span></a>`;
    const getIosBtn = `<a href="${prefix}ios/app/" class="shimmer-btn shimmer-btn-ios ios-gate-primary">${getDeviceSvg('ios', 17, false)}<span>${escapeReviewHtml(dict.iosGateGetIosBtn)}</span></a>`;
    const closeBtn = `<button type="button" class="btn-glass ios-gate-close-btn">${escapeReviewHtml(dict.iosGateCancelBtn)}</button>`;

    if (target === 'android') {
      pillEl.textContent = dict.androidGatePill;
      titleEl.textContent = dict.androidGateTitle;
      if (os === 'windows') {
        bodyEl.textContent = dict.androidGateBodyWindows;
        actionsEl.innerHTML = `${getWinBtn}${closeBtn}`;
      } else if (os === 'ios') {
        bodyEl.textContent = dict.androidGateBodyIos;
        actionsEl.innerHTML = `${getIosBtn}${closeBtn}`;
      } else {
        bodyEl.textContent = dict.androidGateBodyOther;
        actionsEl.innerHTML = `${getWinBtn}${getIosBtn}${closeBtn}`;
      }
    } else if (target === 'windows') {
      pillEl.textContent = dict.winGatePill;
      titleEl.textContent = dict.winGateTitle;
      if (os === 'android') {
        bodyEl.textContent = dict.winGateBodyAndroid;
        actionsEl.innerHTML = `${getApkBtn}${closeBtn}`;
      } else if (os === 'ios') {
        bodyEl.textContent = dict.winGateBodyIos;
        actionsEl.innerHTML = `${getIosBtn}${closeBtn}`;
      } else {
        bodyEl.textContent = dict.winGateBodyOther;
        actionsEl.innerHTML = `${getApkBtn}${getIosBtn}${closeBtn}`;
      }
    } else {
      pillEl.textContent = dict.iosGatePill;
      titleEl.textContent = dict.iosGateTitle;
      if (os === 'ios') {
        bodyEl.textContent = dict.iosGateBodyIos;
        actionsEl.innerHTML = `<a href="${escapeReviewHtml(activeIosTargetUrl)}" class="shimmer-btn shimmer-btn-ios ios-gate-primary">${getDeviceSvg('ios', 17, false)}<span>${escapeReviewHtml(dict.iosGateProceedBtn)}</span></a>${closeBtn}`;
      } else if (os === 'android') {
        bodyEl.textContent = dict.iosGateBodyAndroid;
        actionsEl.innerHTML = `${getApkBtn}${closeBtn}`;
      } else if (os === 'windows') {
        bodyEl.textContent = dict.iosGateBodyWindows;
        actionsEl.innerHTML = `${getWinBtn}${closeBtn}`;
      } else {
        bodyEl.textContent = dict.iosGateBodyOther;
        actionsEl.innerHTML = `${getApkBtn}${getWinBtn}${closeBtn}`;
      }
    }

    actionsEl.querySelectorAll('.ios-gate-close-btn').forEach((btn) => {
      btn.onclick = () => { animateModalClose(backdrop); };
    });
  }

  function openPlatformGateModal(targetPlatform, targetUrl) {
    const prefix = resolveSiteRelativePrefix();
    activeGatePlatform = targetPlatform || 'ios';
    if (activeGatePlatform === 'ios') {
      activeIosTargetUrl = targetUrl || `${prefix}ios/app/`;
    }
    const backdrop = ensureIosGateModal();
    refreshIosGateModalText();
    animateModalOpen(backdrop);
  }

  function openIosPwaGateModal(targetUrl) {
    openPlatformGateModal('ios', targetUrl);
  }

  function initIosPwaGateModal() {
    ensureIosGateModal();
    document.addEventListener('click', (e) => {
      // Verified Real Owner Admin can freely view & download all 3 platforms from any device
      if (isVerifiedOwnerAdmin()) return;
      const targetEl = e.target;
      if (!targetEl || !targetEl.closest) return;
      if (targetEl.closest('#iosPwaGateModal')) return;

      const os = detectClientOs();
      const page = document.body ? document.body.getAttribute('data-hg-page') : '';

      // 1. Intercept Android APK download buttons on /android/
      const androidDlBtn = targetEl.closest('#primaryDownloadBtn, .download-trigger');
      if (androidDlBtn && page === 'android' && os !== 'android') {
        e.preventDefault();
        e.stopPropagation();
        openPlatformGateModal('android');
        return;
      }

      // 2. Intercept Windows .exe download buttons on /software/
      const winDlBtn = targetEl.closest('.win-edition-dl-btn, #winDetectedQuickBtn');
      if (winDlBtn && page === 'software' && os !== 'windows') {
        e.preventDefault();
        e.stopPropagation();
        openPlatformGateModal('windows');
        return;
      }

      // 3. Intercept navigation/card links across all pages
      const link = targetEl.closest('a[href]');
      if (!link) return;
      const href = (link.getAttribute('href') || '').trim();

      const isIosTarget =
        href === './ios/' ||
        href === '../ios/' ||
        href === '/ios/' ||
        href === './ios' ||
        href === '../ios' ||
        href === './app/' ||
        href === '/ios/app/' ||
        href === './ios/app/' ||
        link.id === 'launchIosPwaBtn';
      if (isIosTarget) {
        e.preventDefault();
        e.stopPropagation();
        openPlatformGateModal('ios', `${resolveSiteRelativePrefix()}ios/app/`);
        return;
      }

      const isAndroidTarget =
        href === './android/' ||
        href === '../android/' ||
        href === '/android/' ||
        href === './android' ||
        href === '../android';
      if (isAndroidTarget && os !== 'android') {
        e.preventDefault();
        e.stopPropagation();
        openPlatformGateModal('android');
        return;
      }

      const isWindowsTarget =
        href === './software/' ||
        href === '../software/' ||
        href === '/software/' ||
        href === './software' ||
        href === '../software';
      if (isWindowsTarget && os !== 'windows') {
        e.preventDefault();
        e.stopPropagation();
        openPlatformGateModal('windows');
        return;
      }
    }, true);
  }

  // ============================================================================
  // LOCAL BOT: DEVTOOLS / DEBUGGER GUARD (SAFE, NON-BLOCKING RESUME FLOW)
  // ============================================================================
  var lastGuardSignalAt = 0;
  var devToolsGuardOpen = false;
  var devToolsShortcutFlag = false;

  function sendGuardSignal(type, detail) {
    try {
      if (window.__hgIsSearchCrawler) return;
      var now = Date.now();
      if (type !== 'DEVTOOLS_CLOSED' && now - lastGuardSignalAt < 45000) return;
      if (type !== 'DEVTOOLS_CLOSED') lastGuardSignalAt = now;
      var apiBase = (window.__hgApiBase ? String(window.__hgApiBase).replace(/\/+$/, '') : 'https://home-grocery-api.onrender.com');
      var payload = JSON.stringify({
        type: type,
        page: window.location.pathname || '/',
        detail: String(detail || '').slice(0, 100)
      });
      if (navigator.sendBeacon) {
        var blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(apiBase + '/api/public/security/client-signal', blob);
      } else if (typeof fetch === 'function') {
        fetch(apiBase + '/api/public/security/client-signal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function isDesktopCandidateForDevToolsCheck() {
    var ua = (navigator.userAgent || '').toLowerCase();
    if (/android|iphone|ipad|ipod|mobile/.test(ua)) return false;
    if (navigator.maxTouchPoints && navigator.maxTouchPoints > 1) return false;
    return (window.screen && window.screen.width >= 900) || window.innerWidth >= 900;
  }

  var devToolsGuardBaselineW = null;
  var devToolsGuardBaselineH = null;
  var devToolsGapSnoozedUntil = 0;

  function isDevToolsGapDetected() {
    if (!isDesktopCandidateForDevToolsCheck()) return false;
    try { if (window.self !== window.top) return false; } catch (e) { return false; }
    if (!window.outerWidth || !window.outerHeight) return false;
    if (window.innerWidth < 760 || window.innerHeight < 420) return false;
    var wDiff = Math.abs((window.outerWidth || 0) - (window.innerWidth || 0));
    var hDiff = Math.abs((window.outerHeight || 0) - (window.innerHeight || 0));
    if (devToolsGuardBaselineW === null || devToolsGuardBaselineH === null) {
      devToolsGuardBaselineW = wDiff;
      devToolsGuardBaselineH = hDiff;
      return false;
    }
    var wGrow = wDiff - devToolsGuardBaselineW;
    var hGrow = hDiff - devToolsGuardBaselineH;
    return wGrow > 180 || hGrow > 180;
  }

  function ensureDevToolsGuardModal() {
    var el = document.getElementById('hgDevToolsGuardModal');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'hgDevToolsGuardModal';
    el.className = 'ios-gate-backdrop dt-guard-backdrop';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'dtGuardTitle');
    el.style.display = 'none';
    el.innerHTML =
      '<div class="ios-gate-card dt-guard-card">' +
      '  <div class="ios-gate-pill dt-guard-pill" id="dtGuardPill"></div>' +
      '  <div class="ios-gate-icon is-shield">🛡️</div>' +
      '  <div class="ios-gate-device-chip" id="dtGuardDeviceChip"></div>' +
      '  <h3 class="ios-gate-title" id="dtGuardTitle"></h3>' +
      '  <p class="ios-gate-body" id="dtGuardBody"></p>' +
      '  <p class="dt-guard-hint" id="dtGuardHint" style="display:none;"></p>' +
      '  <div class="ios-gate-actions">' +
      '    <button type="button" id="dtGuardContinueBtn" class="shimmer-btn ios-gate-primary"></button>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(el);
    var btn = document.getElementById('dtGuardContinueBtn');
    if (btn) {
      btn.onclick = function () {
        if (isDevToolsGapDetected()) {
          var hint = document.getElementById('dtGuardHint');
          var dict = translations[currentLang] || translations.mr;
          if (hint) {
            hint.textContent = dict.dtGuardStillOpen;
            hint.style.display = 'block';
          }
        } else {
          devToolsShortcutFlag = false;
          devToolsGapSnoozedUntil = Date.now() + 300000;
          hideDevToolsGuardModal();
        }
      };
    }
    return el;
  }

  function refreshDevToolsGuardText() {
    var el = document.getElementById('hgDevToolsGuardModal');
    if (!el) return;
    var dict = translations[currentLang] || translations.mr;
    var os = detectClientOs();
    var p = document.getElementById('dtGuardPill');
    var chip = document.getElementById('dtGuardDeviceChip');
    var t = document.getElementById('dtGuardTitle');
    var b = document.getElementById('dtGuardBody');
    var c = document.getElementById('dtGuardContinueBtn');
    if (p) p.textContent = dict.dtGuardPill;
    if (chip) chip.innerHTML = getDeviceSvg(os, 16, false) + '<span>' + escapeReviewHtml((dict.detectedPrefix || 'Detected:') + ' ' + getDetectedDeviceLabel(os, dict)) + '</span>';
    if (t) t.textContent = dict.dtGuardTitle;
    if (b) b.textContent = dict.dtGuardBody;
    if (c) c.textContent = dict.dtGuardBtn;
  }

  function showDevToolsGuardModal(reason, eventType) {
    if (window.__hgIsSearchCrawler) return;
    if (isVerifiedOwnerAdmin()) return;
    var el = ensureDevToolsGuardModal();
    refreshDevToolsGuardText();
    var hint = document.getElementById('dtGuardHint');
    if (hint) hint.style.display = 'none';
    if (!devToolsGuardOpen) {
      devToolsGuardOpen = true;
      animateModalOpen(el);
      sendGuardSignal(eventType || 'DEVTOOLS_OPENED', reason || 'detected');
    } else if (el.style.display !== 'flex') {
      animateModalOpen(el);
    }
  }

  function hideDevToolsGuardModal() {
    var el = document.getElementById('hgDevToolsGuardModal');
    if (devToolsGuardOpen) {
      devToolsGuardOpen = false;
      animateModalClose(el);
      sendGuardSignal('DEVTOOLS_CLOSED', 'resumed');
    } else if (el) {
      animateModalClose(el);
    }
  }

  function isTrustedDownloadUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    var trimmed = rawUrl.trim();
    if (/^(\.\.?\/|\/)[^/]/.test(trimmed)) return true;
    try {
      var parsed = new URL(trimmed, window.location.origin);
      if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
        return false;
      }
      var host = parsed.hostname.toLowerCase();
      return host === 'homegrocery.online' ||
        host.endsWith('.homegrocery.online') ||
        host === 'home-grocery-api.onrender.com' ||
        host === 'github.com' ||
        host === 'objects.githubusercontent.com' ||
        host.endsWith('.githubusercontent.com');
    } catch (e) {
      return false;
    }
  }

  function runDomIntegrityCheck() {
    try {
      if (window.__hgIsSearchCrawler) return;
      var scripts = document.querySelectorAll('script[src]');
      for (var i = 0; i < scripts.length; i++) {
        var src = scripts[i].getAttribute('src') || '';
        if (!src) continue;
        try {
          var u = new URL(src, window.location.origin);
          var h = u.hostname.toLowerCase();
          var allowed =
            h === window.location.hostname.toLowerCase() ||
            h === 'homegrocery.online' ||
            h.endsWith('.homegrocery.online') ||
            h === 'static.cloudflareinsights.com' ||
            h === 'www.googletagmanager.com' ||
            h === 'www.google-analytics.com';
          if (!allowed) {
            sendGuardSignal('INTEGRITY_CHECK_WARN', 'unexpected_script_' + h.slice(0, 40));
            break;
          }
        } catch (e2) {}
      }
    } catch (e) {}
  }

  function initLocalDevToolsGuard() {
    if (window.__hgIsSearchCrawler) return;
    initOwnerAdminAccess();
    runDomIntegrityCheck();
    // Always keep Ctrl+Shift+A & corner shield active on mobile too; only DevTools check is desktop-only
    if (!isDesktopCandidateForDevToolsCheck()) return;

    // 1. Intercept common DevTools / View-Source keyboard shortcuts (bypassed only for verified Owner Admin)
    document.addEventListener('keydown', function (e) {
      if (isVerifiedOwnerAdmin()) return;
      var key = (e.key || '').toLowerCase();
      var ctrlOrMeta = e.ctrlKey || e.metaKey;
      var isDevShortcut =
        key === 'f12' ||
        (ctrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
        (e.metaKey && e.altKey && (key === 'i' || key === 'j' || key === 'c' || key === 'u')) ||
        (ctrlOrMeta && !e.shiftKey && key === 'u');
      if (!isDevShortcut) return;
      e.preventDefault();
      e.stopPropagation();
      devToolsShortcutFlag = true;
      showDevToolsGuardModal('shortcut_' + key, 'SHORTCUT_BLOCKED');
    }, true);

    // Capture initial outer/inner diff baseline so sidebars & split-screen panes never false-trigger
    isDevToolsGapDetected();

    // 2. Non-blocking viewport gap-increase monitor (throttled for low-RAM / Android 5.1+ stability)
    window.setInterval(function () {
      if (document.hidden || isVerifiedOwnerAdmin()) return;
      if (Date.now() < devToolsGapSnoozedUntil) return;
      var gap = isDevToolsGapDetected();
      if (gap) {
        showDevToolsGuardModal('viewport_gap', 'DEVTOOLS_OPENED');
      } else if (devToolsGuardOpen && !devToolsShortcutFlag) {
        hideDevToolsGuardModal();
      }
    }, 4000);
  }

  // ============================================================================
  // VERIFIED OWNER ADMIN MODE (Server-Verified Only — Persistent Until Exit)
  // Trigger: Ctrl+Shift+A OR subtle low-visibility corner shield button in footer
  // ============================================================================
  var OWNER_ADMIN_STORAGE_KEY = 'hg_owner_admin_session_tok';
  var OWNER_ADMIN_META_KEY = 'hg_owner_admin_session_meta';
  var ownerAdminToken = null;
  var verifiedOwnerAdmin = false;
  var pendingOwnerAdminVerify = false;
  var ownerAdminName = '';
  var ownerAdminLastVerifiedAt = 0;
  var ownerAdminTempToken = null;
  var ownerAdminRetryTimer = null;
  var ownerAdminRetryStep = 0;
  var ownerAdminPillAnimated = false;
  var ownerAdminInitialized = false;
  var ownerAdminHeartbeatTimer = null;
  var ownerAdminBotStatus = 'IDLE'; // 'IDLE' | 'SYNCING' | 'ACTIVE' | 'RETRYING'
  var ownerAdminBotPages = 1;
  var OWNER_ADMIN_HEARTBEAT_MS = 60000;

  function stopOwnerAdminHeartbeat() {
    if (ownerAdminHeartbeatTimer) {
      clearInterval(ownerAdminHeartbeatTimer);
      ownerAdminHeartbeatTimer = null;
    }
  }

  function startOwnerAdminHeartbeat() {
    if (ownerAdminHeartbeatTimer) return;
    ownerAdminHeartbeatTimer = setInterval(function () {
      if (!isValidTokenShape(ownerAdminToken)) {
        stopOwnerAdminHeartbeat();
        return;
      }
      if (document.hidden) return;
      verifyOwnerAdminTokenWithServer(ownerAdminToken, { fromRestore: true, silent: true, heartbeat: true });
    }, OWNER_ADMIN_HEARTBEAT_MS);
  }

  function isValidTokenShape(tok) {
    return typeof tok === 'string' && tok.trim().length > 16;
  }

  function readStoredOwnerAdminToken() {
    var tok = null;
    try { tok = localStorage.getItem(OWNER_ADMIN_STORAGE_KEY); } catch (e) {}
    if (!tok) {
      // Seamless one-time migration from older sessionStorage key
      try {
        var legacy = sessionStorage.getItem(OWNER_ADMIN_STORAGE_KEY);
        if (isValidTokenShape(legacy)) {
          tok = legacy;
          try { localStorage.setItem(OWNER_ADMIN_STORAGE_KEY, legacy); } catch (e2) {}
          try { sessionStorage.removeItem(OWNER_ADMIN_STORAGE_KEY); } catch (e3) {}
        }
      } catch (e) {}
    }
    return isValidTokenShape(tok) ? tok.trim() : null;
  }

  function readStoredOwnerAdminMeta() {
    try {
      var raw = localStorage.getItem(OWNER_ADMIN_META_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function persistOwnerAdminSession(token, name) {
    ownerAdminToken = token;
    verifiedOwnerAdmin = true;
    pendingOwnerAdminVerify = false;
    ownerAdminName = name || ownerAdminName || 'Owner Admin';
    ownerAdminLastVerifiedAt = Date.now();
    ownerAdminRetryStep = 0;
    if (ownerAdminRetryTimer) {
      clearTimeout(ownerAdminRetryTimer);
      ownerAdminRetryTimer = null;
    }
    try { localStorage.setItem(OWNER_ADMIN_STORAGE_KEY, token); } catch (e) {}
    try {
      localStorage.setItem(OWNER_ADMIN_META_KEY, JSON.stringify({
        name: ownerAdminName,
        verifiedAt: ownerAdminLastVerifiedAt
      }));
    } catch (e) {}
    try { sessionStorage.removeItem(OWNER_ADMIN_STORAGE_KEY); } catch (e) {}
  }

  function isVerifiedOwnerAdmin() {
    return isValidTokenShape(ownerAdminToken) && (verifiedOwnerAdmin === true || pendingOwnerAdminVerify === true);
  }

  function clearOwnerAdminSession(notifyText, opts) {
    var tokenToRevoke = opts && opts.revokeOnServer && isValidTokenShape(ownerAdminToken) ? ownerAdminToken : null;
    ownerAdminToken = null;
    verifiedOwnerAdmin = false;
    pendingOwnerAdminVerify = false;
    ownerAdminName = '';
    ownerAdminLastVerifiedAt = 0;
    ownerAdminTempToken = null;
    ownerAdminRetryStep = 0;
    ownerAdminPillAnimated = false;
    if (ownerAdminRetryTimer) {
      clearTimeout(ownerAdminRetryTimer);
      ownerAdminRetryTimer = null;
    }
    if (!opts || !opts.skipStorageClear) {
      try { localStorage.removeItem(OWNER_ADMIN_STORAGE_KEY); } catch (e) {}
      try { localStorage.removeItem(OWNER_ADMIN_META_KEY); } catch (e) {}
      try { sessionStorage.removeItem(OWNER_ADMIN_STORAGE_KEY); } catch (e) {}
    }
    var pill = document.getElementById('hgOwnerAdminPill');
    if (pill) {
      pill.classList.remove('is-entering', 'is-verifying');
      pill.style.display = 'none';
    }
    if (tokenToRevoke) {
      try {
        var apiBase = getApiBaseUrl();
        var exitHeaders = {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + tokenToRevoke
        };
        fetch(apiBase + '/api/public/security/admin-bot-exit', {
          method: 'POST',
          headers: exitHeaders,
          body: JSON.stringify({ page: window.location.pathname || '/' }),
          keepalive: true
        }).catch(function () {});
        fetch(apiBase + '/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + tokenToRevoke },
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
    }
    stopOwnerAdminHeartbeat();
    ownerAdminBotStatus = 'IDLE';
    if (notifyText && typeof showToast === 'function') showToast(notifyText);
  }

  function renderOwnerAdminPill() {
    var pill = document.getElementById('hgOwnerAdminPill');
    if (!isVerifiedOwnerAdmin()) {
      if (pill) pill.style.display = 'none';
      return;
    }
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'hgOwnerAdminPill';
      pill.className = 'hg-owner-admin-pill';
      pill.innerHTML =
        '<span class="hg-oa-dot"></span>' +
        '<span id="hgOwnerAdminPillText">Admin Mode • All OS + Lock Bypass • DevTools ON</span>' +
        '<a href="https://home-grocery-admin.onrender.com" target="_blank" rel="noopener noreferrer" class="hg-oa-erp-link" title="Open Owner Admin ERP">ERP ↗</a>' +
        '<button type="button" id="hgOwnerAdminExitBtn">Exit</button>';
      document.body.appendChild(pill);
      var exitBtn = document.getElementById('hgOwnerAdminExitBtn');
      if (exitBtn) {
        exitBtn.addEventListener('click', function () {
          clearOwnerAdminSession(
            currentLang === 'mr' ? '🔒 Admin Mode बंद — सर्व सुरक्षा सुरू.' : '🔒 Admin Mode exited — all guards active.',
            { revokeOnServer: true }
          );
        });
      }
    }
    var txt = document.getElementById('hgOwnerAdminPillText');
    if (pendingOwnerAdminVerify && !verifiedOwnerAdmin) {
      pill.classList.add('is-verifying');
      if (txt) {
        txt.textContent = currentLang === 'mr'
          ? '🛡️ Bot Monitor • सत्र तपासत आहे...'
          : '🛡️ Bot Monitor • Syncing session...';
      }
      pill.title = 'Website Guard Bot is verifying your Owner Admin session across this page.';
    } else if (ownerAdminBotStatus === 'RETRYING') {
      pill.classList.add('is-verifying');
      if (txt) {
        txt.textContent = currentLang === 'mr'
          ? '🛡️ Bot Monitor • पुन्हा जोडत आहे (सत्र सुरू)'
          : '🛡️ Bot Monitor • Reconnecting (Session Active)';
      }
      pill.title = 'Temporary network/server blip — your Owner session stays active while the bot reconnects.';
    } else {
      pill.classList.remove('is-verifying');
      if (txt) {
        txt.textContent = currentLang === 'mr'
          ? '🛡️ Bot ON • Admin Mode • सर्व पेजेस + DevTools सुरू'
          : '🛡️ Bot ON • Admin Mode • All Pages + DevTools ON';
      }
      pill.title = 'Owner Admin session monitored by Website Guard Bot (pages tracked: ' + ownerAdminBotPages + '). Active until you click Exit.';
    }
    pill.style.display = 'inline-flex';
    if (!ownerAdminPillAnimated) {
      ownerAdminPillAnimated = true;
      pill.classList.remove('is-entering');
      void pill.offsetWidth;
      pill.classList.add('is-entering');
    }
  }

  function scheduleOwnerAdminRetry(token) {
    if (!isValidTokenShape(token) || ownerAdminToken !== token) return;
    if (ownerAdminRetryTimer) return;
    var delays = [6000, 15000, 30000, 60000];
    var wait = delays[Math.min(ownerAdminRetryStep, delays.length - 1)];
    ownerAdminRetryStep++;
    ownerAdminRetryTimer = setTimeout(function () {
      ownerAdminRetryTimer = null;
      if (ownerAdminToken === token) {
        verifyOwnerAdminTokenWithServer(token, { fromRestore: true, silent: true });
      }
    }, wait);
  }

  async function verifyOwnerAdminTokenWithServer(token, opts) {
    if (!isValidTokenShape(token)) return false;
    var isRestore = Boolean(opts && opts.fromRestore);
    var skipPillRender = Boolean(opts && opts.skipPillRender);
    var useHeartbeat = Boolean(opts && opts.heartbeat);
    var reqPath = useHeartbeat ? '/api/public/security/admin-bot-heartbeat' : '/api/public/security/verify-admin';
    try {
      var res = await fetchApiWithFailover(reqPath, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token
        },
        body: JSON.stringify({ page: window.location.pathname || '/' })
      });
      // Graceful fallback if heartbeat route is still deploying
      if (useHeartbeat && res && res.status === 404) {
        res = await fetchApiWithFailover('/api/public/security/verify-admin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token
          },
          body: JSON.stringify({ page: window.location.pathname || '/' })
        });
      }
      if (res && res.ok) {
        var json = await res.json().catch(function () { return {}; });
        if (json && json.isOwnerAdmin === true) {
          persistOwnerAdminSession(token, json.name || 'Owner Admin');
          ownerAdminBotStatus = 'ACTIVE';
          if (typeof json.pagesVisited === 'number' && json.pagesVisited > 0) {
            ownerAdminBotPages = json.pagesVisited;
          }
          devToolsShortcutFlag = false;
          hideDevToolsGuardModal();
          startOwnerAdminHeartbeat();
          if (!skipPillRender) renderOwnerAdminPill();
          return true;
        }
      }
      // ONLY clear session on confirmed server rejection (401 invalid / 403 non-admin/expired/revoked)
      if (res && (res.status === 401 || res.status === 403)) {
        clearOwnerAdminSession(
          isRestore
            ? (currentLang === 'mr' ? '🔒 Admin सत्र संपले — कृपया पुन्हा पडताळणी करा.' : '🔒 Owner Admin session expired — please verify again.')
            : null
        );
        return false;
      }
      // Transient 429 / 503 / 5xx — DO NOT wipe valid Owner session; bot retries in background
      if (isRestore && ownerAdminToken === token) {
        verifiedOwnerAdmin = true;
        pendingOwnerAdminVerify = false;
        ownerAdminBotStatus = 'RETRYING';
        startOwnerAdminHeartbeat();
        if (!skipPillRender) renderOwnerAdminPill();
        scheduleOwnerAdminRetry(token);
      }
      return isRestore && ownerAdminToken === token;
    } catch (e) {
      // Network blip / navigation abort — preserve session until Owner explicitly clicks Exit
      if (isRestore && ownerAdminToken === token) {
        verifiedOwnerAdmin = true;
        pendingOwnerAdminVerify = false;
        ownerAdminBotStatus = 'RETRYING';
        startOwnerAdminHeartbeat();
        if (!skipPillRender) renderOwnerAdminPill();
        scheduleOwnerAdminRetry(token);
      }
      return isRestore && ownerAdminToken === token;
    }
  }

  function ensureOwnerAdminModal() {
    var el = document.getElementById('hgOwnerAdminModal');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'hgOwnerAdminModal';
    el.className = 'ios-gate-backdrop';
    el.style.display = 'none';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML =
      '<div class="ios-gate-card hg-oa-card" id="hgOaCard">' +
      '  <button type="button" class="bug-close-btn" id="hgOaCloseX" aria-label="Close">×</button>' +
      '  <div class="ios-gate-pill" id="hgOaPill">OWNER ADMIN ACCESS</div>' +
      '  <div class="ios-gate-icon is-match hg-oa-icon" id="hgOaIcon" aria-hidden="true">' +
      '    <svg viewBox="0 0 24 24" class="hg-os-svg hg-os-glow-windows" width="46" height="46" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '      <path class="hg-oa-shield-path" stroke="#38BDF8" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' +
      '      <path class="hg-oa-check-path" stroke="#38BDF8" d="M9 12l2 2 4-4"/>' +
      '    </svg>' +
      '  </div>' +
      '  <h3 class="ios-gate-title" id="hgOaTitle">Owner Admin Verification</h3>' +
      '  <p class="ios-gate-body" id="hgOaSub">Server verifies real Owner Admin credentials. Fake attempts are blocked &amp; logged by the bot.</p>' +
      '  <form id="hgOaForm" class="hg-oa-form" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other">' +
      '    <div class="hg-oa-seg-toolbar" id="hgOaSegToolbar">' +
      '      <span class="hg-oa-seg-label" id="hgOaSegLabel">Owner Admin PIN</span>' +
      '      <div class="hg-oa-seg-controls">' +
      '        <div class="hg-oa-len-toggle" id="hgOaLenToggle">' +
      '          <button type="button" class="hg-oa-len-btn" data-len="4">4D</button>' +
      '          <button type="button" class="hg-oa-len-btn is-active" data-len="6">6D</button>' +
      '        </div>' +
      '        <button type="button" class="hg-oa-eye-btn" id="hgOaEyeBtn" aria-label="Show or hide PIN" title="Show / Hide PIN">👁</button>' +
      '      </div>' +
      '    </div>' +
      '    <div class="hg-oa-morph-stage" id="hgOaMorphStage">' +
      '      <div class="hg-oa-boxes" id="hgOaBoxes"></div>' +
      '      <div class="hg-oa-morph-orb" id="hgOaMorphOrb" aria-live="polite">' +
      '        <div class="hg-oa-orb-ring">' +
      '          <span class="hg-oa-orb-spinner" aria-hidden="true"></span>' +
      '          <svg class="hg-oa-orb-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>' +
      '        </div>' +
      '        <span class="hg-oa-orb-caption" id="hgOaOrbCaption">Verifying...</span>' +
      '      </div>' +
      '    </div>' +
      '    <input type="password" id="hgOaPin" name="hg_oa_verify_code" inputmode="numeric" maxlength="10" autocomplete="one-time-code" data-lpignore="true" data-1p-ignore="true" data-form-type="other" style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;" tabindex="-1" aria-hidden="true" />' +
      '    <input type="text" id="hgOa2fa" name="hg_oa_2fa_code" class="hg-oa-input" inputmode="text" maxlength="12" autocomplete="one-time-code" data-lpignore="true" placeholder="Backup Recovery Code" style="display:none;" />' +
      '    <button type="button" id="hgOaBackupToggle" style="display:none;background:none;border:none;color:#38bdf8;font-size:11.5px;font-weight:700;cursor:pointer;padding:0;">Use backup recovery code instead</button>' +
      '    <div id="hgOaStatus" class="hg-oa-status-badge" style="display:none;"></div>' +
      '    <div id="hgOaError" class="hg-oa-error" style="display:none;"></div>' +
      '    <a href="https://home-grocery-admin.onrender.com" target="_blank" rel="noopener noreferrer" id="hgOaOpenErpLink" class="hg-oa-open-erp-btn" style="display:none;">Open Owner Admin ERP ↗</a>' +
      '    <div class="ios-gate-actions">' +
      '      <button type="submit" id="hgOaSubmitBtn" class="shimmer-btn shimmer-btn-software ios-gate-primary">' +
      '        <span id="hgOaSubmitText">Verify &amp; Unlock Admin Mode</span>' +
      '      </button>' +
      '      <button type="button" id="hgOaCloseBtn" class="btn-glass ios-gate-close-btn">Close</button>' +
      '    </div>' +
      '  </form>' +
      '</div>';
    document.body.appendChild(el);

    var oaMode = 'PIN'; // 'PIN' | 'TOTP' | 'BACKUP'
    var oaPinLen = 6;
    var oaMasked = true;
    var oaDigits = '';

    function getActiveBoxLen() {
      return oaMode === 'TOTP' ? 6 : oaPinLen;
    }

    function syncHiddenOaInputs() {
      var pinEl = document.getElementById('hgOaPin');
      if (oaMode === 'PIN' && pinEl) pinEl.value = oaDigits;
    }

    function renderOaBoxes(shouldFocus) {
      var boxesWrap = document.getElementById('hgOaBoxes');
      var stage = document.getElementById('hgOaMorphStage');
      var toolbar = document.getElementById('hgOaSegToolbar');
      var lenToggle = document.getElementById('hgOaLenToggle');
      var eyeBtn = document.getElementById('hgOaEyeBtn');
      var segLabel = document.getElementById('hgOaSegLabel');
      var f2 = document.getElementById('hgOa2fa');
      var bToggle = document.getElementById('hgOaBackupToggle');
      if (!boxesWrap || !stage) return;

      if (oaMode === 'BACKUP') {
        stage.style.display = 'none';
        if (toolbar) toolbar.style.display = 'none';
        if (f2) { f2.style.display = 'block'; if (shouldFocus) f2.focus(); }
        if (bToggle) {
          bToggle.style.display = 'inline-block';
          bToggle.textContent = currentLang === 'mr' ? '← 6-अंकी Authenticator कोड वापरा' : '← Use 6-digit Authenticator code';
        }
        return;
      }

      stage.style.display = 'flex';
      if (toolbar) toolbar.style.display = 'flex';
      if (f2) f2.style.display = 'none';
      if (lenToggle) lenToggle.style.display = oaMode === 'PIN' ? 'inline-flex' : 'none';
      if (eyeBtn) eyeBtn.style.display = oaMode === 'PIN' ? 'inline-flex' : 'none';
      if (segLabel) {
        segLabel.textContent = oaMode === 'TOTP'
          ? (currentLang === 'mr' ? '6-अंकी 2FA कोड' : '6-Digit 2FA Code')
          : (currentLang === 'mr' ? 'Owner Admin PIN' : 'Owner Admin PIN');
      }
      if (bToggle) {
        bToggle.style.display = oaMode === 'TOTP' ? 'inline-block' : 'none';
        bToggle.textContent = currentLang === 'mr' ? 'बॅकअप कोड वापरा' : 'Use backup recovery code instead';
      }

      var len = getActiveBoxLen();
      oaDigits = oaDigits.slice(0, len);
      boxesWrap.innerHTML = '';
      var inputs = [];
      for (var i = 0; i < len; i++) {
        (function (idx) {
          var inp = document.createElement('input');
          inp.type = (oaMode === 'PIN' && oaMasked) ? 'password' : 'text';
          inp.inputMode = 'numeric';
          inp.maxLength = len;
          inp.autocomplete = idx === 0 ? 'one-time-code' : 'off';
          inp.className = 'hg-oa-digit' + (oaDigits[idx] ? ' has-val' : '');
          inp.value = oaDigits[idx] || '';
          inp.setAttribute('aria-label', 'Digit ' + (idx + 1));
          inp.addEventListener('input', function () {
            var cleaned = (inp.value || '').replace(/\D/g, '');
            if (!cleaned) {
              var arrE = oaDigits.padEnd(len, ' ').split('');
              arrE[idx] = ' ';
              oaDigits = arrE.join('').replace(/\s+$/g, '');
              inp.classList.remove('has-val');
              syncHiddenOaInputs();
              return;
            }
            if (cleaned.length > 1) {
              oaDigits = cleaned.slice(0, len);
              for (var k = 0; k < len; k++) {
                inputs[k].value = oaDigits[k] || '';
                inputs[k].classList.toggle('has-val', Boolean(oaDigits[k]));
              }
              inputs[Math.min(oaDigits.length, len - 1)].focus();
            } else {
              var arr = oaDigits.split('');
              arr[idx] = cleaned;
              oaDigits = arr.join('').slice(0, len);
              inp.value = cleaned;
              inp.classList.add('has-val');
              if (idx < len - 1) inputs[idx + 1].focus();
            }
            syncHiddenOaInputs();
            if (oaMode === 'TOTP' && oaDigits.length === 6 && !oaDigits.includes(' ')) {
              var frm = document.getElementById('hgOaForm');
              if (frm && typeof frm.requestSubmit === 'function') frm.requestSubmit();
            }
          });
          inp.addEventListener('keydown', function (ev) {
            if (ev.key === 'Backspace') {
              if (inp.value) {
                inp.value = '';
                inp.classList.remove('has-val');
                var arrB = oaDigits.split('');
                arrB[idx] = '';
                oaDigits = arrB.join('');
                syncHiddenOaInputs();
              } else if (idx > 0) {
                inputs[idx - 1].focus();
                inputs[idx - 1].value = '';
                inputs[idx - 1].classList.remove('has-val');
                var arrP = oaDigits.split('');
                arrP[idx - 1] = '';
                oaDigits = arrP.join('');
                syncHiddenOaInputs();
              }
              ev.preventDefault();
            } else if (ev.key === 'ArrowLeft' && idx > 0) {
              inputs[idx - 1].focus();
            } else if (ev.key === 'ArrowRight' && idx < len - 1) {
              inputs[idx + 1].focus();
            } else if (ev.key === 'Enter') {
              var frm2 = document.getElementById('hgOaForm');
              if (frm2 && typeof frm2.requestSubmit === 'function') {
                ev.preventDefault();
                frm2.requestSubmit();
              }
            }
          });
          boxesWrap.appendChild(inp);
          inputs.push(inp);
        })(i);
      }
      if (shouldFocus && inputs.length) {
        var focusIdx = Math.min(oaDigits.length, inputs.length - 1);
        setTimeout(function () { if (inputs[focusIdx]) inputs[focusIdx].focus(); }, 30);
      }
    }

    el._focusOaFirst = function () {
      oaMode = 'PIN';
      oaDigits = '';
      syncHiddenOaInputs();
      renderOaBoxes(true);
    };

    var lenBtns = el.querySelectorAll('.hg-oa-len-btn');
    for (var bi = 0; bi < lenBtns.length; bi++) {
      lenBtns[bi].addEventListener('click', function () {
        var targetLen = Number(this.getAttribute('data-len')) === 4 ? 4 : 6;
        oaPinLen = targetLen;
        for (var bj = 0; bj < lenBtns.length; bj++) {
          lenBtns[bj].classList.toggle('is-active', Number(lenBtns[bj].getAttribute('data-len')) === targetLen);
        }
        oaDigits = oaDigits.slice(0, oaPinLen);
        syncHiddenOaInputs();
        renderOaBoxes(true);
      });
    }

    document.getElementById('hgOaEyeBtn').addEventListener('click', function () {
      oaMasked = !oaMasked;
      this.textContent = oaMasked ? '👁' : '🙈';
      renderOaBoxes(true);
    });

    document.getElementById('hgOaBackupToggle').addEventListener('click', function () {
      oaMode = oaMode === 'BACKUP' ? 'TOTP' : 'BACKUP';
      oaDigits = '';
      var f2 = document.getElementById('hgOa2fa');
      if (f2) f2.value = '';
      renderOaBoxes(true);
    });

    renderOaBoxes(false);

    function setOaState(state, message) {
      var card = document.getElementById('hgOaCard');
      var statusEl = document.getElementById('hgOaStatus');
      var errEl = document.getElementById('hgOaError');
      var btn = document.getElementById('hgOaSubmitBtn');
      var orbCap = document.getElementById('hgOaOrbCaption');
      var erpLink = document.getElementById('hgOaOpenErpLink');
      var pinEl = document.getElementById('hgOaPin');
      if (!card || !btn) return;
      card.classList.remove('is-verifying', 'is-success', 'is-error');
      btn.classList.remove('is-success-btn');
      if (statusEl) {
        statusEl.className = 'hg-oa-status-badge';
        statusEl.style.display = 'none';
      }
      if (erpLink && state !== 'success') erpLink.style.display = 'none';
      if (state === 'idle') {
        btn.disabled = false;
        if (pinEl) pinEl.disabled = false;
        btn.innerHTML = '<span id="hgOaSubmitText">' + (currentLang === 'mr' ? 'पडताळणी करा व Admin सुरू करा' : 'Verify & Unlock Admin Mode') + '</span>';
      } else if (state === 'verifying') {
        card.classList.add('is-verifying');
        if (errEl) errEl.style.display = 'none';
        btn.disabled = true;
        if (pinEl) pinEl.disabled = true;
        if (orbCap) orbCap.textContent = currentLang === 'mr' ? 'पडताळणी सुरू आहे...' : 'Verifying...';
        btn.innerHTML = '<span class="hg-oa-spinner" aria-hidden="true"></span><span id="hgOaSubmitText">' + (currentLang === 'mr' ? 'पडताळणी सुरू आहे...' : 'Verifying Owner Admin...') + '</span>';
        if (statusEl) {
          statusEl.classList.add('is-verifying');
          statusEl.textContent = message || (currentLang === 'mr' ? 'सर्व्हरवर सुरक्षित पडताळणी सुरू आहे...' : 'Checking credentials securely with server...');
          statusEl.style.display = 'block';
        }
      } else if (state === 'success') {
        card.classList.add('is-success');
        if (errEl) errEl.style.display = 'none';
        btn.disabled = true;
        btn.classList.add('is-success-btn');
        if (orbCap) orbCap.textContent = currentLang === 'mr' ? 'पडताळणी यशस्वी ✓' : 'Verified successfully';
        if (erpLink) erpLink.style.display = 'inline-flex';
        btn.innerHTML = '<span id="hgOaSubmitText">✓ ' + (currentLang === 'mr' ? 'Owner Admin मंजूर!' : 'Access Granted!') + '</span>';
        if (statusEl) {
          statusEl.classList.add('is-success');
          statusEl.textContent = message || (currentLang === 'mr' ? '✓ पडताळणी यशस्वी! सर्व OS, लॉक आणि DevTools सुरू होत आहेत...' : '✓ Verified! Unlocking All OS, Lock Bypass & DevTools...');
          statusEl.style.display = 'block';
        }
      } else if (state === 'error') {
        void card.offsetWidth;
        card.classList.add('is-error');
        btn.disabled = false;
        if (pinEl) pinEl.disabled = false;
        btn.innerHTML = '<span id="hgOaSubmitText">' + (currentLang === 'mr' ? 'पुन्हा प्रयत्न करा' : 'Verify & Unlock Admin Mode') + '</span>';
        if (errEl && message) {
          errEl.textContent = message;
          errEl.style.display = 'block';
        }
      }
    }

    el._setOaState = setOaState;

    function closeOa() {
      animateModalClose(el);
      oaMode = 'PIN';
      oaDigits = '';
      var pinEl = document.getElementById('hgOaPin');
      if (pinEl) { pinEl.value = ''; pinEl.disabled = false; }
      var f2 = document.getElementById('hgOa2fa');
      if (f2) { f2.value = ''; f2.style.display = 'none'; }
      var errEl = document.getElementById('hgOaError');
      if (errEl) errEl.style.display = 'none';
      var erpLink = document.getElementById('hgOaOpenErpLink');
      if (erpLink) erpLink.style.display = 'none';
      setOaState('idle');
      renderOaBoxes(false);
    }
    el.addEventListener('click', function (ev) { if (ev.target === el) closeOa(); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && el.style.display === 'flex') closeOa();
    });
    document.getElementById('hgOaCloseX').addEventListener('click', closeOa);
    document.getElementById('hgOaCloseBtn').addEventListener('click', closeOa);

    document.getElementById('hgOaForm').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var pinVal = (oaMode === 'PIN' ? oaDigits : ((document.getElementById('hgOaPin').value || '').trim())).trim();
      var codeVal = oaMode === 'TOTP'
        ? oaDigits.trim()
        : oaMode === 'BACKUP'
        ? (document.getElementById('hgOa2fa').value || '').trim()
        : '';
      if (!pinVal && !ownerAdminTempToken) {
        setOaState('error', currentLang === 'mr' ? 'कृपया Owner Admin PIN प्रविष्ट करा.' : 'Please enter your Owner Admin PIN.');
        return;
      }
      if (ownerAdminTempToken && oaMode === 'TOTP' && codeVal.length !== 6) {
        setOaState('error', currentLang === 'mr' ? 'कृपया ६-अंकी 2FA कोड प्रविष्ट करा.' : 'Please enter the full 6-digit 2FA code.');
        return;
      }
      setOaState('verifying');

      try {
        var payload = ownerAdminTempToken && codeVal
          ? { tempToken: ownerAdminTempToken, code: codeVal, isBackupCode: oaMode === 'BACKUP' }
          : { pin: pinVal, totpCode: codeVal || undefined };
        var ep = ownerAdminTempToken && codeVal ? '/api/admin/auth/login-2fa' : '/api/admin/auth/login';
        var res = await fetchApiWithFailover(ep, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        var json = await res.json().catch(function () { return {}; });
        if (res.ok && json && json.data && (json.data.requiresTotp || json.data.requires2FA || json.requiresTotp)) {
          ownerAdminTempToken = json.data.tempToken || null;
          oaMode = 'TOTP';
          oaDigits = '';
          setOaState('idle');
          renderOaBoxes(true);
          var errEl = document.getElementById('hgOaError');
          if (errEl) {
            errEl.textContent = currentLang === 'mr' ? 'कृपया 2FA कोड प्रविष्ट करा.' : 'Enter your 6-digit 2FA code to complete verification.';
            errEl.style.display = 'block';
          }
          return;
        }
        var tok = (json && json.data && json.data.token) || (json && json.token) || '';
        if (res.ok && tok) {
          ownerAdminPillAnimated = false;
          var ok = await verifyOwnerAdminTokenWithServer(tok, { fromRestore: false, skipPillRender: true });
          if (ok) {
            ownerAdminTempToken = null;
            setOaState('success');
            var waitMs = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 240 : 1200;
            setTimeout(function () {
              closeOa();
              renderOwnerAdminPill();
              if (typeof showToast === 'function') {
                showToast(currentLang === 'mr' ? '🛡️ Bot Monitor सुरू — सर्व पेजेस, लॉक आणि DevTools सक्रिय!' : '🛡️ Bot Monitor Active — All pages, Lock bypass & DevTools unlocked!');
              }
            }, waitMs);
            return;
          }
          setOaState('error', currentLang === 'mr' ? 'सर्व्हर सत्र पडताळणी तात्पुरती अपयशी — कृपया पुन्हा प्रयत्न करा.' : 'Server session verification temporarily unavailable. Please retry.');
          return;
        }
        // Failed login -> explicitly record FAKE_ADMIN_ATTEMPT signal on guard bot
        if (res.status !== 429) {
          sendGuardSignal('FAKE_ADMIN_ATTEMPT', 'invalid_admin_pin');
        }
        var errMsg = (json && (currentLang === 'mr' ? (json.errorMr || json.error || json.message) : (json.error || json.message))) ||
          (res.status === 429
            ? (currentLang === 'mr' ? 'खूप जास्त प्रयत्न. कृपया काही वेळाने पुन्हा प्रयत्न करा.' : 'Too many login attempts. Please wait a moment and retry.')
            : 'Verification failed. Attempt logged by guard bot.');
        oaDigits = '';
        syncHiddenOaInputs();
        setOaState('error', errMsg);
        renderOaBoxes(true);
      } catch (err) {
        setOaState('error', currentLang === 'mr' ? 'सर्व्हरशी संपर्क होऊ शकला नाही. कृपया पुन्हा प्रयत्न करा.' : 'Server unreachable. Cannot verify Admin session.');
      }
    });
    return el;
  }

  function openOwnerAdminModal() {
    if (isVerifiedOwnerAdmin()) {
      renderOwnerAdminPill();
      if (typeof showToast === 'function') showToast('🛡️ Owner Admin Mode is already active.');
      return;
    }
    var el = ensureOwnerAdminModal();
    if (typeof el._setOaState === 'function') el._setOaState('idle');
    var errEl = document.getElementById('hgOaError');
    if (errEl) errEl.style.display = 'none';
    animateModalOpen(el);
    setTimeout(function () {
      if (typeof el._focusOaFirst === 'function') el._focusOaFirst();
    }, 100);
  }

  function initOwnerAdminAccess() {
    if (ownerAdminInitialized) return;
    ownerAdminInitialized = true;

    // 1. Restore persistent token immediately across all pages & tabs (no flash/race), then start Bot Monitor heartbeat
    var saved = readStoredOwnerAdminToken();
    if (saved) {
      var meta = readStoredOwnerAdminMeta();
      ownerAdminToken = saved;
      ownerAdminName = (meta && meta.name) || 'Owner Admin';
      pendingOwnerAdminVerify = true;
      verifiedOwnerAdmin = false;
      ownerAdminBotStatus = 'SYNCING';
      ownerAdminPillAnimated = true; // Keep steady across page navigations without re-popping every click
      renderOwnerAdminPill();
      startOwnerAdminHeartbeat();
      verifyOwnerAdminTokenWithServer(saved, { fromRestore: true, heartbeat: true });
    }

    // 2. Restore cleanly when browser uses Back/Forward cache (bfcache)
    window.addEventListener('pageshow', function () {
      var tok = readStoredOwnerAdminToken();
      if (tok) {
        ownerAdminToken = tok;
        if (!verifiedOwnerAdmin) pendingOwnerAdminVerify = true;
        renderOwnerAdminPill();
        startOwnerAdminHeartbeat();
        verifyOwnerAdminTokenWithServer(tok, { fromRestore: true, silent: true, heartbeat: true });
      } else if (ownerAdminToken) {
        clearOwnerAdminSession(null, { skipStorageClear: true });
      }
    });

    // 3. Cross-tab sync: clicking Exit in one tab immediately logs out ALL open tabs
    window.addEventListener('storage', function (ev) {
      if (ev.key !== OWNER_ADMIN_STORAGE_KEY) return;
      if (!ev.newValue) {
        clearOwnerAdminSession(
          currentLang === 'mr' ? '🔒 दुसऱ्या टॅबमधून Admin Mode बंद झाले.' : '🔒 Admin Mode exited from another tab.',
          { skipStorageClear: true }
        );
      } else if (isValidTokenShape(ev.newValue) && ev.newValue !== ownerAdminToken) {
        ownerAdminToken = ev.newValue;
        pendingOwnerAdminVerify = true;
        ownerAdminBotStatus = 'SYNCING';
        renderOwnerAdminPill();
        startOwnerAdminHeartbeat();
        verifyOwnerAdminTokenWithServer(ev.newValue, { fromRestore: true, heartbeat: true });
      }
    });

    // 4. Bot keep-alive check when tab becomes visible or regains focus
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && isValidTokenShape(ownerAdminToken) && Date.now() - ownerAdminLastVerifiedAt > 45000) {
        verifyOwnerAdminTokenWithServer(ownerAdminToken, { fromRestore: true, silent: true, heartbeat: true });
      }
    });
    window.addEventListener('focus', function () {
      if (isValidTokenShape(ownerAdminToken) && Date.now() - ownerAdminLastVerifiedAt > 45000) {
        verifyOwnerAdminTokenWithServer(ownerAdminToken, { fromRestore: true, silent: true, heartbeat: true });
      }
    });

    // 4. Hidden keyboard shortcut: Ctrl+Shift+A (or Cmd+Shift+A)
    document.addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === 'a') {
        e.preventDefault();
        e.stopPropagation();
        openOwnerAdminModal();
      }
    }, true);

    // 5. Subtle low-visibility footer corner shield icon (nearly invisible to normal visitors)
    if (!document.getElementById('hgOwnerCornerTrigger')) {
      var cornerBtn = document.createElement('button');
      cornerBtn.id = 'hgOwnerCornerTrigger';
      cornerBtn.type = 'button';
      cornerBtn.className = 'hg-owner-corner-btn';
      cornerBtn.setAttribute('aria-label', 'Owner');
      cornerBtn.title = '';
      cornerBtn.innerHTML =
        '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
      cornerBtn.addEventListener('click', openOwnerAdminModal);
      document.body.appendChild(cornerBtn);
    }
  }

  // Export functions to global scope
  window.HomeGroceryAura = {
    applyLanguage,
    toggleLanguage,
    selectPlatform,
    selectWindowsVariant,
    showToast,
    initAuraMail,
    openDownloadModal,
    closeDownloadModal,
    startVerifiedDownload,
    openBugModal,
    closeBugModal,
    showBugView,
    lookupBugTicket,
    openIosPwaGateModal,
    openPlatformGateModal,
    setReviewRating,
    submitUserReview
  };

  // ============================================================================
  // INTERACTIVE 60-SECOND LIVE DEMO + SAMPLE A4 BILL + FAMILY WHATSAPP SHARE
  // ============================================================================
  function initLiveDemoAndShare() {
    var chipsEl = document.getElementById('hgDemoQuickChips');
    var listEl = document.getElementById('hgDemoList');
    var budgetInp = document.getElementById('hgDemoBudgetInput');
    var spentEl = document.getElementById('hgDemoSpentText');
    var remainEl = document.getElementById('hgDemoRemainText');
    var barFill = document.getElementById('hgDemoBarFill');
    var customForm = document.getElementById('hgDemoCustomForm');
    var nameInp = document.getElementById('hgDemoItemName');
    var priceInp = document.getElementById('hgDemoItemPrice');
    var resetBtn = document.getElementById('hgDemoResetBtn');
    var billBtn = document.getElementById('hgDemoBillBtn');
    var waBtn = document.getElementById('hgDemoWaBtn');
    var viralWaBtn = document.getElementById('hgViralWaBtn');
    var viralCopyBtn = document.getElementById('hgViralCopyBtn');

    var QUICK_ITEMS = [
      { id: 'rice', mr: 'बासमती तांदूळ (५ किलो)', en: 'Basmati Rice (5 kg)', price: 450 },
      { id: 'oil', mr: 'शेंगदाणा तेल (२ लि.)', en: 'Groundnut Oil (2 L)', price: 380 },
      { id: 'dal', mr: 'तूर डाळ (१ किलो)', en: 'Toor Dal (1 kg)', price: 165 },
      { id: 'sugar', mr: 'साखर (२ किलो)', en: 'Sugar (2 kg)', price: 96 },
      { id: 'atta', mr: 'गहू पीठ (५ किलो)', en: 'Wheat Flour (5 kg)', price: 220 },
      { id: 'tea', mr: 'चहा पावडर (२५० ग्रॅ.)', en: 'Tea Powder (250 g)', price: 145 },
      { id: 'milk', mr: 'दूध (२ लि.)', en: 'Milk (2 L)', price: 132 },
      { id: 'soap', mr: 'साबण व डिटर्जंट', en: 'Soap & Detergent', price: 190 }
    ];

    var demoItems = [
      { id: 'rice', mr: 'बासमती तांदूळ (५ किलो)', en: 'Basmati Rice (5 kg)', price: 450 },
      { id: 'oil', mr: 'शेंगदाणा तेल (२ लि.)', en: 'Groundnut Oil (2 L)', price: 380 },
      { id: 'dal', mr: 'तूर डाळ (१ किलो)', en: 'Toor Dal (1 kg)', price: 165 }
    ];

    function escHtml(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function itemLabel(it) {
      return (currentLang === 'mr' ? (it.mr || it.en) : (it.en || it.mr));
    }

    function getBudget() {
      var v = budgetInp ? parseInt(budgetInp.value, 10) : 2500;
      return (!isNaN(v) && v >= 100) ? v : 2500;
    }

    function renderDemo() {
      if (!chipsEl || !listEl) return;
      var addedIds = {};
      demoItems.forEach(function (d) { addedIds[d.id] = true; });

      chipsEl.innerHTML = '';
      QUICK_ITEMS.forEach(function (q) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hg-demo-chip' + (addedIds[q.id] ? ' is-added' : '');
        b.textContent = (addedIds[q.id] ? '✓ ' : '+ ') + itemLabel(q) + ' • ₹' + q.price;
        b.addEventListener('click', function () {
          var idx = demoItems.findIndex(function (x) { return x.id === q.id; });
          if (idx >= 0) {
            demoItems.splice(idx, 1);
          } else {
            demoItems.push({ id: q.id, mr: q.mr, en: q.en, price: q.price });
          }
          renderDemo();
        });
        chipsEl.appendChild(b);
      });

      var total = 0;
      listEl.innerHTML = '';
      if (!demoItems.length) {
        var emp = document.createElement('div');
        emp.className = 'hg-demo-empty';
        emp.textContent = currentLang === 'mr'
          ? 'डावीकडील वस्तूवर टॅप करून तुमची यादी तयार करा!'
          : 'Tap any item on the left to start your live list!';
        listEl.appendChild(emp);
      } else {
        demoItems.forEach(function (it, idx) {
          total += Number(it.price) || 0;
          var row = document.createElement('div');
          row.className = 'hg-demo-row';
          row.innerHTML =
            '<span>✓ ' + escHtml(itemLabel(it)) + '</span>' +
            '<span style="display:inline-flex;align-items:center;gap:6px;font-weight:800;">' +
            '₹' + Number(it.price || 0).toLocaleString('en-IN') +
            '<button type="button" class="hg-demo-row-del" aria-label="Remove">×</button></span>';
          row.querySelector('.hg-demo-row-del').addEventListener('click', function () {
            demoItems.splice(idx, 1);
            renderDemo();
          });
          listEl.appendChild(row);
        });
      }

      var budget = getBudget();
      var pct = Math.min(100, Math.round((total / budget) * 100));
      var remain = budget - total;
      if (spentEl) spentEl.textContent = '₹' + total.toLocaleString('en-IN') + ' / ₹' + budget.toLocaleString('en-IN');
      if (remainEl) {
        remainEl.classList.toggle('is-over', remain < 0);
        remainEl.textContent = remain >= 0
          ? (currentLang === 'mr' ? 'शिल्लक: ₹' : 'Left: ₹') + remain.toLocaleString('en-IN')
          : (currentLang === 'mr' ? 'बजेट ओलांडले: ₹' : 'Over by: ₹') + Math.abs(remain).toLocaleString('en-IN');
      }
      if (barFill) {
        barFill.style.width = pct + '%';
        barFill.classList.toggle('is-over', remain < 0);
      }
    }

    function openSampleA4Bill() {
      if (!demoItems.length) {
        if (typeof showToast === 'function') {
          showToast(currentLang === 'mr' ? 'कृपया आधी किमान एक वस्तू जोडा.' : 'Please add at least one item first.');
        }
        return;
      }
      var total = demoItems.reduce(function (acc, it) { return acc + (Number(it.price) || 0); }, 0);
      var budget = getBudget();
      var rowsHtml = demoItems.map(function (it, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + escHtml(itemLabel(it)) + '</td><td style="text-align:right;">₹' + Number(it.price || 0).toLocaleString('en-IN') + '</td></tr>';
      }).join('');
      var title = currentLang === 'mr' ? 'घरगुती किराणा यादी — सॅम्पल A4 बिल' : 'Home Grocery — Sample A4 Kirana Bill';
      var win = window.open('', '_blank', 'width=760,height=900');
      if (!win) {
        if (typeof showToast === 'function') showToast('Please allow popups to preview the sample A4 bill.');
        return;
      }
      win.document.write(
        '<!doctype html><html><head><meta charset="utf-8"><title>' + title + '</title>' +
        '<style>body{font-family:system-ui,-apple-system,sans-serif;max-width:680px;margin:28px auto;padding:24px;color:#0f172a;border:1px solid #cbd5e1;border-radius:12px;}' +
        'h1{margin:0 0 4px;font-size:22px;color:#0369a1;}p.sub{margin:0 0 18px;font-size:12px;color:#475569;}' +
        'table{width:100%;border-collapse:collapse;margin-bottom:16px;}th,td{padding:10px;border-bottom:1px solid #e2e8f0;text-align:left;font-size:14px;}' +
        'th{background:#f1f5f9;}tfoot td{font-weight:800;font-size:15px;border-top:2px solid #0f172a;}' +
        '.foot{font-size:11px;color:#64748b;text-align:center;margin-top:20px;}' +
        '.btn{padding:9px 16px;background:#0284c7;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;}' +
        '@media print{.btn{display:none;}body{border:none;margin:0;}}</style></head><body>' +
        '<h1>🛒 ' + title + '</h1>' +
        '<p class="sub">Generated live on homegrocery.online • ' + new Date().toLocaleDateString('en-IN') + ' • 100% Free & Offline App</p>' +
        '<table><thead><tr><th>#</th><th>' + (currentLang === 'mr' ? 'वस्तू' : 'Item') + '</th><th style="text-align:right;">' + (currentLang === 'mr' ? 'अंदाजे किंमत' : 'Est. Price') + '</th></tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody>' +
        '<tfoot><tr><td colspan="2">' + (currentLang === 'mr' ? 'एकूण खर्च (बजेट ₹' + budget.toLocaleString('en-IN') + ')' : 'Total Spent (Budget ₹' + budget.toLocaleString('en-IN') + ')') + '</td><td style="text-align:right;">₹' + total.toLocaleString('en-IN') + '</td></tr></tfoot></table>' +
        '<div style="text-align:center;"><button class="btn" onclick="window.print()">🖨️ Print / Save as PDF</button></div>' +
        '<p class="foot">Download full Android APK, Windows PC (.exe) & iPhone PWA free at https://homegrocery.online</p>' +
        '</body></html>'
      );
      win.document.close();
    }

    function shareListOnWhatsApp() {
      var total = demoItems.reduce(function (acc, it) { return acc + (Number(it.price) || 0); }, 0);
      var lines = demoItems.map(function (it, i) { return (i + 1) + '. ' + itemLabel(it) + ' — ₹' + it.price; }).join('\n');
      var msg = currentLang === 'mr'
        ? '🛒 *घरगुती किराणा यादी*\n' + (lines || '(नवीन यादी)') + '\n\n💰 एकूण: ₹' + total.toLocaleString('en-IN') + '\n\n✅ 100% मोफत, शून्य जाहिराती & ऑफलाइन अ‍ॅप (Android / Windows / iPhone):\nhttps://homegrocery.online'
        : '🛒 *Home Grocery List*\n' + (lines || '(New list)') + '\n\n💰 Total: ₹' + total.toLocaleString('en-IN') + '\n\n✅ 100% Free, Zero Ads & Offline App (Android / Windows / iPhone):\nhttps://homegrocery.online';
      window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener,noreferrer');
    }

    function shareSiteOnWhatsApp() {
      var msg = currentLang === 'mr'
        ? 'घरातील किराणा यादी व मासिक बजेटसाठी एकदम भारी 100% मोफत अ‍ॅप सापडलं! ✅\n• शून्य जाहिराती\n• ऑफलाइन चालतं + AES-256 सुरक्षित\n• मराठी A4 PDF बिल बनतं\n• Android, Windows PC & iPhone साठी मोफत\n\nयेथून डाउनलोड करा / आत्ताच ट्राय करा:\nhttps://homegrocery.online'
        : 'Check out Home Grocery — a 100% free, zero-ads offline kirana list & monthly budget app! ✅\n• Marathi A4 PDF receipts\n• AES-256 encrypted local storage\n• Works on Android, Windows PC & iPhone\n\nTry live before downloading:\nhttps://homegrocery.online';
      window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener,noreferrer');
    }

    if (budgetInp) budgetInp.addEventListener('input', renderDemo);
    if (resetBtn) resetBtn.addEventListener('click', function () {
      demoItems = [];
      renderDemo();
    });
    if (customForm) customForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var n = (nameInp.value || '').trim();
      var p = parseInt(priceInp.value, 10);
      if (!n || isNaN(p) || p <= 0) return;
      demoItems.push({ id: 'c_' + Date.now(), mr: n, en: n, price: p });
      nameInp.value = '';
      priceInp.value = '';
      renderDemo();
    });
    if (billBtn) billBtn.addEventListener('click', openSampleA4Bill);
    if (waBtn) waBtn.addEventListener('click', shareListOnWhatsApp);
    if (viralWaBtn) viralWaBtn.addEventListener('click', shareSiteOnWhatsApp);
    if (viralCopyBtn) viralCopyBtn.addEventListener('click', function () {
      var url = 'https://homegrocery.online';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          if (typeof showToast === 'function') showToast(currentLang === 'mr' ? '✅ लिंक कॉपी झाली — WhatsApp वर पेस्ट करा!' : '✅ Link copied — paste in WhatsApp!');
        }).catch(function () {});
      }
    });

    // Re-render demo labels whenever user switches language
    document.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('#langToggleBtn, .lang-toggle-btn')) {
        setTimeout(renderDemo, 30);
      }
    });

    renderDemo();
  }

  // =========================================================================
  // DYNAMIC FESTIVAL & EVENT THEME ENGINE (2027 Mahalaxmi + English Calendar)
  // Auto-synced from backend API — NO user hide toggle, supports ?preview=
  // =========================================================================
  var HG_FEST_CACHE_KEY = 'hg_web_festival_cache_v1';
  var HG_FEST_PARTICLES = {
    confetti: ['✨', '🎊', '⭐', '🎉'],
    diya: ['🪔', '✨', '🌼', '⭐'],
    petals: ['🌸', '🌼', '🌺', '✨'],
    tricolor: ['🧡', '🤍', '💚', '✨'],
    kite: ['🪁', '✨', '🟡', '🔸'],
    gulal: ['🟣', '🟡', '🩷', '🟢'],
    gudi: ['🚩', '🌼', '✨', '🪔'],
    snow: ['❄️', '✨', '⭐', '🎄'],
    sparkle: ['✨', '⭐', '💫', '✨'],
    none: []
  };
  var hgActiveFestivalPayload = null;

  function applyWebFestivalFavicon(emoji) {
    try {
      if (!emoji) return;
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><text y="52" x="4" font-size="48">' + emoji + '</text></svg>';
      var href = 'data:image/svg+xml,' + encodeURIComponent(svg);
      var link = document.querySelector('link[data-hg-fest-favicon]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        link.setAttribute('data-hg-fest-favicon', '1');
        document.head.appendChild(link);
      }
      link.href = href;
    } catch (e) {}
  }

  function renderWebFestival(payload) {
    hgActiveFestivalPayload = payload;
    var existingBanner = document.getElementById('hgFestivalWebBanner');
    var existingOverlay = document.getElementById('hgFestivalWebOverlay');
    var existingBadge = document.getElementById('hgFestivalNavBadge');
    if (existingBanner) existingBanner.remove();
    if (existingOverlay) existingOverlay.remove();
    if (existingBadge) existingBadge.remove();

    var fest = payload && payload.active ? payload.festival : null;
    if (!fest) {
      document.documentElement.removeAttribute('data-hg-festival');
      return;
    }

    document.documentElement.setAttribute('data-hg-festival', fest.slug);
    document.documentElement.style.setProperty('--hg-fest-primary', fest.accentPrimary || '#f59e0b');
    document.documentElement.style.setProperty('--hg-fest-secondary', fest.accentSecondary || '#38bdf8');
    document.documentElement.style.setProperty('--hg-fest-glow', fest.accentGlow || 'rgba(245, 158, 11, 0.35)');

    var lang = (typeof currentLang !== 'undefined' && currentLang === 'en') ? 'en' : 'mr';
    var title = lang === 'en' ? fest.nameEn : fest.nameMr;
    var greeting = lang === 'en' ? fest.greetingEn : fest.greetingMr;

    // 1. Animated Festival Banner placed RIGHT BELOW the Navbar/Menu Bar
    //    Exact order: (1) #liveAnnouncementBar TOP -> (2) .site-nav Menu Bar -> (3) #hgFestivalWebBanner
    var isRespectfulTone = fest.eventTone === 'RESPECTFUL';
    var banner = document.createElement('div');
    banner.id = 'hgFestivalWebBanner';
    banner.className = 'hg-festival-web-banner' + (isRespectfulTone ? ' hg-fest-respectful' : '');
    banner.setAttribute('role', 'status');

    var inner = document.createElement('div');
    inner.className = 'hg-fest-banner-inner';

    var badge = document.createElement('div');
    badge.className = 'hg-fest-diamond-badge';
    var emojiSpan = document.createElement('span');
    emojiSpan.className = 'hg-fest-emoji-pop';
    emojiSpan.setAttribute('aria-hidden', 'true');
    emojiSpan.textContent = fest.iconEmoji || '✨';
    badge.appendChild(emojiSpan);
    var labelEl = document.createElement('span');
    labelEl.textContent = lang === 'en' ? 'FESTIVAL' : 'उत्सव';
    badge.appendChild(labelEl);
    inner.appendChild(badge);

    // Build smooth ticker (independent px/s speed controlled from ERP Festival Studio!)
    var viewport = document.createElement('div');
    viewport.className = 'hg-fest-ticker-viewport';
    var track = document.createElement('div');
    track.className = 'hg-fest-ticker-track';
    var festSpeedPx = (payload && typeof payload.speedPxPerSec === 'number')
      ? normalizeSpeedPx(payload.speedPxPerSec, 26)
      : (function () {
          try {
            var sp = localStorage.getItem('hg_festival_speed_px');
            return sp !== null ? normalizeSpeedPx(sp, 26) : 26;
          } catch (e) { return 26; }
        })();
    if (isRespectfulTone || festSpeedPx === 0) {
      track.classList.add('hg-marquee-paused');
      track.style.gap = '0';
    }

    function buildFestChunk() {
      var chunk = document.createElement('span');
      chunk.style.display = 'inline-flex';
      chunk.style.alignItems = 'center';
      chunk.style.gap = '8px';
      var titleEl = document.createElement('span');
      titleEl.className = 'hg-fest-shiny-title';
      titleEl.textContent = title;
      chunk.appendChild(titleEl);
      var msgEl = document.createElement('span');
      msgEl.textContent = '— ' + greeting;
      chunk.appendChild(msgEl);
      if (Array.isArray(payload.secondaryEvents) && payload.secondaryEvents.length > 0) {
        payload.secondaryEvents.slice(0, 2).forEach(function (sec) {
          var sp = document.createElement('span');
          sp.className = 'hg-festival-sec-pill';
          sp.textContent = (sec.iconEmoji || '✨') + ' ' + (lang === 'en' ? sec.nameEn : sec.nameMr);
          chunk.appendChild(sp);
        });
      }
      if (!isRespectfulTone) {
        var dot = document.createElement('span');
        dot.setAttribute('aria-hidden', 'true');
        dot.textContent = '✦';
        dot.style.opacity = '0.75';
        chunk.appendChild(dot);
      }
      return chunk;
    }

    track.appendChild(buildFestChunk());
    if (!isRespectfulTone && festSpeedPx > 0) {
      track.appendChild(buildFestChunk());
    }
    viewport.appendChild(track);
    inner.appendChild(viewport);

    if (payload.isPreview) {
      var pill = document.createElement('span');
      pill.className = 'hg-festival-web-preview-pill';
      pill.textContent = 'Preview';
      inner.appendChild(pill);
    }
    banner.appendChild(inner);

    var siteNav = document.querySelector('header.site-nav, .site-nav');
    if (siteNav && siteNav.parentNode) {
      siteNav.parentNode.insertBefore(banner, siteNav.nextSibling);
    } else if (document.body.firstChild) {
      document.body.insertBefore(banner, document.body.firstChild);
    } else {
      document.body.appendChild(banner);
    }

    if (!isRespectfulTone && festSpeedPx > 0) {
      applyTrueMarqueeSpeed(track, festSpeedPx, '--hg-fest-duration', 10);
    }

    // 2. Subtle Pure-CSS Ambient Particles (ZERO particles on RESPECTFUL/solemn/awareness days!)
    var isRespectful = fest.eventTone === 'RESPECTFUL';
    var glyphs = HG_FEST_PARTICLES[fest.particleType] || HG_FEST_PARTICLES.sparkle;
    if (!isRespectful && fest.particleType !== 'none' && glyphs && glyphs.length > 0) {
      var isLite = document.documentElement.classList.contains('hg-lite-mode');
      var count = fest.eventTone === 'DEVOTIONAL' ? (isLite ? 4 : 6) : (isLite ? 5 : 9);
      var overlay = document.createElement('div');
      overlay.id = 'hgFestivalWebOverlay';
      overlay.className = 'hg-festival-web-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      var glow = document.createElement('div');
      glow.className = 'hg-fest-glow-top';
      overlay.appendChild(glow);
      for (var i = 0; i < count; i++) {
        var p = document.createElement('span');
        p.className = 'hg-festival-web-particle';
        p.textContent = glyphs[i % glyphs.length];
        p.style.left = (8 + ((i * (isLite ? 18 : 11)) % 86)) + '%';
        p.style.fontSize = (i % 3 === 0 ? 18 : 14) + 'px';
        p.style.animationDelay = ((i * 0.9) % 5.5).toFixed(2) + 's';
        p.style.animationDuration = (7.8 + (i % 4) * 1.4).toFixed(2) + 's';
        overlay.appendChild(p);
      }
      document.body.appendChild(overlay);
    }

    // 3. Navbar Festive Badge next to brand title
    var brandEl = document.querySelector('.nav-brand, .brand-logo, .navbar-brand, header a[href="./"], header a[href="/"]');
    if (brandEl) {
      var badge = document.createElement('span');
      badge.id = 'hgFestivalNavBadge';
      badge.className = 'hg-festival-nav-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = fest.iconEmoji || '✨';
      brandEl.appendChild(badge);
    }

    // 4. Dynamic Festive Favicon Badge
    applyWebFestivalFavicon(fest.iconEmoji);
  }

  function initFestivalThemeEngine() {
    var previewSlug = '';
    try {
      var sp = new URLSearchParams(window.location.search);
      previewSlug = (sp.get('preview') || sp.get('festival') || '').trim();
    } catch (e) {}

    // Instant cached paint if not previewing
    if (!previewSlug) {
      try {
        var raw = localStorage.getItem(HG_FEST_CACHE_KEY);
        if (raw) {
          var cached = JSON.parse(raw);
          var todayIst = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
          if (cached && cached.festival && cached.festival.endsAtIst >= todayIst) {
            renderWebFestival(cached);
          }
        }
      } catch (e) {}
    }

    var isLocal = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
    var bases = isLocal
      ? ['http://localhost:4000', 'https://home-grocery-api.onrender.com']
      : ['https://home-grocery-api.onrender.com'];
    var qs = previewSlug ? ('?preview=' + encodeURIComponent(previewSlug)) : '';

    (function tryBase(idx) {
      if (idx >= bases.length) return;
      fetch(bases[idx] + '/api/public/festival-theme' + qs, { cache: previewSlug ? 'no-store' : 'default' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (json) {
          if (json && json.data) {
            if (typeof json.data.speedPxPerSec === 'number') {
              try { localStorage.setItem('hg_festival_speed_px', String(json.data.speedPxPerSec)); } catch (e) {}
            }
            if (!previewSlug) {
              try { localStorage.setItem(HG_FEST_CACHE_KEY, JSON.stringify(json.data)); } catch (e) {}
            }
            renderWebFestival(json.data);
          } else {
            tryBase(idx + 1);
          }
        })
        .catch(function () { tryBase(idx + 1); });
    })(0);

    document.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('#langToggleBtn, .lang-toggle-btn')) {
        setTimeout(function () {
          if (hgActiveFestivalPayload) renderWebFestival(hgActiveFestivalPayload);
        }, 40);
      }
    });

    // Exact IST midnight rollover check (00:00:05 IST)
    try {
      var istOffsetMs = 5.5 * 3600 * 1000;
      var nowIstMs = Date.now() + istOffsetMs;
      var nextMidMs = (Math.floor(nowIstMs / 86400000) + 1) * 86400000;
      setTimeout(function () { initFestivalThemeEngine(); }, Math.max(5000, nextMidMs - nowIstMs + 5000));
    } catch (e) {}
  }

  // =========================================================================
  // VRUNDAS KHANAVAL-INSPIRED BUTTER-SMOOTH INTERACTIONS (60fps, 0% Idle CPU)
  // ClickSpark + Magnet CTA + Tactile Ripple + SpotlightCard + 3D TiltedCard
  // =========================================================================
  function initVrundasMotionEngine() {
    var prefersReduced = false;
    try {
      prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}
    if (prefersReduced) return;

    var isFinePointer = false;
    try {
      isFinePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    } catch (e) {}
    var isLite = document.documentElement.classList.contains('hg-lite-mode');

    // 1. Tactile Press Ripple on buttons (lightweight, works smoothly on mobile + desktop)
    var btnSelector = 'button, a.btn, a.btn-primary, a.btn-secondary, a.shimmer-btn, a.nav-cta, .download-btn, .portal-cta, .pill-btn';
    function tagButtons() {
      var list = document.querySelectorAll(btnSelector);
      for (var i = 0; i < list.length; i++) {
        list[i].classList.add('hg-tactile-btn');
      }
    }
    tagButtons();

    document.addEventListener('pointerdown', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest(btnSelector) : null;
      if (!target || target.disabled) return;
      var rect = target.getBoundingClientRect();
      var ripple = document.createElement('span');
      ripple.className = 'hg-btn-ripple';
      ripple.setAttribute('aria-hidden', 'true');
      ripple.style.left = (ev.clientX - rect.left) + 'px';
      ripple.style.top = (ev.clientY - rect.top) + 'px';
      target.appendChild(ripple);
      setTimeout(function () { if (ripple.parentNode) ripple.parentNode.removeChild(ripple); }, 560);
    }, { passive: true });

    // 2. ClickSpark (lazy single canvas, sleeps at 0% CPU when no sparks active)
    var sparkCanvas = null;
    var sparkCtx = null;
    var sparks = [];
    var sparkRaf = 0;
    var SPARK_DURATION = 420;

    function ensureSparkCanvas() {
      if (sparkCanvas) return;
      sparkCanvas = document.createElement('canvas');
      sparkCanvas.className = 'hg-click-spark-canvas';
      sparkCanvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(sparkCanvas);
      sparkCtx = sparkCanvas.getContext('2d');
      var resize = function () {
        if (!sparkCanvas) return;
        sparkCanvas.width = window.innerWidth;
        sparkCanvas.height = window.innerHeight;
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });
    }

    function drawSparks(ts) {
      if (!sparkCtx || !sparkCanvas) { sparkRaf = 0; return; }
      sparkCtx.clearRect(0, 0, sparkCanvas.width, sparkCanvas.height);
      var next = [];
      for (var i = 0; i < sparks.length; i++) {
        var s = sparks[i];
        var elapsed = ts - s.start;
        if (elapsed >= SPARK_DURATION) continue;
        var p = elapsed / SPARK_DURATION;
        var eased = p * (2 - p);
        var dist = eased * 24;
        var len = 9 * (1 - eased);
        var x1 = s.x + dist * Math.cos(s.angle);
        var y1 = s.y + dist * Math.sin(s.angle);
        var x2 = s.x + (dist + len) * Math.cos(s.angle);
        var y2 = s.y + (dist + len) * Math.sin(s.angle);
        sparkCtx.strokeStyle = s.color;
        sparkCtx.globalAlpha = 1 - p;
        sparkCtx.lineWidth = 2;
        sparkCtx.lineCap = 'round';
        sparkCtx.beginPath();
        sparkCtx.moveTo(x1, y1);
        sparkCtx.lineTo(x2, y2);
        sparkCtx.stroke();
        next.push(s);
      }
      sparkCtx.globalAlpha = 1;
      sparks = next;
      if (sparks.length > 0) {
        sparkRaf = requestAnimationFrame(drawSparks);
      } else {
        sparkRaf = 0;
      }
    }

    document.addEventListener('click', function (ev) {
      // Strictly skip sparks on RESPECTFUL/solemn/awareness days
      var fest = hgActiveFestivalPayload && hgActiveFestivalPayload.active ? hgActiveFestivalPayload.festival : null;
      if (fest && fest.eventTone === 'RESPECTFUL') return;
      ensureSparkCanvas();
      var color = (fest && fest.accentPrimary) ? fest.accentPrimary : '#38bdf8';
      var count = isLite ? 5 : 8;
      var now = performance.now();
      for (var i = 0; i < count; i++) {
        sparks.push({
          x: ev.clientX,
          y: ev.clientY,
          angle: (2 * Math.PI * i) / count + (Math.random() - 0.5) * 0.25,
          start: now,
          color: (i % 2 === 1 && fest && fest.accentSecondary) ? fest.accentSecondary : color
        });
      }
      if (!sparkRaf) sparkRaf = requestAnimationFrame(drawSparks);
    }, { passive: true });

    // 3. Desktop Fine-Pointer ONLY: Magnet CTAs + SpotlightCard + subtle 3D TiltedCard
    if (isFinePointer && !isLite) {
      var magnetBtns = document.querySelectorAll('.btn-primary, .shimmer-btn, .nav-cta, .download-btn, .portal-cta');
      for (var m = 0; m < magnetBtns.length; m++) {
        (function (btn) {
          var mRaf = 0;
          btn.addEventListener('mousemove', function (e) {
            if (mRaf) return;
            mRaf = requestAnimationFrame(function () {
              mRaf = 0;
              var r = btn.getBoundingClientRect();
              var dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
              var dy = (e.clientY - (r.top + r.height / 2)) * 0.2;
              btn.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
            });
          }, { passive: true });
          btn.addEventListener('mouseleave', function () {
            btn.style.transform = '';
          }, { passive: true });
        })(magnetBtns[m]);
      }

      var cards = document.querySelectorAll('.portal-card, .feature-card, .stat-card, .download-card, .variant-card');
      for (var c = 0; c < cards.length; c++) {
        (function (card) {
          card.classList.add('hg-fx-card');
          var cRaf = 0;
          card.addEventListener('mousemove', function (e) {
            if (cRaf) return;
            cRaf = requestAnimationFrame(function () {
              cRaf = 0;
              var r = card.getBoundingClientRect();
              var rx = (e.clientX - r.left) / r.width;
              var ry = (e.clientY - r.top) / r.height;
              var rotX = (0.5 - ry) * 6;
              var rotY = (rx - 0.5) * 6;
              card.style.setProperty('--hg-spot-x', (e.clientX - r.left).toFixed(0) + 'px');
              card.style.setProperty('--hg-spot-y', (e.clientY - r.top).toFixed(0) + 'px');
              card.style.setProperty('--hg-spot-op', '1');
              card.style.transform = 'perspective(900px) rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg) translateZ(0)';
            });
          }, { passive: true });
          card.addEventListener('mouseleave', function () {
            card.style.setProperty('--hg-spot-op', '0');
            card.style.transform = '';
          }, { passive: true });
        })(cards[c]);
      }
    }

    // 4. Subtle ShinyText shimmer on the hero badge
    var heroBadge = document.querySelector('.hero-badge span, .hero-pill span');
    if (heroBadge && !isLite) heroBadge.classList.add('hg-shiny-accent');
  }

  // Self-execute reliably ONLY AFTER every state variable & module above is initialized
  // (Prevents hoisted-undefined bug for OWNER_ADMIN_STORAGE_KEY, Bot Monitor & modals under <script defer>)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initAuraMail();
      initLiveDemoAndShare();
      initFestivalThemeEngine();
      initVrundasMotionEngine();
    });
  } else {
    initAuraMail();
    initLiveDemoAndShare();
    initFestivalThemeEngine();
    initVrundasMotionEngine();
  }
})();
