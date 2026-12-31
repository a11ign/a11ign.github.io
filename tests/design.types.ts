/** How each page marks its sections, what it highlights, and where. The design system's "Section headings" and "Highlighting" rules. */
export type Kind = 'chip' | 'marker' | 'plain' | 'none';

export interface Box {
  w: number; h: number; bg: string; border: string; shadow: string; radius: string; text: string | null;
}

export type Sections = { kind: Kind; count: number; };

export type Scheme = 'dark' | 'light';

export type BulletStyle = { border: string; shadow: string; };
