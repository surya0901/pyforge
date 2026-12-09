import { LAB_BY_ID } from '../data/lab';
import { TEN_WEEKS, blockForWeek, currentWeek } from '../data/tenWeeks';
import type { CompanyId, Mode, PatternId } from '../types';
import { labState, taskStatus } from './Lab';
import { Card, SectionTitle } from './ui';

interface Props {
  open: (m: Mode, opts?: { deck?: string; company?: CompanyId | 'all'; focus?: string; pattern?: PatternId | 'all' }) => void;
  onLearn: (lessonId?: string) => void;
}

/** The video's 10 week roadmap, one two week focus at a time, layered on the same daily checklist. */
export default function TenWeeks({ open, onLearn }: Props) {
  const week = currentWeek();
  const now = blockForWeek(week);
  const labS = labState();
  return (
    <Card className="mt-6 p-5">
      <SectionTitle aside={<span className="tnum text-sm text-zinc-400">Week {week} of 10</span>}>10 week plan: this week's focus is {now.name.toLowerCase()}</SectionTitle>
      <p className="text-sm text-zinc-400">The daily checklist never changes. On top of it, give your Build block and any spare time to this two week focus, so in 10 weeks you have practiced every part of the roadmap. After week 10 it starts over at a harder level.</p>
      <ol className="mt-4 space-y-3">
        {TEN_WEEKS.map((b) => {
          const cur = b === now;
          const past = week > b.weeks[1];
          return (
            <li key={b.name} className={`rounded-lg border px-4 py-3 ${cur ? 'border-violet-500/60 bg-violet-500/5' : 'border-zinc-800'}`}>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className={`font-medium ${cur ? 'text-zinc-100' : past ? 'text-zinc-400' : 'text-zinc-300'}`}>Weeks {b.weeks[0]} and {b.weeks[1]}: {b.name}</span>
                {cur && <span className="rounded bg-violet-600 px-1.5 py-px text-[11px] font-semibold text-white">Now</span>}
                <span className="text-xs text-zinc-500">Video: {b.video}</span>
              </div>
              {cur && <p className="mt-1 text-sm text-zinc-300">{b.focus} <span className="text-zinc-500">{b.why}</span></p>}
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {b.steps.map((s) => {
                  const lab = s.mode === 'lab' && s.focus ? LAB_BY_ID[s.focus] : undefined;
                  const st = lab ? taskStatus(lab, labS) : undefined;
                  const go = () => (s.mode === 'learn' ? onLearn(s.focus) : open(s.mode, { focus: s.focus, deck: s.deck, pattern: s.pattern }));
                  return <button key={s.label} onClick={go} className={st === 'done' ? 'text-emerald-300' : s.optional ? 'text-zinc-400 hover:text-zinc-100' : 'link'}>{st === 'done' ? '✓ ' : ''}{s.label}{s.optional ? ' (optional)' : ''}</button>;
                })}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-zinc-500">Every week, whatever the focus: one story out loud a day on the Story bank page, and your daily applications. Optional steps are Follow-ups ladders: the deeper questions interviewers ask after your first answer. A good time is right after a mock interview.</p>
    </Card>
  );
}
