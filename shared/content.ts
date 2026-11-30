export type Treatment = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  focus: string[];
  details: string;
  published: boolean;
};
export type Specialist = {
  id: string;
  name: string;
  role: string;
  qualifications: string;
  bio: string;
  image: string;
  treatments: string[];
  verified: boolean;
  published: boolean;
};
export type GalleryImage = {
  id: string;
  title: string;
  image: string;
  caption: string;
  illustrative: boolean;
};
export type Article = {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  body: string;
  image: string;
  source: string;
  published: boolean;
};
export type Review = {
  id: string;
  name: string;
  quote: string;
  source: string;
  rating?: number;
  verified: boolean;
  consent: boolean;
  published: boolean;
};
export type Content = {
  clinic: {
    name: string;
    tagline: string;
    phone: string;
    instagram: string;
    address: string;
    email: string;
    hours: string;
    mapsUrl: string;
  };
  home: {
    eyebrow: string;
    headline: string;
    headlineAccent: string;
    description: string;
    heroImage: string;
    heroIllustrative: boolean;
    philosophyTitle: string;
    philosophyText: string;
    philosophyImage: string;
    journeyTitle: string;
  };
  treatments: Treatment[];
  specialists: Specialist[];
  gallery: GalleryImage[];
  articles: Article[];
  reviews: Review[];
  faqs: { question: string; answer: string }[];
  seo: { title: string; description: string; siteUrl: string };
  notifications: { emailEnabled: boolean; whatsappEnabled: boolean; conciergeEnabled: boolean };
};
export const initialContent: Content = {
  clinic: {
    name: 'MS Physio Hub',
    tagline: 'Move Better. Live Better.',
    phone: '+91 7983764351',
    instagram: 'ms_physio_hub',
    address:
      'G.F. 27, MRG The Balcony, Bazaar, Hayatpur, Sector 93, Gurugram, Haryana 122505, India.',
    email: '',
    hours: 'Please contact the clinic for current opening hours.',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=MS+Physio+Hub+MRG+The+Balcony+Sector+93+Gurugram',
  },
  home: {
    eyebrow: 'THE ART & SCIENCE OF HEALING',
    headline: 'Life in Motion.',
    headlineAccent: 'Beyond Recovery.',
    description:
      'Rediscover the freedom of movement through personalized physiotherapy and purposeful rehabilitation, designed around your unique journey.',
    heroImage: '/images/stock/hero-connection.webp',
    heroIllustrative: false,
    philosophyTitle: 'Healing is personal.\nSo is our approach.',
    philosophyText:
      'Behind every movement is a story. The morning walk you love. The sport that makes you feel alive. The simple joy of a day without holding back.\n\nAt MS Physio Hub, your story is where we begin. We bring thoughtful assessment and purposeful rehabilitation together, with a care plan shaped around you.',
    philosophyImage: '/images/stock/philosophy-care.webp',
    journeyTitle: 'More than treatment.\nA journey back to yourself.',
  },
  treatments: [
    {
      id: 'sports-rehabilitation',
      title: 'Sports Rehabilitation',
      subtitle: 'RETURN TO WHAT MOVES YOU',
      description:
        'Purposeful rehabilitation for the movement, performance, and activities you love.',
      image: '/images/stock/sports-rehab.webp',
      focus: ['Sports-related injuries', 'Strength & mobility', 'Return-to-activity planning'],
      details:
        'Whether your goal is a return to the playing field or a comfortable weekend run, care starts with understanding your activity, your injury history, and what matters to you. Your physiotherapist will assess your movement and discuss an individualized, progressive rehabilitation plan. The pace and suitability of care depend on your assessment.',
      published: true,
    },
    {
      id: 'orthopedic-physiotherapy',
      title: 'Orthopedic Physiotherapy',
      subtitle: 'REDISCOVER EVERYDAY EASE',
      description: 'Individual attention for your joints, muscles, and everyday movement.',
      image: '/images/stock/orthopedic-care.webp',
      focus: ['Joint & muscle concerns', 'Post-operative rehabilitation', 'Everyday mobility'],
      details:
        'A consultation explores how pain, stiffness, or a recent procedure affects your everyday life. Assessment may consider movement, strength, and your personal goals. Where appropriate, your physiotherapist can coordinate rehabilitation with the advice of your treating doctor. Please bring relevant reports and post-operative instructions.',
      published: true,
    },
    {
      id: 'neurological-rehabilitation',
      title: 'Neurological Rehabilitation',
      subtitle: 'PROGRESS, AT YOUR PACE',
      description:
        'Thoughtful support for balance, coordination, and greater everyday independence.',
      image: '/images/stock/neurological-rehab.webp',
      focus: ['Balance & coordination', 'Movement retraining', 'Functional independence'],
      details:
        'Neurological rehabilitation is tailored to the individual and their diagnosis, goals, and support needs. A consultation provides an opportunity to discuss movement, balance, and daily activities with the team. Care may involve caregivers and your treating medical team, with goals reviewed as your needs change.',
      published: true,
    },
    {
      id: 'cardiac-rehabilitation',
      title: 'Cardiac Rehabilitation',
      subtitle: 'A CONSIDERED WAY FORWARD',
      description:
        'Rehabilitation conversations shaped around your heart health and medical guidance.',
      image: '/images/stock/cardiac-movement.webp',
      focus: ['Medically guided recovery', 'Activity confidence', 'Individual assessment'],
      details:
        'Cardiac rehabilitation requires an individualized medical assessment and appropriate clearance from your treating doctor. Contact the clinic to discuss whether the service is suitable for your circumstances and what referrals or reports are needed before a consultation. The team will explain the available support and next steps.',
      published: true,
    },
  ],
  specialists: [],
  gallery: [],
  articles: [
    {
      id: 'your-first-visit',
      title: 'Your first visit, thoughtfully explained.',
      category: 'YOUR CARE JOURNEY',
      excerpt: 'A little preparation. A more comfortable beginning.',
      image: '/images/stock/journal-visit.webp',
      body: 'Your first appointment is a conversation as much as an assessment. Share what brought you to the clinic, the activities that matter to you, and any questions you have.\n\nBring relevant medical reports, a list of current medicines, and referral or post-operative instructions if you have them. Choose clothing that allows comfortable movement.\n\nYour physiotherapist will explain the assessment and ask for your consent. You can ask questions, discuss your preferences, or pause at any point.\n\nBefore you leave, ask about the proposed plan, appointment length, fees, and what the next step involves. Contact MS Physio Hub in advance for accessibility needs or to confirm what to bring.',
      source: 'https://www.nhs.uk/tests-and-treatments/physiotherapy/',
      published: true,
    },
    {
      id: 'goals-that-matter',
      title: 'Start with what matters to you.',
      category: 'EVERYDAY WELLBEING',
      excerpt: 'The best starting point is a conversation about your life.',
      image: '/images/stock/journal-goals.webp',
      body: 'A meaningful rehabilitation goal is personal. For one person, it is walking to the local market. For another, it is returning to a favorite sport.\n\nBefore your consultation, consider the activities you would like to feel more comfortable doing. Write down what feels difficult, when you notice it, and the questions you want to ask.\n\nBring these observations to your physiotherapist. Together, you can discuss realistic priorities and how your plan will be reviewed. This article is a preparation guide, not an exercise prescription or a prediction of recovery.',
      source: '',
      published: true,
    },
  ],
  reviews: [],
  faqs: [
    {
      question: 'What should I expect at my first appointment?',
      answer:
        'Your first visit starts with a conversation about your concerns and goals, followed by an assessment where appropriate. Your physiotherapist will explain the proposed next steps and answer your questions. Contact us to confirm appointment duration and fees.',
    },
    {
      question: 'Do I need a referral?',
      answer:
        'Contact the clinic to confirm the requirements for your circumstances. Bring any relevant reports or referral instructions. Cardiac and post-operative rehabilitation may require medical clearance or instructions from your treating doctor.',
    },
    {
      question: 'How do I book an appointment?',
      answer:
        'Use our appointment request form, call the clinic, or message us on WhatsApp. Published appointment times are managed by the clinic. Every request remains pending until the team confirms it directly.',
    },
    {
      question: 'What should I bring and wear?',
      answer:
        'Bring relevant reports and a list of current medicines. Comfortable clothing that allows movement is helpful. Please ask the clinic in advance about any specific preparation or accessibility needs.',
    },
    {
      question: 'How many sessions will I need?',
      answer:
        'Your care plan depends on your assessment, goals, and response over time. Your physiotherapist will discuss the plan with you and review it as you progress. We do not promise a fixed recovery time.',
    },
  ],
  seo: {
    title: 'MS Physio Hub — Life in Motion',
    description:
      'Personalized physiotherapy and purposeful rehabilitation in Sector 93, Gurugram. Explore MS Physio Hub and begin your care journey.',
    siteUrl: '',
  },
  notifications: { emailEnabled: false, whatsappEnabled: false, conciergeEnabled: false },
};
export const bodyAreas = [
  {
    name: 'Neck',
    x: 50,
    y: 20,
    text: 'Start a conversation about neck discomfort and how it affects your everyday movement.',
  },
  {
    name: 'Shoulders',
    x: 69,
    y: 26,
    text: 'Explore assessment for shoulder movement, comfort, and day-to-day activities.',
  },
  {
    name: 'Upper Back',
    x: 50,
    y: 31,
    text: 'Discuss upper-back discomfort, your routines, and your movement goals.',
  },
  {
    name: 'Lower Back',
    x: 50,
    y: 43,
    text: 'Explore a personalized assessment of back discomfort and everyday function.',
  },
  {
    name: 'Elbow',
    x: 77,
    y: 42,
    text: 'Talk with the team about elbow discomfort during work, sport, or daily tasks.',
  },
  {
    name: 'Wrist',
    x: 81,
    y: 54,
    text: 'Discuss wrist and hand concerns and the activities that matter to you.',
  },
  {
    name: 'Hip',
    x: 62,
    y: 51,
    text: 'Explore assessment for hip comfort and confidence in everyday movement.',
  },
  {
    name: 'Knee',
    x: 61,
    y: 72,
    text: 'Discuss knee concerns, activity goals, or rehabilitation after a procedure.',
  },
  {
    name: 'Ankle',
    x: 60,
    y: 90,
    text: 'Explore assessment for ankle movement and returning to daily activities.',
  },
  {
    name: 'Foot',
    x: 63,
    y: 96,
    text: 'Start a conversation about foot discomfort and comfortable movement.',
  },
];
