/** Roles you decided not to apply to, and why. Shared by Today and the Job portal. */
import { getLocal, setLocal } from './storage';

export type SkipReason = 'skills' | 'clearance' | 'location' | 'senior' | 'company_limit' | 'not_interested';
export const SKIP_LABEL: Record<SkipReason, string> = {
  skills: "Skills don't match",
  clearance: 'Needs clearance or citizenship',
  location: "Location doesn't work",
  senior: 'Too senior',
  company_limit: 'Enough applications at this company',
  not_interested: 'Not interested',
};
export interface Skip { reason: SkipReason; at: string; company: string; title: string; url?: string }
const KEY = 'pyforge.skipPile';
const OLD = 'pyforge.skippedJobs'; // Today's older id -> true map

export const skipPile = (): Record<string, Skip> => getLocal(KEY, {});
export function skipJob(id: string, s: Omit<Skip, 'at'>) {
  setLocal(KEY, { ...skipPile(), [id]: { ...s, at: new Date().toISOString() } });
  setLocal(OLD, { ...getLocal<Record<string, true>>(OLD, {}), [id]: true });
}
export function unskip(id: string) {
  const p = skipPile(); delete p[id]; setLocal(KEY, p);
  const o = getLocal<Record<string, true>>(OLD, {}); delete o[id]; setLocal(OLD, o);
}
/** Companies you paused (e.g. a company that limits how often you can apply). */
export const pausedCompanies = (): Record<string, string> => getLocal('pyforge.pausedCompanies', {});
export function pauseCompany(company: string, on: boolean) {
  const p = pausedCompanies();
  if (on) p[company.toLowerCase()] = new Date().toISOString(); else delete p[company.toLowerCase()];
  setLocal('pyforge.pausedCompanies', p);
}

/**
 * Titles that ask for something outside your stack. You work in Python, Java, Go,
 * TypeScript, SQL, C, React, Node, FastAPI, AWS, Docker, and you don't claim C++,
 * C#, Rust, Kotlin, Swift, Ruby, Kubernetes, Terraform, Kafka, Spring Boot, COBOL
 * or embedded/RTOS work.
 */
const MISMATCH: [RegExp, string][] = [
  [/c\+\+|\bcpp\b/i, 'asks for C++'],
  [/\bc#|\.net\b|dotnet/i, 'asks for C# / .NET'],
  [/\brust\b/i, 'asks for Rust'],
  [/\bkotlin\b|\bandroid\b/i, 'Android / Kotlin'],
  [/\bswift\b|\bios\b/i, 'iOS / Swift'],
  [/\bruby\b|\brails\b/i, 'Ruby'],
  [/embedded|firmware|\brtos\b|fpga|verilog|vhdl|asic|hardware/i, 'embedded or hardware'],
  [/cobol|mainframe/i, 'mainframe / COBOL'],
  [/spring ?boot/i, 'asks for Spring Boot'],
  [/clearance|\bsecret\b|ts\/sci|polygraph/i, 'needs a security clearance'],
  [/\bphd\b|ph\.d/i, 'PhD role'],
];
export function mismatch(title: string): string | null {
  for (const [re, why] of MISMATCH) if (re.test(title)) return why;
  return null;
}

// Roles above new grad level (II, III, 5, senior...) don't belong in an early career list.
export const tooSenior = (t: string) => /\b(senior|sr\.?|staff|principal|lead|manager|director|vice president)\b|\b(II|III|IV|V)\b|\s[2-9](?=\s|$|[,(-])/i.test(t) && !/\bintern/i.test(t);
