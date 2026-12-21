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
  const { teams } = state.config;

  const winnerName = useMemo(() => {
    if (teams.length === 0) return '—';
    const maxScore = Math.max(...teams.map((t) => state.scores[t.id] ?? 0));
    const winners = teams.filter((t) => (state.scores[t.id] ?? 0) === maxScore);
    if (winners.length > 1) {
      return `تعادل: ${winners.map((t) => t.name).join('، ')}`;
    }
    return winners[0].name;
  }, [teams, state.scores]);

  const breakdown = useMemo(() => {
    return ALL_GAME_IDS.map((id: GameId) => {
      const perTeam: Record<string, number> = {};
      for (const t of teams) {
        perTeam[t.id] = state.scoreLog
          .filter((e) => e.segment === id && e.team === t.id)
          .reduce((sum, e) => sum + e.delta, 0);
      }
      return { id, name: getSegmentName(id), perTeam };
    });
  }, [state.scoreLog, teams]);

  const handleExportLog = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      appTitle: STRINGS.appTitle,
      teams: teams.map((t) => ({ name: t.name, score: state.scores[t.id] ?? 0 })),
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
        <div className="max-w-5xl mx-auto text-center space-y-6">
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

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 max-w-4xl mx-auto pt-4">
            {teams.map((team) => (
              <div
                key={team.id}
                style={{ boxShadow: `5px 5px 0 ${team.color}` }}
                className="p-5 bg-white text-xmas-ink border-2 border-xmas-ink"
              >
                <div
                  style={{ color: team.color }}
                  className="text-base font-extrabold truncate"
                >
                  {team.name}
                </div>
                <div dir="ltr" className="text-5xl font-extrabold mt-1 tabular-nums">
                  {state.scores[team.id] ?? 0}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main className="flex-1 bg-xmas-muted py-10 px-6">
        <div className="max-w-5xl mx-auto space-y-6">
          <section className="brutal-card p-6">
            <h2 className="text-xl font-extrabold mb-4">
              {STRINGS.lblFinal} لكل فقرة
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b-2 border-xmas-ink">
                    <th className="py-3 px-3 font-extrabold">الفقرة</th>
                    {teams.map((team) => (
                      <th
                        key={team.id}
                        style={{ color: team.color }}
                        className="py-3 px-3 text-center font-extrabold"
                      >
                        {team.name}
                      </th>
                    ))}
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
                      {teams.map((team) => (
                        <td
                          key={team.id}
                          dir="ltr"
                          style={{ color: team.color }}
                          className="py-2.5 px-3 text-center font-extrabold tabular-nums"
                        >
                          {row.perTeam[team.id] ?? 0}
                        </td>
                      ))}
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
