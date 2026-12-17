// Holiday copy for the Christmas decorations, kept here (not in
// messages/*.json) so the whole season can be removed in one place.
type Copy = {
  short: string;
  banner: string;
  bannerLink: string;
  badge: string;
  footer: string;
  countdown: string;
  countdownLink: string;
  units: [string, string, string];
  newYear: string;
};

const COPY: Record<string, Copy> = {
  de: { short: 'Frohe Festtage!', banner: 'Frohe Festtage! Festtagstouren für Weihnachten & Silvester jetzt buchen', bannerLink: 'Ansehen', badge: 'Festtags-Tipp',
    footer: 'Frohe Festtage und ein gutes neues Jahr 2027!', countdown: 'Noch bis Silvester:', countdownLink: 'Silvestertouren ansehen', units: ['Tage', 'Std', 'Min'], newYear: 'Frohes neues Jahr 2027!' },
  en: { short: 'Happy Holidays!', banner: "Happy Holidays! Book your Christmas & New Year's Eve tours now", bannerLink: 'View tours', badge: 'Holiday pick',
    footer: 'Happy Holidays and a happy New Year 2027!', countdown: 'Countdown to New Year:', countdownLink: "New Year's tours", units: ['days', 'hrs', 'min'], newYear: 'Happy New Year 2027!' },
  ru: { short: 'С праздниками!', banner: 'С праздниками! Бронируйте экскурсии на Рождество и Новый год', bannerLink: 'Смотреть', badge: 'Праздничный выбор',
    footer: 'С праздниками и с Новым 2027 годом!', countdown: 'До Нового года:', countdownLink: 'Новогодние экскурсии', units: ['дн.', 'ч', 'мин'], newYear: 'С Новым 2027 годом!' },
  ar: { short: 'أعياد سعيدة!', banner: 'أعياد سعيدة! احجز رحلات الكريسماس ورأس السنة الآن', bannerLink: 'شاهد الرحلات', badge: 'اختيار الأعياد',
    footer: 'أعياد سعيدة وعام جديد سعيد 2027!', countdown: 'باقي على رأس السنة:', countdownLink: 'رحلات رأس السنة', units: ['يوم', 'ساعة', 'دقيقة'], newYear: 'عام سعيد 2027!' },
  fr: { short: 'Joyeuses fêtes !', banner: 'Joyeuses fêtes ! Réservez vos excursions de Noël et du Nouvel An', bannerLink: 'Voir', badge: 'Coup de cœur des fêtes',
    footer: 'Joyeuses fêtes et bonne année 2027 !', countdown: 'Avant le Nouvel An :', countdownLink: 'Excursions du Nouvel An', units: ['j', 'h', 'min'], newYear: 'Bonne année 2027 !' },
  hu: { short: 'Boldog ünnepeket!', banner: 'Boldog ünnepeket! Foglalja le karácsonyi és szilveszteri túráit most', bannerLink: 'Megnézem', badge: 'Ünnepi tipp',
    footer: 'Boldog ünnepeket és boldog új évet 2027!', countdown: 'Szilveszterig:', countdownLink: 'Szilveszteri túrák', units: ['nap', 'óra', 'perc'], newYear: 'Boldog új évet 2027!' },
};

export function getChristmasCopy(locale: string): Copy {
  return COPY[locale] ?? COPY.de;
}
