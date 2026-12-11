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
  price: number;
  duration: string;
  shortDescription: string;
  description: string;
  enrollmentLabel: string;
  highlights: string[];
  modules: AcademyModule[];
  outcomes: string[];
  faqs: AcademyFaq[];
}

export const academyBundle = {
  slug: 'both-courses',
  title: 'Wig Training + Hair Extension Training',
  price: 60000,
  duration: '1 month',
};

export const formatAcademyPrice = (amount: number) =>
  `KES ${amount.toLocaleString('en-KE')}`;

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
    price: 30000,
    duration: '3 weeks',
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
          'Wig Training costs KES 30,000 and runs for 3 weeks. Both courses together cost KES 60,000 for 1 month. Ask the team to confirm the current schedule and training-kit details.',
      },
    ],
  },
  {
    slug: 'hair-extension-training',
    title: 'Hair Extension Training',
    price: 50000,
    duration: '10 days',
    shortDescription:
      'Build practical skills in I-Tip, K-Tip and Nano-Link extension techniques.',
    description:
      'Learn I-Tip, K-Tip and Nano-Link extension techniques with Hair Extension Training at Dallian Luxe Hair Academy in Nairobi. Build practical application and aftercare skills, with enquiries welcome from across Kenya.',
    enrollmentLabel: 'Enroll in Extension Training',
    highlights: [
      'I-Tip extensions',
      'K-Tip extensions',
      'Nano-Link extensions',
    ],
    modules: [
      {
        title: 'I-Tip Extensions',
        description:
          'Learn the I-Tip extension method, with attention to application and a neat finish.',
        topics: ['I-Tip method', 'Application practice', 'Maintenance and aftercare'],
      },
      {
        title: 'K-Tip Extensions',
        description:
          'Build practical familiarity with K-Tip extensions and their application.',
        topics: ['K-Tip method', 'Application practice', 'Maintenance and aftercare'],
      },
      {
        title: 'Nano-Link Extensions',
        description:
          'Learn Nano-Link extensions through guided practical application and care.',
        topics: ['Nano-Link method', 'Application practice', 'Maintenance and aftercare'],
      },
    ],
    outcomes: [
      'Recognise I-Tip, K-Tip and Nano-Link extension methods.',
      'Practise application with attention to neat placement.',
      'Discuss maintenance and aftercare with clients.',
      'Build a foundation for offering extension services professionally.',
    ],
    faqs: [
      {
        question: 'Which extension methods will I learn?',
        answer:
          'The programme focuses on I-Tip extensions, K-Tip extensions and Nano-Link extensions.',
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
          'Hair Extension Training costs KES 50,000 and runs for 10 days. Both courses together cost KES 60,000 for 1 month. Submit the enrolment form to confirm the current schedule and training-kit details.',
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
      'Wig Training costs KES 30,000 for 3 weeks. Hair Extension Training costs KES 50,000 for 10 days. Both courses together cost KES 60,000 for 1 month. Enquire for the current schedule.',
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

export function getAcademyProgram(slug: string) {
  return academyPrograms.find((program) => program.slug === slug);
}
