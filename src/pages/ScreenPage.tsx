import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { STRINGS } from '../i18n/strings';
import {
  buildPublicScreenPayload,
  readStoredScreenPayload,
  requestScreenSync,
  subscribeScreenUpdates,
} from '../logic/sync';
import { useShowStore } from '../store/useShowStore';
import type { PublicScreenPayload } from '../types/game';
import { GAME_IMAGES } from '../assets/gameImages';
import { CountdownRing } from '../components/CountdownRing';
import { SnowOverlay } from '../components/SnowOverlay';
import { MarkerUnderline } from '../components/ChristmasDecor';

function getQuestionFontClass(text: string): string {
  const len = text.length;
  if (len <= 55) return 'text-5xl md:text-6xl xl:text-[76px] leading-[1.2]';
  if (len <= 95) return 'text-4xl md:text-5xl xl:text-[64px] leading-[1.26]';
  return 'text-3xl md:text-4xl xl:text-[52px] leading-[1.32]';
}

export const ScreenPage: React.FC = () => {
  const storeState = useShowStore((s) => s.state);
  const storeDataset = useShowStore((s) => s.dataset);

  const [payload, setPayload] = useState<PublicScreenPayload>(() => {
    return readStoredScreenPayload() ?? buildPublicScreenPayload(storeState, storeDataset);
  });

  useEffect(() => {
    const unsubscribe = subscribeScreenUpdates((next) => {
      setPayload(next);
    });
    requestScreenSync();
    return unsubscribe;
  }, []);

  const showTimer =
    payload.timer.running ||
    payload.view.kind === 'password' ||
    payload.view.kind === 'charades' ||
    payload.view.kind === 'speed' ||
    payload.view.kind === 'call';

  const currentArt = payload.currentSegment ? GAME_IMAGES[payload.currentSegment] : null;

  return (
    <div
      dir="rtl"
      className="min-h-screen w-screen overflow-hidden relative flex flex-col select-none bg-xmas-inverse text-white"
    >
      <SnowOverlay enabled={payload.christmasMode} />

      {/* Top Neo-Brutalist Score Bar */}
      <header className="relative z-10 w-full px-8 xl:px-12 py-5 bg-xmas-paper text-xmas-ink border-b-4 border-xmas-ink flex items-center justify-between gap-6">
        {/* Team A (Crimson Red) */}
        <div className="px-5 py-2.5 bg-xmas-red text-white border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] flex items-center gap-4 min-w-0">
          <span className="text-2xl xl:text-3xl font-extrabold truncate max-w-[260px]">
            {payload.teamAName}
          </span>
          <span
            dir="ltr"
            className="px-4 py-1 bg-white text-xmas-red border-2 border-xmas-ink text-4xl xl:text-5xl font-extrabold tabular-nums"
          >
            {payload.scores.A}
          </span>
        </div>

        {/* Current Segment Title + Mini Art */}
        <div className="flex items-center gap-3 shrink-0">
          {currentArt && (
            <img
              src={currentArt}
              alt=""
              className="w-20 h-12 object-cover border-2 border-xmas-ink shadow-[3px_3px_0_#0B1F14] hidden md:block"
            />
          )}
          <div className="text-center">
            <div className="text-2xl xl:text-3xl font-extrabold text-xmas-ink leading-none">
              {payload.currentSegmentName}
            </div>
            <MarkerUnderline color="#D62828" className="w-full h-2.5 mt-0.5" />
          </div>
        </div>

        {/* Team B (Christmas Green) */}
        <div className="px-5 py-2.5 bg-xmas-green text-white border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] flex items-center gap-4 min-w-0">
          <span
            dir="ltr"
            className="px-4 py-1 bg-white text-xmas-green border-2 border-xmas-ink text-4xl xl:text-5xl font-extrabold tabular-nums"
          >
            {payload.scores.B}
          </span>
          <span className="text-2xl xl:text-3xl font-extrabold truncate max-w-[260px]">
            {payload.teamBName}
          </span>
        </div>
      </header>

      {/* Main Projector Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-10 xl:px-16 py-8">
        {payload.view.kind === 'idle' && (
          <div className="bg-white text-xmas-ink border-4 border-xmas-ink shadow-[10px_10px_0_#D62828] px-14 py-14 text-center space-y-6 max-w-5xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-xmas-green text-white border-2 border-xmas-ink text-2xl font-extrabold">
              {payload.view.greeting}
            </div>
            <h1 className="text-6xl xl:text-[86px] font-extrabold leading-tight">
              {payload.appTitle}
            </h1>
          </div>
        )}

        {payload.view.kind === 'bank' && (
          <div className="w-full max-w-6xl flex flex-col items-center space-y-7">
            <div className="flex items-center gap-4">
              <span
                className={`px-6 py-2 border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] text-2xl font-extrabold text-white ${
                  payload.view.activeTeam === 'A' ? 'bg-xmas-red' : 'bg-xmas-green'
                }`}
              >
                {payload.view.activeTeam === 'A' ? payload.teamAName : payload.teamBName}
              </span>
              <span className="px-5 py-2 bg-white text-xmas-ink border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] font-extrabold text-2xl">
                سؤال <bdi>{payload.view.questionNumber}</bdi> / <bdi>{payload.view.totalInRound}</bdi>
              </span>
            </div>

            <div className="w-full bg-white text-xmas-ink border-4 border-xmas-ink shadow-[10px_10px_0_#D62828] px-12 py-10 text-center">
              <p className={`font-extrabold ${getQuestionFontClass(payload.view.questionText)}`}>
                {payload.view.questionText}
              </p>
            </div>

            <div
              className={`px-10 py-5 border-4 border-xmas-ink shadow-[6px_6px_0_#0B1F14] text-white flex items-center gap-6 ${
                payload.view.bankedFlash ? 'animate-vault-lock bg-xmas-green' : 'bg-xmas-red'
              }`}
            >
              <Lock className="w-12 h-12" />
              <div className="text-right">
                <div className="text-xl font-bold">الخزنة</div>
                <div dir="ltr" className="text-6xl font-extrabold tabular-nums">
                  {payload.view.vault}
                </div>
              </div>
              {payload.view.awaitingDecision && (
                <div className="mr-6 px-6 py-2 bg-white text-xmas-red border-2 border-xmas-ink text-3xl font-extrabold">
                  {STRINGS.btnBank} ولا {STRINGS.btnContinue}؟
                </div>
              )}
            </div>
          </div>
        )}

        {payload.view.kind === 'whoami' && (
          <div className="w-full max-w-6xl space-y-6">
            <div className="flex items-center justify-between">
              <span className="px-5 py-2 bg-white text-xmas-ink border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] font-extrabold text-2xl">
                شخصية <bdi>{payload.view.itemNumber}</bdi> / <bdi>{payload.view.totalItems}</bdi>
              </span>
              <span className="px-6 py-2 bg-xmas-red text-white border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] text-3xl font-extrabold">
                <bdi>{payload.view.currentPoints}</bdi> {STRINGS.lblScore}
              </span>
            </div>

            <ol className="space-y-4">
              {payload.view.clues.map((clue, idx) => (
                <li
                  key={idx}
                  className="bg-white text-xmas-ink border-4 border-xmas-ink shadow-[6px_6px_0_#15803D] px-8 py-5 flex items-center gap-6"
                >
                  <span className="w-14 h-14 bg-xmas-red text-white border-2 border-xmas-ink flex items-center justify-center text-3xl font-extrabold shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-3xl xl:text-5xl font-extrabold leading-snug">{clue}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {(payload.view.kind === 'password' || payload.view.kind === 'charades') && (
          <div className="bg-white text-xmas-ink border-4 border-xmas-ink shadow-[10px_10px_0_#D62828] max-w-4xl w-full overflow-hidden">
            {currentArt && (
              <div className="aspect-video max-h-[340px] w-full border-b-4 border-xmas-ink overflow-hidden">
                <img src={currentArt} alt="" className="w-full h-full object-cover" />
              </div>
            )}
            <div className="p-10 text-center space-y-5">
              <span
                className={`inline-block px-7 py-2 border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] text-3xl font-extrabold text-white ${
                  payload.view.activeTeam === 'A' ? 'bg-xmas-red' : 'bg-xmas-green'
                }`}
              >
                {payload.view.activeTeam === 'A' ? payload.teamAName : payload.teamBName}
              </span>
              <h2 className="text-6xl xl:text-[78px] font-extrabold">
                {payload.view.kind === 'password' ? STRINGS.gamePassword : STRINGS.gameCharades}
              </h2>
              <p className="text-3xl font-extrabold text-xmas-red">
                {payload.view.kind === 'password' ? 'كارت رقم' : 'مشهد رقم'}{' '}
                <bdi>{payload.view.cardNumber}</bdi>
              </p>
            </div>
          </div>
        )}

        {payload.view.kind === 'top10' && (
          <div className="w-full max-w-6xl space-y-5">
            <div className="flex items-center justify-between gap-6">
              <h2 className="px-7 py-3 bg-white text-xmas-ink border-4 border-xmas-ink shadow-[6px_6px_0_#D62828] text-3xl xl:text-4xl font-extrabold">
                {payload.view.listTitle}
              </h2>
              <span
                className={`px-6 py-2.5 border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] text-2xl font-extrabold text-white shrink-0 ${
                  payload.view.activeTeam === 'A' ? 'bg-xmas-red' : 'bg-xmas-green'
                }`}
              >
                {payload.view.activeTeam === 'A' ? payload.teamAName : payload.teamBName}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {payload.view.rows.map((row) => (
                <div
                  key={row.rank}
                  className={`px-5 py-3.5 border-3 border-xmas-ink shadow-[4px_4px_0_#0B1F14] flex items-center justify-between gap-4 ${
                    row.owner === 'A'
                      ? 'bg-xmas-red text-white'
                      : row.owner === 'B'
                        ? 'bg-xmas-green text-white'
                        : 'bg-white text-xmas-ink'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className={`w-11 h-11 border-2 border-xmas-ink flex items-center justify-center text-2xl font-extrabold shrink-0 ${
                        row.owner ? 'bg-white text-xmas-ink' : 'bg-xmas-red text-white'
                      }`}
                    >
                      {row.rank}
                    </span>
                    <span className="text-2xl xl:text-3xl font-extrabold truncate">
                      {row.label ?? '••••••••••'}
                    </span>
                  </div>
                  <span dir="ltr" className="text-xl font-extrabold shrink-0">
                    +{11 - row.rank}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {payload.view.kind === 'speed' && (
          <div className="w-full max-w-6xl text-center space-y-7">
            <div className="flex items-center justify-center gap-4">
              <span
                className={`px-6 py-2 border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] text-2xl font-extrabold text-white ${
                  payload.view.activeTeam === 'A' ? 'bg-xmas-red' : 'bg-xmas-green'
                }`}
              >
                {payload.view.activeTeam === 'A' ? payload.teamAName : payload.teamBName}
              </span>
              <span className="px-5 py-2 bg-white text-xmas-ink border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] text-2xl font-extrabold">
                سؤال <bdi>{payload.view.questionNumber}</bdi>
              </span>
            </div>

            <div className="bg-white text-xmas-ink border-4 border-xmas-ink shadow-[10px_10px_0_#D62828] px-12 py-12">
              <p className={`font-extrabold ${getQuestionFontClass(payload.view.questionText)}`}>
                {payload.view.questionText}
              </p>
            </div>
          </div>
        )}

        {payload.view.kind === 'bingo' && (
          <div className="w-full max-w-6xl space-y-6">
            <div className="text-center">
              <div className="inline-block px-12 py-4 bg-white text-xmas-ink border-4 border-xmas-ink shadow-[6px_6px_0_#D62828]">
                <div className="text-lg font-extrabold text-xmas-green">
                  {payload.view.lastCall ? 'الكلمة الحالية' : STRINGS.gameBingo}
                </div>
                {payload.view.lastCall && (
                  <div className="text-5xl xl:text-6xl font-extrabold text-xmas-red mt-1">
                    {payload.view.lastCall}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-7">
              {payload.view.cards.map((card) => (
                <div
                  key={card.team}
                  className={`p-5 border-4 border-xmas-ink shadow-[6px_6px_0_#0B1F14] space-y-4 ${
                    card.team === 'A' ? 'bg-xmas-red' : 'bg-xmas-green'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-2xl font-extrabold text-white">
                      {card.team === 'A' ? payload.teamAName : payload.teamBName}
                    </h3>
                    {payload.view.kind === 'bingo' && payload.view.winner === card.team && (
                      <span className="px-4 py-1 bg-white text-xmas-red border-2 border-xmas-ink font-extrabold">
                        بينجو!
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {card.words.map((word, idx) => {
                      const isMarked = card.marked.includes(idx);
                      return (
                        <div
                          key={idx}
                          className={`h-20 border-2 border-xmas-ink flex items-center justify-center text-center px-2 text-xl font-extrabold ${
                            isMarked ? 'bg-xmas-gold text-xmas-ink' : 'bg-white text-xmas-ink'
                          }`}
                        >
                          {word}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {payload.view.kind === 'xo' && (
          <div className="w-full max-w-6xl flex flex-col items-center space-y-7">
            <span
              className={`px-7 py-2.5 border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] text-2xl font-extrabold text-white ${
                payload.view.activeTeam === 'A' ? 'bg-xmas-red' : 'bg-xmas-green'
              }`}
            >
              الدور على: {payload.view.activeTeam === 'A' ? payload.teamAName : payload.teamBName}
            </span>

            {payload.view.selectedQuestion ? (
              <div className="w-full bg-white text-xmas-ink border-4 border-xmas-ink shadow-[10px_10px_0_#D62828] px-12 py-12 text-center space-y-5">
                <div className="inline-block px-5 py-1.5 bg-xmas-red text-white border-2 border-xmas-ink text-2xl font-extrabold">
                  خانة رقم <bdi>{(payload.view.selectedCell ?? 0) + 1}</bdi>
                </div>
                <p className={`font-extrabold ${getQuestionFontClass(payload.view.selectedQuestion)}`}>
                  {payload.view.selectedQuestion}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-5 w-full max-w-xl">
                {payload.view.owners.map((owner, idx) => {
                  const inWin =
                    payload.view.kind === 'xo' && payload.view.winningLine?.includes(idx);
                  return (
                    <div
                      key={idx}
                      className={`aspect-square border-4 border-xmas-ink shadow-[6px_6px_0_#0B1F14] flex items-center justify-center text-6xl xl:text-7xl font-extrabold ${
                        inWin
                          ? 'bg-xmas-gold text-xmas-ink'
                          : owner === 'A'
                            ? 'bg-xmas-red text-white'
                            : owner === 'B'
                              ? 'bg-xmas-green text-white'
                              : 'bg-white text-xmas-ink/35'
                      }`}
                    >
                      {owner === 'A' ? 'X' : owner === 'B' ? 'O' : idx + 1}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {payload.view.kind === 'call' && (
          <div className="w-full max-w-6xl text-center space-y-8">
            <div className="bg-white text-xmas-ink border-4 border-xmas-ink shadow-[10px_10px_0_#D62828] px-12 py-10">
              <p className={`font-extrabold ${getQuestionFontClass(payload.view.questionText)}`}>
                {payload.view.questionText}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-8 max-w-4xl mx-auto">
              <div
                className={`p-6 border-4 border-xmas-ink shadow-[6px_6px_0_#0B1F14] space-y-2 ${
                  payload.view.winner === 'A' ? 'bg-xmas-gold text-xmas-ink' : 'bg-xmas-red text-white'
                }`}
              >
                <div className="text-2xl font-extrabold">{payload.teamAName}</div>
                <div className="text-4xl font-extrabold">
                  {payload.view.guessA !== null
                    ? payload.view.guessA || '—'
                    : payload.view.guessALocked
                      ? 'تم تسجيل التخمين'
                      : 'بيفكروا...'}
                </div>
              </div>

              <div
                className={`p-6 border-4 border-xmas-ink shadow-[6px_6px_0_#0B1F14] space-y-2 ${
                  payload.view.winner === 'B' ? 'bg-xmas-gold text-xmas-ink' : 'bg-xmas-green text-white'
                }`}
              >
                <div className="text-2xl font-extrabold">{payload.teamBName}</div>
                <div className="text-4xl font-extrabold">
                  {payload.view.guessB !== null
                    ? payload.view.guessB || '—'
                    : payload.view.guessBLocked
                      ? 'تم تسجيل التخمين'
                      : 'بيفكروا...'}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Corner Timer */}
      {showTimer && (
        <div className="fixed bottom-8 left-8 z-20">
          <CountdownRing
            duration={payload.timer.duration}
            remaining={payload.timer.remaining}
            size={144}
            strokeWidth={10}
            large
          />
        </div>
      )}
    </div>
  );
};
