import { P1 } from './parts/p1';
import { P2 } from './parts/p2';
import { P3 } from './parts/p3';
import { P4 } from './parts/p4';
import { P5 } from './parts/p5';
import { P6 } from './parts/p6';
import { P7 } from './parts/p7';
import { P8 } from './parts/p8';
import { P9 } from './parts/p9';
import { P10 } from './parts/p10';
import { P11 } from './parts/p11';
import { P12 } from './parts/p12';

// les traductions déjà relues (p1 à p11) gardent la priorité sur les nouvelles
export const MORE: Record<string, string> = { ...P12, ...P1, ...P2, ...P3, ...P4, ...P5, ...P6, ...P7, ...P8, ...P9, ...P10, ...P11 };
