/** Application strategy: per-company limits and less crowded technical tracks. Researched Dec 2026. */

export interface Limit { company: string; rule: string; kind: 'official' | 'reported' | 'advice'; url: string }

export const LIMITS: Limit[] = [
  { company: 'Google', rule: 'Up to 3 applications in a rolling 30 day window. Referrals do not get around it. Spend the 3 on your closest matches.', kind: 'official', url: 'https://support.google.com/googlecareers/answer/6095391' },
  { company: 'Amazon', rule: 'Candidates report a cap of about 10 active applications at once, and a rejection at OA or interview can close the rest. Pick the SDE roles you fit best.', kind: 'reported', url: 'https://www.teamblind.com/post/google-application-limit-wxrptxwo' },
  { company: 'Most big companies', rule: 'No hard limit, but recruiters see every application you send. 2 or 3 closely related roles per company is the common advice. Only apply where you meet most of the requirements.', kind: 'advice', url: 'https://www.zippia.com/advice/applying-to-multiple-jobs-at-the-same-company/' },
  { company: 'Rotational programs', rule: 'Apply to one track per program. Many programs consider you for other tracks anyway (AT&T says so outright), so a second application usually adds nothing.', kind: 'advice', url: 'https://www.att.jobs/job/middletown/technology-development-program-2026/117/86688467776' },
];

export interface Track {
  company: string;
  program: string;
  crowded: string; // the track everyone applies to
  underrated: string; // the less crowded technical track
  why: string;
  nj?: string; // NJ location, if any
  url: string;
}

/**
 * The pattern from Vanguard (Tech Ops vs App Dev): in the same program, the track
 * without "Software Engineer" in the title draws fewer applicants, the interview is
 * often lighter on LeetCode, and you still get the brand, pay band and an internal
 * path into engineering later.
 */
export const TRACKS: Track[] = [
  { company: 'Vanguard', program: 'Technology Leadership Program (TLP)', crowded: 'Application Development', underrated: 'Technology Operations', why: 'Same program and pay. Interviewed on a case study and leadership behavioral instead of LeetCode, and far fewer applicants.', url: 'https://www.vanguardjobs.com' },
  { company: 'Citizens', program: 'Enterprise Technology & Security Development Program', crowded: 'Software engineering roles', underrated: 'Technology Risk Analyst', why: 'Year-long program with three rotations across infrastructure, architecture and data risk. Listed in Iselin, NJ.', nj: 'Iselin, NJ', url: 'https://jobs.citizensbank.com/job/johnston/technology-risk-analyst-enterprise-technology-and-security-development-program-july-2026/288/85989791744' },
  { company: 'DTCC', program: 'EDGE Program (2027)', crowded: 'Application Developer Analyst', underrated: 'IT Business Systems Analyst / Data Solutions Analyst', why: 'Same early-careers program and cohort at a market infrastructure firm. The analyst tracks draw fewer CS applicants.', nj: 'Jersey City, NJ', url: 'https://ebxr.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/jobs?keyword=EDGE' },
  { company: 'Capital One', program: 'Rotational programs', crowded: 'Technology Development Program (TDP)', underrated: 'Cyber Security Development Program (CSDP)', why: 'Capital One runs separate rotational programs. TDP is the famous one. CSDP covers infrastructure and network security with a smaller pool.', url: 'https://www.capitalonecareers.com/en/how-a-rotational-program-can-kickstart-an-exciting-career-cdev' },
  { company: 'Citi', program: 'Technology Analyst Program (2027)', crowded: 'Software Engineering analyst', underrated: 'Cyber Security / Infrastructure analyst', why: 'Same 2 year analyst program and training, with a tech-related degree and 3.0 GPA preferred. The cyber and infrastructure tracks get fewer CS applicants.', url: 'https://jobs.citi.com/job/irving/technology-cyber-security-full-time-analyst-irving-2027/287/102340898000' },
  { company: 'Northern Trust', program: 'Technology Analyst track', crowded: 'Software Development', underrated: 'Infrastructure & IT Management, or Cybersecurity', why: 'One 27 month program with four tracks. The SRE, platform and networking track fits cloud and ops experience.', url: 'https://www.northerntrust.com/content/dam/northerntrust/pws/nt/images/careers/life-at-nt/tech-track-early-careers.pdf' },
  { company: 'KeyBank', program: 'Technology Services Rotational Analyst', crowded: 'Software coding track', underrated: 'Cloud, DevOps or AI Engineering rotations', why: '20 months and three rotations, including AI engineering and cloud. A regional bank with a smaller national applicant pool.', url: 'https://www.key.com/about/careers/students-and-graduates/analysts/kto-rotational-analyst.html' },
  { company: 'AT&T', program: 'Technology Development Program', crowded: 'Big tech SWE new grad', underrated: 'AT&T TDP (any technical track)', why: '24 to 36 month rotational program, and applying can get you considered for other technical tracks. Middletown, NJ office. Requires no sponsorship and 5 days on site.', nj: 'Middletown, NJ', url: 'https://www.att.jobs/job/middletown/technology-development-program-2026/117/86688467776' },
  { company: 'Prudential / PGIM', program: 'Global Technology & Operations / PGIM Technology rotational', crowded: 'Big bank SWE programs', underrated: 'Prudential and PGIM technology rotations', why: 'Two year (Prudential) or 18 month (PGIM) technology rotations, headquartered in Newark.', nj: 'Newark, NJ', url: 'https://builtin.com/job/prudential-2026-global-technology-operations-internship-program/8222056' },
  { company: 'Merck', program: 'IT Emerging Talent Rotational (ETR) Program', crowded: 'Pharma data science roles', underrated: 'IT ETR program', why: 'Three roles in two years across IT, in Rahway, NJ.', nj: 'Rahway, NJ', url: 'https://ieor.berkeley.edu/jobs/it-emerging-talent-rotational-program-at-merck-co-inc/' },
  { company: 'Johnson & Johnson', program: 'Technology Leadership Development Program (TLDP)', crowded: 'Big tech SWE new grad', underrated: 'TLDP', why: 'Two year accelerator across AI, data science, cyber and software engineering. New Jersey headquarters.', nj: 'New Brunswick area, NJ', url: 'https://www.careers.jnj.com/en/jobs/r-088676/class-of-2027-technology-leadership-development-program-tldp/' },
  { company: 'Verizon', program: 'Global Network & Technology LDP', crowded: 'Verizon software engineering', underrated: 'Network & Technology Leadership Development Program', why: '2.5 year entry program in the Verizon Campus Program, with Bridgewater and Basking Ridge, NJ locations.', nj: 'Bridgewater, NJ', url: 'https://mycareer.verizon.com/jobs/r-1086834/wireline-network-operations-leadership-development-program' },
  { company: 'TIAA / Nuveen', program: '2027 Early Talent Rotational Program: Technology', crowded: 'Fintech SWE new grad', underrated: 'Technology rotational (cloud, data & AI, cyber)', why: 'Rotations in cloud (AWS, Azure, GCP), data and AI, and cyber. No experience required.', url: 'https://tiaa.wd1.myworkdayjobs.com/en-US/Search/job/XMLNAME-2027-Early-Talent-Rotational-Program--Technology_R260900410' },
  { company: 'LexisNexis Risk', program: 'Tech Accelerate Graduate (TAG) Program', crowded: 'Big tech SWE new grad', underrated: 'TAG rotational', why: '12 month rotations across security, software, infrastructure, quality and data engineering.', url: 'https://risk.lexisnexis.com/about-us/careers/tech-accelerate-graduate-program' },
];

/** Advice that applies to you specifically (based on your background, not generic). */
export const PERSONAL = [
  'Your Vanguard tech ops internship, Rutgers tech ops job and AWS Data Engineer certification make you a strong fit for technology operations, cloud, SRE and data tracks. Those tracks get fewer applicants than "Software Engineer", and internal moves into engineering are common later.',
  'Apply in New Jersey first: Prudential, PGIM, Merck, J&J, Verizon, AT&T, DTCC, Citizens (Iselin). Local candidates get a real edge for hybrid and onsite roles, and these programs draw a smaller national pool than NYC banks.',
  'For each rotational program, apply to one track: the one where your experience is strongest, not the most famous one.',
  'Apply within 3 days of posting. The portal and alerts surface new roles quickly, so speed is your advantage.',
];
