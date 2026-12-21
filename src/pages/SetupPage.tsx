import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Check, Monitor, Play, Plus, Settings, Snowflake, Trash2 } from 'lucide-react';
import { STRINGS } from '../i18n/strings';
import { ALL_GAME_IDS, useShowStore } from '../store/useShowStore';
import { getSegmentName } from '../logic/sync';
import { colorForIndex, makeTeamId, MAX_TEAMS, MIN_TEAMS } from '../logic/teams';
import type { GameData, GameId } from '../types/game';
import { GAME_IMAGES, GAME_META } from '../assets/gameImages';
import { BrandMonogram, DotMatrix, MarkerUnderline } from '../components/ChristmasDecor';

function countGameItems(game: GameData | undefined): number {
  if (!game) return 0;
  switch (game.id) {
    case 'bank':
      return game.rounds.reduce((sum, r) => sum + r.questions.length, 0);
    case 'whoami':
    case 'password':
    case 'charades':
    case 'speed':
    case 'call':
      return game.items.length;
    case 'top10':
      return game.lists.length;
    case 'bingo':
      return game.calls.length;
    case 'xo':
      return game.cells.length;
  }
}

export const SetupPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, dataset, updateConfig, startShow } = useShowStore();
  const { config } = state;
  const { teams } = config;
  const [openRulesId, setOpenRulesId] = useState<GameId | null>(null);

  const totalQuestions = dataset.games.reduce((acc, g) => acc + countGameItems(g), 0);

  const handleRenameTeam = (id: string, name: string) => {
    updateConfig({
      teams: teams.map((t) => (t.id === id ? { ...t, name } : t)),
    });
  };

  const handleAddTeam = () => {
    if (teams.length >= MAX_TEAMS) return;
    const nextIndex = teams.length;
    updateConfig({
      teams: [
        ...teams,
        {
          id: makeTeamId(),
          name: `فريق ${nextIndex + 1}`,
          color: colorForIndex(nextIndex),
        },
      ],
    });
  };

  const handleRemoveTeam = (id: string) => {
    if (teams.length <= MIN_TEAMS) return;
    updateConfig({
      teams: teams.filter((t) => t.id !== id),
    });
  };

  const toggleSegment = (id: GameId) => {
    const exists = config.enabledSegments.includes(id);
    const next = exists
      ? config.enabledSegments.filter((x) => x !== id)
      : [...config.enabledSegments, id];
    updateConfig({ enabledSegments: next });
  };

  const handleStart = () => {
    startShow();
    navigate('/host');
  };

  return (
    <div className="min-h-screen bg-xmas-paper text-xmas-ink flex flex-col">
      {/* Top Flat Editorial Navbar */}
      <nav className="w-full bg-xmas-paper border-b-2 border-xmas-ink">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMonogram />
            <span className="text-lg font-extrabold tracking-tight">{STRINGS.appTitle}</span>
          </div>

          <div className="flex items-center gap-5 text-sm font-bold">
            <a href="#games-grid" className="hidden sm:inline hover:text-xmas-red transition">
              الفقرات
            </a>
            <Link to="/editor" className="hover:text-xmas-red transition">
              {STRINGS.lblQuestions}
            </Link>
            <Link to="/host" className="hover:text-xmas-red transition">
              لوحة المقدم
            </Link>
            <span className="h-5 w-0.5 bg-xmas-ink/25" />
            <button
              type="button"
              onClick={() =>
                window.open('/screen', 'khoros-screen', 'noopener,width=1280,height=720')
              }
              className="brutal-btn-green inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold"
            >
              <Monitor className="w-4 h-4" />
              {STRINGS.btnScreen}
            </button>
          </div>
        </div>
      </nav>

      {/* SECTION 1: Hero */}
      <section className="w-full bg-xmas-paper border-b-2 border-xmas-ink">
        <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-start">
          {/* Right side in RTL: Big Headline + CTA + Stat Bar + Dot Matrix */}
          <div className="lg:col-span-7 space-y-7">
            <div className="inline-flex items-center gap-2.5 text-xs font-extrabold tracking-wide">
              <span className="w-3.5 h-3.5 bg-xmas-red border-2 border-xmas-ink inline-block" />
              <span>{STRINGS.greeting}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight text-xmas-ink">
              حفلة مسابقات{' '}
              <span className="inline-block">
                {STRINGS.appTitle}
                <MarkerUnderline color="#D62828" />
              </span>
            </h1>

            <p className="text-base sm:text-lg text-xmas-ink/75 max-w-2xl leading-relaxed font-semibold">
              نظام عرض حي لقاعة الحفلة على شاشة البروجيكتور بدون إنترنت: من ٢ لـ ٨ فرق، ٩ فقرات
              متنوعة في الكتاب المقدس، مؤقت مباشر، وتراجع فوري عن أي نقطة.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                disabled={config.enabledSegments.length === 0}
                onClick={handleStart}
                className="brutal-btn-red inline-flex items-center gap-3 px-8 py-4 text-lg font-extrabold disabled:opacity-40"
              >
                <Play className="w-5 h-5 fill-current" />
                {STRINGS.btnStart}
              </button>

              <Link
                to="/editor"
                className="brutal-btn-white inline-flex items-center gap-2 px-6 py-4 text-base font-extrabold"
              >
                <Settings className="w-5 h-5 text-xmas-green" />
                تعديل {STRINGS.lblQuestions}
              </Link>
            </div>

            {/* 3-Column Stat Bar + 4x4 Dot Matrix */}
            <div className="pt-4 flex flex-wrap items-center justify-between gap-6 border-t-2 border-xmas-ink/15">
              <div className="flex items-center gap-6 sm:gap-8">
                <div>
                  <div dir="ltr" className="text-3xl font-extrabold text-xmas-red tabular-nums">
                    {config.enabledSegments.length}
                  </div>
                  <div className="text-xs font-bold text-xmas-ink/70">فقرات جاهزة</div>
                </div>
                <span className="h-10 w-0.5 bg-xmas-ink/20" />
                <div>
                  <div dir="ltr" className="text-3xl font-extrabold text-xmas-green tabular-nums">
                    {totalQuestions}+
                  </div>
                  <div className="text-xs font-bold text-xmas-ink/70">سؤال ومشهد</div>
                </div>
                <span className="h-10 w-0.5 bg-xmas-ink/20" />
                <div>
                  <div dir="ltr" className="text-3xl font-extrabold text-xmas-ink tabular-nums">
                    {teams.length}
                  </div>
                  <div className="text-xs font-bold text-xmas-ink/70">فرق مشاركة</div>
                </div>
              </div>

              <DotMatrix className="hidden sm:grid" />
            </div>
          </div>

          {/* Left side in RTL: Sharp Neo-Brutalist Team & Show Setup Box */}
          <div className="lg:col-span-5">
            <div className="brutal-card p-6 space-y-5 relative">
              <div className="flex items-center justify-between border-b-2 border-xmas-ink pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-xmas-red text-white border-2 border-xmas-ink text-xs font-extrabold">
                    إعداد
                  </span>
                  <h2 className="text-lg font-extrabold">تجهيز الفرق</h2>
                </div>
                <span className="text-xs font-extrabold text-xmas-green">
                  عدد الفرق: <bdi>{teams.length}</bdi> / <bdi>{MAX_TEAMS}</bdi>
                </span>
              </div>

              {/* Dynamic Teams List */}
              <div className="space-y-2.5 max-h-72 overflow-y-auto pl-1">
                {teams.map((team, idx) => (
                  <div key={team.id} className="flex items-center gap-2">
                    <span
                      className="w-9 h-9 border-2 border-xmas-ink text-white font-extrabold text-sm flex items-center justify-center shrink-0"
                      style={{ backgroundColor: team.color }}
                    >
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={team.name}
                      onChange={(e) => handleRenameTeam(team.id, e.target.value)}
                      placeholder={`فريق ${idx + 1}`}
                      aria-label={`اسم فريق ${idx + 1}`}
                      className="brutal-input flex-1 px-3 py-2 text-sm font-bold"
                    />
                    <button
                      type="button"
                      disabled={teams.length <= MIN_TEAMS}
                      onClick={() => handleRemoveTeam(team.id)}
                      aria-label={`حذف ${team.name}`}
                      className="p-2 bg-white border-2 border-xmas-ink text-xmas-red hover:bg-xmas-paper disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={teams.length >= MAX_TEAMS}
                onClick={handleAddTeam}
                className="brutal-btn-green w-full py-2.5 disabled:opacity-40 text-sm font-extrabold inline-flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                إضافة فريق
              </button>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-extrabold mb-1.5" htmlFor="targetPoints">
                    هدف {STRINGS.lblScore}
                  </label>
                  <input
                    id="targetPoints"
                    type="number"
                    min={10}
                    max={500}
                    value={config.targetPoints}
                    onChange={(e) =>
                      updateConfig({ targetPoints: Math.max(10, Number(e.target.value) || 100) })
                    }
                    className="brutal-input w-full px-3 py-2 text-sm font-extrabold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold mb-1.5" htmlFor="defaultTimer">
                    {STRINGS.lblTimer} (ثانية)
                  </label>
                  <input
                    id="defaultTimer"
                    type="number"
                    min={10}
                    max={300}
                    value={config.defaultTimerSeconds}
                    onChange={(e) =>
                      updateConfig({
                        defaultTimerSeconds: Math.max(10, Number(e.target.value) || 60),
                      })
                    }
                    className="brutal-input w-full px-3 py-2 text-sm font-extrabold"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 bg-xmas-muted border-2 border-xmas-ink cursor-pointer">
                <span className="inline-flex items-center gap-2 text-xs font-extrabold">
                  <Snowflake className="w-4 h-4 text-xmas-red" />
                  تساقط التلج على شاشة القاعة
                </span>
                <input
                  type="checkbox"
                  checked={config.christmasMode}
                  onChange={(e) => updateConfig({ christmasMode: e.target.checked })}
                  className="w-4 h-4 accent-xmas-red"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: 9-Game Visual Cards Grid */}
      <section id="games-grid" className="w-full bg-xmas-muted border-b-2 border-xmas-ink py-14">
        <div className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold">
                <span className="w-3 h-3 bg-xmas-green border-2 border-xmas-ink inline-block" />
                <span>اختار فقرات الحفلة</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                فقرات{' '}
                <span className="inline-block">
                  المسابقة التسعة
                  <MarkerUnderline color="#15803D" />
                </span>
              </h2>
            </div>

            <div className="px-4 py-2 bg-white border-2 border-xmas-ink shadow-[3px_3px_0_#0B1F14] text-sm font-extrabold">
              المفعّل: <bdi className="text-xmas-red">{config.enabledSegments.length}</bdi> /{' '}
              <bdi>{ALL_GAME_IDS.length}</bdi>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {ALL_GAME_IDS.map((id) => {
              const enabled = config.enabledSegments.includes(id);
              const meta = GAME_META[id];
              const gameData = dataset.games.find((g) => g.id === id);
              const itemCount = countGameItems(gameData);

              return (
                <article
                  key={id}
                  className={`brutal-card-hover flex flex-col justify-between ${
                    enabled ? 'opacity-100' : 'opacity-65'
                  }`}
                >
                  <div>
                    <div className="relative aspect-video w-full border-b-2 border-xmas-ink bg-xmas-inverse overflow-hidden">
                      <img
                        src={GAME_IMAGES[id]}
                        alt={getSegmentName(id)}
                        className="w-full h-full object-cover"
                      />
                      <span
                        dir="ltr"
                        className="absolute top-3 right-3 px-2.5 py-0.5 bg-xmas-red text-white border-2 border-xmas-ink shadow-[2px_2px_0_#0B1F14] text-xs font-extrabold"
                      >
                        {meta.number}
                      </span>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="text-xs font-bold text-xmas-green">{meta.tag}</div>
                      <h3 className="text-xl font-extrabold text-xmas-ink">
                        {getSegmentName(id)}
                      </h3>
                      <p className="text-sm text-xmas-ink/75 leading-relaxed font-semibold">
                        {meta.blurb}
                      </p>

                      {openRulesId === id && (
                        <ul className="mt-3 p-3 bg-xmas-muted border-2 border-xmas-ink list-disc pr-6 space-y-1.5 text-xs font-semibold text-xmas-ink leading-relaxed">
                          {meta.rules.map((rule, rIdx) => (
                            <li key={rIdx}>{rule}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t-2 border-xmas-ink/15 flex items-center justify-between gap-2 bg-xmas-paper">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-xmas-ink">
                        <bdi>{itemCount}</bdi> عنصر
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenRulesId((cur) => (cur === id ? null : id))}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold border-2 border-xmas-ink bg-white hover:bg-xmas-muted"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-xmas-red" />
                        {openRulesId === id ? 'إخفاء' : 'القواعد'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSegment(id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold ${
                        enabled ? 'brutal-btn-green' : 'brutal-btn-white'
                      }`}
                    >
                      {enabled && <Check className="w-3.5 h-3.5" />}
                      {enabled ? 'مفعّلة في العرض' : 'تفعيل الفقرة'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: Dark Inverse Evergreen Footer Band */}
      <footer className="w-full bg-xmas-inverse text-white py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <BrandMonogram />
              <span className="text-2xl font-extrabold">{STRINGS.appTitle}</span>
            </div>
            <p className="text-sm text-white/70 font-semibold">
              {STRINGS.greeting} — جاهز للعرض على شاشة القاعة بدون إنترنت.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/host" className="brutal-btn-white px-5 py-3 text-sm font-extrabold">
              استكمال العرض الحالي
            </Link>
            <button
              type="button"
              disabled={config.enabledSegments.length === 0}
              onClick={handleStart}
              className="brutal-btn-red inline-flex items-center gap-2 px-7 py-3 text-sm font-extrabold disabled:opacity-40"
            >
              <Play className="w-4 h-4 fill-current" />
              {STRINGS.btnStart}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
