import type { TeamId } from '../types/game';
import { nextTeamId } from './teams';

export const BANK_POINTS_PER_QUESTION = 2;
export const BANK_MAX_QUESTIONS_PER_ROUND = 11;
export const PASSWORD_POINTS_PER_WORD = 2;
export const CHARADES_POINTS_PER_SCENE = 2;
export const SPEED_POINTS_PER_CORRECT = 1;
export const BINGO_WIN_POINTS = 10;
export const XO_CELL_POINTS = 2;
export const XO_LINE_BONUS = 10;
export const CALL_WIN_POINTS = 10;

/* ==================== BANK ==================== */

export interface BankCorrectResult {
  nextVault: number;
  awaitingDecision: boolean;
  canContinue: boolean;
  reachedMax: boolean;
}

export function calculateBankCorrect(
  currentVault: number,
  questionIndex: number,
  maxQuestions: number = BANK_MAX_QUESTIONS_PER_ROUND,
): BankCorrectResult {
  const nextVault = currentVault + BANK_POINTS_PER_QUESTION;
  const reachedMax = questionIndex + 1 >= maxQuestions;
  return {
    nextVault,
    awaitingDecision: true,
    canContinue: !reachedMax,
    reachedMax,
  };
}

export interface BankLockResult {
  pointsAwarded: number;
  nextVault: number;
  roundOver: boolean;
}

export function calculateBankLock(currentVault: number): BankLockResult {
  return {
    pointsAwarded: Math.max(0, currentVault),
    nextVault: 0,
    roundOver: true,
  };
}

export interface BankWrongResult {
  pointsAwarded: number;
  nextVault: number;
  roundOver: boolean;
}

export function calculateBankWrong(): BankWrongResult {
  return {
    pointsAwarded: 0,
    nextVault: 0,
    roundOver: true,
  };
}

/* ==================== WHO AM I ==================== */

export function calculateWhoAmIPoints(revealedClues: number): number {
  if (!Number.isFinite(revealedClues) || revealedClues < 1) return 5;
  if (revealedClues >= 5) return 1;
  return 6 - Math.floor(revealedClues);
}

/* ==================== TOP 10 ==================== */

export function calculateTop10Points(rank: number): number {
  if (!Number.isInteger(rank) || rank < 1 || rank > 10) {
    return 0;
  }
  return 11 - rank;
}

export function canClaimTop10Rank(
  claimedRanks: Record<number, TeamId>,
  rank: number,
): boolean {
  return rank >= 1 && rank <= 10 && claimedRanks[rank] === undefined;
}

/* ==================== XO ==================== */

export const GRID_3X3_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function findXOWinningLine(
  owners: (TeamId | null)[],
  team: TeamId,
): number[] | null {
  for (const [a, b, c] of GRID_3X3_LINES) {
    if (owners[a] === team && owners[b] === team && owners[c] === team) {
      return [a, b, c];
    }
  }
  return null;
}

export interface XOMoveResult {
  nextOwners: (TeamId | null)[];
  cellOwner: TeamId | null;
  cellPoints: number;
  bonusTeam: TeamId | null;
  bonusPoints: number;
  winningLine: number[] | null;
  nextTurn: TeamId;
}

export function applyXOMove(
  owners: (TeamId | null)[],
  cellIndex: number,
  answeringTeam: TeamId,
  isCorrect: boolean,
  bonusAlreadyAwarded: boolean,
  teamOrder: string[],
): XOMoveResult {
  if (cellIndex < 0 || cellIndex > 8 || owners[cellIndex] !== null) {
    return {
      nextOwners: [...owners],
      cellOwner: null,
      cellPoints: 0,
      bonusTeam: null,
      bonusPoints: 0,
      winningLine: null,
      nextTurn: answeringTeam,
    };
  }

  const nextTurn = nextTeamId(teamOrder, answeringTeam);
  const cellOwner: TeamId | null = isCorrect
    ? answeringTeam
    : teamOrder.length === 2
      ? nextTurn
      : null;

  if (cellOwner === null) {
    return {
      nextOwners: [...owners],
      cellOwner: null,
      cellPoints: 0,
      bonusTeam: null,
      bonusPoints: 0,
      winningLine: null,
      nextTurn,
    };
  }

  const nextOwners = [...owners];
  nextOwners[cellIndex] = cellOwner;

  const cellPoints = isCorrect ? XO_CELL_POINTS : 0;
  const winningLine = !bonusAlreadyAwarded
    ? findXOWinningLine(nextOwners, cellOwner)
    : null;
  const bonusTeam = winningLine ? cellOwner : null;
  const bonusPoints = winningLine ? XO_LINE_BONUS : 0;

  return {
    nextOwners,
    cellOwner,
    cellPoints,
    bonusTeam,
    bonusPoints,
    winningLine,
    nextTurn,
  };
}

/* ==================== BINGO ==================== */

export function hasBingoLine(markedIndices: number[]): boolean {
  const marked = new Set(markedIndices);
  return GRID_3X3_LINES.some(([a, b, c]) => marked.has(a) && marked.has(b) && marked.has(c));
}
