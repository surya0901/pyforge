import { CITADEL } from './citadel';
import { HRT } from './hrt';
import { JANESTREET } from './janestreet';
import { META } from './meta';
import { GOOGLE } from './google';
import { OPENAI } from './openai';
import { NVIDIA } from './nvidia';
import { AMAZON } from './amazon';
import { MICROSOFT } from './microsoft';
import { APPLE } from './apple';
import { NETFLIX } from './netflix';
import { GOLDMAN } from './goldman';
import { JPMORGAN } from './jpmorgan';
import type { PrepPack } from './types';

/** Citadel first: it is the live process. The rest follow the order of the Pyforge target list. */
export const PACKS: PrepPack[] = [CITADEL, HRT, JANESTREET, META, GOOGLE, OPENAI, NVIDIA, AMAZON, MICROSOFT, APPLE, NETFLIX, GOLDMAN, JPMORGAN];
