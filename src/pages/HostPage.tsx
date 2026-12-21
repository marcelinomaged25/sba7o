import React, { useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Flag,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  SkipForward,
  Undo2,
} from 'lucide-react';
import { STRINGS } from '../i18n/strings';
import { getSegmentName, subscribeHostSyncRequests } from '../logic/sync';
import { ALL_GAME_IDS, useShowStore } from '../store/useShowStore';
import type { GameId, SegmentState } from '../types/game';
import { GAME_IMAGES, GAME_META } from '../assets/gameImages';
import { CountdownRing } from '../components/CountdownRing';
import { HostGamePanel } from '../components/host/HostGamePanel';
import { BrandMonogram } from '../components/ChristmasDecor';

function segmentStateLabel(s: SegmentState): string {
  switch (s) {
    case 'running':
      return STRINGS.stateRunning;
    case 'done':
      return STRINGS.stateDone;
    default:
      return STRINGS.stateNotPlayed;
  }
}

export const HostPage: React.FC = () => {
  const navigate = useNavigate();
  const store = useShowStore();
  const { state, history } = store;
  const screenWinRef = useRef<Window | null>(null);

  useEffect(() => {
    store.broadcastScreen();
    return subscribeHostSyncRequests(() => {
      useShowStore.getState().broadcastScreen();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!state.timer.running) return;
    const id = window.setInterval(() => {
      useShowStore.getState().tickTimer();
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.timer.running]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        useShowStore.getState().undo();
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        useShowStore.getState().selectSegment(null);
        return;
      }

      if (isTyping) return;

      const s = useShowStore.getState();
      const seg = s.state.currentSegment;
      const lower = e.key.toLowerCase();

      if (lower === 'u') {
        e.preventDefault();
        s.undo();
        return;
      }

      if (lower === 't') {
        e.preventDefault();
        s.toggleTimer();
        return;
      }

      if (lower === 'r') {
        e.preventDefault();
        if (seg === 'bank') s.bankToggleReveal();
        else if (seg === 'whoami') s.whoAmIToggleReveal();
        else if (seg === 'speed') s.speedToggleReveal();
        else if (seg === 'xo') s.xoToggleReveal();
        else if (seg === 'call') s.callToggleReveal();
        return;
      }

      if (e.key === '1') {
        e.preventDefault();
        if (seg === 'bank') {
          s.bankSetActiveTeam('A');
          s.bankAnswerCorrect();
        } else if (seg === 'whoami') {
          s.whoAmIAwardTeam('A');
        } else if (seg === 'password') {
          s.passwordSetTeam('A');
          s.passwordCorrect();
        } else if (seg === 'charades') {
          s.charadesSetTeam('A');
          s.charadesCorrect();
        } else if (seg === 'speed') {
          s.speedSetTeam('A');
          s.speedCorrect();
        } else if (seg === 'bingo') {
          s.bingoConfirmWinner('A');
        } else if (seg === 'xo' && s.state.xo.selectedCell !== null) {
          s.xoSetTeam('A');
          s.xoJudge(true);
        } else if (seg === 'call') {
          s.callAwardWinner('A');
        }
        return;
      }

      if (e.key === '2') {
        e.preventDefault();
        if (seg === 'bank') {
          s.bankSetActiveTeam('B');
          s.bankAnswerCorrect();
        } else if (seg === 'whoami') {
          s.whoAmIAwardTeam('B');
        } else if (seg === 'password') {
          s.passwordSetTeam('B');
          s.passwordCorrect();
        } else if (seg === 'charades') {
          s.charadesSetTeam('B');
          s.charadesCorrect();
        } else if (seg === 'speed') {
          s.speedSetTeam('B');
          s.speedCorrect();
        } else if (seg === 'bingo') {
          s.bingoConfirmWinner('B');
        } else if (seg === 'xo' && s.state.xo.selectedCell !== null) {
          s.xoSetTeam('B');
          s.xoJudge(true);
        } else if (seg === 'call') {
          s.callAwardWinner('B');
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (seg === 'bank') {
          if (s.state.bank.roundOver) s.bankNextRound();
          else if (s.state.bank.awaitingDecision) s.bankContinue();
        } else if (seg === 'whoami') {
          if (s.state.whoami.revealedClues < 5) s.whoAmINextClue();
          else s.whoAmINextItem();
        } else if (seg === 'password') {
          s.passwordPassOrForbidden();
        } else if (seg === 'charades') {
          s.charadesPass();
        } else if (seg === 'speed') {
          s.speedPass();
        } else if (seg === 'bingo') {
          s.bingoDrawCall();
        } else if (seg === 'call') {
          s.callNextItem();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const segmentPoints = useMemo(() => {
    const totals: Record<GameId, { A: number; B: number }> = {
      bank: { A: 0, B: 0 },
      whoami: { A: 0, B: 0 },
      password: { A: 0, B: 0 },
      charades: { A: 0, B: 0 },
      top10: { A: 0, B: 0 },
      speed: { A: 0, B: 0 },
      bingo: { A: 0, B: 0 },
      xo: { A: 0, B: 0 },
      call: { A: 0, B: 0 },
    };
    for (const entry of state.scoreLog) {
      totals[entry.segment][entry.team] += entry.delta;
    }
    return totals;
  }, [state.scoreLog]);

  const currentSegPoints = state.currentSegment
    ? segmentPoints[state.currentSegment].A + segmentPoints[state.currentSegment].B
    : 0;

  const openScreenWindow = () => {
    const win = window.open(
      '/screen',
      'khoros-projector-screen',
      'width=1280,height=720,menubar=no,toolbar=no',
    );
    screenWinRef.current = win;
    store.broadcastScreen();
  };

  return (
    <div className="min-h-screen bg-xmas-muted text-xmas-ink flex flex-col">
      {/* Top Bar */}
      <header className="bg-xmas-paper border-b-2 border-xmas-ink px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandMonogram />
          <Link to="/" className="text-lg font-extrabold text-xmas-ink hover:text-xmas-red">
            {STRINGS.appTitle}
          </Link>
          <span className="h-5 w-0.5 bg-xmas-ink/25" />
          <div className="flex items-center gap-2 text-sm">
            <span className="font-extrabold">{getSegmentName(state.currentSegment)}</span>
            {state.currentSegment && (
              <span className="px-2.5 py-0.5 bg-xmas-red text-white border-2 border-xmas-ink text-xs font-extrabold">
                <bdi>{currentSegPoints}</bdi> {STRINGS.lblScore}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={store.broadcastScreen}
            title="إعادة مزامنة شاشة القاعة"
            className="brutal-btn-white inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold"
          >
            <RefreshCw className="w-3.5 h-3.5 text-xmas-green" />
            مزامنة
          </button>

          <button
            type="button"
            onClick={openScreenWindow}
            className="brutal-btn-green inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold"
          >
            <Monitor className="w-4 h-4" />
            {STRINGS.btnScreen}
          </button>

          <Link
            to="/editor"
            className="brutal-btn-white inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold"
          >
            <Settings className="w-3.5 h-3.5 text-xmas-red" />
            {STRINGS.lblQuestions}
          </Link>

          <button
            type="button"
            onClick={() => navigate('/end')}
            className="brutal-btn-red inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold"
          >
            <Flag className="w-3.5 h-3.5" />
            {STRINGS.lblFinal}
          </button>
        </div>
      </header>

      {/* Main 3-Column Console */}
      <div className="flex-1 grid lg:grid-cols-12 gap-5 p-5 max-w-[1600px] w-full mx-auto">
        {/* Right Column: Scoreboard, Timer, Undo, Next Segment */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="brutal-card p-4 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-xmas-ink/15 pb-2">
              <h2 className="text-sm font-extrabold">{STRINGS.lblScore}</h2>
              <span className="text-xs font-bold text-xmas-ink/65">
                الهدف: <bdi>{state.config.targetPoints}</bdi>
              </span>
            </div>

            {(['A', 'B'] as const).map((team) => {
              const name = team === 'A' ? state.config.teamAName : state.config.teamBName;
              const score = state.scores[team];
              const isA = team === 'A';
              return (
                <div
                  key={team}
                  className={`p-3 border-2 border-xmas-ink flex items-center justify-between gap-2 text-white ${
                    isA ? 'bg-xmas-red' : 'bg-xmas-green'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm truncate">{name}</div>
                    <div className="flex items-center gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => store.adjustScoreManual(team, 1)}
                        className="px-2.5 py-0.5 bg-white text-xmas-ink border-2 border-xmas-ink text-xs font-extrabold hover:bg-xmas-paper"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => store.adjustScoreManual(team, -1)}
                        className="px-2.5 py-0.5 bg-white text-xmas-red border-2 border-xmas-ink text-xs font-extrabold hover:bg-xmas-paper"
                      >
                        -1
                      </button>
                    </div>
                  </div>
                  <span
                    dir="ltr"
                    className="px-3 py-1 bg-white text-xmas-ink border-2 border-xmas-ink text-3xl font-extrabold tabular-nums shrink-0"
                  >
                    {score}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Timer */}
          <div className="brutal-card p-4 flex flex-col items-center gap-3">
            <div className="w-full flex items-center justify-between border-b-2 border-xmas-ink/15 pb-2">
              <h2 className="text-sm font-extrabold">{STRINGS.lblTimer}</h2>
              <kbd className="px-1.5 py-0.5 bg-xmas-muted border border-xmas-ink text-[11px] font-extrabold">
                T
              </kbd>
            </div>
            <CountdownRing
              duration={state.timer.duration}
              remaining={state.timer.remaining}
              size={118}
              strokeWidth={8}
            />
            <div className="grid grid-cols-3 gap-2 w-full">
              <button
                type="button"
                onClick={store.startTimer}
                disabled={state.timer.running || state.timer.remaining === 0}
                className="brutal-btn-green py-2 disabled:opacity-40 text-xs font-extrabold flex items-center justify-center gap-1"
              >
                <Play className="w-3.5 h-3.5" />
                ابدأ
              </button>
              <button
                type="button"
                onClick={store.pauseTimer}
                disabled={!state.timer.running}
                className="brutal-btn-red py-2 disabled:opacity-40 text-xs font-extrabold flex items-center justify-center gap-1"
              >
                <Pause className="w-3.5 h-3.5" />
                إيقاف
              </button>
              <button
                type="button"
                onClick={() => store.resetTimer()}
                className="brutal-btn-white py-2 text-xs font-extrabold flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                تصفير
              </button>
            </div>
          </div>

          {/* Undo + Next Segment */}
          <div className="brutal-card p-4 space-y-3">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={store.undo}
              className="brutal-btn-white w-full py-3 disabled:opacity-40 font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <Undo2 className="w-4 h-4 text-xmas-red" />
              {STRINGS.lblUndo} (<bdi>{history.length}</bdi>)
            </button>

            <button
              type="button"
              onClick={store.nextSegment}
              className="brutal-btn-red w-full py-3 font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <SkipForward className="w-4 h-4" />
              {STRINGS.btnNext}
            </button>
          </div>
        </aside>

        {/* Center Column: Current Segment Card */}
        <main className="lg:col-span-6 space-y-4">
          <HostGamePanel />

          <div className="bg-white border-2 border-xmas-ink shadow-[3px_3px_0_#0B1F14] px-4 py-2.5 text-xs font-bold flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span><kbd className="px-1.5 py-0.5 bg-xmas-red text-white border border-xmas-ink">Space</kbd> التالي</span>
            <span><kbd className="px-1.5 py-0.5 bg-xmas-red text-white border border-xmas-ink">1</kbd> {state.config.teamAName}</span>
            <span><kbd className="px-1.5 py-0.5 bg-xmas-green text-white border border-xmas-ink">2</kbd> {state.config.teamBName}</span>
            <span><kbd className="px-1.5 py-0.5 bg-xmas-ink text-white">R</kbd> {STRINGS.btnReveal}</span>
            <span><kbd className="px-1.5 py-0.5 bg-xmas-ink text-white">T</kbd> {STRINGS.lblTimer}</span>
            <span><kbd className="px-1.5 py-0.5 bg-xmas-ink text-white">U</kbd> {STRINGS.lblUndo}</span>
            <span><kbd className="px-1.5 py-0.5 bg-xmas-ink text-white">Esc</kbd> الفقرات</span>
          </div>
        </main>

        {/* Left Column: Segments in Play Order (with mini 16:9 game thumbnails!) */}
        <aside className="lg:col-span-3 space-y-3">
          <div className="brutal-card p-4 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-xmas-ink/15 pb-2">
              <h2 className="text-sm font-extrabold">الفقرات</h2>
              <span className="text-xs font-bold text-xmas-green">
                <bdi>{state.segmentOrder.length}</bdi> فقرة
              </span>
            </div>

            <div className="space-y-2.5">
              {state.segmentOrder.map((id) => {
                const segState = state.segmentStates[id];
                const isCurrent = state.currentSegment === id;
                const pts = segmentPoints[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => store.selectSegment(id)}
                    className={`w-full text-right border-2 border-xmas-ink p-2.5 flex items-center gap-3 transition ${
                      isCurrent
                        ? 'bg-xmas-red text-white shadow-[3px_3px_0_#0B1F14]'
                        : 'bg-white text-xmas-ink hover:bg-xmas-paper'
                    }`}
                  >
                    <img
                      src={GAME_IMAGES[id]}
                      alt=""
                      className="w-16 h-10 object-cover border-2 border-xmas-ink shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-extrabold text-xs truncate">
                          {GAME_META[id].number}. {getSegmentName(id)}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 border border-xmas-ink font-extrabold shrink-0 ${
                            isCurrent
                              ? 'bg-white text-xmas-red'
                              : segState === 'done'
                                ? 'bg-xmas-green text-white'
                                : segState === 'running'
                                  ? 'bg-xmas-red text-white'
                                  : 'bg-xmas-muted text-xmas-ink'
                          }`}
                        >
                          {segmentStateLabel(segState)}
                        </span>
                      </div>
                      <div
                        className={`mt-1 flex items-center justify-between text-[11px] font-bold ${
                          isCurrent ? 'text-white/90' : 'text-xmas-ink/65'
                        }`}
                      >
                        <span>
                          <bdi>{pts.A}</bdi> — <bdi>{pts.B}</bdi>
                        </span>
                        <span>
                          المجموع: <bdi>{pts.A + pts.B}</bdi>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {ALL_GAME_IDS.some((id) => !state.segmentOrder.includes(id)) && (
              <div className="pt-3 border-t-2 border-xmas-ink/15 space-y-2">
                <div className="text-xs font-bold text-xmas-ink/70">إضافة فقرة:</div>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_GAME_IDS.filter((id) => !state.segmentOrder.includes(id)).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => store.toggleSegmentInOrder(id)}
                      className="brutal-btn-white px-2.5 py-1 text-xs font-extrabold"
                    >
                      + {getSegmentName(id)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
