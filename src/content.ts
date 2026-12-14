// All site copy lives here. Everything is placeholder-ready: edit this file only.

// Placeholder until the real details come in.
export const education = [
  { title: 'B.Tech, Computer Science & Engineering', where: 'Karunya Institute of Technology and Sciences', when: '2024 – 2028', note: 'CGPA 8.6 · placeholder: favourite courses, labs, projects.' },
  { title: 'Higher Secondary', where: '[School name]', when: '2022 – 2024', note: 'Placeholder: stream, score, anything worth a mention.' },
]

export const subject = {
  name: 'Namrata Pillai',
  short: 'N. Pillai',
  caseNo: 'NP-2028',
  role: 'Designer who ships. Engineer who cares how it feels.',
  location: 'Coimbatore, India',
  education: 'B.Tech Computer Science & Engineering · Karunya Institute of Technology and Sciences · 2024–2028',
  cgpa: '8.6',
  email: 'namratapillai@karunya.edu.in',
  github: 'https://github.com/PillaiNemo',
  linkedin: 'https://linkedin.com/in/namrata-pillai',
  resume: '/Resume_NamrataPillai.pdf',
  // Drop a real photo at public/evidence/portrait.jpg and it replaces the placeholder automatically.
  portrait: '/evidence/portrait.jpg',
  traits: [
    ['Known for', 'Owning a front end end to end'],
    ['Last seen', 'Building a design system at 2 a.m.'],
    ['Weakness', 'Cannot leave a 1px misalignment alone'],
    ['Off duty', 'University basketball team'],
  ] as [string, string][],
}

export type CaseId = 'campus' | 'habitx' | 'news' | 'hopeafrica' | 'edunet'

export type CaseFile = {
  id: CaseId
  no: string
  kind: 'PROJECT' | 'INTERNSHIP'
  title: string
  one: string
  when: string
  problem: string
  approach: string
  result: string
  tags: string[]
  demo?: string
  source?: string
}

export const cases: CaseFile[] = [
  {
    id: 'campus', no: 'CASE #01', kind: 'PROJECT', title: 'Campus Hub', when: '2026',
    one: 'A campus platform for 2,000+ students.',
    problem: '[Placeholder] Students juggle five portals for news, schedules, bookings and feedback.',
    approach: 'React 19, Vite, React Router and Tailwind. A custom design system: palette, layered type (Fraunces, Plus Jakarta Sans, IBM Plex Mono) and a signature “ticket-edge” card. Reusable component library.',
    result: 'News hub with live search and filters, schedule view, facility booking flow and feedback, unified in a bento grid. [Placeholder metric]',
    tags: ['react', 'tailwind', 'design systems', 'ui/ux'],
    source: 'https://github.com/PillaiNemo/CampusHub_Prototype2',
  },
  {
    id: 'habitx', no: 'CASE #02', kind: 'PROJECT', title: 'HabitX', when: '2025',
    one: 'Habit tracking with streaks and a 3D hero.',
    problem: '[Placeholder] Habit apps either nag you or bore you.',
    approach: 'React 19 + TypeScript on Vite, Supabase (Postgres) and Supabase Auth with email and Google OAuth, protected routes.',
    result: 'Daily check-off table, streak logic, stat cards, analytics sidebar, and a landing page with a 3D-tilted dashboard hero in Three.js. [Placeholder metric]',
    tags: ['react', 'typescript', 'supabase', 'three.js'],
    source: 'https://github.com/PillaiNemo/HabitX',
  },
  {
    id: 'news', no: 'CASE #03', kind: 'PROJECT', title: 'News Summarizer', when: '2025',
    one: 'AI that turns the news into three lines.',
    problem: '[Placeholder] Nobody has time to read ten articles before breakfast.',
    approach: 'Flask app fetching live articles via NewsAPI and newspaper3k, summarised with BART (facebook/bart-large-cnn) through Hugging Face Transformers.',
    result: 'Concise abstractive summaries refreshed automatically, served through an HTML/CSS front end. [Placeholder metric]',
    tags: ['python', 'flask', 'hugging face', 'nlp'],
    source: 'https://github.com/PillaiNemo/News_Summarizer',
  },
  {
    id: 'hopeafrica', no: 'CASE #04', kind: 'INTERNSHIP', title: 'Hope Africa University', when: 'Jun–Aug 2026',
    one: 'Frontend & UI/UX Design Intern, remote.',
    problem: 'A university needed one centralized campus platform for 2,000+ students.',
    approach: 'Owned the front end end to end, from a custom design system to a shipped production build. Turned institutional requirements into a responsive, branded student dashboard.',
    result: '[Placeholder] Shipped to production for 2,000+ students.',
    tags: ['react', 'tailwind', 'design systems', 'ui/ux'],
  },
  {
    id: 'edunet', no: 'CASE #05', kind: 'INTERNSHIP', title: 'Edunet × Microsoft', when: 'Jun–Jul 2025',
    one: 'AI Intern, Azure AI programme.',
    problem: 'Build a news summarisation system in a 4-week Azure AI internship.',
    approach: 'Hugging Face Transformers with automated pipelines that refresh every 4 hours.',
    result: 'An app that generates short news summaries on a schedule. [Placeholder]',
    tags: ['python', 'hugging face', 'nlp'],
  },
]

export const skills = ['react', 'typescript', 'tailwind', 'supabase', 'three.js', 'python', 'flask', 'hugging face', 'nlp', 'design systems', 'ui/ux']

export const wins = [
  { title: '3rd of 700 teams', sub: 'G-Hacks Hackathon 2025 · Google × KITS', note: '[Placeholder] What we built in 24 hours.' },
  { title: '1st place', sub: 'Phronesis 2025 · Marketing competition', note: '[Placeholder] The pitch that won it.' },
]

export const leadership = [
  { title: 'Events Deputy Head', org: 'CIRA · Dept. of CSE, Karunya', when: 'Aug 2025 – now', note: 'Plans events, workshops and competitions end to end: schedules, resources, venues, delivery.' },
  { title: 'Junior Coordinator, Corporate Relations', org: 'Karunya E-Cell', when: 'Oct 2024 – Jun 2025', note: 'Helped run startup competitions and secure MoUs and sponsorships for student startups.' },
]

export const certs = ['Google Data Analytics (Professional)', 'Red Hat Linux Fundamentals', 'Cisco Networking Essentials']

export const timeline = [
  { d: '2024', e: 'Starts B.Tech CSE at Karunya' },
  { d: 'Oct 2024', e: 'Joins Karunya E-Cell' },
  { d: 'Jun 2025', e: 'AI Intern, Edunet × Microsoft' },
  { d: '2025', e: '3rd of 700 at G-Hacks · 1st at Phronesis' },
  { d: 'Aug 2025', e: 'Events Deputy Head, CIRA' },
  { d: 'Jun 2026', e: 'Frontend & UI/UX Intern, Hope Africa University' },
  { d: '2028', e: 'Graduates. Case pending.' },
]

export type QA = { q: string; a: string; cite?: CaseId; keys: string[] }

// Drafts from the résumé. Namrata rewrites these in her own voice.
export const interrogation: QA[] = [
  { q: 'Best project?', keys: ['best', 'proud', 'favourite', 'favorite', 'project'], cite: 'campus',
    a: 'Campus Hub. Real students, real requirements, and a design system I built from zero. The ticket-edge cards are my fingerprints. Check the file.' },
  { q: 'Why design AND code?', keys: ['design', 'code', 'both', 'why'],
    a: 'Because the handoff is where good ideas go to die. If I design it and build it, nothing gets lost in translation.' },
  { q: 'What did you build at Hope Africa?', keys: ['hope', 'africa', 'intern', 'internship'], cite: 'hopeafrica',
    a: 'The whole front end of their campus platform: design system, components, the student dashboard. About 2,000 students on the other end.' },
  { q: 'Do you do AI?', keys: ['ai', 'ml', 'nlp', 'machine', 'model', 'summar'], cite: 'news',
    a: 'Applied AI, yes. I built a news summariser on BART that reads the news so you don’t have to.' },
  { q: 'Biggest failure?', keys: ['fail', 'weak', 'mistake'],
    a: 'No comment, detective. (Placeholder: Namrata answers this one herself.)' },
  { q: 'Why should we hire you?', keys: ['hire', 'job', 'should', 'work'],
    a: 'I ship. 3rd out of 700 teams at G-Hacks, a production platform for 2,000 students, and I still sweat the 1px details. Pick up the phone on the desk.' },
  { q: 'What do you do off duty?', keys: ['hobby', 'free', 'fun', 'basketball', 'sport'],
    a: 'University basketball. There may be a ball under the desk. I didn’t tell you that.' },
]

export const uvNotes = ['she wins hackathons', 'ask about the 700 teams', 'check under the desk']
