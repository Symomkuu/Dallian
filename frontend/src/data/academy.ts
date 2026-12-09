export interface AcademyFaq {
  question: string;
  answer: string;
}

export interface AcademyModule {
  title: string;
  description: string;
  topics: string[];
}

export interface AcademyProgram {
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  enrollmentLabel: string;
  highlights: string[];
  modules: AcademyModule[];
  outcomes: string[];
  faqs: AcademyFaq[];
}

export const academyHighlights = [
  'Hands-on practical training',
  'Expert instructors',
  'Course completion certificate',
  'Business skills & marketing',
  'Training kits provided',
];

export const academyReasons = [
  {
    title: 'Hands-on practice',
    description: 'Work on real client techniques and mannequins, not just slides.',
  },
  {
    title: 'Expert instructors',
    description: 'Learn from working wig artists and extension specialists.',
  },
  {
    title: 'Certification',
    description: 'Graduate with a Dallian Luxe Hair Academy certificate.',
  },
  {
    title: 'Business skills',
    description: 'Pricing, marketing and client care to help you grow your brand.',
  },
];

export const academyPrograms: AcademyProgram[] = [
  {
    slug: 'wig-training',
    title: 'Wig Training',
    shortDescription:
      'From flawless installs to full restorations, master the skills a wig artist needs.',
    description:
      'Learn wig installation, styling and restoration with practical Wig Training at Dallian Luxe Hair Academy in Nairobi. The programme covers care, customisation and professional finishing, with enquiries welcome from across Kenya.',
    enrollmentLabel: 'Enroll in Wig Training',
    highlights: [
      'Wig installation & application',
      'Styling, curling & finishing',
      'Revamping & restoration',
      'Washing & maintenance',
      'Wig customisation',
    ],
    modules: [
      {
        title: 'Installation & application',
        description:
          'Prepare the client and unit, then practise a neat, secure application and polished finish.',
        topics: ['Client preparation', 'Unit placement', 'Application and finishing'],
      },
      {
        title: 'Styling & finishing',
        description:
          'Develop styling techniques that help create a complete, wearable look.',
        topics: ['Curling and shaping', 'Blending', 'Finishing techniques'],
      },
      {
        title: 'Revamping & restoration',
        description:
          'Learn care-led approaches to refreshing and restoring wigs for continued wear.',
        topics: ['Assessment and preparation', 'Restoration workflow', 'Quality checks'],
      },
      {
        title: 'Washing, maintenance & customisation',
        description:
          'Build a repeatable routine for maintaining units and personalising them for clients.',
        topics: ['Washing and care', 'Customisation', 'Aftercare guidance'],
      },
    ],
    outcomes: [
      'Plan and carry out a professional wig application.',
      'Style and finish a wig to suit a client’s requested look.',
      'Follow care and restoration steps that support longer wear.',
      'Explain maintenance and aftercare to clients.',
    ],
    faqs: [
      {
        question: 'What skills are covered in Wig Training?',
        answer:
          'The programme covers wig application, styling and finishing, washing and maintenance, revamping, restoration and customisation.',
      },
      {
        question: 'Do I need prior wig-styling experience?',
        answer:
          'Entry requirements depend on the training intake. Send an enrolment enquiry and the Academy team will help confirm the right starting point.',
      },
      {
        question: 'Will I practise during the course?',
        answer:
          'Yes. The programme is designed around hands-on practice, including work on mannequins and practical techniques.',
      },
      {
        question: 'Are the training kit and course dates included?',
        answer:
          'The team will confirm the kit, schedule, duration and fees for the current intake before you enrol.',
      },
    ],
  },
  {
    slug: 'hair-extension-training',
    title: 'Hair Extension Training',
    shortDescription:
      'Learn extension methods in four families, from bonded techniques to clip-in and halo.',
    description:
      'Explore bonded, tape-in, weft and removable methods with Hair Extension Training at Dallian Luxe Hair Academy in Nairobi. Learn application and aftercare, with enquiries welcome from across Kenya.',
    enrollmentLabel: 'Enroll in Extension Training',
    highlights: [
      'Bonded & fusion methods',
      'Tape & ring methods',
      'Weft & weave methods',
      'Clip & halo methods',
      'Consultation & aftercare',
    ],
    modules: [
      {
        title: 'Bonded & Fusion',
        description:
          'Compare bonded options and practise the application principles for different attachment types.',
        topics: ['V-tip', 'Flat-tip', 'I-tip', 'K-tip', 'Nano-link'],
      },
      {
        title: 'Tape & Ring',
        description:
          'Learn sectioning, placement and maintenance considerations across tape and ring methods.',
        topics: ['Tape-in', 'Micro-ring', 'Invisible bead'],
      },
      {
        title: 'Weft & Weave',
        description:
          'Explore weft-based techniques and ways to create a comfortable, balanced result.',
        topics: ['Weft', 'Beaded row', 'Crochet', 'V-light'],
      },
      {
        title: 'Clip & Halo',
        description:
          'Practise removable extension options and client guidance for at-home use.',
        topics: ['Clip-in', 'Flip-in', 'Halo'],
      },
    ],
    outcomes: [
      'Identify the main extension method families and their applications.',
      'Prepare sections and apply methods with attention to placement.',
      'Discuss maintenance and aftercare with clients.',
      'Build a foundation for offering extension services professionally.',
    ],
    faqs: [
      {
        question: 'Which extension methods will I learn?',
        answer:
          'The programme introduces Bonded & Fusion, Tape & Ring, Weft & Weave, and Clip & Halo methods. The listed techniques include V-tip, tape-in, beaded row, clip-in and halo.',
      },
      {
        question: 'How do I choose the right method for a client?',
        answer:
          'Training includes method selection and consultation considerations. Your instructor will guide you through assessing a client’s needs and choosing an appropriate option.',
      },
      {
        question: 'Is the course suitable for beginners?',
        answer:
          'Please enquire with the Academy team about entry requirements for the current intake and whether the programme matches your experience.',
      },
      {
        question: 'What are the schedule and fees?',
        answer:
          'Schedule, duration and fees are confirmed for each intake. Submit the enrolment form and the team will share the current details.',
      },
    ],
  },
];

export const academyFaqs: AcademyFaq[] = [
  {
    question: 'Can complete beginners join?',
    answer:
      'Entry requirements can vary by programme and intake. Tell us about your experience in the enrolment form and the Academy team will advise you.',
  },
  {
    question: 'How long are the programmes and what do they cost?',
    answer:
      'Duration and fees are confirmed for each intake. Enquire through the form and we will share the current programme details.',
  },
  {
    question: 'What is included in a training kit?',
    answer:
      'Training kit details depend on the programme. The team will confirm what is provided before you enrol.',
  },
  {
    question: 'How does the training work?',
    answer:
      'The programmes focus on practical learning with instructor guidance. Enquire to confirm the current schedule and training arrangements in Nairobi.',
  },
  {
    question: 'Will I receive a certificate?',
    answer:
      'The Academy awards a Dallian Luxe Hair Academy certificate. Ask the team about the completion requirements for your chosen programme.',
  },
];

export const extensionMethodFamilies = [
  {
    title: 'Bonded & Fusion',
    description: 'Keratin and link-based methods for a lasting, seamless result.',
    methods: 'V-tip, flat-tip, I-tip, K-tip and nano-link',
  },
  {
    title: 'Tape & Ring',
    description: 'Quick, flat and gentle methods with discreet placement.',
    methods: 'Tape-in, micro-ring and invisible bead',
  },
  {
    title: 'Weft & Weave',
    description: 'Sewn, beaded and crochet techniques for full-looking volume.',
    methods: 'Weft, beaded row, crochet and V-light',
  },
  {
    title: 'Clip & Halo',
    description: 'Removable, damage-conscious options for flexible styling.',
    methods: 'Clip-in, flip-in and halo',
  },
];

export function getAcademyProgram(slug: string) {
  return academyPrograms.find((program) => program.slug === slug);
}
