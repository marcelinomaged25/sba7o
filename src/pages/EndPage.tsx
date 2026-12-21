import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, RotateCcw, Trophy } from 'lucide-react';
import { STRINGS } from '../i18n/strings';
import { getSegmentName } from '../logic/sync';
import { ALL_GAME_IDS, useShowStore } from '../store/useShowStore';
import type { GameId } from '../types/game';
import { GAME_IMAGES } from '../assets/gameImages';
import { BrandMonogram, MarkerUnderline } from '../components/ChristmasDecor';

export const EndPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, resetShow } = useShowStore();

  const winnerName =
    state.scores.A > state.scores.B
      ? state.config.teamAName
      : state.scores.B > state.scores.A
        ? state.config.teamBName
        : 'تعادل!';

  const breakdown = useMemo(() => {
    return ALL_GAME_IDS.map((id: GameId) => {
      const a = state.scoreLog
        .filter((e) => e.segment === id && e.team === 'A')
        .reduce((sum, e) => sum + e.delta, 0);
      const b = state.scoreLog
        .filter((e) => e.segment === id && e.team === 'B')
        .reduce((sum, e) => sum + e.delta, 0);
      return { id, name: getSegmentName(id), a, b };
    });
  }, [state.scoreLog]);

  const handleExportLog = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      appTitle: STRINGS.appTitle,
      teamA: { name: state.config.teamAName, score: state.scores.A },
      teamB: { name: state.config.teamBName, score: state.scores.B },
      winner: winnerName,
      log: state.scoreLog,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `khoros-results-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleNewGame = () => {
    resetShow();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-xmas-paper text-xmas-ink flex flex-col">
      <header className="bg-xmas-paper border-b-2 border-xmas-ink px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandMonogram />
          <span className="text-lg font-extrabold">{STRINGS.appTitle}</span>
        </div>
        <Link to="/host" className="brutal-btn-white px-4 py-2 text-xs font-extrabold">
          لوحة المقدم
        </Link>
      </header>

      <section className="bg-xmas-inverse text-white border-b-2 border-xmas-ink py-12 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-xmas-red text-white border-2 border-white text-sm font-extrabold">
            <Trophy className="w-4 h-4" />
            {STRINGS.lblWinner}
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold">
            <span className="inline-block">
              {winnerName}
              <MarkerUnderline color="#D62828" />
            </span>
          </h1>

          <div className="grid grid-cols-2 gap-6 max-w-xl mx-auto pt-4">
            <div className="p-5 bg-white text-xmas-ink border-2 border-xmas-ink shadow-[5px_5px_0_#D62828]">
              <div className="text-base font-extrabold text-xmas-red">{state.config.teamAName}</div>
              <div dir="ltr" className="text-5xl font-extrabold mt-1 tabular-nums">
                {state.scores.A}
              </div>
            </div>
            <div className="p-5 bg-white text-xmas-ink border-2 border-xmas-ink shadow-[5px_5px_0_#15803D]">
              <div className="text-base font-extrabold text-xmas-green">{state.config.teamBName}</div>
              <div dir="ltr" className="text-5xl font-extrabold mt-1 tabular-nums">
                {state.scores.B}
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 bg-xmas-muted py-10 px-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <section className="brutal-card p-6">
            <h2 className="text-xl font-extrabold mb-4">
              {STRINGS.lblFinal} لكل فقرة
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b-2 border-xmas-ink">
                    <th className="py-3 px-3 font-extrabold">الفقرة</th>
                    <th className="py-3 px-3 text-center font-extrabold text-xmas-red">
                      {state.config.teamAName}
                    </th>
                    <th className="py-3 px-3 text-center font-extrabold text-xmas-green">
                      {state.config.teamBName}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.map((row) => (
                    <tr key={row.id} className="border-b border-xmas-ink/15">
                      <td className="py-2.5 px-3 font-bold flex items-center gap-3">
                        <img
                          src={GAME_IMAGES[row.id]}
                          alt=""
                          className="w-12 h-7 object-cover border border-xmas-ink shrink-0"
                        />
                        <span>{row.name}</span>
                      </td>
                      <td dir="ltr" className="py-2.5 px-3 text-center font-extrabold text-xmas-red tabular-nums">
                        {row.a}
                      </td>
                      <td dir="ltr" className="py-2.5 px-3 text-center font-extrabold text-xmas-green tabular-nums">
                        {row.b}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link to="/host" className="brutal-btn-white px-5 py-3 text-sm font-extrabold">
              الرجوع للوحة المقدم
            </Link>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleExportLog}
                className="brutal-btn-green inline-flex items-center gap-2 px-5 py-3 font-extrabold text-sm"
              >
                <Download className="w-4 h-4" />
                {STRINGS.btnSaveResult}
              </button>
              <button
                type="button"
                onClick={handleNewGame}
                className="brutal-btn-red inline-flex items-center gap-2 px-6 py-3 font-extrabold text-sm"
              >
                <RotateCcw className="w-4 h-4" />
                {STRINGS.btnNewGame}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
