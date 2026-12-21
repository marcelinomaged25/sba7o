import type { GameId, QuestionsDataset } from '../types/game';
import { STRINGS } from '../i18n/strings';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  data?: QuestionsDataset;
}

const REQUIRED_GAME_IDS: GameId[] = [
  'bank',
  'whoami',
  'password',
  'charades',
  'top10',
  'speed',
  'bingo',
  'xo',
  'call',
];

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateQuestionsDataset(raw: unknown): ValidationResult {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['الملف لازم يكون كائن JSON صحيح.'] };
  }

  const obj = raw as Record<string, unknown>;

  if (!obj.meta || typeof obj.meta !== 'object') {
    errors.push('الحقل «meta» ناقص أو مش صحيح.');
  }

  if (!Array.isArray(obj.games)) {
    errors.push('الحقل «games» لازم يكون مصفوفة فيها الفقرات.');
    return { valid: false, errors };
  }

  const foundIds = new Set<string>();

  obj.games.forEach((g, idx) => {
    if (!g || typeof g !== 'object') {
      errors.push(`الفقرة رقم ${idx + 1}: بيانات غير صالحة.`);
      return;
    }
    const game = g as Record<string, unknown>;
    const id = game.id;
    if (typeof id !== 'string' || !REQUIRED_GAME_IDS.includes(id as GameId)) {
      errors.push(`الفقرة رقم ${idx + 1}: المعرف «id» غير معروف (${String(id)}).`);
      return;
    }
    foundIds.add(id);

    const gameLabel =
      typeof game.nameKey === 'string' && game.nameKey in STRINGS
        ? STRINGS[game.nameKey as keyof typeof STRINGS]
        : id;

    switch (id as GameId) {
      case 'bank': {
        if (!Array.isArray(game.rounds) || game.rounds.length === 0) {
          errors.push(`فقرة «${gameLabel}»: لازم تحتوي على جولة واحدة على الأقل (rounds).`);
        } else {
          game.rounds.forEach((r, rIdx) => {
            const round = r as Record<string, unknown>;
            if (!round || !Array.isArray(round.questions) || round.questions.length === 0) {
              errors.push(`فقرة «${gameLabel}» — جولة ${rIdx + 1}: لازم فيها أسئلة (questions).`);
            } else {
              round.questions.forEach((qItem, qIdx) => {
                const item = qItem as Record<string, unknown>;
                if (!item || !isNonEmptyString(item.q)) {
                  errors.push(`فقرة «${gameLabel}» — جولة ${rIdx + 1}، سؤال ${qIdx + 1}: نص السؤال (q) فاضي.`);
                }
                if (!item || !isNonEmptyString(item.a)) {
                  errors.push(`فقرة «${gameLabel}» — جولة ${rIdx + 1}، سؤال ${qIdx + 1}: الإجابة (a) فاضية.`);
                }
              });
            }
          });
        }
        break;
      }
      case 'whoami': {
        if (!Array.isArray(game.items) || game.items.length === 0) {
          errors.push(`فقرة «${gameLabel}»: لازم فيها عنصر واحد على الأقل (items).`);
        } else {
          game.items.forEach((it, iIdx) => {
            const item = it as Record<string, unknown>;
            if (!item || !isNonEmptyString(item.answer)) {
              errors.push(`فقرة «${gameLabel}» — عنصر ${iIdx + 1}: الإجابة (answer) فاضية.`);
            }
            if (!item || !Array.isArray(item.clues) || item.clues.length !== 5) {
              errors.push(`فقرة «${gameLabel}» — عنصر ${iIdx + 1}: لازم يكون فيه ٥ تلميحات بالظبط (clues).`);
            } else {
              item.clues.forEach((clue, cIdx) => {
                if (!isNonEmptyString(clue)) {
                  errors.push(`فقرة «${gameLabel}» — عنصر ${iIdx + 1}، تلميح ${cIdx + 1}: النص فاضي.`);
                }
              });
            }
          });
        }
        break;
      }
      case 'password': {
        if (!Array.isArray(game.items) || game.items.length === 0) {
          errors.push(`فقرة «${gameLabel}»: لازم فيها كلمات (items).`);
        } else {
          game.items.forEach((it, iIdx) => {
            const item = it as Record<string, unknown>;
            if (!item || !isNonEmptyString(item.word)) {
              errors.push(`فقرة «${gameLabel}» — عنصر ${iIdx + 1}: الكلمة (word) فاضية.`);
            }
            if (!item || !Array.isArray(item.forbidden) || item.forbidden.length === 0) {
              errors.push(`فقرة «${gameLabel}» — عنصر ${iIdx + 1}: الكلمات الممنوعة (forbidden) فاضية.`);
            }
          });
        }
        break;
      }
      case 'charades': {
        if (!Array.isArray(game.items) || game.items.length === 0) {
          errors.push(`فقرة «${gameLabel}»: لازم فيها مشاهد (items).`);
        } else {
          game.items.forEach((it, iIdx) => {
            const item = it as Record<string, unknown>;
            if (!item || !isNonEmptyString(item.prompt)) {
              errors.push(`فقرة «${gameLabel}» — عنصر ${iIdx + 1}: المشهد (prompt) فاضي.`);
            }
          });
        }
        break;
      }
      case 'top10': {
        if (!Array.isArray(game.lists) || game.lists.length === 0) {
          errors.push(`فقرة «${gameLabel}»: لازم فيها قوايم (lists).`);
        } else {
          game.lists.forEach((l, lIdx) => {
            const list = l as Record<string, unknown>;
            if (!list || !isNonEmptyString(list.title)) {
              errors.push(`فقرة «${gameLabel}» — قايمة ${lIdx + 1}: العنوان (title) فاضي.`);
            }
            if (!list || !Array.isArray(list.items) || list.items.length !== 10) {
              errors.push(`فقرة «${gameLabel}» — قايمة ${lIdx + 1}: لازم فيها ١٠ عناصر بالظبط (items).`);
            } else {
              list.items.forEach((entry, eIdx) => {
                if (!isNonEmptyString(entry)) {
                  errors.push(`فقرة «${gameLabel}» — قايمة ${lIdx + 1}، مركز ${eIdx + 1}: النص فاضي.`);
                }
              });
            }
          });
        }
        break;
      }
      case 'speed':
      case 'call': {
        if (!Array.isArray(game.items) || game.items.length === 0) {
          errors.push(`فقرة «${gameLabel}»: لازم فيها أسئلة (items).`);
        } else {
          game.items.forEach((it, iIdx) => {
            const item = it as Record<string, unknown>;
            if (!item || !isNonEmptyString(item.q)) {
              errors.push(`فقرة «${gameLabel}» — عنصر ${iIdx + 1}: السؤال (q) فاضي.`);
            }
            if (!item || !isNonEmptyString(item.a)) {
              errors.push(`فقرة «${gameLabel}» — عنصر ${iIdx + 1}: الإجابة (a) فاضية.`);
            }
          });
        }
        break;
      }
      case 'bingo': {
        if (!Array.isArray(game.cards) || game.cards.length < 2) {
          errors.push(`فقرة «${gameLabel}»: لازم فيها كارتين للفريقين (cards).`);
        } else {
          game.cards.forEach((c, cIdx) => {
            const card = c as Record<string, unknown>;
            if (!card || !Array.isArray(card.words) || card.words.length !== 9) {
              errors.push(`فقرة «${gameLabel}» — كارت ${cIdx + 1}: لازم فيه ٩ كلمات بالظبط (words).`);
            }
          });
        }
        if (!Array.isArray(game.calls) || game.calls.length < 9) {
          errors.push(`فقرة «${gameLabel}»: قايمة النداءات (calls) لازم فيها ٩ كلمات على الأقل.`);
        }
        break;
      }
      case 'xo': {
        if (!Array.isArray(game.cells) || game.cells.length !== 9) {
          errors.push(`فقرة «${gameLabel}»: الشبكة لازم فيها ٩ خانات بالظبط (cells).`);
        } else {
          game.cells.forEach((cell, cIdx) => {
            const c = cell as Record<string, unknown>;
            if (!c || !isNonEmptyString(c.q)) {
              errors.push(`فقرة «${gameLabel}» — خانة ${cIdx + 1}: السؤال (q) فاضي.`);
            }
            if (!c || !isNonEmptyString(c.a)) {
              errors.push(`فقرة «${gameLabel}» — خانة ${cIdx + 1}: الإجابة (a) فاضية.`);
            }
          });
        }
        break;
      }
    }
  });

  for (const reqId of REQUIRED_GAME_IDS) {
    if (!foundIds.has(reqId)) {
      errors.push(`الفقرة «${reqId}» ناقصة من الملف.`);
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, errors: [], data: raw as QuestionsDataset };
}

export function parseBulkQA(text: string): { q: string; a: string }[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [q, ...rest] = line.split('|');
      return { q: (q ?? '').trim(), a: rest.join('|').trim() };
    })
    .filter((item) => item.q.length > 0 && item.a.length > 0);
}

export function parseBulkPassword(text: string): { word: string; forbidden: string[] }[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [word, rest] = line.split('|');
      const forbidden = (rest ?? '')
        .split(/[,،]/)
        .map((w) => w.trim())
        .filter(Boolean);
      return { word: (word ?? '').trim(), forbidden };
    })
    .filter((item) => item.word.length > 0 && item.forbidden.length > 0);
}
