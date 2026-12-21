import { describe, expect, it } from 'vitest';
import {
  applyXOMove,
  calculateBankCorrect,
  calculateBankLock,
  calculateBankWrong,
  calculateTop10Points,
  calculateWhoAmIPoints,
  canClaimTop10Rank,
  findXOWinningLine,
} from './scoring';
import { generateBingoCards, nextTeamId } from './teams';
import { buildPublicScreenPayload } from './sync';
import seedQuestions from '../data/questions.json';
import { useShowStore } from '../store/useShowStore';
import type {
  BankGameData,
  PasswordGameData,
  QuestionsDataset,
  TeamId,
  WhoAmIGameData,
} from '../types/game';

describe('bank scoring', () => {
  it('adds +2 to vault per correct answer and allows continuing until question 4', () => {
    const q1 = calculateBankCorrect(0, 0, 4);
    expect(q1.nextVault).toBe(2);
    expect(q1.awaitingDecision).toBe(true);
    expect(q1.canContinue).toBe(true);
    expect(q1.reachedMax).toBe(false);

    const q4 = calculateBankCorrect(6, 3, 4);
    expect(q4.nextVault).toBe(8);
    expect(q4.canContinue).toBe(false);
    expect(q4.reachedMax).toBe(true);
  });

  it('locks the accumulated vault into points and ends the round', () => {
    const locked = calculateBankLock(6);
    expect(locked.pointsAwarded).toBe(6);
    expect(locked.nextVault).toBe(0);
    expect(locked.roundOver).toBe(true);
  });

  it('loses the entire vault on a wrong answer and ends the round', () => {
    const wrong = calculateBankWrong();
    expect(wrong.pointsAwarded).toBe(0);
    expect(wrong.nextVault).toBe(0);
    expect(wrong.roundOver).toBe(true);
  });
});

describe('whoami scoring', () => {
  it('awards 5, 4, 3, 2, 1 points based on clue number', () => {
    expect(calculateWhoAmIPoints(1)).toBe(5);
    expect(calculateWhoAmIPoints(2)).toBe(4);
    expect(calculateWhoAmIPoints(3)).toBe(3);
    expect(calculateWhoAmIPoints(4)).toBe(2);
    expect(calculateWhoAmIPoints(5)).toBe(1);
  });

  it('clamps out-of-range clue numbers safely', () => {
    expect(calculateWhoAmIPoints(0)).toBe(5);
    expect(calculateWhoAmIPoints(9)).toBe(1);
  });
});

describe('top10 scoring', () => {
  it('awards 10 points for rank 1 down to 1 point for rank 10', () => {
    expect(calculateTop10Points(1)).toBe(10);
    expect(calculateTop10Points(5)).toBe(6);
    expect(calculateTop10Points(10)).toBe(1);
    expect(calculateTop10Points(0)).toBe(0);
    expect(calculateTop10Points(11)).toBe(0);
  });

  it('prevents claiming a rank more than once', () => {
    const claimed: Record<number, TeamId> = { 3: 'A' };
    expect(canClaimTop10Rank(claimed, 3)).toBe(false);
    expect(canClaimTop10Rank(claimed, 4)).toBe(true);
  });
});

describe('xo scoring', () => {
  it('marks the cell for answering team and awards +2 on correct answer', () => {
    const empty = Array(9).fill(null) as (TeamId | null)[];
    const move = applyXOMove(empty, 4, 'A', true, false, ['A', 'B']);
    expect(move.cellOwner).toBe('A');
    expect(move.nextOwners[4]).toBe('A');
    expect(move.cellPoints).toBe(2);
    expect(move.bonusPoints).toBe(0);
    expect(move.nextTurn).toBe('B');
  });

  it('gives the cell to the other team with 0 cell points on wrong answer when 2 teams', () => {
    const empty = Array(9).fill(null) as (TeamId | null)[];
    const move = applyXOMove(empty, 0, 'A', false, false, ['A', 'B']);
    expect(move.cellOwner).toBe('B');
    expect(move.nextOwners[0]).toBe('B');
    expect(move.cellPoints).toBe(0);
    expect(move.nextTurn).toBe('B');
  });

  it('leaves the cell empty on wrong answer when more than 2 teams and advances turn', () => {
    const empty = Array(9).fill(null) as (TeamId | null)[];
    const move = applyXOMove(empty, 2, 'A', false, false, ['A', 'B', 'C']);
    expect(move.cellOwner).toBeNull();
    expect(move.nextOwners[2]).toBeNull();
    expect(move.cellPoints).toBe(0);
    expect(move.bonusPoints).toBe(0);
    expect(move.nextTurn).toBe('B');
  });

  it('awards +10 bonus for three in a row and only once', () => {
    const board: (TeamId | null)[] = ['A', 'A', null, null, 'B', null, null, null, null];
    const winMove = applyXOMove(board, 2, 'A', true, false, ['A', 'B']);
    expect(winMove.cellPoints).toBe(2);
    expect(winMove.bonusTeam).toBe('A');
    expect(winMove.bonusPoints).toBe(10);
    expect(winMove.winningLine).toEqual([0, 1, 2]);
    expect(findXOWinningLine(winMove.nextOwners, 'A')).toEqual([0, 1, 2]);

    // Second line after bonus already awarded gives no extra bonus
    const board2: (TeamId | null)[] = ['A', 'A', 'A', 'A', null, null, null, null, null];
    const secondLine = applyXOMove(board2, 6, 'A', true, true, ['A', 'B']);
    expect(secondLine.cellPoints).toBe(2);
    expect(secondLine.bonusPoints).toBe(0);
  });
});

describe('multi-team helpers', () => {
  it('wraps nextTeamId around the team order', () => {
    expect(nextTeamId(['a', 'b', 'c'], 'a')).toBe('b');
    expect(nextTeamId(['a', 'b', 'c'], 'c')).toBe('a');
  });

  it('generates 9 unique bingo words per team from calls', () => {
    const calls14 = Array.from({ length: 14 }, (_, i) => `كلمة ${i + 1}`);
    const cards = generateBingoCards(['x', 'y', 'z'], calls14, (s) => [...s]);
    for (const id of ['x', 'y', 'z']) {
      expect(cards[id]).toHaveLength(9);
      expect(new Set(cards[id]).size).toBe(9);
      for (const word of cards[id]) {
        expect(calls14).toContain(word);
      }
    }
  });
});

describe('screen payload privacy', () => {
  it('never leaks answers to /screen even when revealed on /host', () => {
    const dataset = seedQuestions as QuestionsDataset;
    const baseState = useShowStore.getState().state;

    const bankData = dataset.games.find((g) => g.id === 'bank') as BankGameData;
    const whoData = dataset.games.find((g) => g.id === 'whoami') as WhoAmIGameData;
    const pwData = dataset.games.find((g) => g.id === 'password') as PasswordGameData;

    const bankRevealed = {
      ...baseState,
      currentSegment: 'bank' as const,
      bank: { ...baseState.bank, revealed: true },
    };
    const bankJson = JSON.stringify(buildPublicScreenPayload(bankRevealed, dataset));
    expect(bankJson).not.toContain(bankData.rounds[0].questions[0].a);

    const whoAmIRevealed = {
      ...baseState,
      currentSegment: 'whoami' as const,
      whoami: { ...baseState.whoami, answerRevealed: true },
    };
    const whoAmIJson = JSON.stringify(buildPublicScreenPayload(whoAmIRevealed, dataset));
    expect(whoAmIJson).not.toContain(whoData.items[0].answer);

    const passwordState = {
      ...baseState,
      currentSegment: 'password' as const,
    };
    const passwordPayload = buildPublicScreenPayload(passwordState, dataset);
    const passwordViewJson = JSON.stringify(passwordPayload.view);
    expect(passwordViewJson).not.toContain(pwData.items[0].word);
    expect(passwordViewJson).not.toContain(pwData.items[0].forbidden[0]);
  });
});
