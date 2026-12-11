/**
 * Every word on the page, in Arabic and English, taken from the driver's
 * 2027 sponsorship deck. Change copy here, not in the components.
 */

export type Lang = "ar" | "en";
export type ReelKey = "driver" | "podium" | "muscle" | "crew" | "coupe";
export type FilmKey = "onboard" | "night" | "film";
export type ShotKey = "pitlane" | "talk" | "rounds";

const brand = {
  first: "م",
  dir: "rtl" as "rtl" | "ltr",
  rest: "غروي",
  fullName: "محمد علي غروي",
  tagline: "عرض رعاية موسم 2027",
};

const nav = [
  { label: "الملف", href: "#profile" },
  { label: "المسيرة", href: "#journey" },
  { label: "الإعلام", href: "#reach" },
  { label: "الموسم", href: "#season" },
  { label: "الشراكة", href: "#partner" },
];

const hero = {
  title: "غروي",
  name: "محمد غروي",
  kicker: "ملف المتسابق · موسم 2027",
  sub: "متسابق سعودي · المركز الثالث في كأس السيارات الأمريكية",
  veil: "ادعس، روح معي تحت عشان يختفي الدخان",
  site: "حلبة البحرين الدولية · 2026",
};

const profile = {
  eyebrow: "نبذة عن المتسابق",
  heading: "متسابق برخصة منافسة، مهندس، وصانع محتوى",
  body: "شاب سعودي في الخامسة والعشرين، مهندس ميكانيكا يجمع بين الفهم التقني للسيارة وشغف المنافسة. بدأ بسيارات طريق عدّلها بنفسه، ثم انتقل إلى البطولات الرسمية حتى صعد إلى منصة التتويج، ويشارك جمهوره كل خطوة في الطريق.",
};

const reel: { key: ReelKey; tag: string; title: string; body: string }[] = [
  {
    key: "driver",
    tag: "متسابق سعودي",
    title: "محمد غروي",
    body: "متسابق برخصة منافسة، مهندس، وصانع محتوى.",
  },
  {
    key: "podium",
    tag: "3 نوفمبر 2026",
    title: "المركز الثالث",
    body: "كأس السيارات الأمريكية ضمن سلسلة موتور مانيا، على حلبة البحرين الدولية.",
  },
  {
    key: "muscle",
    tag: "السيارة",
    title: "دودج تشالنجر إس آر تي",
    body: "ثماني أسطوانات بسعة 6.4 لتر، وقفص حماية كرومولي معتمد من الاتحاد الدولي.",
  },
  {
    key: "crew",
    tag: "الفريق",
    title: "خلف كل سباق فريق متكامل",
    body: "تجهيز فني للسيارة، إدارة وتنسيق، وتصوير وإنتاج إعلامي.",
  },
  {
    key: "coupe",
    tag: "السيارة القادمة",
    title: "بي إم دبليو إم 2 سي إس",
    body: "530 حصانًا، سداسي توربو مزدوج بسعة 3 لترات، وعزم 650 نيوتن متر.",
  },
];

/** The four stages of the journey, in drawing order around the lap. */
const car = {
  alt: "سيارة السباق دودج تشالنجر بكسوة محمد غروي",
  credit: {
    prefix: "المجسم ثلاثي الأبعاد:",
    title: "( FREE ) Dodge Challenger SRT",
    titleUrl:
      "https://sketchfab.com/3d-models/free-dodge-challenger-srt-38a1fd572beb433fa2d26d8c1070c8fa",
    by: "من",
    author: "SDC PERFORMANCE",
    authorUrl: "https://sketchfab.com/Lambo_SC04",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    note: "مع تعديل الكسوة",
  },
};

const journey = {
  eyebrow: "المسيرة",
  heading: "من المركز الأخير إلى منصة دولية",
  legs: [
    { title: "البداية", body: "سيارات طريق بناها وعدّلها بنفسه بتصاميم وأفكار أصلية." },
    { title: "الظهور الأول", body: "المركز الأخير في أول سباق رسمي وسط تشكيك في سيارته." },
    { title: "أول منصة", body: "المركز الثالث في تايم أتاك، ثم أول مشاركة رسمية في تسلق التلال." },
    {
      title: "منصة دولية",
      body: "المركز الثالث في كأس السيارات الأمريكية على حلبة البحرين الدولية، نوفمبر 2026.",
    },
  ],
};

/** The short films and race-day photos. */
const paddock = {
  eyebrow: "أفلام وصور",
  heading: "من قلب الحلبة",
  body: "ثلاثة أفلام قصيرة وصور من أيام السباق: من مقعد السائق، من الصيانة، ومن بين الناس.",
  play: "تشغيل الفيلم",
  filmsLabel: "اختر فيلمًا",
  films: [
    {
      key: "onboard",
      title: "من مقعد السائق",
      body: "لفة بكاميرتين، داخل السيارة وأمامها، بصوت محمد.",
      length: "1:06",
    },
    {
      key: "night",
      title: "ليلة المشاركة",
      body: "التشالنجر تحت أضواء الحلبة، من الكراج إلى حارة الصيانة.",
      length: "1:00",
    },
    {
      key: "film",
      title: "أجواء البادوك",
      body: "الفريق والضيوف والسيارات بين الجولات.",
      length: "0:47",
    },
  ] as { key: FilmKey; title: string; body: string; length: string }[],
  shots: [
    { key: "pitlane", caption: "حارة الصيانة ليلًا" },
    { key: "talk", caption: "حديث أمام الكراج" },
    { key: "rounds", caption: "بين الجولات" },
  ] as { key: ShotKey; caption: string }[],
};

const credentials = {
  eyebrow: "صوت موثوق",
  heading: "صانع محتوى مرخّص",
  portraitAlt: "محمد غروي ببدلة السباق إلى جانب سيارته والعلم السعودي",
  items: [
    { label: "موثوق 000057", body: "صانع محتوى مرخّص رسميًا" },
    { label: "رخصة منافسة", body: "متسابق برخصة من الاتحاد السعودي للسيارات" },
    { label: "سفير فلوادي", body: "سفير علامة فلوادي أوتو" },
    { label: "توصيات تُطبّق", body: "متابعين يثقون بالمهندس خلف المقود، حقق أرقام قياسية للإعلان" },
  ],
  statementTitle: "باسم الوطن، نحو القمة",
  statement:
    "أفخر بتمثيل المملكة العربية السعودية في ميادين رياضة المحركات، وأحمل علمها معي في كل مشاركة. طموحي أن أكون جزءًا من جيل سعودي يصنع حضوره، ويرفع اسم الوطن، ويسهم في تحقيق مستهدفات رؤية 2030.",
};

const reach = {
  eyebrow: "الوصول الإعلامي · آخر 90 يومًا",
  heading: "جمهور يكبر بسرعة",
  note: "إنستغرام من 3 سبتمبر إلى 1 ديسمبر 2026",
  stats: [
    { label: "مشاهدات", value: "401,278", growth: "زيادة 440% عن الفترة السابقة" },
    { label: "مشاهدون فريدون", value: "259,802", growth: "زيادة 661% عن الفترة السابقة" },
    { label: "مشاهدات المتابعين", value: "45,613", growth: "زيادة 145% عن الفترة السابقة" },
  ],
  accounts: [
    { name: "إنستغرام", detail: "8,565 متابع، حساب موثّق" },
    { name: "تيك توك", detail: "4,255 متابع، و228 ألف إعجاب" },
  ],
  mixLabel: "المشاهدات حسب نوع المحتوى",
  /** Views in thousands, used for the bar lengths. */
  mix: [
    { name: "ريلز", value: "365 ألف", thousands: 365 },
    { name: "ستوري", value: "26 ألف", thousands: 26 },
    { name: "منشورات", value: "10 آلاف", thousands: 10 },
  ],
};

const why = {
  eyebrow: "لماذا ترعى محمد",
  heading: "أربعة أسباب لتكون علامتك معه",
  items: [
    "منصة تتويج على حلبة دولية",
    "حساب فعال ومحتوى شبابي غير مدعوم بصفة رسمية",
    "صانع محتوى مرخّص يثق جمهوره بتوصياته",
    "موسم 2027 في السعودية والبحرين وقطر",
  ],
};

const season = {
  eyebrow: "روزنامة السباقات",
  heading: "أحداث الموسم",
  lead: "سيارة جديدة، خطة أوسع، وحضور في السعودية والبحرين وقطر",
  note: "مواعيد 2027 لم تُعلن بعد. الأشهر مبنية على تسلسل عام 2026 وتُحدَّث عند صدور الجدول الرسمي، والهدف 20 مشاركة.",
  events: [
    { name: "تسلق التلال", place: "عقبة المحمدية، الطائف", rounds: 3, unit: "جولات" },
    { name: "تايم أتاك", place: "حلبة كورنيش جدة", rounds: 3, unit: "جولات" },
    { name: "موتور مانيا", place: "حلبة كورنيش جدة", rounds: 2, unit: "جولتان" },
    {
      name: "كأس السيارات الأمريكية",
      place: "حلبة البحرين الدولية",
      rounds: 1,
      unit: "جولة",
      badge: "المركز الثالث 2026",
    },
    { name: "موتور مانيا · الختام", place: "حلبة لوسيل الدولية، قطر", rounds: 1, unit: "جولة" },
  ] as { name: string; place: string; rounds: number; unit: string; badge?: string }[],
};

const partner = {
  eyebrow: "الطلب",
  heading: "راعٍ واحد لموسم كامل",
  askLabel: "قيمة الرعاية المطلوبة",
  ask: "751,500",
  askUnit: "ريال سعودي لموسم 2027 كاملًا",
  note: "تقدير أولي غير ملزم · لا يشمل السفر والفنادق",
  budgets: [
    {
      name: "الميزانية التأسيسية",
      total: "490,000",
      lines: [
        ["شراء السيارة", "400,000"],
        ["رول كيج وتعليق وتبريد وبرمجة", "70,000"],
        ["بدلة وحذاء ومستلزمات", "20,000"],
      ],
    },
    {
      name: "الميزانية التشغيلية",
      total: "261,500",
      lines: [
        ["رسوم 20 مشاركة", "42,500"],
        ["إطارات السباق", "100,000"],
        ["تشغيل وصيانة سنوية", "119,000"],
      ],
    },
  ] as { name: string; total: string; lines: [string, string][] }[],
  benefits: [
    { name: "الظهور", body: "الشعار على السيارة وبدلة السائق وملابس الفريق" },
    { name: "المحتوى", body: "تجربة المنتج وتوصيات السائق ومحتوى مشترك" },
    { name: "التغطية", body: "شبّاك وبيربل ساند" },
  ],
};

const contact = {
  eyebrow: "تواصل معنا",
  headingA: "لنتسابق",
  headingB: "معًا",
  body: "الرحلة مستمرة ومكان علامتك معنا. نبحث عن شريك يؤمن بموهبة سعودية تصعد، ويشارك محمد خطوته التالية على حلبات المنطقة.",
  /** Estimated: the 2027 dates are not announced; the deck's calendar starts in July. */
  seasonStart: "2027-07-01T00:00:00+03:00",
  countdownLabel: "العد التنازلي لموسم 2027 · يوليو (موعد تقديري)",
  portraitAlt: "محمد غروي بقناع السباق",
  lines: [
    { name: "الجوال", value: "+966 54 654 6688", href: "tel:+966546546688" },
    {
      name: "البريد",
      value: "engmohammed.gharawi@gmail.com",
      href: "mailto:engmohammed.gharawi@gmail.com",
    },
    { name: "إنستغرام", value: "@392mag", href: "https://www.instagram.com/392mag" },
    { name: "تيك توك", value: "M.Gharawi A+" },
  ] as { name: string; value: string; href?: string }[],
};

const ui = {
  backToTop: "العودة إلى الأعلى",
  primaryNav: "التنقل الرئيسي",
  cta: "كن الراعي",
  menu: "القائمة",
  close: "إغلاق",
  contactNav: "تواصل معنا",
  footerTop: "العودة إلى خط البداية ↑",
  lapTime: "زمن اللفة",
  speed: "السرعة",
  kmh: "كم/س",
  scroll: "مرّر",
  playMusic: "تشغيل الأغنية",
  pauseMusic: "إيقاف الأغنية",
  lapDone: "اكتمال اللفة",
  stage: "المرحلة",
  lapAria: "مخطط حلبة يُرسم على أربع مراحل تمثّل مسيرة المتسابق",
  units: ["يوم", "ساعة", "دقيقة", "ثانية"],
  notFoundTitle: "الصفحة غير موجودة",
  notFoundBody: "الصفحة التي تبحث عنها غير موجودة أو تم نقلها.",
  goHome: "العودة للرئيسية",
  errorTitle: "تعذّر تحميل الصفحة",
  errorBody: "حدث خطأ. جرّب مرة أخرى أو ارجع للصفحة الرئيسية.",
  tryAgain: "حاول مرة أخرى",
  switchLabel: "English",
  switchAria: "Switch to English",
};

const ar = {
  brand,
  nav,
  hero,
  profile,
  reel,
  car,
  journey,
  paddock,
  credentials,
  reach,
  why,
  season,
  partner,
  contact,
  ui,
};

export type Content = typeof ar;

const en: Content = {
  brand: {
    first: "M",
    dir: "ltr",
    rest: "Gharawi",
    fullName: "Mohammed Ali Gharawi",
    tagline: "2027 season sponsorship proposal",
  },
  nav: [
    { label: "Profile", href: "#profile" },
    { label: "Journey", href: "#journey" },
    { label: "Media", href: "#reach" },
    { label: "Season", href: "#season" },
    { label: "Partnership", href: "#partner" },
  ],
  hero: {
    title: "GHARAWI",
    name: "Mohammed Gharawi",
    kicker: "Driver profile · 2027 season",
    sub: "Saudi racing driver · Third place in the American Cars Cup",
    veil: "Floor it. Come down with me and the smoke clears",
    site: "Bahrain International Circuit · 2026",
  },
  profile: {
    eyebrow: "About the driver",
    heading: "Licensed racing driver, engineer and content creator",
    body: "A 25-year-old Saudi mechanical engineer who pairs a technical understanding of the car with a passion for competing. He started with road cars he modified himself, moved up to official championships and reached the podium, sharing every step with his audience along the way.",
  },
  reel: [
    {
      key: "driver",
      tag: "Saudi driver",
      title: "Mohammed Gharawi",
      body: "Licensed racing driver, engineer and content creator.",
    },
    {
      key: "podium",
      tag: "3 November 2026",
      title: "Third place",
      body: "American Cars Cup, part of the Motor Mania series, at Bahrain International Circuit.",
    },
    {
      key: "muscle",
      tag: "The car",
      title: "Dodge Challenger SRT",
      body: "A 6.4-litre V8 with an FIA-approved chromoly roll cage.",
    },
    {
      key: "crew",
      tag: "The team",
      title: "A full team behind every race",
      body: "Technical preparation, management and coordination, filming and media production.",
    },
    {
      key: "coupe",
      tag: "The next car",
      title: "BMW M2 CS",
      body: "530 hp, a 3-litre twin-turbo straight-six and 650 Nm of torque.",
    },
  ],
  car: {
    alt: "Mohammed Gharawi's Dodge Challenger race car in its livery",
    credit: {
      prefix: "3D model:",
      title: "( FREE ) Dodge Challenger SRT",
      titleUrl:
        "https://sketchfab.com/3d-models/free-dodge-challenger-srt-38a1fd572beb433fa2d26d8c1070c8fa",
      by: "by",
      author: "SDC PERFORMANCE",
      authorUrl: "https://sketchfab.com/Lambo_SC04",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      note: "livery added",
    },
  },
  journey: {
    eyebrow: "The journey",
    heading: "From last place to an international podium",
    legs: [
      {
        title: "The start",
        body: "Road cars he built and modified himself, with original designs and ideas.",
      },
      {
        title: "The debut",
        body: "Last place in his first official race, amid doubts about his car.",
      },
      {
        title: "First podium",
        body: "Third place in Time Attack, then a first official hill climb entry.",
      },
      {
        title: "International podium",
        body: "Third place in the American Cars Cup at Bahrain International Circuit, November 2026.",
      },
    ],
  },
  paddock: {
    eyebrow: "Films and photos",
    heading: "From the heart of the circuit",
    body: "Three short films and photos from race days: from the driver's seat, from the pit lane, and from among the people.",
    play: "Play the film",
    filmsLabel: "Choose a film",
    films: [
      {
        key: "onboard",
        title: "From the driver's seat",
        body: "A lap on two cameras, inside the car and ahead of it, in Mohammed's voice.",
        length: "1:06",
      },
      {
        key: "night",
        title: "Race night",
        body: "The Challenger under the circuit lights, from the garage to the pit lane.",
        length: "1:00",
      },
      {
        key: "film",
        title: "Paddock life",
        body: "The team, the guests and the cars between rounds.",
        length: "0:47",
      },
    ],
    shots: [
      { key: "pitlane", caption: "The pit lane at night" },
      { key: "talk", caption: "A word outside the garage" },
      { key: "rounds", caption: "Between rounds" },
    ],
  },
  credentials: {
    eyebrow: "A trusted voice",
    heading: "Licensed content creator",
    portraitAlt: "Mohammed Gharawi in his racing suit beside his car and the Saudi flag",
    items: [
      { label: "Mawthooq 000057", body: "Officially licensed content creator" },
      {
        label: "Competition licence",
        body: "Racing driver licensed by the Saudi automobile federation",
      },
      { label: "Fluiday ambassador", body: "Brand ambassador for Fluiday Auto" },
      {
        label: "Recommendations that deliver",
        body: "Followers trust the engineer behind the wheel, achieving record advertising results",
      },
    ],
    statementTitle: "For our country, towards the top",
    statement:
      "I am proud to represent Saudi Arabia in motorsport and carry its flag at every event. My ambition is to be part of a Saudi generation that makes its mark, raises our country's name and contributes to the goals of Vision 2030.",
  },
  reach: {
    eyebrow: "Media reach · last 90 days",
    heading: "A fast-growing audience",
    note: "Instagram, 3 September to 1 December 2026",
    stats: [
      { label: "Views", value: "401,278", growth: "Up 440% on the previous period" },
      { label: "Unique viewers", value: "259,802", growth: "Up 661% on the previous period" },
      { label: "Follower views", value: "45,613", growth: "Up 145% on the previous period" },
    ],
    accounts: [
      { name: "Instagram", detail: "8,565 followers, verified account" },
      { name: "TikTok", detail: "4,255 followers and 228K likes" },
    ],
    mixLabel: "Views by content type",
    mix: [
      { name: "Reels", value: "365K", thousands: 365 },
      { name: "Stories", value: "26K", thousands: 26 },
      { name: "Posts", value: "10K", thousands: 10 },
    ],
  },
  why: {
    eyebrow: "Why sponsor Mohammed",
    heading: "Four reasons to put your brand with him",
    items: [
      "A podium finish at an international circuit",
      "An active account and youth content with no official backing yet",
      "A licensed content creator whose audience trusts his recommendations",
      "A 2027 season across Saudi Arabia, Bahrain and Qatar",
    ],
  },
  season: {
    eyebrow: "Race calendar",
    heading: "Season events",
    lead: "A new car, a bigger plan, and a presence in Saudi Arabia, Bahrain and Qatar",
    note: "2027 dates are not announced yet. Months follow the 2026 sequence and will be updated when the official schedule is published. The target is 20 entries.",
    events: [
      { name: "Hill Climb", place: "Aqabat Al-Muhammadiyah, Taif", rounds: 3, unit: "rounds" },
      { name: "Time Attack", place: "Jeddah Corniche Circuit", rounds: 3, unit: "rounds" },
      { name: "Motor Mania", place: "Jeddah Corniche Circuit", rounds: 2, unit: "rounds" },
      {
        name: "American Cars Cup",
        place: "Bahrain International Circuit",
        rounds: 1,
        unit: "round",
        badge: "Third place 2026",
      },
      {
        name: "Motor Mania · Finale",
        place: "Lusail International Circuit, Qatar",
        rounds: 1,
        unit: "round",
      },
    ],
  },
  partner: {
    eyebrow: "The ask",
    heading: "One sponsor for a full season",
    askLabel: "Sponsorship requested",
    ask: "751,500",
    askUnit: "Saudi riyals for the full 2027 season",
    note: "Initial, non-binding estimate · excludes travel and hotels",
    budgets: [
      {
        name: "Set-up budget",
        total: "490,000",
        lines: [
          ["Buying the car", "400,000"],
          ["Roll cage, suspension, cooling and tuning", "70,000"],
          ["Race suit, boots and gear", "20,000"],
        ],
      },
      {
        name: "Running budget",
        total: "261,500",
        lines: [
          ["Fees for 20 entries", "42,500"],
          ["Race tyres", "100,000"],
          ["Annual running and maintenance", "119,000"],
        ],
      },
    ],
    benefits: [
      {
        name: "Visibility",
        body: "Your logo on the car, the driver's suit and the team's clothing",
      },
      { name: "Content", body: "Product trials, driver recommendations and joint content" },
      { name: "Coverage", body: "Shubbak and Purple Sand" },
    ],
  },
  contact: {
    eyebrow: "Get in touch",
    headingA: "Let's race",
    headingB: "together",
    body: "The journey continues and there is a place for your brand on it. We are looking for a partner who believes in a rising Saudi talent and joins Mohammed for his next step on the region's circuits.",
    seasonStart: "2027-07-01T00:00:00+03:00",
    countdownLabel: "Countdown to the 2027 season · July (estimated date)",
    portraitAlt: "Mohammed Gharawi in a racing balaclava",
    lines: [
      { name: "Mobile", value: "+966 54 654 6688", href: "tel:+966546546688" },
      {
        name: "Email",
        value: "engmohammed.gharawi@gmail.com",
        href: "mailto:engmohammed.gharawi@gmail.com",
      },
      { name: "Instagram", value: "@392mag", href: "https://www.instagram.com/392mag" },
      { name: "TikTok", value: "M.Gharawi A+" },
    ],
  },
  ui: {
    backToTop: "Back to top",
    primaryNav: "Primary",
    cta: "Become the sponsor",
    menu: "Menu",
    close: "Close",
    contactNav: "Get in touch",
    footerTop: "Back to the start line ↑",
    lapTime: "Lap time",
    speed: "Speed",
    kmh: "km/h",
    scroll: "Scroll",
    playMusic: "Play music",
    pauseMusic: "Pause music",
    lapDone: "Lap completed",
    stage: "Stage",
    lapAria: "A circuit diagram drawn in four stages that stand for the driver's journey",
    units: ["Days", "Hrs", "Min", "Sec"],
    notFoundTitle: "Page not found",
    notFoundBody: "The page you are looking for does not exist or has been moved.",
    goHome: "Go home",
    errorTitle: "This page did not load",
    errorBody: "Something went wrong. Try again or return home.",
    tryAgain: "Try again",
    switchLabel: "العربية",
    switchAria: "التبديل إلى العربية",
  },
};

export const content: Record<Lang, Content> = { ar, en };
