import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { STRINGS } from '../i18n/strings';
import { getSegmentName } from '../logic/sync';
import {
  parseBulkPassword,
  parseBulkQA,
  validateQuestionsDataset,
} from '../logic/validation';
import { ALL_GAME_IDS, useShowStore } from '../store/useShowStore';
import { GAME_IMAGES } from '../assets/gameImages';
import type {
  BankGameData,
  BingoGameData,
  CallGameData,
  CharadesGameData,
  GameData,
  GameId,
  PasswordGameData,
  QuestionsDataset,
  SpeedGameData,
  Top10GameData,
  WhoAmIGameData,
  XOGameData,
} from '../types/game';
import { BrandMonogram } from '../components/ChristmasDecor';

function getItemCount(game: GameData): number {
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

function swapItems<T>(arr: T[], idxA: number, idxB: number): T[] {
  if (idxB < 0 || idxB >= arr.length) return arr;
  const next = [...arr];
  [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
  return next;
}

export const EditorPage: React.FC = () => {
  const { dataset, setDataset, resetDatasetToSeed } = useShowStore();
  const [activeGame, setActiveGame] = useState<GameId>('bank');
  const [bulkText, setBulkText] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const updateGame = <T extends GameData>(id: T['id'], updater: (g: T) => T) => {
    const next: QuestionsDataset = {
      ...dataset,
      games: dataset.games.map((g) => (g.id === id ? updater(g as T) : g)),
    };
    setDataset(next);
    setStatusMessage('تم الحفظ تلقائياً.');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'questions.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportErrors([]);
    setStatusMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = validateQuestionsDataset(parsed);
      if (!result.valid || !result.data) {
        setImportErrors(result.errors);
      } else {
        setDataset(result.data);
        setStatusMessage('تم استيراد الأسئلة بنجاح!');
      }
    } catch {
      setImportErrors(['الملف مش JSON صحيح، راجع الصيغة وحاول تاني.']);
    } finally {
      e.target.value = '';
    }
  };

  const handleBulkPaste = () => {
    if (!bulkText.trim()) return;

    if (activeGame === 'bank') {
      const rows = parseBulkQA(bulkText);
      if (rows.length === 0) return;
      updateGame<BankGameData>('bank', (g) => {
        const rounds = [...g.rounds];
        const last = rounds[rounds.length - 1] ?? { questions: [] };
        rounds[rounds.length - 1] = { questions: [...last.questions, ...rows] };
        return { ...g, rounds };
      });
      setBulkText('');
      return;
    }

    if (activeGame === 'speed' || activeGame === 'call') {
      const rows = parseBulkQA(bulkText);
      if (rows.length === 0) return;
      updateGame<SpeedGameData | CallGameData>(activeGame, (g) => ({
        ...g,
        items: [...g.items, ...rows],
      }));
      setBulkText('');
      return;
    }

    if (activeGame === 'password') {
      const rows = parseBulkPassword(bulkText);
      if (rows.length === 0) return;
      updateGame<PasswordGameData>('password', (g) => ({
        ...g,
        items: [...g.items, ...rows],
      }));
      setBulkText('');
      return;
    }

    if (activeGame === 'charades') {
      const lines = bulkText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((prompt) => ({ prompt }));
      if (lines.length === 0) return;
      updateGame<CharadesGameData>('charades', (g) => ({
        ...g,
        items: [...g.items, ...lines],
      }));
      setBulkText('');
    }
  };

  const currentGame = dataset.games.find((g) => g.id === activeGame)!;

  return (
    <div className="min-h-screen bg-xmas-muted text-xmas-ink">
      <header className="bg-xmas-paper border-b-2 border-xmas-ink px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BrandMonogram />
          <h1 className="text-xl font-extrabold">محرر {STRINGS.lblQuestions}</h1>
          <Link to="/" className="text-xs font-extrabold hover:text-xmas-red">
            الإعدادات
          </Link>
          <Link to="/host" className="text-xs font-extrabold hover:text-xmas-red">
            لوحة المقدم
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="brutal-btn-white inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold"
          >
            <Upload className="w-3.5 h-3.5 text-xmas-green" />
            {STRINGS.btnImport}
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="brutal-btn-white inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold"
          >
            <Download className="w-3.5 h-3.5 text-xmas-red" />
            {STRINGS.btnExport}
          </button>
          <button
            type="button"
            onClick={() => {
              resetDatasetToSeed();
              setStatusMessage('تم استرجاع الأسئلة الافتراضية.');
            }}
            className="brutal-btn-red inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            استرجاع الافتراضي
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {importErrors.length > 0 && (
          <div className="p-4 bg-white border-2 border-xmas-red shadow-[4px_4px_0_#D62828] text-xmas-red space-y-1 text-sm font-bold">
            <div className="font-extrabold">فشل الاستيراد — فيه أخطاء في الملف:</div>
            <ul className="list-disc pr-5 space-y-0.5">
              {importErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {statusMessage && (
          <div className="px-4 py-2.5 bg-white border-2 border-xmas-green text-xmas-green text-xs font-extrabold">
            {statusMessage}
          </div>
        )}

        {/* Game Tabs with mini thumbnail + counts */}
        <div className="flex flex-wrap gap-2">
          {ALL_GAME_IDS.map((id) => {
            const game = dataset.games.find((g) => g.id === id);
            const count = game ? getItemCount(game) : 0;
            const active = activeGame === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveGame(id)}
                className={`px-3 py-2 text-xs font-extrabold border-2 border-xmas-ink flex items-center gap-2 transition ${
                  active
                    ? 'bg-xmas-red text-white shadow-[3px_3px_0_#0B1F14]'
                    : 'bg-white text-xmas-ink hover:bg-xmas-paper'
                }`}
              >
                <img
                  src={GAME_IMAGES[id]}
                  alt=""
                  className="w-8 h-5 object-cover border border-xmas-ink"
                />
                <span>{getSegmentName(id)}</span>
                <span
                  className={`px-1.5 py-0.5 text-[11px] border border-xmas-ink ${
                    active ? 'bg-white text-xmas-red' : 'bg-xmas-green text-white'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bulk Paste Box */}
        {(['bank', 'speed', 'call', 'password', 'charades'] as GameId[]).includes(activeGame) && (
          <section className="brutal-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">إضافة سريعة (لصق جماعي)</h2>
              <span className="text-xs font-bold text-xmas-ink/65">
                {activeGame === 'password'
                  ? 'كل سطر: الكلمة | ممنوعة١، ممنوعة٢'
                  : activeGame === 'charades'
                    ? 'كل سطر: وصف المشهد'
                    : 'كل سطر: السؤال | الإجابة'}
              </span>
            </div>
            <textarea
              rows={3}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={
                activeGame === 'password'
                  ? 'نجمة | سما، نور، مجوس'
                  : activeGame === 'charades'
                    ? 'المجوس بيسجدوا'
                    : 'يسوع اتولد فين؟ | بيت لحم'
              }
              className="brutal-input w-full p-3 text-sm font-semibold"
            />
            <button
              type="button"
              onClick={handleBulkPaste}
              className="brutal-btn-green px-4 py-2 font-extrabold text-xs"
            >
              {STRINGS.btnAddQuestion} (من اللصق)
            </button>
          </section>
        )}

        {/* Per-game Table Editor */}
        <section className="brutal-card p-5 space-y-4">
          {currentGame.id === 'bank' && (
            <div className="space-y-6">
              {(currentGame as BankGameData).rounds.map((round, rIdx) => (
                <div key={rIdx} className="space-y-3 border-b-2 border-xmas-ink/15 pb-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-xmas-red text-sm">جولة {rIdx + 1}</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<BankGameData>('bank', (g) => {
                          const rounds = [...g.rounds];
                          rounds[rIdx] = {
                            questions: [...rounds[rIdx].questions, { q: '', a: '' }],
                          };
                          return { ...g, rounds };
                        })
                      }
                      className="brutal-btn-green inline-flex items-center gap-1 px-3 py-1.5 text-xs font-extrabold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {STRINGS.btnAddQuestion}
                    </button>
                  </div>
                  {round.questions.map((item, qIdx) => (
                    <div key={qIdx} className="grid md:grid-cols-12 gap-2 items-center">
                      <input
                        value={item.q}
                        onChange={(e) =>
                          updateGame<BankGameData>('bank', (g) => {
                            const rounds = [...g.rounds];
                            const questions = [...rounds[rIdx].questions];
                            questions[qIdx] = { ...questions[qIdx], q: e.target.value };
                            rounds[rIdx] = { questions };
                            return { ...g, rounds };
                          })
                        }
                        placeholder="السؤال"
                        className="brutal-input md:col-span-6 px-3 py-2 text-sm font-semibold"
                      />
                      <input
                        value={item.a}
                        onChange={(e) =>
                          updateGame<BankGameData>('bank', (g) => {
                            const rounds = [...g.rounds];
                            const questions = [...rounds[rIdx].questions];
                            questions[qIdx] = { ...questions[qIdx], a: e.target.value };
                            rounds[rIdx] = { questions };
                            return { ...g, rounds };
                          })
                        }
                        placeholder="الإجابة"
                        className="brutal-input md:col-span-4 px-3 py-2 text-sm font-semibold"
                      />
                      <div className="md:col-span-2 flex items-center gap-1 justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            updateGame<BankGameData>('bank', (g) => {
                              const rounds = [...g.rounds];
                              rounds[rIdx] = {
                                questions: swapItems(rounds[rIdx].questions, qIdx, qIdx - 1),
                              };
                              return { ...g, rounds };
                            })
                          }
                          className="p-1.5 bg-xmas-paper border-2 border-xmas-ink"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateGame<BankGameData>('bank', (g) => {
                              const rounds = [...g.rounds];
                              rounds[rIdx] = {
                                questions: swapItems(rounds[rIdx].questions, qIdx, qIdx + 1),
                              };
                              return { ...g, rounds };
                            })
                          }
                          className="p-1.5 bg-xmas-paper border-2 border-xmas-ink"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateGame<BankGameData>('bank', (g) => {
                              const rounds = [...g.rounds];
                              rounds[rIdx] = {
                                questions: rounds[rIdx].questions.filter((_, i) => i !== qIdx),
                              };
                              return { ...g, rounds };
                            })
                          }
                          className="p-1.5 bg-xmas-red text-white border-2 border-xmas-ink"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateGame<BankGameData>('bank', (g) => ({
                    ...g,
                    rounds: [...g.rounds, { questions: [{ q: '', a: '' }] }],
                  }))
                }
                className="brutal-btn-red px-4 py-2 font-extrabold text-xs"
              >
                + إضافة جولة جديدة
              </button>
            </div>
          )}

          {currentGame.id === 'whoami' && (
            <div className="space-y-4">
              {(currentGame as WhoAmIGameData).items.map((item, idx) => (
                <div key={idx} className="p-4 bg-xmas-paper border-2 border-xmas-ink space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={item.answer}
                      onChange={(e) =>
                        updateGame<WhoAmIGameData>('whoami', (g) => {
                          const items = [...g.items];
                          items[idx] = { ...items[idx], answer: e.target.value };
                          return { ...g, items };
                        })
                      }
                      placeholder="اسم الشخصية"
                      className="brutal-input flex-1 px-3 py-2 text-sm font-extrabold text-xmas-green"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<WhoAmIGameData>('whoami', (g) => ({
                          ...g,
                          items: swapItems(g.items, idx, idx - 1),
                        }))
                      }
                      className="p-1.5 bg-white border-2 border-xmas-ink"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<WhoAmIGameData>('whoami', (g) => ({
                          ...g,
                          items: swapItems(g.items, idx, idx + 1),
                        }))
                      }
                      className="p-1.5 bg-white border-2 border-xmas-ink"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<WhoAmIGameData>('whoami', (g) => ({
                          ...g,
                          items: g.items.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1.5 bg-xmas-red text-white border-2 border-xmas-ink"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid gap-1.5">
                    {item.clues.map((clue, cIdx) => (
                      <input
                        key={cIdx}
                        value={clue}
                        onChange={(e) =>
                          updateGame<WhoAmIGameData>('whoami', (g) => {
                            const items = [...g.items];
                            const clues = [...items[idx].clues];
                            clues[cIdx] = e.target.value;
                            items[idx] = { ...items[idx], clues };
                            return { ...g, items };
                          })
                        }
                        placeholder={`تلميح ${cIdx + 1}`}
                        className="brutal-input px-3 py-1.5 text-xs font-semibold"
                      />
                    ))}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateGame<WhoAmIGameData>('whoami', (g) => ({
                    ...g,
                    items: [...g.items, { answer: '', clues: ['', '', '', '', ''] }],
                  }))
                }
                className="brutal-btn-red px-4 py-2 font-extrabold text-xs"
              >
                + {STRINGS.btnAddQuestion}
              </button>
            </div>
          )}

          {currentGame.id === 'password' && (
            <div className="space-y-2.5">
              {(currentGame as PasswordGameData).items.map((item, idx) => (
                <div key={idx} className="grid md:grid-cols-12 gap-2 items-center">
                  <input
                    value={item.word}
                    onChange={(e) =>
                      updateGame<PasswordGameData>('password', (g) => {
                        const items = [...g.items];
                        items[idx] = { ...items[idx], word: e.target.value };
                        return { ...g, items };
                      })
                    }
                    placeholder="الكلمة"
                    className="brutal-input md:col-span-3 px-3 py-2 text-sm font-extrabold"
                  />
                  <input
                    value={item.forbidden.join('، ')}
                    onChange={(e) =>
                      updateGame<PasswordGameData>('password', (g) => {
                        const items = [...g.items];
                        items[idx] = {
                          ...items[idx],
                          forbidden: e.target.value
                            .split(/[,،]/)
                            .map((x) => x.trim())
                            .filter(Boolean),
                        };
                        return { ...g, items };
                      })
                    }
                    placeholder="كلمات ممنوعة مفصولة بفاصلة"
                    className="brutal-input md:col-span-7 px-3 py-2 text-sm font-semibold"
                  />
                  <div className="md:col-span-2 flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<PasswordGameData>('password', (g) => ({
                          ...g,
                          items: swapItems(g.items, idx, idx - 1),
                        }))
                      }
                      className="p-1.5 bg-xmas-paper border-2 border-xmas-ink"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<PasswordGameData>('password', (g) => ({
                          ...g,
                          items: swapItems(g.items, idx, idx + 1),
                        }))
                      }
                      className="p-1.5 bg-xmas-paper border-2 border-xmas-ink"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<PasswordGameData>('password', (g) => ({
                          ...g,
                          items: g.items.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1.5 bg-xmas-red text-white border-2 border-xmas-ink"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateGame<PasswordGameData>('password', (g) => ({
                    ...g,
                    items: [...g.items, { word: '', forbidden: [''] }],
                  }))
                }
                className="brutal-btn-red px-4 py-2 font-extrabold text-xs"
              >
                + {STRINGS.btnAddQuestion}
              </button>
            </div>
          )}

          {currentGame.id === 'charades' && (
            <div className="space-y-2.5">
              {(currentGame as CharadesGameData).items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    value={item.prompt}
                    onChange={(e) =>
                      updateGame<CharadesGameData>('charades', (g) => {
                        const items = [...g.items];
                        items[idx] = { prompt: e.target.value };
                        return { ...g, items };
                      })
                    }
                    placeholder="وصف المشهد"
                    className="brutal-input flex-1 px-3 py-2 text-sm font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateGame<CharadesGameData>('charades', (g) => ({
                        ...g,
                        items: swapItems(g.items, idx, idx - 1),
                      }))
                    }
                    className="p-1.5 bg-xmas-paper border-2 border-xmas-ink"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateGame<CharadesGameData>('charades', (g) => ({
                        ...g,
                        items: swapItems(g.items, idx, idx + 1),
                      }))
                    }
                    className="p-1.5 bg-xmas-paper border-2 border-xmas-ink"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateGame<CharadesGameData>('charades', (g) => ({
                        ...g,
                        items: g.items.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-1.5 bg-xmas-red text-white border-2 border-xmas-ink"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateGame<CharadesGameData>('charades', (g) => ({
                    ...g,
                    items: [...g.items, { prompt: '' }],
                  }))
                }
                className="brutal-btn-red px-4 py-2 font-extrabold text-xs"
              >
                + {STRINGS.btnAddQuestion}
              </button>
            </div>
          )}

          {currentGame.id === 'top10' && (
            <div className="space-y-5">
              {(currentGame as Top10GameData).lists.map((list, lIdx) => (
                <div key={lIdx} className="p-4 bg-xmas-paper border-2 border-xmas-ink space-y-3">
                  <input
                    value={list.title}
                    onChange={(e) =>
                      updateGame<Top10GameData>('top10', (g) => {
                        const lists = [...g.lists];
                        lists[lIdx] = { ...lists[lIdx], title: e.target.value };
                        return { ...g, lists };
                      })
                    }
                    placeholder="عنوان القايمة"
                    className="brutal-input w-full px-3 py-2 text-sm font-extrabold text-xmas-green"
                  />
                  <div className="grid sm:grid-cols-2 gap-2">
                    {list.items.map((entry, eIdx) => (
                      <div key={eIdx} className="flex items-center gap-2">
                        <span className="w-6 text-xs font-extrabold text-xmas-red">{eIdx + 1}.</span>
                        <input
                          value={entry}
                          onChange={(e) =>
                            updateGame<Top10GameData>('top10', (g) => {
                              const lists = [...g.lists];
                              const items = [...lists[lIdx].items];
                              items[eIdx] = e.target.value;
                              lists[lIdx] = { ...lists[lIdx], items };
                              return { ...g, lists };
                            })
                          }
                          className="brutal-input flex-1 px-3 py-1.5 text-xs font-semibold"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(currentGame.id === 'speed' || currentGame.id === 'call') && (
            <div className="space-y-2.5">
              {(currentGame as SpeedGameData | CallGameData).items.map((item, idx) => (
                <div key={idx} className="grid md:grid-cols-12 gap-2 items-center">
                  <input
                    value={item.q}
                    onChange={(e) =>
                      updateGame<SpeedGameData | CallGameData>(currentGame.id, (g) => {
                        const items = [...g.items];
                        items[idx] = { ...items[idx], q: e.target.value };
                        return { ...g, items };
                      })
                    }
                    placeholder="السؤال"
                    className="brutal-input md:col-span-6 px-3 py-2 text-sm font-semibold"
                  />
                  <input
                    value={item.a}
                    onChange={(e) =>
                      updateGame<SpeedGameData | CallGameData>(currentGame.id, (g) => {
                        const items = [...g.items];
                        items[idx] = { ...items[idx], a: e.target.value };
                        return { ...g, items };
                      })
                    }
                    placeholder="الإجابة"
                    className="brutal-input md:col-span-4 px-3 py-2 text-sm font-semibold"
                  />
                  <div className="md:col-span-2 flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<SpeedGameData | CallGameData>(currentGame.id, (g) => ({
                          ...g,
                          items: swapItems(g.items, idx, idx - 1),
                        }))
                      }
                      className="p-1.5 bg-xmas-paper border-2 border-xmas-ink"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<SpeedGameData | CallGameData>(currentGame.id, (g) => ({
                          ...g,
                          items: swapItems(g.items, idx, idx + 1),
                        }))
                      }
                      className="p-1.5 bg-xmas-paper border-2 border-xmas-ink"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateGame<SpeedGameData | CallGameData>(currentGame.id, (g) => ({
                          ...g,
                          items: g.items.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1.5 bg-xmas-red text-white border-2 border-xmas-ink"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateGame<SpeedGameData | CallGameData>(currentGame.id, (g) => ({
                    ...g,
                    items: [...g.items, { q: '', a: '' }],
                  }))
                }
                className="brutal-btn-red px-4 py-2 font-extrabold text-xs"
              >
                + {STRINGS.btnAddQuestion}
              </button>
            </div>
          )}

          {currentGame.id === 'bingo' && (
            <div className="space-y-5">
              <div className="grid md:grid-cols-2 gap-4">
                {(currentGame as BingoGameData).cards.map((card, cIdx) => (
                  <div key={card.team} className="p-4 bg-xmas-paper border-2 border-xmas-ink space-y-2">
                    <h3 className="text-sm font-extrabold text-xmas-green">
                      كارت {card.team === 'A' ? STRINGS.teamA : STRINGS.teamB} (٩ كلمات)
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {card.words.map((w, wIdx) => (
                        <input
                          key={wIdx}
                          value={w}
                          onChange={(e) =>
                            updateGame<BingoGameData>('bingo', (g) => {
                              const cards = [...g.cards];
                              const words = [...cards[cIdx].words];
                              words[wIdx] = e.target.value;
                              cards[cIdx] = { ...cards[cIdx], words };
                              return { ...g, cards };
                            })
                          }
                          className="brutal-input px-2 py-1.5 text-xs text-center font-bold"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-xmas-green">
                  قايمة النداءات (كل كلمة في سطر)
                </h3>
                <textarea
                  rows={5}
                  value={(currentGame as BingoGameData).calls.join('\n')}
                  onChange={(e) =>
                    updateGame<BingoGameData>('bingo', (g) => ({
                      ...g,
                      calls: e.target.value
                        .split(/\r?\n/)
                        .map((x) => x.trim())
                        .filter(Boolean),
                    }))
                  }
                  className="brutal-input w-full p-3 text-sm font-semibold"
                />
              </div>
            </div>
          )}

          {currentGame.id === 'xo' && (
            <div className="space-y-2.5">
              {(currentGame as XOGameData).cells.map((cell, idx) => (
                <div key={idx} className="grid md:grid-cols-12 gap-2 items-center">
                  <span className="md:col-span-1 text-xs font-extrabold text-xmas-red">
                    خانة {idx + 1}
                  </span>
                  <input
                    value={cell.q}
                    onChange={(e) =>
                      updateGame<XOGameData>('xo', (g) => {
                        const cells = [...g.cells];
                        cells[idx] = { ...cells[idx], q: e.target.value };
                        return { ...g, cells };
                      })
                    }
                    className="brutal-input md:col-span-7 px-3 py-2 text-sm font-semibold"
                  />
                  <input
                    value={cell.a}
                    onChange={(e) =>
                      updateGame<XOGameData>('xo', (g) => {
                        const cells = [...g.cells];
                        cells[idx] = { ...cells[idx], a: e.target.value };
                        return { ...g, cells };
                      })
                    }
                    className="brutal-input md:col-span-4 px-3 py-2 text-sm font-semibold"
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
