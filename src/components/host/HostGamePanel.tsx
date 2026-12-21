import React from 'react';
import { Check, Eye, EyeOff, Lock, RotateCcw, SkipForward, Sparkles, X } from 'lucide-react';
import { STRINGS } from '../../i18n/strings';
import {
  BANK_MAX_QUESTIONS_PER_ROUND,
  calculateWhoAmIPoints,
  hasBingoLine,
} from '../../logic/scoring';
import { getSegmentName } from '../../logic/sync';
import { useShowStore } from '../../store/useShowStore';
import { GAME_IMAGES, GAME_META } from '../../assets/gameImages';
import type {
  BankGameData,
  BingoGameData,
  CallGameData,
  CharadesGameData,
  GameId,
  PasswordGameData,
  SpeedGameData,
  Top10GameData,
  WhoAmIGameData,
  XOGameData,
} from '../../types/game';

const SegmentBanner: React.FC<{ id: GameId }> = ({ id }) => (
  <div className="flex items-center gap-4 border-b-2 border-xmas-ink bg-xmas-paper p-3">
    <img
      src={GAME_IMAGES[id]}
      alt={getSegmentName(id)}
      className="w-24 h-14 object-cover border-2 border-xmas-ink shrink-0"
    />
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <span
          dir="ltr"
          className="px-2 py-0.5 bg-xmas-red text-white border-2 border-xmas-ink text-xs font-extrabold"
        >
          {GAME_META[id].number}
        </span>
        <span className="text-xs font-bold text-xmas-green">{GAME_META[id].tag}</span>
      </div>
      <h2 className="text-lg font-extrabold text-xmas-ink truncate mt-0.5">
        {getSegmentName(id)}
      </h2>
    </div>
  </div>
);

export const HostGamePanel: React.FC = () => {
  const store = useShowStore();
  const { state, dataset } = store;
  const seg = state.currentSegment;

  if (!seg) {
    return (
      <div className="brutal-card p-8 text-center space-y-3">
        <h2 className="text-2xl font-extrabold text-xmas-ink">{STRINGS.appTitle}</h2>
        <p className="text-xmas-ink/70 font-semibold text-sm">
          اختار فقرة من القائمة عشان تبدأ اللعب، أو اضغط «{STRINGS.btnNext}».
        </p>
      </div>
    );
  }

  /* ==================== 1. BANK ==================== */
  if (seg === 'bank') {
    const data = dataset.games.find((g) => g.id === 'bank') as BankGameData | undefined;
    const round = data?.rounds[state.bank.roundIndex];
    const question = round?.questions[state.bank.questionIndex];
    const totalInRound = Math.min(
      BANK_MAX_QUESTIONS_PER_ROUND,
      round?.questions.length ?? BANK_MAX_QUESTIONS_PER_ROUND,
    );
    const canContinue = state.bank.questionIndex + 1 < totalInRound;

    return (
      <div className="brutal-card overflow-hidden">
        <SegmentBanner id="bank" />
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {(['A', 'B'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => store.bankSetActiveTeam(t)}
                  className={`px-4 py-2 text-sm font-extrabold border-2 border-xmas-ink ${
                    state.bank.activeTeam === t
                      ? t === 'A'
                        ? 'bg-xmas-red text-white shadow-[2px_2px_0_#0B1F14]'
                        : 'bg-xmas-green text-white shadow-[2px_2px_0_#0B1F14]'
                      : 'bg-white text-xmas-ink'
                  }`}
                >
                  {t === 'A' ? state.config.teamAName : state.config.teamBName}
                </button>
              ))}
            </div>

            <div className="text-sm font-bold text-xmas-ink/75">
              جولة <bdi>{state.bank.roundIndex + 1}</bdi> / <bdi>{data?.rounds.length ?? 1}</bdi> —
              سؤال <bdi>{state.bank.questionIndex + 1}</bdi> / <bdi>{totalInRound}</bdi>
            </div>
          </div>

          {/* Vault */}
          <div
            className={`flex items-center justify-between px-5 py-3.5 border-2 border-xmas-ink text-white ${
              state.bank.bankedFlash ? 'animate-vault-lock bg-xmas-green' : 'bg-xmas-red'
            }`}
          >
            <div className="flex items-center gap-3">
              <Lock className="w-6 h-6" />
              <span className="font-extrabold">رصيد الخزنة</span>
            </div>
            <span
              dir="ltr"
              className="px-4 py-1 bg-white text-xmas-red border-2 border-xmas-ink text-3xl font-extrabold tabular-nums"
            >
              {state.bank.vault}
            </span>
          </div>

          {/* Question */}
          <div className="p-5 bg-xmas-paper border-2 border-xmas-ink space-y-4">
            <p className="text-2xl md:text-3xl font-extrabold leading-relaxed text-xmas-ink">
              {question?.q ?? 'لا توجد أسئلة في هذه الجولة'}
            </p>

            {state.bank.revealed ? (
              <div className="p-4 bg-xmas-muted border-2 border-xmas-green flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold text-xmas-green block">
                    الإجابة (للمقدم فقط)
                  </span>
                  <span className="text-xl font-extrabold text-xmas-ink">{question?.a}</span>
                </div>
                <button
                  type="button"
                  onClick={store.bankToggleReveal}
                  className="p-2 bg-white border-2 border-xmas-ink text-xmas-ink"
                  aria-label="إخفاء الإجابة"
                >
                  <EyeOff className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={store.bankToggleReveal}
                className="brutal-btn-white inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold"
              >
                <Eye className="w-4 h-4 text-xmas-red" />
                {STRINGS.btnReveal}
              </button>
            )}
          </div>

          {state.bank.roundOver ? (
            <div className="flex items-center justify-between gap-4 p-4 bg-xmas-muted border-2 border-xmas-ink">
              <span className="font-extrabold text-xmas-green">
                {state.bank.bankedFlash ? 'تم تثبيت النقاط في الخزنة!' : 'الجولة انتهت.'}
              </span>
              <button
                type="button"
                onClick={store.bankNextRound}
                className="brutal-btn-red px-5 py-2.5 font-extrabold text-sm"
              >
                الجولة الجاية
              </button>
            </div>
          ) : state.bank.awaitingDecision ? (
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={store.bankLockVault}
                className="brutal-btn-green py-4 font-extrabold text-lg flex items-center justify-center gap-2"
              >
                <Lock className="w-5 h-5" />
                {STRINGS.btnBank} (+<bdi>{state.bank.vault}</bdi>)
              </button>
              <button
                type="button"
                disabled={!canContinue}
                onClick={store.bankContinue}
                className="brutal-btn-red py-4 disabled:opacity-40 font-extrabold text-lg"
              >
                {STRINGS.btnContinue}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={store.bankAnswerCorrect}
                className="brutal-btn-green py-4 font-extrabold text-lg flex items-center justify-center gap-2"
              >
                <Check className="w-5 h-5" />
                {STRINGS.btnCorrect} (+2 للخزنة)
              </button>
              <button
                type="button"
                onClick={store.bankAnswerWrong}
                className="brutal-btn-red py-4 font-extrabold text-lg flex items-center justify-center gap-2"
              >
                <X className="w-5 h-5" />
                {STRINGS.btnWrong}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ==================== 2. WHO AM I ==================== */
  if (seg === 'whoami') {
    const data = dataset.games.find((g) => g.id === 'whoami') as WhoAmIGameData | undefined;
    const item = data?.items[state.whoami.itemIndex];
    const pts = calculateWhoAmIPoints(state.whoami.revealedClues);

    return (
      <div className="brutal-card overflow-hidden">
        <SegmentBanner id="whoami" />
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold text-xmas-ink/75">
              شخصية <bdi>{state.whoami.itemIndex + 1}</bdi> / <bdi>{data?.items.length ?? 0}</bdi>
            </span>
            <span className="px-3.5 py-1 bg-xmas-red text-white border-2 border-xmas-ink text-sm font-extrabold">
              <bdi>{pts}</bdi> {STRINGS.lblScore}
            </span>
          </div>

          <ol className="space-y-2.5">
            {item?.clues.map((clue, idx) => {
              const visible = idx < state.whoami.revealedClues;
              return (
                <li
                  key={idx}
                  className={`p-3 border-2 flex items-center gap-3 ${
                    visible
                      ? 'bg-xmas-paper border-xmas-ink text-xmas-ink font-bold'
                      : 'bg-xmas-muted border-xmas-ink/20 text-xmas-ink/35 font-semibold'
                  }`}
                >
                  <span
                    className={`w-7 h-7 border-2 border-xmas-ink font-extrabold flex items-center justify-center text-xs shrink-0 ${
                      visible ? 'bg-xmas-red text-white' : 'bg-white text-xmas-ink/40'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span>{clue}</span>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {state.whoami.answerRevealed ? (
              <div className="px-4 py-2 bg-xmas-muted border-2 border-xmas-green text-xmas-green font-extrabold">
                الإجابة (للمقدم فقط): {item?.answer}
              </div>
            ) : (
              <button
                type="button"
                onClick={store.whoAmIToggleReveal}
                className="brutal-btn-white inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold"
              >
                <Eye className="w-4 h-4 text-xmas-red" />
                {STRINGS.btnReveal}
              </button>
            )}

            <button
              type="button"
              disabled={state.whoami.revealedClues >= 5}
              onClick={store.whoAmINextClue}
              className="brutal-btn-red px-4 py-2 disabled:opacity-40 font-extrabold text-sm"
            >
              التلميح اللي بعده (<bdi>{state.whoami.revealedClues}</bdi>/5)
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1">
            <button
              type="button"
              onClick={() => store.whoAmIAwardTeam('A')}
              className="brutal-btn-red py-3 font-extrabold text-sm"
            >
              {STRINGS.btnCorrect} — {state.config.teamAName} (+<bdi>{pts}</bdi>)
            </button>
            <button
              type="button"
              onClick={() => store.whoAmIAwardTeam('B')}
              className="brutal-btn-green py-3 font-extrabold text-sm"
            >
              {STRINGS.btnCorrect} — {state.config.teamBName} (+<bdi>{pts}</bdi>)
            </button>
            <button
              type="button"
              onClick={store.whoAmINextItem}
              className="brutal-btn-white py-3 font-extrabold text-sm"
            >
              {STRINGS.btnPass}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== 3. PASSWORD ==================== */
  if (seg === 'password') {
    const data = dataset.games.find((g) => g.id === 'password') as PasswordGameData | undefined;
    const item = data?.items[state.password.itemIndex];

    return (
      <div className="brutal-card overflow-hidden">
        <SegmentBanner id="password" />
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {(['A', 'B'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => store.passwordSetTeam(t)}
                  className={`px-4 py-2 text-sm font-extrabold border-2 border-xmas-ink ${
                    state.password.activeTeam === t
                      ? t === 'A'
                        ? 'bg-xmas-red text-white shadow-[2px_2px_0_#0B1F14]'
                        : 'bg-xmas-green text-white shadow-[2px_2px_0_#0B1F14]'
                      : 'bg-white text-xmas-ink'
                  }`}
                >
                  {t === 'A' ? state.config.teamAName : state.config.teamBName}
                </button>
              ))}
            </div>
            <span className="text-sm font-bold text-xmas-ink/75">
              كارت <bdi>{state.password.itemIndex + 1}</bdi> / <bdi>{data?.items.length ?? 0}</bdi>
            </span>
          </div>

          <div className="p-6 bg-xmas-paper border-2 border-xmas-ink text-center space-y-4">
            <p className="text-xs font-extrabold text-xmas-red">
              للمقدم والواصف فقط — غير ظاهرة على شاشة القاعة
            </p>
            <div className="text-4xl font-extrabold text-xmas-ink">{item?.word}</div>
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-xmas-red">كلمات ممنوعة:</div>
              <div className="flex flex-wrap justify-center gap-2">
                {item?.forbidden.map((w, i) => (
                  <span
                    key={i}
                    className="px-3.5 py-1 bg-xmas-red text-white border-2 border-xmas-ink font-extrabold text-sm"
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={store.passwordCorrect}
              className="brutal-btn-green py-4 font-extrabold flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              {STRINGS.btnCorrect} (+2)
            </button>
            <button
              type="button"
              onClick={store.passwordPassOrForbidden}
              className="brutal-btn-red py-4 font-extrabold flex items-center justify-center gap-2"
            >
              <X className="w-5 h-5" />
              كلمة ممنوعة
            </button>
            <button
              type="button"
              onClick={store.passwordPassOrForbidden}
              className="brutal-btn-white py-4 font-extrabold flex items-center justify-center gap-2"
            >
              <SkipForward className="w-5 h-5" />
              {STRINGS.btnPass}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== 4. CHARADES ==================== */
  if (seg === 'charades') {
    const data = dataset.games.find((g) => g.id === 'charades') as CharadesGameData | undefined;
    const item = data?.items[state.charades.itemIndex];

    return (
      <div className="brutal-card overflow-hidden">
        <SegmentBanner id="charades" />
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {(['A', 'B'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => store.charadesSetTeam(t)}
                  className={`px-4 py-2 text-sm font-extrabold border-2 border-xmas-ink ${
                    state.charades.activeTeam === t
                      ? t === 'A'
                        ? 'bg-xmas-red text-white shadow-[2px_2px_0_#0B1F14]'
                        : 'bg-xmas-green text-white shadow-[2px_2px_0_#0B1F14]'
                      : 'bg-white text-xmas-ink'
                  }`}
                >
                  {t === 'A' ? state.config.teamAName : state.config.teamBName}
                </button>
              ))}
            </div>
            <span className="text-sm font-bold text-xmas-ink/75">
              مشهد <bdi>{state.charades.itemIndex + 1}</bdi> / <bdi>{data?.items.length ?? 0}</bdi>
            </span>
          </div>

          <div className="p-8 bg-xmas-paper border-2 border-xmas-ink text-center space-y-3">
            <p className="text-xs font-extrabold text-xmas-red">للمقدم والممثل فقط — بدون كلام</p>
            <div className="text-3xl font-extrabold text-xmas-ink leading-relaxed">
              {item?.prompt}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={store.charadesCorrect}
              className="brutal-btn-green py-4 font-extrabold flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              {STRINGS.btnCorrect} (+2)
            </button>
            <button
              type="button"
              onClick={store.charadesPass}
              className="brutal-btn-white py-4 font-extrabold flex items-center justify-center gap-2"
            >
              <SkipForward className="w-5 h-5" />
              {STRINGS.btnPass}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== 5. TOP 10 ==================== */
  if (seg === 'top10') {
    const data = dataset.games.find((g) => g.id === 'top10') as Top10GameData | undefined;
    const list = data?.lists[state.top10.listIndex];

    return (
      <div className="brutal-card overflow-hidden">
        <SegmentBanner id="top10" />
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {data?.lists.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => store.top10SelectList(idx)}
                  className={`px-3 py-1.5 text-xs font-extrabold border-2 border-xmas-ink ${
                    state.top10.listIndex === idx
                      ? 'bg-xmas-red text-white shadow-[2px_2px_0_#0B1F14]'
                      : 'bg-white text-xmas-ink'
                  }`}
                >
                  قائمة <bdi>{idx + 1}</bdi>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {(['A', 'B'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => store.top10SetTeam(t)}
                  className={`px-3 py-1.5 text-xs font-extrabold border-2 border-xmas-ink ${
                    state.top10.activeTeam === t
                      ? t === 'A'
                        ? 'bg-xmas-red text-white'
                        : 'bg-xmas-green text-white'
                      : 'bg-white text-xmas-ink'
                  }`}
                >
                  {t === 'A' ? state.config.teamAName : state.config.teamBName}
                </button>
              ))}
              <button
                type="button"
                onClick={store.top10WrongTurn}
                className="brutal-btn-red px-3 py-1.5 text-xs font-extrabold"
              >
                {STRINGS.btnWrong}
              </button>
            </div>
          </div>

          <h3 className="text-xl font-extrabold text-xmas-ink">{list?.title}</h3>

          <div className="grid sm:grid-cols-2 gap-2.5">
            {list?.items.map((label, idx) => {
              const rank = idx + 1;
              const pts = 11 - rank;
              const owner = state.top10.claimedRanks[rank];
              return (
                <button
                  key={rank}
                  type="button"
                  disabled={Boolean(owner)}
                  onClick={() => store.top10ClaimRank(rank)}
                  className={`p-3 border-2 border-xmas-ink text-right flex items-center justify-between gap-2 transition ${
                    owner === 'A'
                      ? 'bg-xmas-red text-white cursor-default'
                      : owner === 'B'
                        ? 'bg-xmas-green text-white cursor-default'
                        : 'bg-white hover:bg-xmas-paper text-xmas-ink'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 border-2 border-xmas-ink font-extrabold text-xs flex items-center justify-center shrink-0 ${
                        owner ? 'bg-white text-xmas-ink' : 'bg-xmas-red text-white'
                      }`}
                    >
                      {rank}
                    </span>
                    <span className="font-extrabold text-sm truncate">{label}</span>
                  </div>
                  <span className="text-xs font-extrabold shrink-0">
                    {owner
                      ? owner === 'A'
                        ? state.config.teamAName
                        : state.config.teamBName
                      : `+${pts}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* ==================== 6. SPEED ==================== */
  if (seg === 'speed') {
    const data = dataset.games.find((g) => g.id === 'speed') as SpeedGameData | undefined;
    const item = data?.items[state.speed.itemIndex];

    return (
      <div className="brutal-card overflow-hidden">
        <SegmentBanner id="speed" />
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {(['A', 'B'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => store.speedSetTeam(t)}
                  className={`px-4 py-2 text-sm font-extrabold border-2 border-xmas-ink ${
                    state.speed.activeTeam === t
                      ? t === 'A'
                        ? 'bg-xmas-red text-white shadow-[2px_2px_0_#0B1F14]'
                        : 'bg-xmas-green text-white shadow-[2px_2px_0_#0B1F14]'
                      : 'bg-white text-xmas-ink'
                  }`}
                >
                  {t === 'A' ? state.config.teamAName : state.config.teamBName}
                </button>
              ))}
            </div>
            <span className="text-sm font-bold text-xmas-ink/75">
              سؤال <bdi>{state.speed.itemIndex + 1}</bdi> / <bdi>{data?.items.length ?? 0}</bdi>
            </span>
          </div>

          <div className="p-6 bg-xmas-paper border-2 border-xmas-ink space-y-4">
            <p className="text-2xl font-extrabold text-xmas-ink">{item?.q}</p>
            {state.speed.revealed ? (
              <div className="p-3.5 bg-xmas-muted border-2 border-xmas-green text-xmas-green font-extrabold">
                الإجابة: {item?.a}
              </div>
            ) : (
              <button
                type="button"
                onClick={store.speedToggleReveal}
                className="brutal-btn-white inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold"
              >
                <Eye className="w-4 h-4 text-xmas-red" />
                {STRINGS.btnReveal}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={store.speedCorrect}
              className="brutal-btn-green py-4 font-extrabold flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              {STRINGS.btnCorrect} (+1)
            </button>
            <button
              type="button"
              onClick={store.speedPass}
              className="brutal-btn-white py-4 font-extrabold flex items-center justify-center gap-2"
            >
              <SkipForward className="w-5 h-5" />
              {STRINGS.btnPass}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== 7. BINGO ==================== */
  if (seg === 'bingo') {
    const data = dataset.games.find((g) => g.id === 'bingo') as BingoGameData | undefined;
    const cardA = data?.cards.find((c) => c.team === 'A');
    const cardB = data?.cards.find((c) => c.team === 'B');
    const lastCall =
      state.bingo.drawnCalls.length > 0
        ? state.bingo.drawnCalls[state.bingo.drawnCalls.length - 1]
        : null;
    const bingoA = hasBingoLine(state.bingo.markedA);
    const bingoB = hasBingoLine(state.bingo.markedB);

    return (
      <div className="brutal-card overflow-hidden">
        <SegmentBanner id="bingo" />
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={store.bingoDrawCall}
                className="brutal-btn-red px-5 py-2.5 font-extrabold text-sm flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                اسحب كلمة (<bdi>{state.bingo.drawnCalls.length}</bdi>/<bdi>{state.bingo.deck.length}</bdi>)
              </button>
              <button
                type="button"
                onClick={store.bingoResetBoard}
                className="brutal-btn-white px-3 py-2.5 text-xs font-extrabold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                إعادة خلط
              </button>
            </div>
            {lastCall && (
              <div className="px-4 py-2 bg-xmas-red text-white border-2 border-xmas-ink font-extrabold text-lg">
                {lastCall}
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {([
              { team: 'A' as const, name: state.config.teamAName, card: cardA, marked: state.bingo.markedA, ready: bingoA },
              { team: 'B' as const, name: state.config.teamBName, card: cardB, marked: state.bingo.markedB, ready: bingoB },
            ]).map((entry) => (
              <div
                key={entry.team}
                className="p-4 bg-xmas-paper border-2 border-xmas-ink space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-xmas-ink">{entry.name}</span>
                  <button
                    type="button"
                    disabled={Boolean(state.bingo.winner)}
                    onClick={() => store.bingoConfirmWinner(entry.team)}
                    className={`px-3 py-1 text-xs font-extrabold border-2 border-xmas-ink ${
                      entry.ready ? 'bg-xmas-gold text-xmas-ink' : 'bg-white text-xmas-ink'
                    } disabled:opacity-40`}
                  >
                    تأكيد بينجو (+10)
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {entry.card?.words.map((word, idx) => {
                    const isMarked = entry.marked.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => store.bingoToggleCell(entry.team, idx)}
                        className={`h-14 text-xs font-extrabold px-1 border-2 border-xmas-ink transition ${
                          isMarked
                            ? entry.team === 'A'
                              ? 'bg-xmas-red text-white'
                              : 'bg-xmas-green text-white'
                            : 'bg-white text-xmas-ink'
                        }`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ==================== 8. XO ==================== */
  if (seg === 'xo') {
    const data = dataset.games.find((g) => g.id === 'xo') as XOGameData | undefined;
    const selectedIdx = state.xo.selectedCell;
    const selectedCell = selectedIdx !== null ? data?.cells[selectedIdx] : null;

    return (
      <div className="brutal-card overflow-hidden">
        <SegmentBanner id="xo" />
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {(['A', 'B'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => store.xoSetTeam(t)}
                  className={`px-4 py-2 text-sm font-extrabold border-2 border-xmas-ink ${
                    state.xo.activeTeam === t
                      ? t === 'A'
                        ? 'bg-xmas-red text-white shadow-[2px_2px_0_#0B1F14]'
                        : 'bg-xmas-green text-white shadow-[2px_2px_0_#0B1F14]'
                      : 'bg-white text-xmas-ink'
                  }`}
                >
                  {t === 'A' ? `${state.config.teamAName} (X)` : `${state.config.teamBName} (O)`}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={store.xoResetGrid}
              className="brutal-btn-white px-3 py-2 text-xs font-extrabold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              تصفير الشبكة
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
            {state.xo.owners.map((owner, idx) => {
              const isSelected = selectedIdx === idx;
              const inWin = state.xo.winningLine?.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={owner !== null}
                  onClick={() => store.xoSelectCell(idx)}
                  className={`h-20 border-2 border-xmas-ink shadow-[3px_3px_0_#0B1F14] text-2xl font-extrabold transition ${
                    inWin
                      ? 'bg-xmas-gold text-xmas-ink'
                      : isSelected
                        ? 'bg-xmas-red/20 text-xmas-red'
                        : owner === 'A'
                          ? 'bg-xmas-red text-white'
                          : owner === 'B'
                            ? 'bg-xmas-green text-white'
                            : 'bg-white text-xmas-ink/45 hover:bg-xmas-paper'
                  }`}
                >
                  {owner === 'A' ? 'X' : owner === 'B' ? 'O' : idx + 1}
                </button>
              );
            })}
          </div>

          {selectedCell && selectedIdx !== null && (
            <div className="p-5 bg-xmas-paper border-2 border-xmas-ink space-y-4">
              <div className="flex items-center justify-between text-xs font-extrabold text-xmas-red">
                <span>سؤال خانة {selectedIdx + 1}</span>
                <button
                  type="button"
                  onClick={() => store.xoSelectCell(null)}
                  className="text-xmas-ink/70 hover:text-xmas-ink"
                >
                  إغلاق الخانة
                </button>
              </div>
              <p className="text-xl font-extrabold text-xmas-ink">{selectedCell.q}</p>

              {state.xo.revealed ? (
                <div className="p-3 bg-xmas-muted border-2 border-xmas-green text-xmas-green font-extrabold">
                  الإجابة: {selectedCell.a}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={store.xoToggleReveal}
                  className="brutal-btn-white inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold"
                >
                  <Eye className="w-4 h-4 text-xmas-red" />
                  {STRINGS.btnReveal}
                </button>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => store.xoJudge(true)}
                  className="brutal-btn-green py-3 font-extrabold"
                >
                  {STRINGS.btnCorrect} (+2)
                </button>
                <button
                  type="button"
                  onClick={() => store.xoJudge(false)}
                  className="brutal-btn-red py-3 font-extrabold"
                >
                  {STRINGS.btnWrong} (للخصم)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ==================== 9. CALL ==================== */
  const callData = dataset.games.find((g) => g.id === 'call') as CallGameData | undefined;
  const callItem = callData?.items[state.call.itemIndex];

  return (
    <div className="brutal-card overflow-hidden">
      <SegmentBanner id="call" />
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-extrabold text-xmas-ink/75">
            سؤال <bdi>{state.call.itemIndex + 1}</bdi> / <bdi>{callData?.items.length ?? 0}</bdi>
          </span>
          <button
            type="button"
            onClick={store.callNextItem}
            className="brutal-btn-white px-3 py-1.5 text-xs font-extrabold"
          >
            سؤال تاني
          </button>
        </div>

        <div className="p-5 bg-xmas-paper border-2 border-xmas-ink space-y-3">
          <p className="text-2xl font-extrabold text-xmas-ink">{callItem?.q}</p>
          {state.call.answerRevealed ? (
            <div className="p-3 bg-xmas-muted border-2 border-xmas-green text-xmas-green font-extrabold">
              الإجابة الصحيحة (للمقدم فقط): {callItem?.a}
            </div>
          ) : (
            <button
              type="button"
              onClick={store.callToggleReveal}
              className="brutal-btn-white inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold"
            >
              <Eye className="w-4 h-4 text-xmas-red" />
              {STRINGS.btnReveal}
            </button>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {([
            { team: 'A' as const, name: state.config.teamAName, value: state.call.guessA, locked: state.call.guessALocked },
            { team: 'B' as const, name: state.config.teamBName, value: state.call.guessB, locked: state.call.guessBLocked },
          ]).map((g) => (
            <div key={g.team} className="p-4 bg-xmas-paper border-2 border-xmas-ink space-y-2.5">
              <label className="block text-sm font-extrabold text-xmas-ink">تخمين {g.name}</label>
              <input
                type={state.call.guessesShown ? 'text' : 'password'}
                value={g.value}
                disabled={g.locked}
                onChange={(e) => store.callSetGuess(g.team, e.target.value)}
                placeholder="اكتب التخمين هنا..."
                className="brutal-input w-full px-3 py-2 text-sm font-bold"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={g.locked || !g.value.trim()}
                  onClick={() => store.callLockGuess(g.team)}
                  className="brutal-btn-white px-3 py-1.5 disabled:opacity-40 text-xs font-extrabold"
                >
                  {g.locked ? 'متقفل' : 'قفل التخمين'}
                </button>
                <button
                  type="button"
                  disabled={Boolean(state.call.winner)}
                  onClick={() => store.callAwardWinner(g.team)}
                  className="brutal-btn-green px-3 py-1.5 disabled:opacity-40 text-xs font-extrabold"
                >
                  الأقرب (+10)
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={store.callToggleShowGuesses}
          className="brutal-btn-red w-full py-3 font-extrabold text-sm"
        >
          {state.call.guessesShown ? 'إخفاء التخمينات' : 'إظهار التخمينات على الشاشة'}
        </button>
      </div>
    </div>
  );
};
