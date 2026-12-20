import { LangCode } from '../utils/bilingual.ts';

export interface UiStrings {
  nav: {
    home: string;
    about: string;
    sermons: string;
    events: string;
    ministries: string;
    devotion: string;
    prayer: string;
    contact: string;
    admin: string;
    menu: string;
    closeMenu: string;
  };
  hero: {
    planVisit: string;
    watchSermons: string;
    weeklyServices: string;
  };
  sections: {
    worshipSchedule: string;
    latestSermon: string;
    upcomingEvents: string;
    aboutChurch: string;
    pastorWelcome: string;
    ministriesHighlight: string;
    dailyVerse: string;
    prayerCtaTitle: string;
    prayerCtaBody: string;
    prayerCtaButton: string;
    locationAndContact: string;
    viewAllSermons: string;
    viewAllEvents: string;
    exploreMinistries: string;
    readMore: string;
    watchOnYoutube: string;
    shareLink: string;
    linkCopied: string;
  };
  sermons: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allLanguages: string;
    allSpeakers: string;
    allCategories: string;
    allBooks: string;
    featured: string;
    noResults: string;
    backToSermons: string;
    previous: string;
    next: string;
    pageLabel: string;
  };
  events: {
    title: string;
    subtitle: string;
    upcomingTab: string;
    pastTab: string;
    noUpcoming: string;
    noPast: string;
    register: string;
    directions: string;
    backToEvents: string;
  };
  ministries: {
    title: string;
    subtitle: string;
    empty: string;
  };
  devotion: {
    title: string;
    subtitle: string;
    dailyVerseLabel: string;
    searchPlaceholder: string;
    empty: string;
    backToList: string;
  };
  prayer: {
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    contactLabel: string;
    contactPlaceholder: string;
    requestLabel: string;
    requestPlaceholder: string;
    consentLabel: string;
    privacyNote: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    sendAnother: string;
  };
  contact: {
    title: string;
    subtitle: string;
    addressLabel: string;
    phoneLabel: string;
    emailLabel: string;
    whatsappCta: string;
    mapsCta: string;
    notConfigured: string;
    formTitle: string;
    nameLabel: string;
    emailOrPhoneLabel: string;
    phoneInputLabel: string;
    subjectLabel: string;
    messageLabel: string;
    send: string;
    sending: string;
    sentSuccess: string;
  };
  common: {
    loading: string;
    errorLoad: string;
    retry: string;
    translationFallbackBanner: string;
    copyright: string;
    privacyPolicy: string;
    termsOfUse: string;
    notFoundTitle: string;
    notFoundBody: string;
    backHome: string;
  };
  ai: {
    openAssistant: string;
    title: string;
    chatTab: string;
    photoTab: string;
    chatWelcome: string;
    chatPlaceholder: string;
    send: string;
    quickPrompts: string[];
    photoPromptLabel: string;
    photoPromptPlaceholder: string;
    uploadPhoto: string;
    analyzeButton: string;
    analyzing: string;
    photoEmptyHint: string;
    englishSummary: string;
    tamilSummary: string;
    altTextTitle: string;
  };
}

export const UI_STRINGS: Record<LangCode, UiStrings> = {
  ta: {
    nav: {
      home: 'முகப்பு',
      about: 'எங்களைப் பற்றி',
      sermons: 'பிரசங்கங்கள்',
      events: 'நிகழ்வுகள்',
      ministries: 'ஊழியங்கள்',
      devotion: 'வேத தியானம்',
      prayer: 'ஜெபம்',
      contact: 'தொடர்புக்கு',
      admin: 'நிர்வாகம்',
      menu: 'பட்டியல்',
      closeMenu: 'பட்டியலை மூடு',
    },
    hero: {
      planVisit: 'வருகைக்குத் திட்டமிடுங்கள்',
      watchSermons: 'பிரசங்கங்களைப் பார்க்க',
      weeklyServices: 'வாராந்திர ஆராதனை நேரங்கள்',
    },
    sections: {
      worshipSchedule: 'வாராந்திர ஆராதனை அட்டவணை',
      latestSermon: 'சமீபத்திய பிரசங்கம்',
      upcomingEvents: 'வரவிருக்கும் நிகழ்வுகள்',
      aboutChurch: 'நமது தேவாலயத்தைப் பற்றி',
      pastorWelcome: 'போதகரின் வரவேற்புச் செய்தி',
      ministriesHighlight: 'சபை ஊழியங்கள்',
      dailyVerse: 'இன்றைய வேத வசனம்',
      prayerCtaTitle: 'உங்களுக்காக ஜெபிக்க நாங்கள் ஆவலாயிருக்கிறோம்',
      prayerCtaBody:
        'உங்கள் குடும்ப நலன், சுகம், ஆவிக்குரிய வழிநடத்துதல் அல்லது நன்றி அறிவிப்புகளுக்காக எங்கள் ஜெபக் குழுவுடன் உங்கள் விண்ணப்பத்தைப் பகிருங்கள்.',
      prayerCtaButton: 'ஜெப விண்ணப்பம் அனுப்ப',
      locationAndContact: 'இருப்பிடம் மற்றும் தொடர்பு விவரம்',
      viewAllSermons: 'அனைத்துப் பிரசங்கங்களும்',
      viewAllEvents: 'அனைத்து நிகழ்வுகளும்',
      exploreMinistries: 'அனைத்து ஊழியங்களையும் காண்க',
      readMore: 'மேலும் படிக்க',
      watchOnYoutube: 'YouTube-ல் பார்க்க',
      shareLink: 'இணைப்பைப் பகிர்',
      linkCopied: 'இணைப்பு நகலெடுக்கப்பட்டது',
    },
    sermons: {
      title: 'பிரசங்கங்கள் மற்றும் ஆராதனைப் பதிவுகள்',
      subtitle: 'ஞாயிறு ஆராதனை மற்றும் வேதப் பாடச் செய்திகளைத் தேடிப் பாருங்கள்.',
      searchPlaceholder: 'தலைப்பு, வேத பகுதி அல்லது பேச்சாளரைத் தேடுங்கள்...',
      allLanguages: 'அனைத்து மொழிகளும்',
      allSpeakers: 'அனைத்துப் பேச்சாளர்களும்',
      allCategories: 'அனைத்து வகைகளும்',
      allBooks: 'அனைத்து வேத புத்தகங்களும்',
      featured: 'சிறப்புப் பிரசங்கம்',
      noResults: 'உங்கள் தேடலுக்குப் பொருந்தும் பிரசங்கங்கள் எதுவும் இல்லை.',
      backToSermons: 'பிரசங்கப் பட்டியலுக்குத் திரும்பு',
      previous: 'முந்தைய',
      next: 'அடுத்த',
      pageLabel: 'பக்கம்',
    },
    events: {
      title: 'தேவாலய நிகழ்வுகள்',
      subtitle: 'சிறப்பு ஆராதனைகள், ஐக்கியக் கூட்டங்கள் மற்றும் சபை அறிவிப்புகள்.',
      upcomingTab: 'வரவிருக்கும் நிகழ்வுகள்',
      pastTab: 'முந்தைய நிகழ்வுகள்',
      noUpcoming: 'தற்போது வரவிருக்கும் நிகழ்வுகள் எதுவும் பதிவேற்றப்படவில்லை.',
      noPast: 'முந்தைய நிகழ்வுப் பதிவுகள் எதுவும் இல்லை.',
      register: 'பதிவு செய்ய',
      directions: 'வழிகாட்டுதல் (Maps)',
      backToEvents: 'நிகழ்வுகளுக்குத் திரும்பு',
    },
    ministries: {
      title: 'தேவாலய ஊழியங்கள்',
      subtitle: 'குழந்தைகள், இளைஞர்கள், குடும்பங்கள் மற்றும் சமூக நலனுக்கான சபை ஊழியங்கள்.',
      empty: 'தற்போது ஊழியங்கள் எதுவும் வெளியிடப்படவில்லை.',
    },
    devotion: {
      title: 'பரிசுத்த வேதாகமம் மற்றும் தினசரி தியானம்',
      subtitle: 'இன்றைய வேத வசனமும் ஆவிக்குரிய தியானக் கட்டுரைகளும்.',
      dailyVerseLabel: 'தினசரி வேத வசனம்',
      searchPlaceholder: 'தியானம் அல்லது வேத வசனத்தைத் தேடுங்கள்...',
      empty: 'பொருந்தும் தியானங்கள் எதுவும் இல்லை.',
      backToList: 'தியானப் பட்டியலுக்குத் திரும்பு',
    },
    prayer: {
      title: 'ஜெப விண்ணப்பம்',
      subtitle:
        'உங்கள் ஜெபத் தேவைகளை ரகசியமாகப் பகிர்ந்து கொள்ளுங்கள். அங்கீகரிக்கப்பட்ட சபை ஊழியர்கள் உங்களுக்காக ஜெபிப்பார்கள்.',
      nameLabel: 'பெயர் (விருப்பமானது)',
      namePlaceholder: 'உங்கள் பெயர் (அல்லது காலியாக விடலாம்)',
      contactLabel: 'தொலைபேசி / மின்னஞ்சல் (விருப்பமானது)',
      contactPlaceholder: 'தொடர்பு தேவைப்பட்டால் மட்டும்',
      requestLabel: 'உங்கள் ஜெப விண்ணப்பம்',
      requestPlaceholder: 'உங்கள் ஜெபத் தேவையை இங்கே எழுதுங்கள்...',
      consentLabel:
        'எனது ஜெப விண்ணப்பத்தை அங்கீகரிக்கப்பட்ட தேவாலய ஊழியர்கள் ஜெபத்திற்காகப் பார்வையிட சம்மதிக்கிறேன்.',
      privacyNote:
        'தனியுரிமை உறுதி: உங்கள் தகவல் பொதுவில் வெளியிடப்படாது; ஜெபக் குழுவின் பயன்பாட்டிற்கு மட்டுமே பாதுகாக்கப்படும்.',
      submit: 'ஜெப விண்ணப்பத்தை அனுப்பு',
      submitting: 'அனுப்பப்படுகிறது...',
      successTitle: 'உங்கள் ஜெப விண்ணப்பம் பெறப்பட்டது',
      successBody: 'உங்கள் வேண்டுதலுக்காக எங்கள் சபை ஊழியர்கள் விசுவாசத்துடன் ஜெபிப்பார்கள்.',
      sendAnother: 'மற்றொரு விண்ணப்பம் அனுப்ப',
    },
    contact: {
      title: 'தொடர்பு கொள்ள மற்றும் வருகை தர',
      subtitle: 'ஆராதனை நேரங்கள், தேவாலய முகவரி மற்றும் நேரடித் தொடர்புப் படிவம்.',
      addressLabel: 'தேவாலய முகவரி',
      phoneLabel: 'தொலைபேசி எண்',
      emailLabel: 'மின்னஞ்சல்',
      whatsappCta: 'WhatsApp மூலம் தொடர்பு கொள்ள',
      mapsCta: 'Google Maps-ல் பார்க்க',
      notConfigured: 'நிர்வாகப் பகுதியில் இன்னும் அமைக்கப்படவில்லை',
      formTitle: 'செய்தி அனுப்பவும்',
      nameLabel: 'உங்கள் பெயர்',
      emailOrPhoneLabel: 'மின்னஞ்சல் (விருப்பமானது)',
      phoneInputLabel: 'தொலைபேசி எண் (விருப்பமானது)',
      subjectLabel: 'பொருள்',
      messageLabel: 'செய்தி',
      send: 'செய்தியை அனுப்பு',
      sending: 'அனுப்பப்படுகிறது...',
      sentSuccess: 'உங்கள் செய்தி வெற்றிகரமாக அனுப்பப்பட்டது. விரைவில் தொடர்பு கொள்வோம்.',
    },
    common: {
      loading: 'தகவல்கள் ஏற்றப்படுகின்றன...',
      errorLoad: 'தகவல்களை ஏற்றுவதில் சிக்கல் ஏற்பட்டது.',
      retry: 'மீண்டும் முயற்சி செய்க',
      translationFallbackBanner:
        'குறிப்பு: இந்தப் பதிவின் தமிழ் மொழிபெயர்ப்பு இன்னும் சேர்க்கப்படாததால் ஆங்கிலப் பதிப்பு காட்டப்படுகிறது.',
      copyright: '© 2026 ஈ.சி.ஐ தூய மத்தேயு தேவாலயம் (E.C.I St. Matthew’s Church). அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.',
      privacyPolicy: 'தனியுரிமைக் கொள்கை',
      termsOfUse: 'பயன்பாட்டு விதிமுறைகள்',
      notFoundTitle: 'பக்கம் கிடைக்கவில்லை',
      notFoundBody: 'நீங்கள் தேடும் பக்கம் மாற்றப்பட்டிருக்கலாம் அல்லது இல்லை.',
      backHome: 'முகப்புக்குத் திரும்பு',
    },
    ai: {
      openAssistant: 'சபை உதவியாளர்',
      title: 'தேவாலயத் துணைவர் & பட ஆய்வு',
      chatTab: 'உரையாடல்',
      photoTab: 'பட ஆய்வு',
      chatWelcome:
        'வணக்கம்! ஆராதனை நேரங்கள், சபை ஊழியங்கள், ஜெப விண்ணப்பம் அல்லது வேதாகமக் கேள்விகள் குறித்து என்னிடம் கேட்கலாம்.',
      chatPlaceholder: 'தமிழில் அல்லது ஆங்கிலத்தில் கேள்வி கேளுங்கள்...',
      send: 'அனுப்பு',
      quickPrompts: [
        'ஞாயிறு ஆராதனை நேரங்கள் என்ன?',
        'ஜெப விண்ணப்பம் எப்படி அனுப்புவது?',
        'சிறுவர் மற்றும் இளைஞர் ஊழியங்கள் பற்றிச் சொல்லுங்கள்',
      ],
      photoPromptLabel: 'ஆய்வுக்கான குறிப்பு (விருப்பமானது)',
      photoPromptPlaceholder: 'எ.கா: இந்த அறிவிப்புத் தாளின் விவரங்களைத் தமிழில் சுருக்கமாகத் தருக',
      uploadPhoto: 'புகைப்படத்தைத் தேர்ந்தெடுக்கவும்',
      analyzeButton: 'படத்தை ஆய்வு செய்',
      analyzing: 'ஆய்வு செய்யப்படுகிறது...',
      photoEmptyHint: 'நிகழ்வு சுவரொட்டி, தேவாலயப் புகைப்படம் அல்லது வேதக் குறிப்புப் படத்தைப் பதிவேற்றி ஆய்வு செய்யுங்கள்.',
      englishSummary: 'English Analysis',
      tamilSummary: 'தமிழ் விளக்கம்',
      altTextTitle: 'அணுகல்தன்மை மாற்று உரை (Alt Text)',
    },
  },
  en: {
    nav: {
      home: 'Home',
      about: 'About',
      sermons: 'Sermons',
      events: 'Events',
      ministries: 'Ministries',
      devotion: 'Devotion',
      prayer: 'Prayer',
      contact: 'Contact',
      admin: 'Admin',
      menu: 'Menu',
      closeMenu: 'Close menu',
    },
    hero: {
      planVisit: 'Plan Your Visit',
      watchSermons: 'Watch Sermons',
      weeklyServices: 'Weekly Worship Schedule',
    },
    sections: {
      worshipSchedule: 'Weekly Worship Schedule',
      latestSermon: 'Latest Sermon',
      upcomingEvents: 'Upcoming Events',
      aboutChurch: 'About Our Church',
      pastorWelcome: "Pastor's Welcome Message",
      ministriesHighlight: 'Church Ministries',
      dailyVerse: 'Bible Verse of the Day',
      prayerCtaTitle: 'We Would Be Honored to Pray for You',
      prayerCtaBody:
        'Share your thanksgiving or prayer needs confidentially. Our authorized pastoral and prayer team will lift your request before God.',
      prayerCtaButton: 'Submit Prayer Request',
      locationAndContact: 'Location & Contact Information',
      viewAllSermons: 'View All Sermons',
      viewAllEvents: 'View All Events',
      exploreMinistries: 'Explore Ministries',
      readMore: 'Read More',
      watchOnYoutube: 'Watch on YouTube',
      shareLink: 'Share Link',
      linkCopied: 'Link copied',
    },
    sermons: {
      title: 'Sermons & Worship Messages',
      subtitle: 'Search Sunday messages, Bible studies, and worship recordings.',
      searchPlaceholder: 'Search by title, scripture, or speaker...',
      allLanguages: 'All Languages',
      allSpeakers: 'All Speakers',
      allCategories: 'All Categories',
      allBooks: 'All Bible Books',
      featured: 'Featured Sermon',
      noResults: 'No sermons match your selected filters.',
      backToSermons: 'Back to All Sermons',
      previous: 'Previous',
      next: 'Next',
      pageLabel: 'Page',
    },
    events: {
      title: 'Church Events & Gatherings',
      subtitle: 'Upcoming worship services, fellowships, and community announcements.',
      upcomingTab: 'Upcoming Events',
      pastTab: 'Past Events Archive',
      noUpcoming: 'No upcoming events are currently scheduled.',
      noPast: 'No archived past events yet.',
      register: 'Register Online',
      directions: 'Get Directions',
      backToEvents: 'Back to Events',
    },
    ministries: {
      title: 'Ministries & Fellowships',
      subtitle: 'Serving children, youth, families, and neighbors in Christ.',
      empty: 'No ministries have been published yet.',
    },
    devotion: {
      title: 'Bible & Daily Devotion',
      subtitle: 'Daily scripture reflection and devotional articles for spiritual growth.',
      dailyVerseLabel: 'Verse of the Day',
      searchPlaceholder: 'Search devotionals or Bible references...',
      empty: 'No devotionals match your search.',
      backToList: 'Back to Devotionals',
    },
    prayer: {
      title: 'Prayer Requests',
      subtitle:
        'Submit your prayer request confidentially. Only authorized church prayer leaders have access to view requests.',
      nameLabel: 'Your Name (Optional)',
      namePlaceholder: 'Leave blank to remain anonymous',
      contactLabel: 'Phone or Email (Optional)',
      contactPlaceholder: 'Only if you wish pastoral follow-up',
      requestLabel: 'Prayer Request',
      requestPlaceholder: 'Write your prayer request here...',
      consentLabel:
        'I consent to authorized church prayer leaders reviewing this request privately for prayer.',
      privacyNote:
        'Confidentiality notice: Requests are never published publicly and follow our scheduled retention policy.',
      submit: 'Submit Prayer Request',
      submitting: 'Submitting...',
      successTitle: 'Prayer Request Received',
      successBody: 'Thank you for sharing. Our prayer team will faithfully uphold your request.',
      sendAnother: 'Submit Another Request',
    },
    contact: {
      title: 'Contact & Plan Your Visit',
      subtitle: 'Official church address, worship schedule, and direct message form.',
      addressLabel: 'Church Address',
      phoneLabel: 'Phone Number',
      emailLabel: 'Church Email',
      whatsappCta: 'Message on WhatsApp',
      mapsCta: 'Open in Google Maps',
      notConfigured: 'Not yet configured by church administrator',
      formTitle: 'Send Us a Message',
      nameLabel: 'Full Name',
      emailOrPhoneLabel: 'Email Address (Optional)',
      phoneInputLabel: 'Phone Number (Optional)',
      subjectLabel: 'Subject',
      messageLabel: 'Message',
      send: 'Send Message',
      sending: 'Sending...',
      sentSuccess: 'Your message has been sent. Our church office will respond soon.',
    },
    common: {
      loading: 'Loading church resources...',
      errorLoad: 'Unable to load this content right now.',
      retry: 'Try Again',
      translationFallbackBanner:
        'Notice: An English version of this item is not yet available, so the Tamil version is shown below.',
      copyright: "© 2026 E.C.I St. Matthew's Church. All rights reserved.",
      privacyPolicy: 'Privacy Policy',
      termsOfUse: 'Terms of Use',
      notFoundTitle: 'Page Not Found',
      notFoundBody: 'The page you requested may have moved or does not exist.',
      backHome: 'Return to Home',
    },
    ai: {
      openAssistant: 'Church Guide',
      title: 'Church Companion & Photo Analyzer',
      chatTab: 'Ask Assistant',
      photoTab: 'Analyze Photo',
      chatWelcome:
        "Welcome! Ask me about Sunday worship timings, ministries, prayer requests, or Bible scriptures at E.C.I St. Matthew's Church.",
      chatPlaceholder: 'Ask a question in English or Tamil...',
      send: 'Send',
      quickPrompts: [
        'What are the Sunday worship timings?',
        'How can I submit a prayer request?',
        'Tell me about Sunday School and Youth Ministry',
      ],
      photoPromptLabel: 'Analysis Prompt (Optional)',
      photoPromptPlaceholder: 'e.g. Summarize this event flyer or generate alt text',
      uploadPhoto: 'Choose Photo',
      analyzeButton: 'Analyze Image',
      analyzing: 'Analyzing...',
      photoEmptyHint:
        'Upload a church bulletin, event flyer, or sanctuary photo to extract details and generate bilingual alt text.',
      englishSummary: 'English Analysis',
      tamilSummary: 'Tamil Analysis',
      altTextTitle: 'Accessible Alt Text',
    },
  },
};
