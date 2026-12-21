import { STRINGS } from '../i18n/strings';
import { calculateWhoAmIPoints } from './scoring';
import type {
  BankGameData,
  BingoGameData,
  CallGameData,
  GameId,
  PublicScreenPayload,
  QuestionsDataset,
  ShowRuntimeState,
  SpeedGameData,
  Top10GameData,
  WhoAmIGameData,
  XOGameData,
} from '../types/game';

export const SYNC_CHANNEL_NAME = 'ashbal-christmas-show-sync-v1';
export const SCREEN_STORAGE_KEY = 'ashbal_screen_payload_v1';

export type SyncMessage =
  | { type: 'SCREEN_UPDATE'; payload: PublicScreenPayload }
  | { type: 'REQUEST_SYNC' };

export function getSegmentName(id: GameId | null): string {
  switch (id) {
    case 'bank':
      return STRINGS.gameBank;
    case 'whoami':
      return STRINGS.gameWhoAmI;
    case 'password':
      return STRINGS.gamePassword;
    case 'charades':
      return STRINGS.gameCharades;
    case 'top10':
      return STRINGS.gameTop10;
    case 'speed':
      return STRINGS.gameSpeed;
    case 'bingo':
      return STRINGS.gameBingo;
    case 'xo':
      return STRINGS.gameXO;
    case 'call':
      return STRINGS.gameCall;
    default:
      return STRINGS.appTitle;
  }
}

/**
 * Builds the strictly sanitized projector screen payload.
 * Guarantees NO answer, NO forbidden word, NO secret password/charades prompt,
 * and NO host note ever crosses into /screen — even mid-reveal.
 */
export function buildPublicScreenPayload(
  state: ShowRuntimeState,
  dataset: QuestionsDataset,
): PublicScreenPayload {
  const base = {
    updatedAt: state.updatedAt,
    appTitle: STRINGS.appTitle,
    christmasMode: state.config.christmasMode,
    teamAName: state.config.teamAName,
    teamBName: state.config.teamBName,
    scores: { ...state.scores },
    targetPoints: state.config.targetPoints,
    currentSegment: state.currentSegment,
    currentSegmentName: getSegmentName(state.currentSegment),
    timer: { ...state.timer },
  };

  const seg = state.currentSegment;
  if (!seg) {
    return {
      ...base,
      view: { kind: 'idle', greeting: STRINGS.greeting },
    };
  }

  switch (seg) {
    case 'bank': {
      const data = dataset.games.find((g) => g.id === 'bank') as BankGameData | undefined;
      const round = data?.rounds[state.bank.roundIndex];
      const question = round?.questions[state.bank.questionIndex];
      return {
        ...base,
        view: {
          kind: 'bank',
          activeTeam: state.bank.activeTeam,
          roundIndex: state.bank.roundIndex,
          questionNumber: state.bank.questionIndex + 1,
          totalInRound: round?.questions.length ?? 4,
          questionText: question?.q ?? '',
          vault: state.bank.vault,
          awaitingDecision: state.bank.awaitingDecision,
          bankedFlash: state.bank.bankedFlash,
          roundOver: state.bank.roundOver,
        },
      };
    }

    case 'whoami': {
      const data = dataset.games.find((g) => g.id === 'whoami') as WhoAmIGameData | undefined;
      const item = data?.items[state.whoami.itemIndex];
      const visibleClues = item ? item.clues.slice(0, state.whoami.revealedClues) : [];
      return {
        ...base,
        view: {
          kind: 'whoami',
          itemNumber: state.whoami.itemIndex + 1,
          totalItems: data?.items.length ?? 0,
          clues: visibleClues,
          currentPoints: calculateWhoAmIPoints(state.whoami.revealedClues),
        },
      };
    }

    case 'password': {
      return {
        ...base,
        view: {
          kind: 'password',
          activeTeam: state.password.activeTeam,
          cardNumber: state.password.itemIndex + 1,
        },
      };
    }

    case 'charades': {
      return {
        ...base,
        view: {
          kind: 'charades',
          activeTeam: state.charades.activeTeam,
          cardNumber: state.charades.itemIndex + 1,
        },
      };
    }

    case 'top10': {
      const data = dataset.games.find((g) => g.id === 'top10') as Top10GameData | undefined;
      const list = data?.lists[state.top10.listIndex];
      const rows = Array.from({ length: 10 }, (_, idx) => {
        const rank = idx + 1;
        const owner = state.top10.claimedRanks[rank] ?? null;
        return {
          rank,
          // Only show the item text once that rank has been claimed!
          label: owner ? (list?.items[idx] ?? null) : null,
          owner,
        };
      });
      return {
        ...base,
        view: {
          kind: 'top10',
          listTitle: list?.title ?? '',
          listNumber: state.top10.listIndex + 1,
          totalLists: data?.lists.length ?? 0,
          activeTeam: state.top10.activeTeam,
          rows,
        },
      };
    }

    case 'speed': {
      const data = dataset.games.find((g) => g.id === 'speed') as SpeedGameData | undefined;
      const item = data?.items[state.speed.itemIndex];
      return {
        ...base,
        view: {
          kind: 'speed',
          activeTeam: state.speed.activeTeam,
          questionNumber: state.speed.itemIndex + 1,
          questionText: item?.q ?? '',
        },
      };
    }

    case 'bingo': {
      const data = dataset.games.find((g) => g.id === 'bingo') as BingoGameData | undefined;
      const cardA = data?.cards.find((c) => c.team === 'A');
      const cardB = data?.cards.find((c) => c.team === 'B');
      return {
        ...base,
        view: {
          kind: 'bingo',
          lastCall:
            state.bingo.drawnCalls.length > 0
              ? state.bingo.drawnCalls[state.bingo.drawnCalls.length - 1]
              : null,
          drawnCount: state.bingo.drawnCalls.length,
          cards: [
            { team: 'A', words: cardA?.words ?? [], marked: [...state.bingo.markedA] },
            { team: 'B', words: cardB?.words ?? [], marked: [...state.bingo.markedB] },
          ],
          winner: state.bingo.winner,
        },
      };
    }

    case 'xo': {
      const data = dataset.games.find((g) => g.id === 'xo') as XOGameData | undefined;
      const selected = state.xo.selectedCell;
      const selectedQuestion =
        selected !== null && data?.cells[selected] ? data.cells[selected].q : null;
      return {
        ...base,
        view: {
          kind: 'xo',
          activeTeam: state.xo.activeTeam,
          selectedCell: selected,
          selectedQuestion,
          owners: [...state.xo.owners],
          winningLine: state.xo.winningLine ? [...state.xo.winningLine] : null,
        },
      };
    }

    case 'call': {
      const data = dataset.games.find((g) => g.id === 'call') as CallGameData | undefined;
      const item = data?.items[state.call.itemIndex];
      return {
        ...base,
        view: {
          kind: 'call',
          questionText: item?.q ?? '',
          guessALocked: state.call.guessALocked,
          guessBLocked: state.call.guessBLocked,
          guessA: state.call.guessesShown ? state.call.guessA : null,
          guessB: state.call.guessesShown ? state.call.guessB : null,
          winner: state.call.winner,
        },
      };
    }
  }
}

let sharedChannel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!sharedChannel) {
    sharedChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
  }
  return sharedChannel;
}

export function publishScreenPayload(payload: PublicScreenPayload): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SCREEN_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in restricted modes
  }
  try {
    const ch = getChannel();
    const msg: SyncMessage = { type: 'SCREEN_UPDATE', payload };
    ch?.postMessage(msg);
  } catch {
    // Fallback is localStorage storage event
  }
}

export function readStoredScreenPayload(): PublicScreenPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SCREEN_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PublicScreenPayload;
  } catch {
    return null;
  }
}

export function requestScreenSync(): void {
  try {
    const ch = getChannel();
    const msg: SyncMessage = { type: 'REQUEST_SYNC' };
    ch?.postMessage(msg);
  } catch {
    // ignore
  }
}

export function subscribeHostSyncRequests(onRequest: () => void): () => void {
  const ch = getChannel();
  if (!ch) return () => {};
  const handler = (event: MessageEvent<SyncMessage>) => {
    if (event.data?.type === 'REQUEST_SYNC') {
      onRequest();
    }
  };
  ch.addEventListener('message', handler);
  return () => ch.removeEventListener('message', handler);
}

export function subscribeScreenUpdates(
  onPayload: (payload: PublicScreenPayload) => void,
): () => void {
  const ch = getChannel();
  const handleChannel = (event: MessageEvent<SyncMessage>) => {
    if (event.data?.type === 'SCREEN_UPDATE' && event.data.payload) {
      onPayload(event.data.payload);
    }
  };
  ch?.addEventListener('message', handleChannel);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SCREEN_STORAGE_KEY && event.newValue) {
      try {
        onPayload(JSON.parse(event.newValue) as PublicScreenPayload);
      } catch {
        // ignore invalid json
      }
    }
  };
  window.addEventListener('storage', handleStorage);

  return () => {
    ch?.removeEventListener('message', handleChannel);
    window.removeEventListener('storage', handleStorage);
  };
}
