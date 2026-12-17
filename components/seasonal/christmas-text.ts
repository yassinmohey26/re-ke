// Holiday copy for the Christmas decorations, kept here (not in
// messages/*.json) so the whole season can be removed in one place.
type Copy = { short: string; banner: string; bannerLink: string; badge: string };

const COPY: Record<string, Copy> = {
  de: { short: 'Frohe Festtage!', banner: 'Frohe Festtage! Festtagstouren für Weihnachten & Silvester jetzt buchen', bannerLink: 'Ansehen', badge: 'Festtags-Tipp' },
  en: { short: 'Happy Holidays!', banner: "Happy Holidays! Book your Christmas & New Year's Eve tours now", bannerLink: 'View tours', badge: 'Holiday pick' },
  ru: { short: 'С праздниками!', banner: 'С праздниками! Бронируйте экскурсии на Рождество и Новый год', bannerLink: 'Смотреть', badge: 'Праздничный выбор' },
  ar: { short: 'أعياد سعيدة!', banner: 'أعياد سعيدة! احجز رحلات الكريسماس ورأس السنة الآن', bannerLink: 'شاهد الرحلات', badge: 'اختيار الأعياد' },
  fr: { short: 'Joyeuses fêtes !', banner: 'Joyeuses fêtes ! Réservez vos excursions de Noël et du Nouvel An', bannerLink: 'Voir', badge: 'Coup de cœur des fêtes' },
  hu: { short: 'Boldog ünnepeket!', banner: 'Boldog ünnepeket! Foglalja le karácsonyi és szilveszteri túráit most', bannerLink: 'Megnézem', badge: 'Ünnepi tipp' },
};

export function getChristmasCopy(locale: string): Copy {
  return COPY[locale] ?? COPY.de;
}
