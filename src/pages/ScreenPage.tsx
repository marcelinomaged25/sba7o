import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { STRINGS } from '../i18n/strings';
import {
  buildPublicScreenPayload,
  readStoredScreenPayload,
  requestScreenSync,
  subscribeScreenUpdates,
} from '../logic/sync';
import { findTeam, xoMark } from '../logic/teams';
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
    const stored = readStoredScreenPayload();
    if (stored && Array.isArray(stored.teams) && stored.teams.length > 0) {
      return stored;
    }
    return buildPublicScreenPayload(storeState, storeDataset);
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
  const teams = payload.teams;
  const manyTeams = teams.length > 4;

  const activeBadge = (teamId: string) => {
    const team = findTeam(teams, teamId);
    return (
      <span
        style={{ backgroundColor: team?.color ?? '#D62828' }}
        className="px-6 py-2 border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] text-2xl font-extrabold text-white"
      >
        {team?.name ?? ''}
      </span>
    );
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen w-screen overflow-hidden relative flex flex-col select-none bg-xmas-inverse text-white"
    >
      <SnowOverlay enabled={payload.christmasMode} />

      {/* Top Neo-Brutalist Score Bar */}
      <header className="relative z-10 w-full px-6 xl:px-10 py-4 bg-xmas-paper text-xmas-ink border-b-4 border-xmas-ink space-y-3">
        {/* Segment Title Row */}
        <div className="flex items-center justify-center gap-3">
          {currentArt && (
            <img
              src={currentArt}
              alt=""
              className="w-16 h-10 object-cover border-2 border-xmas-ink shadow-[3px_3px_0_#0B1F14] hidden sm:block"
            />
          )}
          <div className="text-center">
            <div className="text-2xl xl:text-3xl font-extrabold text-xmas-ink leading-none">
              {payload.currentSegmentName}
            </div>
            <MarkerUnderline color="#D62828" className="w-full h-2.5 mt-0.5" />
          </div>
        </div>

        {/* Dynamic Team Score Placards */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {teams.map((team) => (
            <div
              key={team.id}
              style={{ backgroundColor: team.color }}
              className="px-4 py-2 text-white border-2 border-xmas-ink shadow-[4px_4px_0_#0B1F14] flex items-center gap-3 min-w-0"
            >
              <span
                className={`font-extrabold truncate max-w-[200px] ${
                  manyTeams ? 'text-xl' : 'text-2xl xl:text-3xl'
                }`}
              >
                {team.name}
              </span>
              <span
                dir="ltr"
                style={{ color: team.color }}
                className={`px-3 py-0.5 bg-white border-2 border-xmas-ink font-extrabold tabular-nums ${
                  manyTeams ? 'text-3xl' : 'text-4xl xl:text-5xl'
                }`}
              >
                {payload.scores[team.id] ?? 0}
              </span>
            </div>
          ))}
        </div>
      </header>

      {/* Main Projector Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-10 xl:px-16 py-6">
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
              {activeBadge(payload.view.activeTeam)}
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
              <div className="aspect-video max-h-[320px] w-full border-b-4 border-xmas-ink overflow-hidden">
                <img src={currentArt} alt="" className="w-full h-full object-cover" />
              </div>
            )}
            <div className="p-10 text-center space-y-5">
              <div className="flex justify-center">{activeBadge(payload.view.activeTeam)}</div>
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
              <div className="shrink-0">{activeBadge(payload.view.activeTeam)}</div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {payload.view.rows.map((row) => {
                const ownerTeam = findTeam(teams, row.owner);
                return (
                  <div
                    key={row.rank}
                    style={ownerTeam ? { backgroundColor: ownerTeam.color } : undefined}
                    className={`px-5 py-3.5 border-3 border-xmas-ink shadow-[4px_4px_0_#0B1F14] flex items-center justify-between gap-4 ${
                      ownerTeam ? 'text-white' : 'bg-white text-xmas-ink'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span
                        className={`w-11 h-11 border-2 border-xmas-ink flex items-center justify-center text-2xl font-extrabold shrink-0 ${
                          ownerTeam ? 'bg-white text-xmas-ink' : 'bg-xmas-red text-white'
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
                );
              })}
            </div>
          </div>
        )}

        {payload.view.kind === 'speed' && (
          <div className="w-full max-w-6xl text-center space-y-7">
            <div className="flex items-center justify-center gap-4">
              {activeBadge(payload.view.activeTeam)}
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
          <div className="w-full max-w-6xl space-y-5">
            <div className="text-center">
              <div className="inline-block px-12 py-3.5 bg-white text-xmas-ink border-4 border-xmas-ink shadow-[6px_6px_0_#D62828]">
                <div className="text-lg font-extrabold text-xmas-green">
                  {payload.view.lastCall ? 'الكلمة الحالية' : STRINGS.gameBingo}
                </div>
                {payload.view.lastCall && (
                  <div className="text-4xl xl:text-5xl font-extrabold text-xmas-red mt-1">
                    {payload.view.lastCall}
                  </div>
                )}
              </div>
            </div>

            <div
              className={`grid gap-5 ${
                teams.length > 4 ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              {payload.view.cards.map((card) => {
                const team = findTeam(teams, card.team);
                const compactCells = teams.length > 2;
                return (
                  <div
                    key={card.team}
                    style={{ backgroundColor: team?.color ?? '#15803D' }}
                    className="p-4 border-4 border-xmas-ink shadow-[6px_6px_0_#0B1F14] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl xl:text-2xl font-extrabold text-white truncate">
                        {team?.name ?? ''}
                      </h3>
                      {payload.view.kind === 'bingo' && payload.view.winner === card.team && (
                        <span className="px-3 py-0.5 bg-white text-xmas-red border-2 border-xmas-ink font-extrabold text-sm shrink-0">
                          بينجو!
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {card.words.map((word, idx) => {
                        const isMarked = card.marked.includes(idx);
                        return (
                          <div
                            key={idx}
                            className={`${
                              compactCells ? 'h-14 text-base' : 'h-20 text-xl'
                            } border-2 border-xmas-ink flex items-center justify-center text-center px-1.5 font-extrabold ${
                              isMarked ? 'bg-xmas-gold text-xmas-ink' : 'bg-white text-xmas-ink'
                            }`}
                          >
                            {word}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {payload.view.kind === 'xo' && (
          <div className="w-full max-w-6xl flex flex-col items-center space-y-7">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-extrabold text-white/90">الدور على:</span>
              {activeBadge(payload.view.activeTeam)}
            </div>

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
                {payload.view.owners.map((ownerId, idx) => {
                  const inWin =
                    payload.view.kind === 'xo' && payload.view.winningLine?.includes(idx);
                  const ownerTeam = findTeam(teams, ownerId);
                  return (
                    <div
                      key={idx}
                      style={
                        !inWin && ownerTeam ? { backgroundColor: ownerTeam.color } : undefined
                      }
                      className={`aspect-square border-4 border-xmas-ink shadow-[6px_6px_0_#0B1F14] flex items-center justify-center text-6xl xl:text-7xl font-extrabold ${
                        inWin
                          ? 'bg-xmas-gold text-xmas-ink'
                          : ownerTeam
                            ? 'text-white'
                            : 'bg-white text-xmas-ink/35'
                      }`}
                    >
                      {ownerTeam ? xoMark(teams, ownerTeam.id) : idx + 1}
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
            <div
              className={`grid gap-6 max-w-5xl mx-auto ${
                teams.length > 4 ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              {payload.view.guesses.map((g) => {
                const team = findTeam(teams, g.team);
                const isWinner = payload.view.kind === 'call' && payload.view.winner === g.team;
                return (
                  <div
                    key={g.team}
                    style={!isWinner ? { backgroundColor: team?.color ?? '#D62828' } : undefined}
                    className={`p-5 border-4 border-xmas-ink shadow-[6px_6px_0_#0B1F14] space-y-2 ${
                      isWinner ? 'bg-xmas-gold text-xmas-ink' : 'text-white'
                    }`}
                  >
                    <div className="text-2xl font-extrabold truncate">{team?.name ?? ''}</div>
                    <div className="text-3xl xl:text-4xl font-extrabold">
                      {g.value !== null
                        ? g.value || '—'
                        : g.locked
                          ? 'تم تسجيل التخمين'
                          : 'بيفكروا...'}
                    </div>
                  </div>
                );
              })}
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
