import type { Track, TrackId } from './types';
import OOP from './oop';
import { OOP_DESIGNS, OOP_DRILLS } from './oopPractice';
import DBMS from './dbms';
import OS from './os';
import CN from './cn';
import APT from './apt';

export const TRACKS: Track[] = [{ ...OOP, drills: OOP_DRILLS, designs: OOP_DESIGNS }, DBMS, OS, CN, APT];
export const TRACK_BY_ID = Object.fromEntries(TRACKS.map((t) => [t.id, t])) as Record<TrackId, Track>;
export type { Track, TrackId, Lesson, QA, MCQ, Drill, Design } from './types';
