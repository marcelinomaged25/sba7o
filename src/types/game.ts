import type { StringKey } from '../i18n/strings';

export type TeamId = 'A' | 'B';

export type GameId =
  | 'bank'
  | 'whoami'
  | 'password'
  | 'charades'
  | 'top10'
  | 'speed'
  | 'bingo'
  | 'xo'
  | 'call';

export type SegmentState = 'not_played' | 'running' | 'done';

export interface QAItem {
  q: string;
  a: string;
}

export interface BankRound {
  questions: QAItem[];
}

export interface BankGameData {
  id: 'bank';
  nameKey: StringKey;
  rounds: BankRound[];
}

export interface WhoAmIItem {
  answer: string;
  clues: string[];
}

export interface WhoAmIGameData {
  id: 'whoami';
  nameKey: StringKey;
  items: WhoAmIItem[];
}

export interface PasswordItem {
  word: string;
  forbidden: string[];
}

export interface PasswordGameData {
  id: 'password';
  nameKey: StringKey;
  items: PasswordItem[];
  seconds: number;
}

export interface CharadesItem {
  prompt: string;
}

export interface CharadesGameData {
  id: 'charades';
  nameKey: StringKey;
  items: CharadesItem[];
  seconds: number;
}

export interface Top10List {
  title: string;
  items: string[];
}

export interface Top10GameData {
  id: 'top10';
  nameKey: StringKey;
  lists: Top10List[];
}

export interface SpeedGameData {
  id: 'speed';
  nameKey: StringKey;
  items: QAItem[];
  seconds: number;
}

export interface BingoCard {
  team: TeamId;
  words: string[];
}

export interface BingoGameData {
  id: 'bingo';
  nameKey: StringKey;
  cards: BingoCard[];
  calls: string[];
}

export interface XOGameData {
  id: 'xo';
  nameKey: StringKey;
  cells: QAItem[];
}

export interface CallGameData {
  id: 'call';
  nameKey: StringKey;
  items: QAItem[];
  seconds: number;
}

export type GameData =
  | BankGameData
  | WhoAmIGameData
  | PasswordGameData
  | CharadesGameData
  | Top10GameData
  | SpeedGameData
  | BingoGameData
  | XOGameData
  | CallGameData;

export interface QuestionsDataset {
  meta: {
    titleKey: StringKey;
    teamAKey: StringKey;
    teamBKey: StringKey;
    targetPoints: number;
  };
  games: GameData[];
}

export interface ScoreLogEntry {
  id: string;
  timestamp: number;
  segment: GameId;
  item: string;
  team: TeamId;
  delta: number;
}

export interface TimerState {
  duration: number;
  remaining: number;
  running: boolean;
  lastUpdatedAt: number | null;
}

export interface BankRuntimeState {
  roundIndex: number;
  questionIndex: number;
  activeTeam: TeamId;
  vault: number;
  awaitingDecision: boolean;
  bankedFlash: boolean;
  revealed: boolean;
  roundOver: boolean;
}

export interface WhoAmIRuntimeState {
  itemIndex: number;
  revealedClues: number; // 1..5
  answerRevealed: boolean;
}

export interface PasswordRuntimeState {
  itemIndex: number;
  activeTeam: TeamId;
  cardVisibleToHost: boolean;
}

export interface CharadesRuntimeState {
  itemIndex: number;
  activeTeam: TeamId;
}

export interface Top10RuntimeState {
  listIndex: number;
  activeTeam: TeamId;
  claimedRanks: Record<number, TeamId>; // 1..10 -> TeamId
}

export interface SpeedRuntimeState {
  itemIndex: number;
  activeTeam: TeamId;
  revealed: boolean;
}

export interface BingoRuntimeState {
  deck: string[];
  drawnCalls: string[];
  markedA: number[];
  markedB: number[];
  winner: TeamId | null;
}

export interface XORuntimeState {
  activeTeam: TeamId;
  selectedCell: number | null;
  owners: (TeamId | null)[]; // length 9
  revealed: boolean;
  winningLine: number[] | null;
  bonusAwarded: boolean;
}

export interface CallRuntimeState {
  itemIndex: number;
  guessA: string;
  guessB: string;
  guessALocked: boolean;
  guessBLocked: boolean;
  guessesShown: boolean;
  answerRevealed: boolean;
  winner: TeamId | null;
}

export interface ShowConfig {
  teamAName: string;
  teamBName: string;
  enabledSegments: GameId[];
  targetPoints: number;
  defaultTimerSeconds: number;
  christmasMode: boolean;
}

export interface ShowRuntimeState {
  config: ShowConfig;
  segmentOrder: GameId[];
  segmentStates: Record<GameId, SegmentState>;
  currentSegment: GameId | null;
  scores: Record<TeamId, number>;
  scoreLog: ScoreLogEntry[];
  timer: TimerState;
  bank: BankRuntimeState;
  whoami: WhoAmIRuntimeState;
  password: PasswordRuntimeState;
  charades: CharadesRuntimeState;
  top10: Top10RuntimeState;
  speed: SpeedRuntimeState;
  bingo: BingoRuntimeState;
  xo: XORuntimeState;
  call: CallRuntimeState;
  updatedAt: number;
}

/**
 * Sanitized payload sent to /screen — NEVER contains answers, forbidden words,
 * secret password/charades words, or host notes.
 */
export interface PublicScreenPayload {
  updatedAt: number;
  appTitle: string;
  christmasMode: boolean;
  teamAName: string;
  teamBName: string;
  scores: Record<TeamId, number>;
  targetPoints: number;
  currentSegment: GameId | null;
  currentSegmentName: string;
  timer: TimerState;
  view:
    | { kind: 'idle'; greeting: string }
    | {
        kind: 'bank';
        activeTeam: TeamId;
        roundIndex: number;
        questionNumber: number;
        totalInRound: number;
        questionText: string;
        vault: number;
        awaitingDecision: boolean;
        bankedFlash: boolean;
        roundOver: boolean;
      }
    | {
        kind: 'whoami';
        itemNumber: number;
        totalItems: number;
        clues: string[];
        currentPoints: number;
      }
    | {
        kind: 'password';
        activeTeam: TeamId;
        cardNumber: number;
      }
    | {
        kind: 'charades';
        activeTeam: TeamId;
        cardNumber: number;
      }
    | {
        kind: 'top10';
        listTitle: string;
        listNumber: number;
        totalLists: number;
        activeTeam: TeamId;
        rows: { rank: number; label: string | null; owner: TeamId | null }[];
      }
    | {
        kind: 'speed';
        activeTeam: TeamId;
        questionNumber: number;
        questionText: string;
      }
    | {
        kind: 'bingo';
        lastCall: string | null;
        drawnCount: number;
        cards: { team: TeamId; words: string[]; marked: number[] }[];
        winner: TeamId | null;
      }
    | {
        kind: 'xo';
        activeTeam: TeamId;
        selectedCell: number | null;
        selectedQuestion: string | null;
        owners: (TeamId | null)[];
        winningLine: number[] | null;
      }
    | {
        kind: 'call';
        questionText: string;
        guessALocked: boolean;
        guessBLocked: boolean;
        guessA: string | null;
        guessB: string | null;
        winner: TeamId | null;
      };
}
