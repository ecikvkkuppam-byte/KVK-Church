import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  devotionals,
  devotionalTranslations,
  events,
  eventTranslations,
  mediaAssets,
  ministries,
  ministryTranslations,
  pages,
  pageTranslations,
  sermons,
  sermonTranslations,
  siteSettings,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export const DEFAULT_CHURCH_SETTINGS = {
  churchNameEn: "E.C.I St. Matthew's Church",
  churchNameTa: 'ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்',
  taglineEn: 'Growing in Faith, Sharing His Love',
  taglineTa: 'விசுவாசத்தில் வளர்ந்து, அவருடைய அன்பைப் பகிர்வோம்',
  logoUrl: '',
  defaultLanguage: 'ta',
  addressEn: '[Placeholder: Enter Official Church Street Address in Admin Settings]',
  addressTa: '[மாதிரி: அதிகாரப்பூர்வ தேவாலய முகவரியை நிர்வாகப் பகுதியில் உள்ளிடவும்]',
  phone: '',
  email: '',
  whatsappNumber: '',
  googleMapsUrl: '',
  latitude: null as number | null,
  longitude: null as number | null,
  placeId: '',
  youtubeChannelUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  pastorNameEn: '[Placeholder: Pastor-in-Charge — Update in Admin Settings]',
  pastorNameTa: '[மாதிரி: பொறுப்பு போதகர் — நிர்வாகப் பகுதியில் புதுப்பிக்கவும்]',
  pastorMessageEn:
    "Grace and peace to you in the name of our Lord Jesus Christ. Whether you are visiting for the first time or seeking a church family, you are warmly welcome at E.C.I St. Matthew's Church. (Editable by church leadership in Admin Settings.)",
  pastorMessageTa:
    'நம் ஆண்டவராகிய இயேசு கிறிஸ்துவின் நாமத்தில் உங்களுக்கு கிருபையும் சமாதானமும் உண்டாவதாக. ஈ.சி.ஐ தூய மத்தேயு தேவாலயத்திற்கு உங்களை அன்புடன் வரவேற்கிறோம். (நிர்வாகப் பகுதியில் போதகர் செய்தியைத் திருத்தலாம்.)',
  seoTitleEn: "E.C.I St. Matthew's Church | Growing in Faith, Sharing His Love",
  seoTitleTa: 'ஈ.சி.ஐ தூய மத்தேயு தேவாலயம் | E.C.I St. Matthew\'s Church',
  seoDescriptionEn:
    "Official bilingual website of E.C.I St. Matthew's Church featuring Sunday worship timings, Tamil and English sermons, devotionals, events, and prayer fellowship.",
  seoDescriptionTa:
    'ஈ.சி.ஐ தூய மத்தேயு தேவாலயத்தின் அதிகாரப்பூர்வ தமிழ் மற்றும் ஆங்கில இணையதளம் — ஆராதனை நேரங்கள், பிரசங்கங்கள், நிகழ்வுகள் மற்றும் ஜெப விண்ணப்பங்கள்.',
  worshipSchedule: [
    {
      dayEn: 'Sunday Morning Worship (Tamil)',
      dayTa: 'ஞாயிறு காலை ஆராதனை (தமிழ்)',
      time: '08:30 AM – 10:30 AM',
      locationEn: 'Main Sanctuary [Editable in Admin]',
      locationTa: 'பிரதான ஆலயம் [நிர்வாகத்தில் திருத்தலாம்]',
    },
    {
      dayEn: 'Sunday School & Youth Fellowship',
      dayTa: 'ஞாயிறு பள்ளி மற்றும் வாலிபர் ஐக்கியம்',
      time: '10:45 AM – 11:45 AM',
      locationEn: 'Fellowship Hall [Editable in Admin]',
      locationTa: 'ஐக்கிய மண்டபம் [நிர்வாகத்தில் திருத்தலாம்]',
    },
    {
      dayEn: 'Wednesday Midweek Prayer',
      dayTa: 'புதன் மாலை ஜெபக் கூட்டம்',
      time: '06:30 PM – 08:00 PM',
      locationEn: 'Prayer Chapel [Editable in Admin]',
      locationTa: 'ஜெப அறை [நிர்வாகத்தில் திருத்தலாம்]',
    },
    {
      dayEn: 'Friday Fasting & Intercessory Prayer',
      dayTa: 'வெள்ளி உபவாச ஜெபம்',
      time: '10:00 AM – 12:30 PM',
      locationEn: 'Main Sanctuary [Editable in Admin]',
      locationTa: 'பிரதான ஆலயம் [நிர்வாகத்தில் திருத்தலாம்]',
    },
  ],
};

async function runSeed(): Promise<void> {
  try {
    const existingSettings = await db.select({ total: count() }).from(siteSettings);
    if ((existingSettings[0]?.total ?? 0) > 0) {
      return;
    }

    await db
      .insert(siteSettings)
      .values({
        settingKey: 'church_profile',
        settingValue: DEFAULT_CHURCH_SETTINGS,
      })
      .onConflictDoNothing();

    // Seed Media Assets using verified generated sanctuary imagery
    await db.insert(mediaAssets).values([
      {
        title: 'Sanctuary Interior (Hero)',
        url: '/src/assets/images/church_sanctuary_hero_1796538913140.jpg',
        altEn: 'Sunlit sanctuary interior with wooden pews and brass altar cross',
        altTa: 'சூரிய ஒளி நிறைந்த தேவாலய ஆலய உட்புறம் மற்றும் மர இருக்கைகள்',
        attribution: 'Church Visual Placeholder Asset',
        usagePermission: 'Church Authorized',
        mimeType: 'image/jpeg',
      },
      {
        title: 'Scripture on Wooden Lectern',
        url: '/src/assets/images/worship_bible_lectern_1795321417616.jpg',
        altEn: 'Open Bible resting on a handcrafted wooden lectern in morning light',
        altTa: 'காலை ஒளியில் மர பீடத்தில் திறந்திருக்கும் பரிசுத்த வேதாகமம்',
        attribution: 'Church Visual Placeholder Asset',
        usagePermission: 'Church Authorized',
        mimeType: 'image/jpeg',
      },
      {
        title: 'Fellowship Courtyard',
        url: '/src/assets/images/fellowship_hall_gathering_1795321491103.jpg',
        altEn: 'Church fellowship courtyard with shaded arches and chairs prepared for gathering',
        altTa: 'ஐக்கியக் கூட்டத்திற்காக ஆயத்தப்படுத்தப்பட்ட தேவாலய முற்றம்',
        attribution: 'Church Visual Placeholder Asset',
        usagePermission: 'Church Authorized',
        mimeType: 'image/jpeg',
      },
      {
        title: 'Chapel Morning Prayer Bench',
        url: '/src/assets/images/devotional_morning_light_1795321418538.jpg',
        altEn: 'Morning sunlight streaming through arched chapel windows onto a prayer bench',
        altTa: 'ஆலய ஜன்னல் வழியே ஜெப இருக்கையில் விழும் காலை ஒளி',
        attribution: 'Church Visual Placeholder Asset',
        usagePermission: 'Church Authorized',
        mimeType: 'image/jpeg',
      },
    ]);

    // Seed Core Bilingual Pages (About, Privacy Policy, Terms of Use)
    const [aboutPage] = await db
      .insert(pages)
      .values({
        slug: 'about',
        pageType: 'about',
        status: 'published',
        publishedAt: new Date(),
      })
      .returning();

    await db.insert(pageTranslations).values([
      {
        pageId: aboutPage.id,
        languageCode: 'ta',
        title: 'எங்களைப் பற்றி — ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்',
        content:
          '[மாதிரி உள்ளடக்கம் — நிர்வாகப் பகுதியில் திருத்தவும்]\n\nஈ.சி.ஐ தூய மத்தேயு தேவாலயம் விசுவாசத்தில் வளரவும், கிறிஸ்துவின் அன்பைச் சமூகத்துடன் பகிர்ந்து கொள்ளவும் அழைக்கப்பட்ட ஒரு கிறிஸ்தவ ஐக்கியமாகும்.\n\nநமது நோக்கம் (Mission): கடவுளின் வார்த்தையை உண்மையாய் போதித்து, குடும்பங்களையும் இளைய தலைமுறையினரையும் ஆவிக்குரிய வாழ்வில் பலப்படுத்துவது.\n\nநமது தரிசனம் (Vision): ஜெபம், ஆராதனை, சகோதர அன்பு மற்றும் நற்செய்திப் பணியின் மூலம் கிறிஸ்துவின் சாட்சியாக வாழ்வது.\n\nவிசுவாச அறிக்கை: திரியேக தேவன் (பிதா, குமாரன், பரிசுத்த ஆவியானவர்), பரிசுத்த வேதாகமத்தின் தெய்வீக அதிகாரம், மற்றும் இயேசு கிறிஸ்துவின் மூலம் கிடைக்கும் இரட்சிப்பை நாங்கள் விசுவாசிக்கிறோம்.',
        seoTitle: 'எங்களைப் பற்றி | ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்',
        seoDescription:
          'ஈ.சி.ஐ தூய மத்தேயு தேவாலயத்தின் வரலாறு, நோக்கம், தரிசனம் மற்றும் ஆராதனை நேரங்கள்.',
      },
      {
        pageId: aboutPage.id,
        languageCode: 'en',
        title: "About E.C.I St. Matthew's Church",
        content:
          "[Placeholder Content — Edit Official History & Leadership in Admin Dashboard]\n\nE.C.I St. Matthew's Church is a welcoming Christian congregation committed to growing in faith and sharing Christ's love with neighbors and families.\n\nOur Mission: To faithfully proclaim God's Word, nurture families and youth in Scripture, and serve our community with compassion.\n\nOur Vision: To be a Christ-centered sanctuary rooted in worship, prayer, discipleship, and outreach.\n\nStatement of Faith: We believe in the Triune God—Father, Son, and Holy Spirit—the authority of Holy Scripture, and salvation through grace by faith in Jesus Christ.",
        seoTitle: "About Us | E.C.I St. Matthew's Church",
        seoDescription:
          "Learn about the mission, vision, statement of faith, and worship timings of E.C.I St. Matthew's Church.",
      },
    ]);

    const [privacyPage] = await db
      .insert(pages)
      .values({
        slug: 'privacy-policy',
        pageType: 'policy',
        status: 'published',
        publishedAt: new Date(),
      })
      .returning();

    await db.insert(pageTranslations).values([
      {
        pageId: privacyPage.id,
        languageCode: 'ta',
        title: 'தனியுரிமைக் கொள்கை (Privacy Policy)',
        content:
          'ஜெப விண்ணப்பங்கள் மற்றும் தொடர்பு படிவங்கள் மூலம் நீங்கள் பகிரும் தகவல்கள் அங்கீகரிக்கப்பட்ட தேவாலய ஊழியர்களால் மட்டுமே ரகசியமாகப் பயன்படுத்தப்படும். மூன்றாம் தரப்பினருடன் பகிரப்படாது. தக்கவைப்புக் கொள்கையின்படி குறிப்பிட்ட காலத்திற்குப் பிறகு தனிப்பட்ட தகவல்கள் நீக்கப்படலாம்.',
        seoTitle: 'தனியுரிமைக் கொள்கை | ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்',
        seoDescription: 'தேவாலய இணையதளத்தின் தனியுரிமை மற்றும் தரவுப் பாதுகாப்புக் கொள்கை.',
      },
      {
        pageId: privacyPage.id,
        languageCode: 'en',
        title: 'Privacy Policy',
        content:
          'Personal details optionally shared through prayer requests or contact forms are kept confidential and accessible strictly to authorized church staff. We do not sell or share personal information with third parties, and prayer requests follow scheduled retention policies.',
        seoTitle: "Privacy Policy | E.C.I St. Matthew's Church",
        seoDescription: "Privacy and data protection policy for E.C.I St. Matthew's Church.",
      },
    ]);

    const [termsPage] = await db
      .insert(pages)
      .values({
        slug: 'terms-of-use',
        pageType: 'policy',
        status: 'published',
        publishedAt: new Date(),
      })
      .returning();

    await db.insert(pageTranslations).values([
      {
        pageId: termsPage.id,
        languageCode: 'ta',
        title: 'பயன்பாட்டு விதிமுறைகள் (Terms of Use)',
        content:
          'இந்த இணையதளத்தில் வெளியிடப்படும் பிரசங்கங்கள், தியானங்கள் மற்றும் நிகழ்வுத் தகவல்கள் ஆவிக்குரிய வளர்ச்சிக்காக மட்டுமே வழங்கப்படுகின்றன. அனுமதியின்றி வணிக நோக்கத்திற்காகப் பயன்படுத்தக் கூடாது.',
        seoTitle: 'பயன்பாட்டு விதிமுறைகள் | ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்',
        seoDescription: 'தேவாலய இணையதளப் பயன்பாட்டு விதிமுறைகள்.',
      },
      {
        pageId: termsPage.id,
        languageCode: 'en',
        title: 'Terms of Use',
        content:
          'Sermons, devotionals, and event announcements published on this website are provided for spiritual edification and congregation communication. Content may not be republished commercially without church authorization.',
        seoTitle: "Terms of Use | E.C.I St. Matthew's Church",
        seoDescription: "Terms of use for E.C.I St. Matthew's Church website.",
      },
    ]);

    // Seed all 8 Ministries
    const ministrySeed = [
      {
        slug: 'sunday-school',
        category: 'Sunday School',
        imageUrl: '/src/assets/images/fellowship_hall_gathering_1795321491103.jpg',
        scheduleEn: 'Sundays · 10:45 AM',
        scheduleTa: 'ஞாயிறு · காலை 10:45',
        sortOrder: 1,
        ta: {
          title: 'ஞாயிறு பள்ளி (Sunday School)',
          description:
            'சிறுவர்கள் மற்றும் குழந்தைகளுக்கு வேதாகமக் கதைகள், பாடல்கள் மற்றும் கிறிஸ்தவ ஒழுக்கங்களை அன்புடன் கற்றுக்கொடுக்கும் ஊழியம்.',
        },
        en: {
          title: 'Sunday School',
          description:
            'Nurturing children with foundational Bible stories, scripture memory, worship songs, and Christian character in age-appropriate classes.',
        },
      },
      {
        slug: 'vacation-bible-school',
        category: 'Vacation Bible School',
        imageUrl: '/src/assets/images/fellowship_hall_gathering_1795321491103.jpg',
        scheduleEn: 'Annual Summer Program',
        scheduleTa: 'ஆண்டுதோறும் கோடை விடுமுறை சிறப்பு முகாம்',
        sortOrder: 2,
        ta: {
          title: 'விடுமுறை வேதாகமப் பள்ளி (VBS)',
          description:
            'கோடை விடுமுறையில் சிறுவர்கள் மற்றும் மாணவர்களுக்காக நடத்தப்படும் சிறப்பு வேதாகம பாடல்கள், கைவினை மற்றும் கதை வகுப்புகள்.',
        },
        en: {
          title: 'Vacation Bible School (VBS)',
          description:
            'An annual summer Bible camp filled with scripture themes, music, crafts, and joyful fellowship for children and families.',
        },
      },
      {
        slug: 'youth-ministry',
        category: 'Youth Ministry',
        imageUrl: '/src/assets/images/church_sanctuary_hero_1796538913140.jpg',
        scheduleEn: 'Sundays · After Morning Service',
        scheduleTa: 'ஞாயிறு · காலை ஆராதனைக்குப் பின்',
        sortOrder: 3,
        ta: {
          title: 'வாலிபர் ஐக்கியம் (Youth Ministry)',
          description:
            'இளைஞர்கள் வேதாகம அடிப்படையில் விசுவாசத்தில் வளரவும், சேவை மனப்பான்மையோடு வாழவும் வழிநடத்தும் ஐக்கியம்.',
        },
        en: {
          title: 'Youth Ministry',
          description:
            'Equipping young people to grow in Biblical discernment, worship leadership, and faithful service in campus and community life.',
        },
      },
      {
        slug: 'womens-fellowship',
        category: "Women's Fellowship",
        imageUrl: '/src/assets/images/devotional_morning_light_1795321418538.jpg',
        scheduleEn: 'Monthly Gathering [Editable]',
        scheduleTa: 'மாதாந்திரக் கூட்டம் [திருத்தக்கூடியது]',
        sortOrder: 4,
        ta: {
          title: 'பெண்கள் ஐக்கியம் (Women’s Fellowship)',
          description:
            'குடும்பங்கள் மற்றும் சபைக்காக ஜெபித்து, வேத தியானத்திலும் கருணைப் பணிகளிலும் ஈடுபடும் சகோதரிகளின் ஐக்கியம்.',
        },
        en: {
          title: "Women's Fellowship",
          description:
            'Sisters gathering regularly for intercessory prayer, Bible study, mutual encouragement, and compassionate outreach.',
        },
      },
      {
        slug: 'mens-fellowship',
        category: "Men's Fellowship",
        imageUrl: '/src/assets/images/worship_bible_lectern_1795321417616.jpg',
        scheduleEn: 'Monthly Gathering [Editable]',
        scheduleTa: 'மாதாந்திரக் கூட்டம் [திருத்தக்கூடியது]',
        sortOrder: 5,
        ta: {
          title: 'ஆண்கள் ஐக்கியம் (Men’s Fellowship)',
          description:
            'சபை மற்றும் குடும்பத் தலைவர்களாக விசுவாசத்திலும் பொறுப்பிலும் வளர உதவும் சகோதரர்களின் வேத தியான ஐக்கியம்.',
        },
        en: {
          title: "Men's Fellowship",
          description:
            'Encouraging men in faithful spiritual leadership at home, in the workplace, and in service to the local congregation.',
        },
      },
      {
        slug: 'family-worship',
        category: 'Family Worship',
        imageUrl: '/src/assets/images/church_sanctuary_hero_1796538913140.jpg',
        scheduleEn: 'First Sunday & Cottage Fellowships',
        scheduleTa: 'முதல் ஞாயிறு & இல்ல ஜெபக் கூட்டங்கள்',
        sortOrder: 6,
        ta: {
          title: 'குடும்ப ஆராதனை (Family Worship)',
          description:
            'குடும்பங்கள் இணைந்து தேவனைத் துதித்து, அன்பிலும் ஐக்கியத்திலும் பலப்பட நடத்தப்படும் ஆராதனை மற்றும் இல்லக் கூட்டங்கள்.',
        },
        en: {
          title: 'Family Worship',
          description:
            'Bringing generations together in shared Scripture reading, prayer, and cottage fellowships across member homes.',
        },
      },
      {
        slug: 'prayer-meetings',
        category: 'Prayer Meetings',
        imageUrl: '/src/assets/images/devotional_morning_light_1795321418538.jpg',
        scheduleEn: 'Wednesdays 6:30 PM & Fridays 10:00 AM',
        scheduleTa: 'புதன் மாலை 6:30 & வெள்ளி காலை 10:00',
        sortOrder: 7,
        ta: {
          title: 'ஜெபக் கூட்டங்கள் (Prayer Meetings)',
          description:
            'சபை, குடும்பங்கள், நோயுற்றோர் மற்றும் தேசத்தின் சமாதானத்திற்காகத் தொடர்ந்து ஏறெடுக்கப்படும் வாராந்திர ஜெபக் கூட்டங்கள்.',
        },
        en: {
          title: 'Prayer Meetings',
          description:
            'Weekly midweek and fasting prayer gatherings interceding for families, healing, missions, and peace in our community.',
        },
      },
      {
        slug: 'evangelism-outreach',
        category: 'Evangelism and Outreach',
        imageUrl: '/src/assets/images/fellowship_hall_gathering_1795321491103.jpg',
        scheduleEn: 'Monthly Community Outreach',
        scheduleTa: 'மாதாந்திர நற்செய்தி மற்றும் நலத்திட்டப் பணி',
        sortOrder: 8,
        ta: {
          title: 'நற்செய்தி மற்றும் சமூகப் பணி (Evangelism & Outreach)',
          description:
            'கிறிஸ்துவின் அன்பை வார்த்தையிலும் செயலிலும் பகிர்ந்துகொண்டு தேவைப்படுவோருக்கு உதவும் ஊழியம்.',
        },
        en: {
          title: 'Evangelism and Outreach',
          description:
            'Sharing the hope of the Gospel through neighborhood visitation, literature distribution, and practical acts of care.',
        },
      },
    ];

    for (const m of ministrySeed) {
      const [inserted] = await db
        .insert(ministries)
        .values({
          slug: m.slug,
          category: m.category,
          imageUrl: m.imageUrl,
          scheduleEn: m.scheduleEn,
          scheduleTa: m.scheduleTa,
          status: 'published',
          sortOrder: m.sortOrder,
        })
        .returning();

      await db.insert(ministryTranslations).values([
        {
          ministryId: inserted.id,
          languageCode: 'ta',
          title: m.ta.title,
          description: m.ta.description,
        },
        {
          ministryId: inserted.id,
          languageCode: 'en',
          title: m.en.title,
          description: m.en.description,
        },
      ]);
    }

    // Seed Daily Verse & Devotional
    const [dailyDevo] = await db
      .insert(devotionals)
      .values({
        publicationDate: '2026-11-22',
        bibleReference: 'Matthew 5:14–16 / மத்தேயு 5:14–16',
        isDailyVerse: true,
        status: 'published',
      })
      .returning();

    await db.insert(devotionalTranslations).values([
      {
        devotionalId: dailyDevo.id,
        languageCode: 'ta',
        title: 'உலகத்திற்கு வெளிச்சமாயிருங்கள்',
        content:
          '“நீங்கள் உலகத்திற்கு வெளிச்சமாயிருக்கிறீர்கள்; மலையின்மேல் இருக்கிற பட்டணம் மறைந்திருக்கமாட்டாது... இவ்விதமாய், மனுஷர் உங்கள் நற்கிரியைகளைக் கண்டு, பரலோகத்திலிருக்கிற உங்கள் பிதாவை மகிமைப்படுத்தும்படி, உங்கள் வெளிச்சம் அவர்கள் முன்பாகப் பிரகாசிக்கக்கடவது.” (மத்தேயு 5:14, 16)\n\nதியானம்: நம் ஒவ்வொருவரின் அன்றாட வாழ்க்கையிலும், பணித்தளத்திலும், குடும்பத்திலும் கிறிஸ்துவின் அன்பையும் சத்தியத்தையும் வெளிப்படுத்த தேவன் நம்மை அழைக்கிறார்.',
      },
      {
        devotionalId: dailyDevo.id,
        languageCode: 'en',
        title: 'Light of the World in Daily Life',
        content:
          '“You are the light of the world. A city set on a hill cannot be hidden... In the same way, let your light shine before others, so that they may see your good works and give glory to your Father who is in heaven.” (Matthew 5:14, 16)\n\nReflection: Christ calls His church not to withdraw in fear, but to bear gentle, steadfast witness through integrity, hospitality, and daily compassion.',
      },
    ]);

    const [secondDevo] = await db
      .insert(devotionals)
      .values({
        publicationDate: '2026-11-18',
        bibleReference: 'Psalm 121:1–2 / சங்கீதம் 121:1–2',
        isDailyVerse: false,
        status: 'published',
      })
      .returning();

    await db.insert(devotionalTranslations).values([
      {
        devotionalId: secondDevo.id,
        languageCode: 'ta',
        title: 'நமது ஒத்தாசை எங்கிருந்து வரும்?',
        content:
          '“எனக்கு ஒத்தாசை வரும் பர்வதங்களுக்கு நேராக என் கண்களை ஏறெடுக்கிறேன். வானத்தையும் பூமியையும் உண்டாக்கின கர்த்தரிடத்திலிருந்து எனக்கு ஒத்தாசை வரும்.” (சங்கீதம் 121:1–2)\n\nசவாலான நேரங்களிலும் தேவனுடைய கரம் நம்மைத் தாங்கி நடத்தும் என்ற உறுதியான நம்பிக்கையோடு ஜெபத்தில் நிலைத்திருப்போம்.',
      },
      {
        devotionalId: secondDevo.id,
        languageCode: 'en',
        title: 'Our Help Comes from the Lord',
        content:
          '“I lift up my eyes to the hills. From where does my help come? My help comes from the Lord, who made heaven and earth.” (Psalm 121:1–2)\n\nEven when the path ahead feels uncertain, we anchor our confidence in the Maker of heaven and earth, who watches over His people without slumber.',
      },
    ]);

    // Seed Template Sermons (clearly marked for replacement with official church YouTube links)
    const [sermon1] = await db
      .insert(sermons)
      .values({
        speaker: '[Placeholder: Parish Pastor]',
        sermonDate: '2026-11-15',
        bibleReference: 'Matthew 11:28–30',
        youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
        thumbnailUrl: '/src/assets/images/worship_bible_lectern_1795321417616.jpg',
        category: 'Sunday Worship',
        primaryLanguage: 'ta',
        isFeatured: true,
        status: 'published',
      })
      .returning();

    await db.insert(sermonTranslations).values([
      {
        sermonId: sermon1.id,
        languageCode: 'ta',
        title: 'கிறிஸ்துவில் இளைப்பாறுதல் (மாதிரிப் பிரசங்கம்)',
        description:
          'மத்தேயு 11:28–30 அடிப்படையில் தேவாலயத்தின் மாதிரிப் பிரசங்கப் பதிவு. நிர்வாகப் பகுதியில் உங்கள் தேவாலயத்தின் அதிகாரப்பூர்வ YouTube வீடியோ இணைப்பை உள்ளிடவும்.',
      },
      {
        sermonId: sermon1.id,
        languageCode: 'en',
        title: 'Rest in Christ (Template Sermon Entry)',
        description:
          'Template sermon record based on Matthew 11:28–30. Replace the YouTube URL and speaker name with your official church recording in the Admin Dashboard.',
      },
    ]);

    const [sermon2] = await db
      .insert(sermons)
      .values({
        speaker: '[Placeholder: Guest Speaker]',
        sermonDate: '2026-11-08',
        bibleReference: 'John 15:1–8',
        youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
        thumbnailUrl: '/src/assets/images/church_sanctuary_hero_1796538913140.jpg',
        category: 'Bible Study',
        primaryLanguage: 'en',
        isFeatured: false,
        status: 'published',
      })
      .returning();

    await db.insert(sermonTranslations).values([
      {
        sermonId: sermon2.id,
        languageCode: 'ta',
        title: 'திராட்சைச் செடியில் நிலைத்திருத்தல் (மாதிரி)',
        description:
          'யோவான் 15:1–8 அடிப்படையிலான வேதப் பாடத் தொடர். நிர்வாகப் பகுதியில் உண்மையான பதிவுகளைச் சேர்க்கலாம்.',
      },
      {
        sermonId: sermon2.id,
        languageCode: 'en',
        title: 'Abiding in the True Vine (Template Entry)',
        description:
          'Midweek Bible reflection from John 15:1–8. Update this entry via Sermon Management in the Admin Dashboard.',
      },
    ]);

    // Seed Events (2 upcoming, 1 past archived)
    const [event1] = await db
      .insert(events)
      .values({
        startAt: new Date('2026-11-29T08:30:00Z'),
        endAt: new Date('2026-11-29T11:30:00Z'),
        venue: 'Main Sanctuary [Update venue in Admin]',
        bannerUrl: '/src/assets/images/church_sanctuary_hero_1796538913140.jpg',
        status: 'published',
      })
      .returning();

    await db.insert(eventTranslations).values([
      {
        eventId: event1.id,
        languageCode: 'ta',
        title: 'திருவருகைக் கால சிறப்பு ஆராதனை (மாதிரி நிகழ்வு)',
        description:
          'நன்றி செலுத்துதல் மற்றும் திருவருகைக் கால ஆயத்த சிறப்பு ஆராதனை. நிர்வாகப் பகுதியில் தேதி, நேரம் மற்றும் இடத்தை மாற்றலாம்.',
      },
      {
        eventId: event1.id,
        languageCode: 'en',
        title: 'Advent Thanksgiving & Preparation Service (Template)',
        description:
          'Congregational worship and thanksgiving service. Customize exact date, venue, and registration link in Admin Event Management.',
      },
    ]);

    const [event2] = await db
      .insert(events)
      .values({
        startAt: new Date('2026-12-06T17:00:00Z'),
        endAt: new Date('2026-12-06T19:00:00Z'),
        venue: 'Fellowship Hall [Update venue in Admin]',
        bannerUrl: '/src/assets/images/fellowship_hall_gathering_1795321491103.jpg',
        status: 'published',
      })
      .returning();

    await db.insert(eventTranslations).values([
      {
        eventId: event2.id,
        languageCode: 'ta',
        title: 'கிறிஸ்துமஸ் கரோல் மற்றும் சிறுவர் நிகழ்ச்சி (மாதிரி)',
        description:
          'ஞாயிறு பள்ளி மற்றும் வாலிபர் ஐக்கியத்தின் சார்பில் நடைபெறும் கரோல் ஆராதனை மாலை.',
      },
      {
        eventId: event2.id,
        languageCode: 'en',
        title: 'Christmas Carol & Sunday School Fellowship (Template)',
        description:
          'An evening of hymns, scripture readings, and children’s presentations. Edit details in the Admin Dashboard.',
      },
    ]);

    const [pastEvent] = await db
      .insert(events)
      .values({
        startAt: new Date('2026-10-18T09:00:00Z'),
        endAt: new Date('2026-10-18T12:00:00Z'),
        venue: 'Main Sanctuary',
        bannerUrl: '/src/assets/images/devotional_morning_light_1795321418538.jpg',
        status: 'archived',
      })
      .returning();

    await db.insert(eventTranslations).values([
      {
        eventId: pastEvent.id,
        languageCode: 'ta',
        title: 'அறுவடைத் திருநாள் சிறப்பு ஐக்கியம் (முடிந்த நிகழ்வு)',
        description: 'கடந்த மாத நன்றி செலுத்தும் சிறப்பு ஆராதனைப் பதிவு.',
      },
      {
        eventId: pastEvent.id,
        languageCode: 'en',
        title: 'Harvest Thanksgiving Fellowship (Archived)',
        description: 'Past congregation thanksgiving gathering preserved in the event archive.',
      },
    ]);
  } catch (err) {
    console.error('Database seed warning:', err);
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
