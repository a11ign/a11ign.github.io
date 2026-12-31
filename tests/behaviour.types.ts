export type WithThemeAtBody = { themeAtBody: string | null; };

export type WithFinish = { finish: () => void; };

export type WithSpoken = { spoken: string[]; };

export type WithNameAcceptedAnswer = { name: string; acceptedAnswer: { text: string; }; };

export type WithName = { name: string; };

/** What a control looks like when Tab lands on it. */
export type Control = { visited: boolean; id: string; ring: boolean; w: number; h: number; inText: boolean; };
