// Single source of truth — every fact below is taken from the updated resume
// (Resume_CZ.pdf, 21 Nov 2026). Do not add claims that are not in that file.
// Structural labels (section titles, button text) are the only non-resume copy.

export const profile = {
  name: 'Chethan Sai Kakunuri',
  firstName: 'Chethan',
  degree: 'B.Tech Computer Science and Engineering — Data Science',
  degreeShort: 'B.Tech CSE — Data Science',
  university: 'Anurag University, Hyderabad',
  location: 'Hyderabad, India',
  email: 'kakunurichethansai@gmail.com',
  phone: '+919381678449',
  phoneDisplay: '+91 93816 78449',
  github: 'https://github.com/KChethansai',
  linkedin: 'https://linkedin.com/in/kakunuri-chethan-sai-130a503b5',
  portfolio: 'https://portfolio-theta-navy-qeth3nq4cr.vercel.app/',
  resume: '/resume.pdf',
  summary:
    'Computer Science (Data Science) student with hands-on experience building full-stack MERN applications and ML-powered tools. Shipped real-time collaborative systems, a paper trading platform with live market data, and a disease prediction model spanning 150+ conditions, comfortable across the stack, from React and Node.js to Python, XGBoost, and cloud analytics on BigQuery. Strong academic record (CGPA 8.91) with a consistent track record of shipping projects from idea to deployment.',
  summaryShort:
    'Full-stack MERN applications and ML-powered tools — from idea to deployment.',
}

export const education = {
  university: 'Anurag University',
  location: 'Hyderabad',
  degree: 'B.Tech',
  field: 'Computer Science and Engineering — Data Science',
  years: '2024 – 2028',
  cgpa: '8.91',
}

export const experience = [
  {
    id: 'suntek',
    role: 'MERN Stack Intern',
    type: 'Internship',
    company: 'Suntek Corp Solutions Pvt. Ltd.',
    location: 'On-site · Hyderabad, India',
    dates: 'Feb 2026 – Oct 2026',
    start: '2026-02',
    end: '2026-10',
    bullets: [
      'Completed an 8-month Advanced Training Program in Data Structures & Algorithms and the MERN stack, certified for problem-solving and full-stack proficiency.',
      'Achieved Grade A (99.4%) in the MERN module within 20 training days.',
      'Developed a full-stack blog app as the capstone project, deployed on Vercel (frontend), Render (backend), and MongoDB Atlas.',
      'Led the development of MarketForge (individual stock trading simulator) and Kanvora (team real-time Trello clone with Socket.IO and role-based access).',
    ],
    tech: ['JavaScript', 'Node.js', 'Express', 'MongoDB', 'Vercel', 'Render', 'Tailwind CSS', 'React'],
  },
  {
    id: 'google-cloud',
    role: 'Virtual Intern',
    type: 'Internship',
    company: 'Google Cloud via EduSkills / AICTE',
    location: 'Remote',
    dates: 'May 2026 – Jun 2026',
    start: '2026-05',
    end: '2026-06',
    bullets: [
      "Completed Google's Data Analytics learning path, covering BigQuery, Looker Studio, and cloud-based data pipeline fundamentals.",
      'Queried large datasets with SQL in BigQuery and built analytical dashboards in Looker Studio through hands-on labs.',
      'Independently authored a 60-page internship report documenting BigQuery workflows, Looker Studio dashboards, and analytics outcomes.',
    ],
    tech: ['BigQuery', 'SQL', 'Looker Studio'],
  },
]

export const projects = [
  {
    id: 'marketforge',
    title: 'MarketForge',
    subtitle: 'Paper Trading Simulator',
    role: 'Individual Project',
    dates: 'May 2026 – Jun 2026',
    year: '2026',
    flagship: true,
    summary:
      'A full-stack paper trading platform tracking 30 stocks with real-time market data scraped from Yahoo Finance.',
    bullets: [
      'Built a full-stack paper trading platform tracking 30 stocks with real-time market data scraped from Yahoo Finance, letting users simulate trades and monitor live portfolio performance.',
      'Implemented JWT cookie-based authentication with persistent sessions, alongside portfolio tracking and real-time P&L calculations across trades.',
      'Designed a dark, premium dashboard UI using Tailwind CSS, Zustand for global state management, and react-hook-form for trade inputs.',
    ],
    tech: ['React', 'Node.js', 'Express', 'MongoDB', 'Zustand', 'Yahoo Finance API', 'Tailwind CSS'],
    links: {
      github: 'https://github.com/KChethansai/Stocks',
      website: 'https://stocks-snowy-eight.vercel.app/',
    },
    metric: { value: 30, label: 'stocks tracked' },
  },
  {
    id: 'ai-health',
    title: 'AI Health Prediction',
    subtitle: 'Application',
    role: 'Lead Developer',
    dates: 'Oct 2025 – Dec 2025',
    year: '2025',
    summary:
      'A symptom-to-disease classifier spanning 150+ conditions, with OCR prescription extraction and medication reminders.',
    bullets: [
      'Trained a symptom-to-disease classification model covering 150+ diseases using XGBoost and Gradient Boosting, served via a FastAPI backend.',
      'Built an OCR pipeline that automatically extracts prescribed medicines from uploaded prescription images, eliminating manual data entry.',
      'Designed a medication reminder workflow that helps users track dosage schedules derived from OCR-extracted prescriptions.',
    ],
    tech: ['Python', 'FastAPI', 'XGBoost', 'Gradient Boosting', 'OCR'],
    links: {
      github: 'https://github.com/KChethansai/Ai-health-prediction-system',
      website: 'https://medibuddy-scan.lovable.app/',
    },
    metric: { value: 150, label: 'diseases covered' },
  },
  {
    id: 'kanvora',
    title: 'Kanvora',
    subtitle: 'Collaborative Project Board',
    role: 'Lead Developer · Team of 5',
    dates: 'Apr 2026 – Jun 2026',
    year: '2026',
    summary:
      'A Trello-style project board with real-time Socket.IO sync, drag-and-drop ordering, and role-based access control.',
    bullets: [
      'Built a Trello-style project management app with real-time collaboration via Socket.IO — board changes sync instantly across all connected clients.',
      'Implemented drag-and-drop card and column reordering with dnd-kit, including race-condition handling for concurrent edits.',
      'Role-based access control (USER / AUTHOR / ADMIN) with JWT authentication, protected routes, and a settings panel for board management.',
    ],
    tech: ['React', 'Node.js', 'Express', 'MongoDB', 'Socket.IO', 'react-beautiful-dnd'],
    links: {
      github: 'https://github.com/KChethansai/Trello-Clone',
      website: 'https://trello-clone-5d5t.onrender.com/',
    },
    metric: { value: 3, label: 'roles supported' },
  },
]

export const skillGroups = [
  {
    id: 'databases',
    title: 'Databases',
    items: ['MongoDB', 'MySQL', 'BigQuery', 'Supabase'],
  },
  {
    id: 'frameworks',
    title: 'Frameworks & Libraries',
    items: ['React', 'Node.js', 'Express', 'FastAPI', 'Zustand', 'react-beautiful-dnd', 'Tailwind CSS'],
  },
  {
    id: 'languages',
    title: 'Programming Languages',
    items: ['JavaScript', 'Python', 'C', 'C++', 'Java', 'SQL', 'C#'],
  },
  {
    id: 'tools',
    title: 'Tools & Platforms',
    items: ['Git', 'Postman', 'Excel', 'Godot', 'GitHub', 'GitHub Actions', 'Linux', 'GitLab', 'Docker'],
  },
]

// Credential order and titles match the resume exactly. The last title keeps
// the resume's spelling ("Intership") — the PDF is the source of truth.
export const certifications = [
  {
    id: 'ai-fundamentals',
    title: 'Artificial Intelligence Fundamentals',
    issuer: 'Credly',
    url: 'https://www.credly.com/badges/073ee3ef-4efc-4981-9d86-73f003b3d4ba/public_url',
    badge: '/badges/artificial-intelligence-fundamentals.png',
    certificate: '/certificates/artificial-intelligence-fundamentals.webp',
    pdf: '/certificates/IBMDesign20260911-20-g2qwmv.pdf',
  },
  {
    id: 'data-fundamentals',
    title: 'Data Fundamentals',
    issuer: 'Credly',
    url: 'https://www.credly.com/badges/ba6379b6-2f30-490e-9425-eb499c9e417c/public_url',
    badge: '/badges/data-fundamentals.png',
    certificate: '/certificates/data-fundamentals.webp',
    pdf: '/certificates/IBMDesign20260923-20-39hp4r.pdf',
  },
  {
    id: 'cybersecurity',
    title: 'Introduction to Cybersecurity',
    issuer: 'Credly',
    url: 'https://www.credly.com/badges/8e50d664-c23e-4833-a18b-a660aa0aec74/public_url',
    badge: '/badges/introduction-to-cybersecurity.png',
    certificate: '/certificates/introduction-to-cybersecurity.webp',
    pdf: '/certificates/I2CSUpdate20260923-20-2d7uy3.pdf',
  },
  {
    id: 'networking-basics',
    title: 'Networking Basics',
    issuer: 'Credly',
    url: 'https://www.credly.com/badges/b8a4a4cc-1ec7-4f08-80aa-be58d18dc125/public_url',
    badge: '/badges/networking-basics.png',
    certificate: '/certificates/networking-basics.webp',
    pdf: '/certificates/NetworkingBasicsUpdate20260923-20-ttglpj.pdf',
  },
  {
    id: 'modern-ai',
    title: 'Introduction to Modern AI',
    issuer: 'Credly',
    url: 'https://www.credly.com/badges/c34be4d9-95a0-48be-bcf3-583cd959a497/public_url',
    badge: '/badges/introduction-to-modern-ai.png',
    certificate: '/certificates/introduction-to-modern-ai.webp',
    pdf: '/certificates/IntrotoModernAIUpdate20260923-20-hrfq3q.pdf',
  },
  {
    id: 'internship-certificate',
    title: 'Intership Certificate',
    issuer: 'Google Drive',
    url: 'https://drive.google.com/file/d/1Jrij77WF9GcxPI-Wq8EKq3NEQnIY38rd/view?usp=sharing',
    badge: null,
    certificate: null,
    pdf: null,
  },
]

export const badges = certifications

export const nav = [
  { label: 'About', href: '#about', index: '01' },
  { label: 'Projects', href: '#projects', index: '02' },
  { label: 'Skills', href: '#skills', index: '03' },
  { label: 'Badges', href: '#badges', index: '04' },
  { label: 'Experience', href: '#experience', index: '05' },
  { label: 'Contact', href: '#contact', index: '06' },
]

export const socials = [
  { label: 'GitHub', href: profile.github, handle: 'KChethansai' },
  { label: 'LinkedIn', href: profile.linkedin, handle: 'kakunuri-chethan-sai' },
  { label: 'Email', href: `mailto:${profile.email}`, handle: profile.email },
  { label: 'Resume', href: profile.resume, handle: 'PDF · 1 page' },
]

export const facts = [
  { label: 'Education', value: 'B.Tech CSE — Data Science', meta: 'Anurag University · 2024–2028' },
  { label: 'CGPA', value: '8.91', meta: 'Strong academic record' },
  { label: 'Based in', value: 'Hyderabad, India', meta: 'On-site · Remote' },
  { label: 'Focus', value: 'Full-stack MERN + ML', meta: 'React · Node · Python · XGBoost' },
]
