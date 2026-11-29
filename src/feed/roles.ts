import { Ionicons } from '@expo/vector-icons';
import type { ContentType } from '../data/allCategories';
import type { PracticeCategoryKey } from '../data/practiceIndex';

export type RoleId = 'frontend' | 'fullstack' | 'backend' | 'ios' | 'android' | 'data' | 'systems' | 'interview';

export interface Role {
  id: RoleId;
  label: string;
  blurb: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  /** Study tracks the feed draws on, with how heavily each is weighted. */
  study: Partial<Record<ContentType, number>>;
  /** Practice categories the feed draws problems and code from. */
  practice: PracticeCategoryKey[];
}

export const ROLES: Role[] = [
  {
    id: 'frontend', label: 'Front-end engineer', blurb: 'React, JavaScript, the browser', icon: 'logo-react', color: '#0EA5E9',
    study: { web: 5, cs: 1, algorithms: 2 },
    practice: ['react', 'javascript', 'algorithms'],
  },
  {
    id: 'fullstack', label: 'Full-stack engineer', blurb: 'UI, APIs, databases', icon: 'layers-outline', color: '#8B5CF6',
    study: { web: 3, backend: 3, sql: 2, 'system-design': 2, algorithms: 2 },
    practice: ['react', 'javascript', 'node', 'sql', 'system-design', 'algorithms'],
  },
  {
    id: 'backend', label: 'Back-end engineer', blurb: 'Services, data, scale', icon: 'server-outline', color: '#10B981',
    study: { backend: 4, sql: 2, 'system-design': 3, cs: 1, algorithms: 2 },
    practice: ['node', 'python', 'java', 'sql', 'system-design', 'algorithms'],
  },
  {
    id: 'ios', label: 'iOS engineer', blurb: 'Swift and the Apple stack', icon: 'logo-apple', color: '#F05138',
    study: { ios: 5, cs: 1, algorithms: 2 },
    practice: ['swift', 'algorithms'],
  },
  {
    id: 'android', label: 'Android engineer', blurb: 'Kotlin and the Android stack', icon: 'logo-android', color: '#3DDC84',
    study: { android: 5, cs: 1, algorithms: 2 },
    practice: ['kotlin', 'java', 'algorithms'],
  },
  {
    id: 'data', label: 'Data engineer', blurb: 'SQL, Python, pipelines', icon: 'bar-chart-outline', color: '#336791',
    study: { sql: 5, backend: 2, algorithms: 2, cs: 1 },
    practice: ['sql', 'python', 'algorithms'],
  },
  {
    id: 'systems', label: 'Systems engineer', blurb: 'C++, memory, operating systems', icon: 'hardware-chip-outline', color: '#636E72',
    study: { cpp: 4, cs: 3, 'system-design': 1, algorithms: 2 },
    practice: ['algorithms', 'system-design'],
  },
  {
    id: 'interview', label: 'Interview prep', blurb: 'Algorithms and system design', icon: 'trophy-outline', color: '#FF9600',
    study: { algorithms: 6, 'system-design': 2, cs: 2 },
    practice: ['algorithms', 'system-design', 'python'],
  },
];

export const roleById = (id: RoleId | null | undefined): Role | undefined => ROLES.find((r) => r.id === id);
