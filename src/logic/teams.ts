export interface Team {
  id: string;
  name: string;
  color: string;
}

export const TEAM_COLORS = [
  '#D62828',
  '#15803D',
  '#B45309',
  '#1E3A8A',
  '#7C3AED',
  '#0F766E',
  '#BE185D',
  '#57534E',
];

export const MIN_TEAMS = 2;
export const MAX_TEAMS = 8;

export function makeTeamId(): string {
  return `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function colorForIndex(i: number): string {
  return TEAM_COLORS[i % TEAM_COLORS.length];
}

export function nextTeamId(order: string[], current: string): string {
  if (order.length === 0) return current;
  const i = order.indexOf(current);
  return order[(i + 1 + order.length) % order.length];
}

export function findTeam(
  teams: Team[],
  id: string | null | undefined,
): Team | undefined {
  return teams.find((t) => t.id === id);
}

export function xoMark(teams: Team[], id: string): string {
  const i = teams.findIndex((t) => t.id === id);
  if (teams.length === 2) return i === 0 ? 'X' : 'O';
  return String(i + 1);
}

export function generateBingoCards(
  teamIds: string[],
  calls: string[],
  shuffle: <T>(a: T[]) => T[],
): Record<string, string[]> {
  const unique = Array.from(new Set(calls.map((c) => c.trim()).filter(Boolean)));
  const out: Record<string, string[]> = {};
  for (const id of teamIds) {
    out[id] = shuffle(unique).slice(0, 9);
  }
  return out;
}
