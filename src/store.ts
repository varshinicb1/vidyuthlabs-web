/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { create } from 'zustand';

export type Section = 'hero' | 'sensor' | 'insertion' | 'sample' | 'analysis' | 'mobile' | 'results' | 'applications' | 'why-us' | 'target-market' | 'vision';

interface StoryStore {
  /** The section nearest the middle of the window. Scroll position itself lives in components/story/timeline.ts. */
  activeSection: Section;
  setActiveSection: (section: Section) => void;
}

export const useStoryStore = create<StoryStore>((set) => ({
  activeSection: 'hero',
  setActiveSection: (activeSection) => set({ activeSection }),
}));
