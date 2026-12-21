import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import seedQuestions from '../data/questions.json';
import { STRINGS } from '../i18n/strings';
import {
  applyXOMove,
  BANK_MAX_QUESTIONS_PER_ROUND,
  BINGO_WIN_POINTS,
  calculateBankCorrect,
  calculateBankLock,
  calculateBankWrong,
  calculateTop10Points,
  calculateWhoAmIPoints,
  CALL_WIN_POINTS,
  canClaimTop10Rank,
  CHARADES_POINTS_PER_SCENE,
  PASSWORD_POINTS_PER_WORD,
  SPEED_POINTS_PER_CORRECT,
} from '../logic/scoring';
import {
  colorForIndex,
  generateBingoCards,
  nextTeamId,
} from '../logic/teams';
import { buildPublicScreenPayload, publishScreenPayload } from '../logic/sync';
import type {
  BankGameData,
  BingoGameData,
  CallGameData,
  CharadesGameData,
  GameId,
  PasswordGameData,
  QuestionsDataset,
  ScoreLogEntry,
  SegmentState,
  ShowConfig,
  ShowRuntimeState,
  SpeedGameData,
  Team,
  TeamId,
  Top10GameData,
  WhoAmIGameData,
} from '../types/game';

export const ALL_GAME_IDS: GameId[] = [
  'bank',
  'whoami',
  'password',
  'charades',
  'top10',
  'speed',
  'bingo',
  'xo',
  'call',
];

const MAX_HISTORY = 100;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeLogId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function defaultTeams(): Team[] {
  return [
    { id: 't1', name: STRINGS.teamA, color: colorForIndex(0) },
    { id: 't2', name: STRINGS.teamB, color: colorForIndex(1) },
  ];
}

function defaultSegmentStates(): Record<GameId, SegmentState> {
  return {
    bank: 'not_played',
    whoami: 'not_played',
    password: 'not_played',
    charades: 'not_played',
    top10: 'not_played',
    speed: 'not_played',
    bingo: 'not_played',
    xo: 'not_played',
    call: 'not_played',
  };
}

function makeTeamRecord<T>(teamIds: TeamId[], factory: () => T): Record<TeamId, T> {
  const rec: Record<TeamId, T> = {};
  for (const id of teamIds) {
    rec[id] = factory();
  }
  return rec;
}

function createInitialRuntimeState(
  dataset: QuestionsDataset,
  configOverride?: Partial<ShowConfig>,
): ShowRuntimeState {
  const bingoData = dataset.games.find((g) => g.id === 'bingo') as BingoGameData | undefined;
  const teams =
    configOverride?.teams && configOverride.teams.length > 0
      ? configOverride.teams.map((t) => ({ ...t }))
      : defaultTeams();
  const teamIds = teams.map((t) => t.id);
  const firstTeam = teamIds[0];

  const config: ShowConfig = {
    teams,
    enabledSegments: configOverride?.enabledSegments ?? [...ALL_GAME_IDS],
    targetPoints: configOverride?.targetPoints ?? dataset.meta.targetPoints ?? 100,
    defaultTimerSeconds: configOverride?.defaultTimerSeconds ?? 60,
    christmasMode: configOverride?.christmasMode ?? true,
  };

  const calls = bingoData?.calls ?? [];

  return {
    config,
    segmentOrder: [...config.enabledSegments],
    segmentStates: defaultSegmentStates(),
    currentSegment: config.enabledSegments[0] ?? null,
    scores: makeTeamRecord(teamIds, () => 0),
    scoreLog: [],
    timer: {
      duration: config.defaultTimerSeconds,
      remaining: config.defaultTimerSeconds,
      running: false,
      lastUpdatedAt: null,
    },
    bank: {
      roundIndex: 0,
      questionIndex: 0,
      activeTeam: firstTeam,
      vault: 0,
      awaitingDecision: false,
      bankedFlash: false,
      revealed: false,
      roundOver: false,
    },
    whoami: {
      itemIndex: 0,
      revealedClues: 1,
      answerRevealed: false,
    },
    password: {
      itemIndex: 0,
      activeTeam: firstTeam,
      cardVisibleToHost: true,
    },
    charades: {
      itemIndex: 0,
      activeTeam: firstTeam,
    },
    top10: {
      listIndex: 0,
      activeTeam: firstTeam,
      claimedRanks: {},
    },
    speed: {
      itemIndex: 0,
      activeTeam: firstTeam,
      revealed: false,
    },
    bingo: {
      deck: shuffleArray(calls),
      drawnCalls: [],
      cards: generateBingoCards(teamIds, calls, shuffleArray),
      marked: makeTeamRecord(teamIds, () => [] as number[]),
      winner: null,
    },
    xo: {
      activeTeam: firstTeam,
      selectedCell: null,
      owners: Array(9).fill(null) as (TeamId | null)[],
      revealed: false,
      winningLine: null,
      bonusAwarded: false,
    },
    call: {
      itemIndex: 0,
      guesses: makeTeamRecord(teamIds, () => ''),
      locked: makeTeamRecord(teamIds, () => false),
      guessesShown: false,
      answerRevealed: false,
      winner: null,
    },
    updatedAt: Date.now(),
  };
}

function reconcileTeams(
  prev: ShowRuntimeState,
  teams: Team[],
  dataset: QuestionsDataset,
): ShowRuntimeState {
  const teamIds = teams.map((t) => t.id);
  const validSet = new Set(teamIds);
  const fallbackTeam = teamIds[0];

  const fixTeam = (id: TeamId): TeamId => (validSet.has(id) ? id : fallbackTeam);

  const scores: Record<TeamId, number> = {};
  for (const id of teamIds) {
    scores[id] = prev.scores[id] ?? 0;
  }

  const bingoData = dataset.games.find((g) => g.id === 'bingo') as BingoGameData | undefined;
  const calls = bingoData?.calls ?? [];
  const newIds = teamIds.filter((id) => !prev.bingo.cards[id]);
  const generated = newIds.length > 0 ? generateBingoCards(newIds, calls, shuffleArray) : {};

  const bingoCards: Record<TeamId, string[]> = {};
  const bingoMarked: Record<TeamId, number[]> = {};
  for (const id of teamIds) {
    bingoCards[id] = prev.bingo.cards[id] ?? generated[id] ?? [];
    bingoMarked[id] = prev.bingo.marked[id] ?? [];
  }

  const callGuesses: Record<TeamId, string> = {};
  const callLocked: Record<TeamId, boolean> = {};
  for (const id of teamIds) {
    callGuesses[id] = prev.call.guesses[id] ?? '';
    callLocked[id] = prev.call.locked[id] ?? false;
  }

  const claimedRanks: Record<number, TeamId> = {};
  for (const [rankStr, ownerId] of Object.entries(prev.top10.claimedRanks)) {
    if (validSet.has(ownerId)) {
      claimedRanks[Number(rankStr)] = ownerId;
    }
  }

  const xoOwners = prev.xo.owners.map((owner) =>
    owner && validSet.has(owner) ? owner : null,
  );

  return {
    ...prev,
    scores,
    bank: {
      ...prev.bank,
      activeTeam: fixTeam(prev.bank.activeTeam),
    },
    password: {
      ...prev.password,
      activeTeam: fixTeam(prev.password.activeTeam),
    },
    charades: {
      ...prev.charades,
      activeTeam: fixTeam(prev.charades.activeTeam),
    },
    top10: {
      ...prev.top10,
      activeTeam: fixTeam(prev.top10.activeTeam),
      claimedRanks,
    },
    speed: {
      ...prev.speed,
      activeTeam: fixTeam(prev.speed.activeTeam),
    },
    bingo: {
      ...prev.bingo,
      cards: bingoCards,
      marked: bingoMarked,
      winner: prev.bingo.winner && validSet.has(prev.bingo.winner) ? prev.bingo.winner : null,
    },
    xo: {
      ...prev.xo,
      activeTeam: fixTeam(prev.xo.activeTeam),
      owners: xoOwners,
    },
    call: {
      ...prev.call,
      guesses: callGuesses,
      locked: callLocked,
      winner: prev.call.winner && validSet.has(prev.call.winner) ? prev.call.winner : null,
    },
  };
}

function getTimerDurationForSegment(
  seg: GameId,
  dataset: QuestionsDataset,
  defaultSeconds: number,
): number {
  const game = dataset.games.find((g) => g.id === seg);
  if (game && 'seconds' in game && typeof game.seconds === 'number') {
    return game.seconds;
  }
  return defaultSeconds;
}

export interface ShowStore {
  dataset: QuestionsDataset;
  state: ShowRuntimeState;
  history: ShowRuntimeState[];

  // Sync
  broadcastScreen: () => void;

  // Setup & Show Control
  updateConfig: (partial: Partial<ShowConfig>) => void;
  startShow: () => void;
  resetShow: () => void;
  selectSegment: (id: GameId | null) => void;
  nextSegment: () => void;
  toggleSegmentInOrder: (id: GameId) => void;
  markSegmentDone: (id: GameId) => void;
  adjustScoreManual: (team: TeamId, delta: number, label?: string) => void;
  undo: () => void;

  // Timer
  startTimer: () => void;
  pauseTimer: () => void;
  toggleTimer: () => void;
  resetTimer: (durationSeconds?: number) => void;
  tickTimer: () => void;

  // Game 1: Bank
  bankSetActiveTeam: (team: TeamId) => void;
  bankToggleReveal: () => void;
  bankAnswerCorrect: () => void;
  bankAnswerWrong: () => void;
  bankLockVault: () => void;
  bankContinue: () => void;
  bankNextRound: () => void;

  // Game 2: Who Am I
  whoAmINextClue: () => void;
  whoAmIToggleReveal: () => void;
  whoAmIAwardTeam: (team: TeamId) => void;
  whoAmINextItem: () => void;

  // Game 3: Password
  passwordSetTeam: (team: TeamId) => void;
  passwordCorrect: () => void;
  passwordPassOrForbidden: () => void;

  // Game 4: Charades
  charadesSetTeam: (team: TeamId) => void;
  charadesCorrect: () => void;
  charadesPass: () => void;

  // Game 5: Top 10
  top10SetTeam: (team: TeamId) => void;
  top10ClaimRank: (rank: number, team?: TeamId) => void;
  top10WrongTurn: () => void;
  top10SelectList: (listIndex: number) => void;

  // Game 6: Speed
  speedSetTeam: (team: TeamId) => void;
  speedToggleReveal: () => void;
  speedCorrect: () => void;
  speedPass: () => void;

  // Game 7: Bingo
  bingoDrawCall: () => void;
  bingoToggleCell: (team: TeamId, cellIndex: number) => void;
  bingoConfirmWinner: (team: TeamId) => void;
  bingoResetBoard: () => void;

  // Game 8: XO
  xoSelectCell: (cellIndex: number | null) => void;
  xoSetTeam: (team: TeamId) => void;
  xoToggleReveal: () => void;
  xoJudge: (isCorrect: boolean) => void;
  xoResetGrid: () => void;

  // Game 9: Call
  callSetGuess: (team: TeamId, value: string) => void;
  callLockGuess: (team: TeamId) => void;
  callToggleShowGuesses: () => void;
  callToggleReveal: () => void;
  callAwardWinner: (team: TeamId) => void;
  callNextItem: () => void;

  // Dataset Editor
  setDataset: (next: QuestionsDataset) => void;
  resetDatasetToSeed: () => void;
}

const initialDataset = seedQuestions as QuestionsDataset;

export const useShowStore = create<ShowStore>()(
  persist(
    (set, get) => {
      const commit = (
        updater: (prev: ShowRuntimeState, dataset: QuestionsDataset) => ShowRuntimeState,
        recordHistory = true,
      ) => {
        const { state, dataset, history } = get();
        const nextState = updater(state, dataset);
        const stamped: ShowRuntimeState = {
          ...nextState,
          updatedAt: Date.now(),
        };
        const nextHistory = recordHistory
          ? [...history.slice(-(MAX_HISTORY - 1)), state]
          : history;
        set({ state: stamped, history: nextHistory });
        publishScreenPayload(buildPublicScreenPayload(stamped, dataset));
      };

      const appendScore = (
        prev: ShowRuntimeState,
        segment: GameId,
        team: TeamId,
        delta: number,
        item: string,
      ): { scores: Record<TeamId, number>; scoreLog: ScoreLogEntry[] } => {
        const entry: ScoreLogEntry = {
          id: makeLogId(),
          timestamp: Date.now(),
          segment,
          item,
          team,
          delta,
        };
        return {
          scores: {
            ...prev.scores,
            [team]: (prev.scores[team] ?? 0) + delta,
          },
          scoreLog: [...prev.scoreLog, entry],
        };
      };

      return {
        dataset: initialDataset,
        state: createInitialRuntimeState(initialDataset),
        history: [],

        broadcastScreen: () => {
          const { state, dataset } = get();
          publishScreenPayload(buildPublicScreenPayload(state, dataset));
        },

        updateConfig: (partial) => {
          commit((prev, dataset) => {
            const nextConfig: ShowConfig = { ...prev.config, ...partial };
            const nextOrder =
              partial.enabledSegments !== undefined
                ? [...partial.enabledSegments]
                : prev.segmentOrder;
            let next: ShowRuntimeState = {
              ...prev,
              config: nextConfig,
              segmentOrder: nextOrder,
            };
            if (partial.teams !== undefined && partial.teams.length > 0) {
              next = reconcileTeams(next, partial.teams, dataset);
            }
            return next;
          }, false);
        },

        startShow: () => {
          const { state, dataset } = get();
          const fresh = createInitialRuntimeState(dataset, state.config);
          const first = fresh.segmentOrder[0] ?? null;
          if (first) {
            fresh.currentSegment = first;
            fresh.segmentStates[first] = 'running';
            const dur = getTimerDurationForSegment(
              first,
              dataset,
              fresh.config.defaultTimerSeconds,
            );
            fresh.timer = {
              duration: dur,
              remaining: dur,
              running: false,
              lastUpdatedAt: null,
            };
          }
          set({ state: fresh, history: [] });
          publishScreenPayload(buildPublicScreenPayload(fresh, dataset));
        },

        resetShow: () => {
          const { state, dataset } = get();
          const fresh = createInitialRuntimeState(dataset, state.config);
          set({ state: fresh, history: [] });
          publishScreenPayload(buildPublicScreenPayload(fresh, dataset));
        },

        selectSegment: (id) => {
          commit((prev, dataset) => {
            const nextStates = { ...prev.segmentStates };
            if (id && nextStates[id] === 'not_played') {
              nextStates[id] = 'running';
            }
            const duration = id
              ? getTimerDurationForSegment(id, dataset, prev.config.defaultTimerSeconds)
              : prev.config.defaultTimerSeconds;
            return {
              ...prev,
              currentSegment: id,
              segmentStates: nextStates,
              timer: {
                duration,
                remaining: duration,
                running: false,
                lastUpdatedAt: null,
              },
            };
          });
        },

        nextSegment: () => {
          commit((prev, dataset) => {
            const nextStates = { ...prev.segmentStates };
            if (prev.currentSegment) {
              nextStates[prev.currentSegment] = 'done';
            }
            const nextId =
              prev.segmentOrder.find((id) => nextStates[id] === 'not_played') ??
              prev.segmentOrder.find((id) => nextStates[id] === 'running') ??
              null;
            if (nextId) {
              nextStates[nextId] = 'running';
            }
            const duration = nextId
              ? getTimerDurationForSegment(nextId, dataset, prev.config.defaultTimerSeconds)
              : prev.config.defaultTimerSeconds;
            return {
              ...prev,
              currentSegment: nextId,
              segmentStates: nextStates,
              timer: {
                duration,
                remaining: duration,
                running: false,
                lastUpdatedAt: null,
              },
            };
          });
        },

        toggleSegmentInOrder: (id) => {
          commit((prev) => {
            const exists = prev.segmentOrder.includes(id);
            const nextOrder = exists
              ? prev.segmentOrder.filter((x) => x !== id)
              : [...prev.segmentOrder, id];
            return {
              ...prev,
              segmentOrder: nextOrder,
              config: {
                ...prev.config,
                enabledSegments: nextOrder,
              },
            };
          });
        },

        markSegmentDone: (id) => {
          commit((prev) => ({
            ...prev,
            segmentStates: {
              ...prev.segmentStates,
              [id]: prev.segmentStates[id] === 'done' ? 'not_played' : 'done',
            },
          }));
        },

        adjustScoreManual: (team, delta, label = 'تعديل يدوي') => {
          commit((prev) => {
            const seg = prev.currentSegment ?? 'bank';
            const { scores, scoreLog } = appendScore(prev, seg, team, delta, label);
            return { ...prev, scores, scoreLog };
          });
        },

        undo: () => {
          const { history, dataset } = get();
          if (history.length === 0) return;
          const previous = history[history.length - 1];
          const rest = history.slice(0, -1);
          const restored: ShowRuntimeState = {
            ...previous,
            updatedAt: Date.now(),
          };
          set({ state: restored, history: rest });
          publishScreenPayload(buildPublicScreenPayload(restored, dataset));
        },

        /* ==================== TIMER ==================== */

        startTimer: () => {
          commit(
            (prev) => ({
              ...prev,
              timer: {
                ...prev.timer,
                running: prev.timer.remaining > 0,
                lastUpdatedAt: Date.now(),
              },
            }),
            false,
          );
        },

        pauseTimer: () => {
          commit(
            (prev) => ({
              ...prev,
              timer: {
                ...prev.timer,
                running: false,
                lastUpdatedAt: null,
              },
            }),
            false,
          );
        },

        toggleTimer: () => {
          const { timer } = get().state;
          if (timer.running) {
            get().pauseTimer();
          } else {
            get().startTimer();
          }
        },

        resetTimer: (durationSeconds) => {
          commit(
            (prev) => {
              const dur = durationSeconds ?? prev.timer.duration;
              return {
                ...prev,
                timer: {
                  duration: dur,
                  remaining: dur,
                  running: false,
                  lastUpdatedAt: null,
                },
              };
            },
            false,
          );
        },

        tickTimer: () => {
          const { state, dataset } = get();
          if (!state.timer.running) return;
          const nextRemaining = Math.max(0, state.timer.remaining - 1);
          const nextState: ShowRuntimeState = {
            ...state,
            timer: {
              ...state.timer,
              remaining: nextRemaining,
              running: nextRemaining > 0,
              lastUpdatedAt: nextRemaining > 0 ? Date.now() : null,
            },
            updatedAt: Date.now(),
          };
          set({ state: nextState });
          publishScreenPayload(buildPublicScreenPayload(nextState, dataset));
        },

        /* ==================== BANK ==================== */

        bankSetActiveTeam: (team) => {
          commit((prev) => ({
            ...prev,
            bank: { ...prev.bank, activeTeam: team, bankedFlash: false },
          }));
        },

        bankToggleReveal: () => {
          commit((prev) => ({
            ...prev,
            bank: { ...prev.bank, revealed: !prev.bank.revealed },
          }));
        },

        bankAnswerCorrect: () => {
          commit((prev, dataset) => {
            if (prev.bank.roundOver || prev.bank.awaitingDecision) return prev;
            const bankData = dataset.games.find((g) => g.id === 'bank') as BankGameData | undefined;
            const round = bankData?.rounds[prev.bank.roundIndex];
            const maxQ = Math.min(
              BANK_MAX_QUESTIONS_PER_ROUND,
              round?.questions.length ?? BANK_MAX_QUESTIONS_PER_ROUND,
            );
            const res = calculateBankCorrect(prev.bank.vault, prev.bank.questionIndex, maxQ);
            return {
              ...prev,
              bank: {
                ...prev.bank,
                vault: res.nextVault,
                awaitingDecision: res.awaitingDecision,
                bankedFlash: false,
                revealed: true,
              },
            };
          });
        },

        bankLockVault: () => {
          commit((prev) => {
            if (prev.bank.vault <= 0) return prev;
            const res = calculateBankLock(prev.bank.vault);
            const { scores, scoreLog } = appendScore(
              prev,
              'bank',
              prev.bank.activeTeam,
              res.pointsAwarded,
              `جولة ${prev.bank.roundIndex + 1} (${STRINGS.btnBank})`,
            );
            return {
              ...prev,
              scores,
              scoreLog,
              bank: {
                ...prev.bank,
                vault: res.nextVault,
                awaitingDecision: false,
                bankedFlash: true,
                roundOver: res.roundOver,
              },
            };
          });
        },

        bankContinue: () => {
          commit((prev, dataset) => {
            const bankData = dataset.games.find((g) => g.id === 'bank') as BankGameData | undefined;
            const round = bankData?.rounds[prev.bank.roundIndex];
            const maxQ = Math.min(
              BANK_MAX_QUESTIONS_PER_ROUND,
              round?.questions.length ?? BANK_MAX_QUESTIONS_PER_ROUND,
            );
            const nextIdx = prev.bank.questionIndex + 1;
            if (nextIdx >= maxQ) {
              return prev;
            }
            return {
              ...prev,
              bank: {
                ...prev.bank,
                questionIndex: nextIdx,
                awaitingDecision: false,
                bankedFlash: false,
                revealed: false,
              },
            };
          });
        },

        bankAnswerWrong: () => {
          commit((prev) => {
            if (prev.bank.roundOver) return prev;
            const res = calculateBankWrong();
            return {
              ...prev,
              bank: {
                ...prev.bank,
                vault: res.nextVault,
                awaitingDecision: false,
                bankedFlash: false,
                revealed: true,
                roundOver: res.roundOver,
              },
            };
          });
        },

        bankNextRound: () => {
          commit((prev, dataset) => {
            const bankData = dataset.games.find((g) => g.id === 'bank') as BankGameData | undefined;
            const totalRounds = bankData?.rounds.length ?? 1;
            const nextRound = (prev.bank.roundIndex + 1) % totalRounds;
            const order = prev.config.teams.map((t) => t.id);
            return {
              ...prev,
              bank: {
                roundIndex: nextRound,
                questionIndex: 0,
                activeTeam: nextTeamId(order, prev.bank.activeTeam),
                vault: 0,
                awaitingDecision: false,
                bankedFlash: false,
                revealed: false,
                roundOver: false,
              },
            };
          });
        },

        /* ==================== WHO AM I ==================== */

        whoAmINextClue: () => {
          commit((prev) => ({
            ...prev,
            whoami: {
              ...prev.whoami,
              revealedClues: Math.min(5, prev.whoami.revealedClues + 1),
            },
          }));
        },

        whoAmIToggleReveal: () => {
          commit((prev) => ({
            ...prev,
            whoami: {
              ...prev.whoami,
              answerRevealed: !prev.whoami.answerRevealed,
            },
          }));
        },

        whoAmIAwardTeam: (team) => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'whoami') as WhoAmIGameData | undefined;
            const item = data?.items[prev.whoami.itemIndex];
            const pts = calculateWhoAmIPoints(prev.whoami.revealedClues);
            const { scores, scoreLog } = appendScore(
              prev,
              'whoami',
              team,
              pts,
              item?.answer ?? `شخصية ${prev.whoami.itemIndex + 1}`,
            );
            const nextIdx =
              data && data.items.length > 0
                ? (prev.whoami.itemIndex + 1) % data.items.length
                : 0;
            return {
              ...prev,
              scores,
              scoreLog,
              whoami: {
                itemIndex: nextIdx,
                revealedClues: 1,
                answerRevealed: false,
              },
            };
          });
        },

        whoAmINextItem: () => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'whoami') as WhoAmIGameData | undefined;
            const len = data?.items.length ?? 1;
            return {
              ...prev,
              whoami: {
                itemIndex: (prev.whoami.itemIndex + 1) % len,
                revealedClues: 1,
                answerRevealed: false,
              },
            };
          });
        },

        /* ==================== PASSWORD ==================== */

        passwordSetTeam: (team) => {
          commit((prev) => ({
            ...prev,
            password: { ...prev.password, activeTeam: team },
          }));
        },

        passwordCorrect: () => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'password') as PasswordGameData | undefined;
            const len = data?.items.length ?? 1;
            const current = data?.items[prev.password.itemIndex];
            const { scores, scoreLog } = appendScore(
              prev,
              'password',
              prev.password.activeTeam,
              PASSWORD_POINTS_PER_WORD,
              current?.word ?? `كلمة ${prev.password.itemIndex + 1}`,
            );
            return {
              ...prev,
              scores,
              scoreLog,
              password: {
                ...prev.password,
                itemIndex: (prev.password.itemIndex + 1) % len,
              },
            };
          });
        },

        passwordPassOrForbidden: () => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'password') as PasswordGameData | undefined;
            const len = data?.items.length ?? 1;
            return {
              ...prev,
              password: {
                ...prev.password,
                itemIndex: (prev.password.itemIndex + 1) % len,
              },
            };
          });
        },

        /* ==================== CHARADES ==================== */

        charadesSetTeam: (team) => {
          commit((prev) => ({
            ...prev,
            charades: { ...prev.charades, activeTeam: team },
          }));
        },

        charadesCorrect: () => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'charades') as CharadesGameData | undefined;
            const len = data?.items.length ?? 1;
            const current = data?.items[prev.charades.itemIndex];
            const { scores, scoreLog } = appendScore(
              prev,
              'charades',
              prev.charades.activeTeam,
              CHARADES_POINTS_PER_SCENE,
              current?.prompt ?? `مشهد ${prev.charades.itemIndex + 1}`,
            );
            return {
              ...prev,
              scores,
              scoreLog,
              charades: {
                ...prev.charades,
                itemIndex: (prev.charades.itemIndex + 1) % len,
              },
            };
          });
        },

        charadesPass: () => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'charades') as CharadesGameData | undefined;
            const len = data?.items.length ?? 1;
            return {
              ...prev,
              charades: {
                ...prev.charades,
                itemIndex: (prev.charades.itemIndex + 1) % len,
              },
            };
          });
        },

        /* ==================== TOP 10 ==================== */

        top10SetTeam: (team) => {
          commit((prev) => ({
            ...prev,
            top10: { ...prev.top10, activeTeam: team },
          }));
        },

        top10ClaimRank: (rank, teamOverride) => {
          commit((prev, dataset) => {
            if (!canClaimTop10Rank(prev.top10.claimedRanks, rank)) return prev;
            const team = teamOverride ?? prev.top10.activeTeam;
            const pts = calculateTop10Points(rank);
            const data = dataset.games.find((g) => g.id === 'top10') as Top10GameData | undefined;
            const list = data?.lists[prev.top10.listIndex];
            const label = list?.items[rank - 1] ?? `المركز ${rank}`;
            const order = prev.config.teams.map((t) => t.id);
            const { scores, scoreLog } = appendScore(
              prev,
              'top10',
              team,
              pts,
              `#${rank} — ${label}`,
            );
            return {
              ...prev,
              scores,
              scoreLog,
              top10: {
                ...prev.top10,
                claimedRanks: {
                  ...prev.top10.claimedRanks,
                  [rank]: team,
                },
                activeTeam: nextTeamId(order, team),
              },
            };
          });
        },

        top10WrongTurn: () => {
          commit((prev) => {
            const order = prev.config.teams.map((t) => t.id);
            return {
              ...prev,
              top10: {
                ...prev.top10,
                activeTeam: nextTeamId(order, prev.top10.activeTeam),
              },
            };
          });
        },

        top10SelectList: (listIndex) => {
          commit((prev) => ({
            ...prev,
            top10: {
              listIndex,
              activeTeam: prev.top10.activeTeam,
              claimedRanks: {},
            },
          }));
        },

        /* ==================== SPEED ==================== */

        speedSetTeam: (team) => {
          commit((prev) => ({
            ...prev,
            speed: { ...prev.speed, activeTeam: team },
          }));
        },

        speedToggleReveal: () => {
          commit((prev) => ({
            ...prev,
            speed: { ...prev.speed, revealed: !prev.speed.revealed },
          }));
        },

        speedCorrect: () => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'speed') as SpeedGameData | undefined;
            const len = data?.items.length ?? 1;
            const current = data?.items[prev.speed.itemIndex];
            const { scores, scoreLog } = appendScore(
              prev,
              'speed',
              prev.speed.activeTeam,
              SPEED_POINTS_PER_CORRECT,
              current?.q ?? `سؤال ${prev.speed.itemIndex + 1}`,
            );
            return {
              ...prev,
              scores,
              scoreLog,
              speed: {
                ...prev.speed,
                itemIndex: (prev.speed.itemIndex + 1) % len,
                revealed: false,
              },
            };
          });
        },

        speedPass: () => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'speed') as SpeedGameData | undefined;
            const len = data?.items.length ?? 1;
            return {
              ...prev,
              speed: {
                ...prev.speed,
                itemIndex: (prev.speed.itemIndex + 1) % len,
                revealed: false,
              },
            };
          });
        },

        /* ==================== BINGO ==================== */

        bingoDrawCall: () => {
          commit((prev) => {
            const remaining = prev.bingo.deck.filter(
              (c) => !prev.bingo.drawnCalls.includes(c),
            );
            if (remaining.length === 0) return prev;
            const nextCall = remaining[0];
            return {
              ...prev,
              bingo: {
                ...prev.bingo,
                drawnCalls: [...prev.bingo.drawnCalls, nextCall],
              },
            };
          });
        },

        bingoToggleCell: (team, cellIndex) => {
          commit((prev) => {
            const list = prev.bingo.marked[team] ?? [];
            const nextList = list.includes(cellIndex)
              ? list.filter((i) => i !== cellIndex)
              : [...list, cellIndex];
            return {
              ...prev,
              bingo: {
                ...prev.bingo,
                marked: {
                  ...prev.bingo.marked,
                  [team]: nextList,
                },
              },
            };
          });
        },

        bingoConfirmWinner: (team) => {
          commit((prev) => {
            if (prev.bingo.winner) return prev;
            const { scores, scoreLog } = appendScore(
              prev,
              'bingo',
              team,
              BINGO_WIN_POINTS,
              'بينجو!',
            );
            return {
              ...prev,
              scores,
              scoreLog,
              bingo: {
                ...prev.bingo,
                winner: team,
              },
            };
          });
        },

        bingoResetBoard: () => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'bingo') as BingoGameData | undefined;
            const calls = data?.calls ?? [];
            const teamIds = prev.config.teams.map((t) => t.id);
            return {
              ...prev,
              bingo: {
                deck: shuffleArray(calls),
                drawnCalls: [],
                cards: generateBingoCards(teamIds, calls, shuffleArray),
                marked: makeTeamRecord(teamIds, () => [] as number[]),
                winner: null,
              },
            };
          });
        },

        /* ==================== XO ==================== */

        xoSelectCell: (cellIndex) => {
          commit((prev) => ({
            ...prev,
            xo: {
              ...prev.xo,
              selectedCell: cellIndex,
              revealed: false,
            },
          }));
        },

        xoSetTeam: (team) => {
          commit((prev) => ({
            ...prev,
            xo: { ...prev.xo, activeTeam: team },
          }));
        },

        xoToggleReveal: () => {
          commit((prev) => ({
            ...prev,
            xo: { ...prev.xo, revealed: !prev.xo.revealed },
          }));
        },

        xoJudge: (isCorrect) => {
          commit((prev) => {
            const idx = prev.xo.selectedCell;
            if (idx === null || prev.xo.owners[idx] !== null) return prev;
            const teamOrder = prev.config.teams.map((t) => t.id);
            const move = applyXOMove(
              prev.xo.owners,
              idx,
              prev.xo.activeTeam,
              isCorrect,
              prev.xo.bonusAwarded,
              teamOrder,
            );

            let scores = { ...prev.scores };
            let scoreLog = [...prev.scoreLog];

            if (move.cellOwner !== null && move.cellPoints > 0) {
              const res = appendScore(
                { ...prev, scores, scoreLog },
                'xo',
                move.cellOwner,
                move.cellPoints,
                `خانة ${idx + 1}`,
              );
              scores = res.scores;
              scoreLog = res.scoreLog;
            }

            if (move.bonusTeam && move.bonusPoints > 0) {
              const res = appendScore(
                { ...prev, scores, scoreLog },
                'xo',
                move.bonusTeam,
                move.bonusPoints,
                'تلاتة في صف (إكس أو)',
              );
              scores = res.scores;
              scoreLog = res.scoreLog;
            }

            return {
              ...prev,
              scores,
              scoreLog,
              xo: {
                activeTeam: move.nextTurn,
                selectedCell: null,
                owners: move.nextOwners,
                revealed: false,
                winningLine: move.winningLine ?? prev.xo.winningLine,
                bonusAwarded: prev.xo.bonusAwarded || move.bonusPoints > 0,
              },
            };
          });
        },

        xoResetGrid: () => {
          commit((prev) => ({
            ...prev,
            xo: {
              activeTeam: prev.config.teams[0].id,
              selectedCell: null,
              owners: Array(9).fill(null) as (TeamId | null)[],
              revealed: false,
              winningLine: null,
              bonusAwarded: false,
            },
          }));
        },

        /* ==================== CALL ==================== */

        callSetGuess: (team, value) => {
          commit(
            (prev) => ({
              ...prev,
              call: {
                ...prev.call,
                guesses: {
                  ...prev.call.guesses,
                  [team]: value,
                },
              },
            }),
            false,
          );
        },

        callLockGuess: (team) => {
          commit((prev) => ({
            ...prev,
            call: {
              ...prev.call,
              locked: {
                ...prev.call.locked,
                [team]: true,
              },
            },
          }));
        },

        callToggleShowGuesses: () => {
          commit((prev) => ({
            ...prev,
            call: {
              ...prev.call,
              guessesShown: !prev.call.guessesShown,
            },
          }));
        },

        callToggleReveal: () => {
          commit((prev) => ({
            ...prev,
            call: {
              ...prev.call,
              answerRevealed: !prev.call.answerRevealed,
            },
          }));
        },

        callAwardWinner: (team) => {
          commit((prev, dataset) => {
            if (prev.call.winner) return prev;
            const data = dataset.games.find((g) => g.id === 'call') as CallGameData | undefined;
            const current = data?.items[prev.call.itemIndex];
            const { scores, scoreLog } = appendScore(
              prev,
              'call',
              team,
              CALL_WIN_POINTS,
              current?.q ?? STRINGS.gameCall,
            );
            return {
              ...prev,
              scores,
              scoreLog,
              call: {
                ...prev.call,
                winner: team,
                guessesShown: true,
              },
            };
          });
        },

        callNextItem: () => {
          commit((prev, dataset) => {
            const data = dataset.games.find((g) => g.id === 'call') as CallGameData | undefined;
            const len = data?.items.length ?? 1;
            const teamIds = prev.config.teams.map((t) => t.id);
            return {
              ...prev,
              call: {
                itemIndex: (prev.call.itemIndex + 1) % len,
                guesses: makeTeamRecord(teamIds, () => ''),
                locked: makeTeamRecord(teamIds, () => false),
                guessesShown: false,
                answerRevealed: false,
                winner: null,
              },
            };
          });
        },

        /* ==================== DATASET ==================== */

        setDataset: (next) => {
          const { state } = get();
          set({ dataset: next });
          publishScreenPayload(buildPublicScreenPayload(state, next));
        },

        resetDatasetToSeed: () => {
          const { state } = get();
          set({ dataset: initialDataset });
          publishScreenPayload(buildPublicScreenPayload(state, initialDataset));
        },
      };
    },
    {
      name: 'khoros-abanoub-show-store-v4',
      partialize: (store) => ({
        dataset: store.dataset,
        state: store.state,
        history: store.history,
      }),
    },
  ),
);
