/**
 * Surya's approved candidate profile: the only facts a tailored resume, cover letter or
 * application handoff may use. Every bullet here came from his own resume, reports or
 * project READMEs. Edits made in the Profile tab are saved to his Claude account.
 */
import { getDB } from '../cloud';
import { getLocal, setLocal } from '../storage';

export interface Fact { id: string; text: string }
export interface Role {
  id: string; title: string; org: string; location: string; dates: string;
  enabled: boolean; facts: Fact[];
}
export interface Project { id: string; name: string; subtitle?: string; tech: string; link?: string; enabled: boolean; facts: Fact[] }
export interface Answer { q: string; a: string; approved: boolean }
export interface Profile {
  name: string;
  contact: { location: string; phone: string; email: string; linkedin: string; github: string; website: string };
  education: { degree: string; school: string; dates: string; detail?: string }[];
  coursework: string;
  awards: string; // shown only in Education, never in the summary
  roles: Role[];
  projects: Project[];
  leadership: Role[];
  skills: { label: string; items: string[] }[];
  neverClaim: string[];
  answers: Answer[];
  updatedAt?: string;
}

const f = (id: string, text: string): Fact => ({ id, text });

export const DEFAULT_PROFILE: Profile = {
  name: 'Surya Gopinath',
  contact: {
    location: 'Iselin, NJ', phone: '732-429-4780', email: 'suryagopinath01@gmail.com',
    linkedin: 'linkedin.com/in/surya-gopinath', github: 'github.com/surya0901', website: 'suryagopinath.com',
  },
  education: [
    { degree: 'M.S. - Computer Engineering, Software Engineering Track', school: 'Rutgers University - New Brunswick, NJ', dates: 'Expected in Dec 2026', detail: 'GPA: 4.00' },
    { degree: 'B.S., Minor in Computer Science', school: 'Rutgers University - New Brunswick, NJ', dates: 'Sep 2021 - May 2025', detail: 'GPA: 3.50' },
  ],
  coursework: 'Intro to Deep Learning, Distributed Deep Learning, Cloud Computing and Big Data, Data Management for Data Science, Intro to Artificial Intelligence, Data Structures & Algorithms, Operating Systems, Computer Architecture',
  awards: 'AWS Certified Data Engineer - Associate (2025) | 1st Place, AWS Jam, 2026 NYC AWS Summit | Best Use of Enter Pro, HackPrinceton Spring 2026',
  roles: [
    {
      id: 'geozane', title: 'AI/ML Engineer', org: 'GeoZane', location: 'Iselin, NJ', dates: 'Apr 2026 - Present', enabled: true,
      facts: [
        f('gz-2', 'Cut land feasibility analysis from 6 weeks to about 60 seconds for 100 pilot users by integrating Python and Go services, PostgreSQL data models and a React and TypeScript interface.'),
        f('gz-1', 'Grounded parcel reports in 2,500+ geospatial documents (about 1.5 GB of zoning ordinances and parcel data) by building an AI retrieval pipeline with the Gemini API, embeddings and Supabase pgvector.'),
        f('gz-3', 'Preserved more source context for generated reports by increasing document chunks from 500 to 1,200 characters with 150 characters of overlap, with regex preprocessing that keeps parcel tables intact.'),
        f('gz-4', 'Expanded release coverage with 15 automated Python and Go integration test suites in GitHub Actions CI/CD to verify API responses, database operations and failure scenarios, maintaining a 99% pass rate.'),
        f('gz-5', 'Coordinated feature dependencies through Agile planning, stand-ups and sprint reviews.'),
      ],
    },
    {
      id: 'h4i', title: 'Back End Developer', org: 'Hack4Impact', location: 'New Brunswick, NJ', dates: 'Sep 2026 - Present', enabled: true,
      facts: [
        f('h4i-1', "Translated feedback from 30 stakeholders and team members into data and reporting requirements for Love Blue Inc.'s cleanup events and volunteer participation."),
        f('h4i-2', 'Defined calculation rules for volunteer hours, cleanup totals and reward eligibility across 3 organizational reporting levels.'),
        f('h4i-3', 'Made data access testable for 3 user roles by defining REST API permissions and validation scenarios with Node.js, Express and PostgreSQL.'),
        f('h4i-4', "Own the PostgreSQL/Supabase backend for Love Blue Inc.'s volunteer management app and am building a retrieval-augmented generation (RAG) model for the project."),
      ],
    },
    {
      id: 'usc', title: 'Software Engineer Intern', org: 'Universal Selfcare', location: 'Piscataway, NJ', dates: 'May 2026 - Jul 2026', enabled: true,
      facts: [
        f('usc-4', 'Made 8 months of healthcare trends easier to interpret and share by rebuilding Recharts dashboards with dynamic axis labels and downloadable PNG exports.'),
        f('usc-5', 'Shipped 4+ production features integrating React and TypeScript interfaces with Go services through REST APIs and validating changes before release.'),
        f('usc-1', 'Reduced infrastructure costs by 20% by moving backend logic to Go microservices on AWS Lambda behind AWS API Gateway.'),
        f('usc-3', 'Automated deployment workflows using GitHub Actions and Docker, achieving 100% deployment reliability.'),
      ],
    },
    {
      id: 'rutgers', title: 'Technology Operations Assistant', org: 'Rutgers University', location: 'New Brunswick, NJ', dates: 'Dec 2025 - Present', enabled: false,
      facts: [
        f('ru-1', 'Diagnosed and resolved 500+ software, authentication and system support tickets for a community of 100+ weekly users.'),
        f('ru-2', 'Investigated system and network incidents through triage and root cause analysis.'),
        f('ru-3', 'Administered Active Directory account provisioning and access permissions.'),
      ],
    },
    {
      id: 'blueprint', title: 'Agentic Fellow', org: 'Rutgers Blueprint Fellowship', location: 'New Brunswick, NJ', dates: 'Oct 2026 - Present', enabled: false,
      facts: [f('bp-1', 'Selected for a project-based fellowship on agentic AI and product development.')],
    },
  ],
  projects: [
    {
      id: 'signalrank', name: 'SignalRank', subtitle: 'Personalized Movie Recommendations', tech: 'Python, scikit-learn, FastAPI, PostgreSQL, React, TypeScript, Docker', link: 'github.com/surya0901/SignalRank', enabled: true,
      facts: [
        f('sr-1', 'Built an explainable movie recommender that combines item-based collaborative filtering, genre preferences and smoothed community ratings, showing what shaped each recommendation.'),
        f('sr-2', 'Trained the model offline in Python and scikit-learn and exported an item-neighbor artifact so the React and TypeScript demo ranks in the browser with the same formula as the FastAPI endpoint.'),
        f('sr-3', 'Containerized the full-stack app with Docker Compose (Nginx, FastAPI, PostgreSQL) with isolated demo sessions and an offline evaluation of recommendation quality.'),
      ],
    },
    {
      id: 'distbench', name: 'Distributed LLM Scaling Benchmarks', subtitle: 'Rutgers University', tech: 'PyTorch, DDP, FSDP, NCCL, Slurm', link: 'github.com/surya0901/dist-llm-scaling-benchmarks', enabled: true,
      facts: [
        f('db-1', 'Benchmarked PyTorch DDP, FSDP and hybrid sharding on GPT-2 models (124M, 774M and 1.5B parameters) across 1 to 16 NVIDIA A100s on NERSC Perlmutter, measuring tokens/s, MFU, peak memory and NCCL time.'),
        f('db-2', 'Showed FSDP processed 34% more tokens/s than DDP at 774M on 16 GPUs and cut peak memory per GPU by up to 4.4x, reaching 53% MFU and 1.83x DDP throughput with a larger batch.'),
        f('db-3', 'Built the OpenWebText tokenization pipeline (112M tokens) and Slurm job scripts and ran the full 1 to 4 node benchmark sweep on a two person team.'),
      ],
    },
    {
      id: 'nanogpt', name: 'Model Parallel nanoGPT', tech: 'PyTorch, torch.distributed.rpc', enabled: true,
      facts: [
        f('ng-1', 'Implemented configurable inter-layer model parallelism for a 10.8M-parameter GPT across 2, 4 and 6 A100s, using torch.distributed.rpc and distributed autograd to span 2 nodes for 6 GPUs.'),
        f('ng-2', 'Diagnosed a tied-embedding device placement bug and an RPC timeout misconfiguration that crashed multi-node initialization.'),
      ],
    },
    {
      id: 'photobooth', name: 'Raspberry Pi Photobooth', tech: 'Python, Raspberry Pi 5, GPIO', enabled: true,
      facts: [f('pb-1', 'Built a Raspberry Pi 5 photobooth in Python with touchscreen preview, camera capture, GPIO button controls and thermal printing, run by a state machine.')],
    },
    {
      id: 'falldetect', name: 'AI Fall Detection', tech: 'Python, OpenCV, MediaPipe, Twilio', link: 'github.com/surya0901/ai-fall-detection', enabled: true,
      facts: [f('fd-1', 'Co-built a real-time webcam pipeline with OpenCV and MediaPipe Pose that flags falls from body-height loss and downward head velocity, with a five-second confirmation window before a Twilio emergency call.')],
    },
    {
      id: 'etl', name: 'Serverless ETL Data Pipeline', tech: 'AWS S3, Lambda, Glue, QuickSight, IAM', enabled: true,
      facts: [f('etl-1', 'Built a serverless ETL pipeline on AWS with S3, Lambda and Glue, visualized in QuickSight with IAM-scoped access.')],
    },
    {
      id: 'tradelens', name: 'TradeLens', tech: 'Python, FastAPI, MySQL, REST APIs', enabled: true,
      facts: [
        f('tl-1', 'Built a trading simulation backend with FastAPI and MySQL that manages users, portfolios, holdings and simulated trades.'),
        f('tl-2', 'Computed SMA, RSI and MACD indicators from real-time and historical market data to drive paper trading and backtesting.'),
      ],
    },
    {
      id: 'predictor', name: 'Student Performance Predictor', tech: 'Python, Pandas, scikit-learn', link: 'github.com/surya0901/StudentPerformancePredictor', enabled: true,
      facts: [f('sp-1', 'Compared 2 predictive models for student pass or fail outcomes by preparing data in Pandas and training and evaluating logistic regression and decision tree classifiers with scikit-learn.')],
    },
    {
      id: 'player', name: 'Surya Player', tech: 'Electron, React, OAuth', link: 'github.com/surya0901/surya-player', enabled: true,
      facts: [f('pl-1', 'Built a pixel-art desktop music player with Electron and React, local audio playback, OAuth playlist integrations and custom themes.')],
    },
  ],
  leadership: [
    {
      id: 'soars', title: 'President & Treasurer', org: 'Student Organization for Academic Research in STEM (SOARS)', location: 'New Brunswick, NJ', dates: 'Sep 2023 - May 2025', enabled: true,
      facts: [
        f('so-1', 'Grew membership from 20 to 100 students by coordinating recruitment and programming with a 15-member board.'),
        f('so-2', 'Expanded access to technical learning and peer mentorship by organizing 15 workshops and mentorship programs.'),
      ],
    },
  ],
  skills: [
    { label: 'Languages', items: ['Python', 'Go', 'Java', 'JavaScript', 'TypeScript', 'SQL', 'C'] },
    { label: 'AI/ML', items: ['PyTorch', 'TensorFlow', 'scikit-learn', 'pandas', 'NumPy', 'OpenCV', 'MediaPipe', 'LLMs', 'RAG', 'Embeddings', 'Vector Search', 'Gemini API', 'Supabase pgvector', 'DDP', 'FSDP', 'Distributed Training'] },
    { label: 'Backend & Web', items: ['FastAPI', 'REST APIs', 'Node.js', 'Express.js', 'React', 'Recharts', 'Electron', 'Microservices'] },
    { label: 'Data', items: ['PostgreSQL', 'Supabase', 'MySQL', 'MongoDB', 'DynamoDB', 'ETL'] },
    { label: 'Cloud & DevOps', items: ['AWS (Lambda, API Gateway, S3, Glue, QuickSight, IAM)', 'GCP', 'Docker', 'Docker Compose', 'GitHub Actions', 'CI/CD', 'Linux', 'Git', 'Slurm', 'NCCL'] },
    { label: 'Practices', items: ['Integration Testing', 'Debugging', 'Root Cause Analysis', 'Agile', 'Code Reviews'] },
  ],
  neverClaim: ['C++', 'C#', '.NET', 'Rust', 'React Native', 'Spring', 'Spring Boot', 'Kafka', 'Kubernetes', 'Terraform', 'CUDA', 'GPU computing', 'vector database', 'Kotlin', 'Swift', 'Ruby', 'MATLAB', 'COBOL'],
  answers: [
    { q: 'Full name', a: 'Surya Gopinath', approved: true },
    { q: 'Email', a: 'suryagopinath01@gmail.com', approved: true },
    { q: 'Phone', a: '732-429-4780', approved: true },
    { q: 'Location', a: 'Iselin, NJ', approved: true },
    { q: 'LinkedIn', a: 'https://www.linkedin.com/in/surya-gopinath', approved: true },
    { q: 'GitHub', a: 'https://github.com/surya0901', approved: true },
    { q: 'Website', a: 'https://suryagopinath.com', approved: true },
    { q: 'School', a: 'Rutgers University, New Brunswick', approved: true },
    { q: 'Highest degree', a: 'M.S. Computer Engineering (Software Engineering Track)', approved: true },
    { q: 'Graduation date', a: 'December 2026', approved: true },
    { q: 'GPA', a: '4.00', approved: true },
    { q: 'Authorized to work in the US?', a: '', approved: false },
    { q: 'Will you now or in the future require visa sponsorship?', a: '', approved: false },
    { q: 'Willing to relocate?', a: '', approved: false },
    { q: 'How did you hear about us?', a: '', approved: false },
    { q: 'Gender, race, veteran and disability self-identification', a: '', approved: false },
  ],
};

const KEY = 'pyforge.profile.v2';
const PATH = 'pyforge/profile';

export function loadProfileLocal(): Profile {
  return getLocal<Profile>(KEY, DEFAULT_PROFILE);
}
export async function loadProfile(): Promise<Profile> {
  const local = loadProfileLocal();
  const db = await getDB();
  if (!db) return local;
  try {
    const s = await db.doc(PATH).get();
    const cloud = s.exists ? (JSON.parse(String(s.data()?.json ?? 'null')) as Profile | null) : null;
    const best = cloud && (cloud.updatedAt ?? '') >= (local.updatedAt ?? '') ? cloud : local;
    setLocal(KEY, best);
    return best;
  } catch {
    return local;
  }
}
export async function saveProfile(p: Profile) {
  const next = { ...p, updatedAt: new Date().toISOString() };
  setLocal(KEY, next);
  const db = await getDB();
  await db?.doc(PATH).set({ json: JSON.stringify(next), at: next.updatedAt }).catch(() => undefined);
  return next;
}

/** Every fact by id, with where it lives. */
export function factIndex(p: Profile) {
  const m = new Map<string, { item: string; text: string }>();
  for (const r of [...p.roles, ...p.leadership]) for (const x of r.facts) m.set(x.id, { item: r.id, text: x.text });
  for (const r of p.projects) for (const x of r.facts) m.set(x.id, { item: r.id, text: x.text });
  return m;
}
export const allSkills = (p: Profile) => p.skills.flatMap((g) => g.items);
