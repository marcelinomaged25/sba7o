import bankImg from './games/bank.jpg';
import whoamiImg from './games/whoami.jpg';
import passwordImg from './games/password.jpg';
import charadesImg from './games/charades.jpg';
import top10Img from './games/top10.jpg';
import speedImg from './games/speed.jpg';
import bingoImg from './games/bingo.jpg';
import xoImg from './games/xo.jpg';
import callImg from './games/call.jpg';
import type { GameId } from '../types/game';

export const GAME_IMAGES: Record<GameId, string> = {
  bank: bankImg,
  whoami: whoamiImg,
  password: passwordImg,
  charades: charadesImg,
  top10: top10Img,
  speed: speedImg,
  bingo: bingoImg,
  xo: xoImg,
  call: callImg,
};

export const GAME_META: Record<
  GameId,
  { number: string; tag: string; blurb: string }
> = {
  bank: {
    number: '01',
    tag: 'مخاطرة ونقاط',
    blurb: 'جاوب أسئلة سريعة وقرّر: تثبّت رصيد الخزنة ولا تكمّل وتخاطر؟',
  },
  whoami: {
    number: '02',
    tag: '٥ تلميحات',
    blurb: 'خمّن الشخصية الكتابية من أول تلميح عشان تاخد أعلى نقاط.',
  },
  password: {
    number: '03',
    tag: 'وصف وسرعة',
    blurb: 'اوصف كلمة السر لفريقك في ٦٠ ثانية من غير ما تنطق الممنوعات.',
  },
  charades: {
    number: '04',
    tag: 'تمثيل صامت',
    blurb: 'مثّل المشهد بالحركة فقط من غير ولا كلمة قبل ما الوقت يخلص.',
  },
  top10: {
    number: '05',
    tag: 'قوايم مرتبة',
    blurb: 'اختار المركز وسمّي اللي فيه، من نقطة واحدة لحد ١٠ نقاط.',
  },
  speed: {
    number: '06',
    tag: '٦٠ ثانية',
    blurb: 'أسئلة كتابية سريعة ورا بعض، إجابة واحدة ومفيش وقت للتفكير.',
  },
  bingo: {
    number: '07',
    tag: 'كروت ٣×٣',
    blurb: 'اسحب الكلمات وعلّم على الكارت، وأول فريق يكمّل خط يكسب.',
  },
  xo: {
    number: '08',
    tag: 'شبكة الأنبياء',
    blurb: 'جاوب صح عشان تاخد الخانة، وتلاتة في صف يدوك ١٠ نقاط بونص.',
  },
  call: {
    number: '09',
    tag: 'المفاجأة',
    blurb: 'سؤال صعب وتخمين سري من الفريقين، والأقرب للإجابة يكسب ١٠ نقاط.',
  },
};
