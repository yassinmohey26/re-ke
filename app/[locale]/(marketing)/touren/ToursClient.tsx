'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from '@/i18n/navigation';
import { useSearchParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { Tour } from '@/lib/data/tours';
import { getTourStartingPrice } from '@/lib/tour-pricing';
import Image from 'next/image';
import { Pyramid, Waves, Compass, ArrowRight } from 'lucide-react';
import cloudinaryLoader from '@/lib/cloudinaryLoader';
import styles from './ToursClient.module.css';

interface DestinationOption {
  slug: string;
  name: string;
}

interface Props {
  tours: Tour[];
  destinationTourIds?: Record<string, string[]>;
  locale: string;
  heroTitle?: string;
  heroImage?: string;
  destinations?: DestinationOption[];
  translations: {
    heroTitle: string;
    searchWhere: string;
    searchWhereLabel: string;
    searchWherePlaceholder: string;
    searchDate: string;
    searchGuests: string;
    searchBtn: string;
    filterPrice: string;
    filterTypes: string;
    filterDuration: string;
    clearFilters: string;
    sortBy: string;
    sortByDefault: string;
    sortByPriceAsc: string;
    sortByPriceDesc: string;
    sortByDurationAsc: string;
    sortByDurationDesc: string;
    toursFound: string;
    showing: string;
    of: string;
    page: string;
    prev: string;
    next: string;
    typeCultural: string;
    typeSnorkel: string;
    typeSafari: string;
    from: string;
    perPerson: string;
    hours: string;
    persons: string;
    maxGuests: string;
    allDestinations: string;
    inquiry: string;
    categoryCulturalDesc: string;
    categorySnorkelDesc: string;
    categorySafariDesc: string;
    viewTours: string;
    toursWord: string;
  };
}

const PER_PAGE = 12;

const TYPE_MAP: Record<string, string[]> = {
  cultural: ['cultural', 'halbtag', 'ganztag', 'kultur'],
  snorkel: ['wassersport', 'snorkel', 'schnorchel'],
  safari: ['wuesten-safari', 'safari'],
};

const DURATION_MAP: Record<string, [number, number]> = {
  '4h': [0, 4],
  '7h': [4, 7],
  '8h': [7, 8],
  '12h': [8, 12],
  '15h': [12, Infinity],
};

export default function ToursClient({ tours, destinationTourIds = {}, locale, heroTitle, heroImage, destinations = [], translations: t }: Props) {
  const tBook = useTranslations('booking');
  const searchParams = useSearchParams();

  const router = useRouter();

  function getInitParam(key: string): string {
    return searchParams.get(key) || '';
  }

  function getInitSet(key: string): Set<string> {
    return searchParams.get(key) ? new Set(searchParams.get(key)!.split(',')) : new Set();
  }

  const paramsDest = getInitParam('destination');
  const paramsTypes = getInitSet('type');
  const paramsDurations = getInitSet('duration');
  const paramsPriceMin = getInitParam('price_min');
  const paramsPriceMax = getInitParam('price_max');
  const paramsQ = getInitParam('q');
  const paramsOrderby = getInitParam('orderby');

  const [draftDestination, setDraftDestination] = useState(paramsDest);
  const [draftSearch, setDraftSearch] = useState(paramsQ);
  const [guestAdults, setGuestAdults] = useState(2);
  const [guestChildren, setGuestChildren] = useState(0);
  const [guestOpen, setGuestOpen] = useState(false);
  const guestRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [guestPos, setGuestPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [draftTypes, setDraftTypes] = useState<Set<string>>(() => new Set(paramsTypes));
  const [draftDurations, setDraftDurations] = useState<Set<string>>(() => new Set(paramsDurations));
  const [draftPriceMin, setDraftPriceMin] = useState(paramsPriceMin);
  const [draftPriceMax, setDraftPriceMax] = useState(paramsPriceMax);

  const [appliedDestination, setAppliedDestination] = useState(paramsDest);
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedTypes, setAppliedTypes] = useState<Set<string>>(() => new Set(paramsTypes));
  const [appliedDurations, setAppliedDurations] = useState<Set<string>>(new Set());
  const [appliedPriceMin, setAppliedPriceMin] = useState('');
  const [appliedPriceMax, setAppliedPriceMax] = useState('');

  const [sortBy, setSortBy] = useState(paramsOrderby || 'default');
  const [page, setPageState] = useState(() => {
    const p = Number(searchParams.get('page'));
    return p > 0 ? p : 1;
  });
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    price: true,
    types: true,
    duration: true,
  });

  const setPage = useCallback((p: number | ((prev: number) => number)) => {
    setPageState(p);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (appliedDestination) params.set('destination', appliedDestination);
    if (appliedTypes.size > 0) params.set('type', [...appliedTypes].join(','));
    if (appliedDurations.size > 0) params.set('duration', [...appliedDurations].join(','));
    if (appliedPriceMin) params.set('price_min', appliedPriceMin);
    if (appliedPriceMax) params.set('price_max', appliedPriceMax);
    if (appliedSearch) params.set('q', appliedSearch);
    if (sortBy !== 'default') params.set('orderby', sortBy);
    if (page > 1) params.set('page', String(page));
    const qs = params.toString();
    router.replace(`${window.location.pathname}${qs ? '?' + qs : ''}`, { scroll: false });
  }, [page, sortBy, appliedDestination, appliedSearch, appliedTypes, appliedDurations, appliedPriceMin, appliedPriceMax, router]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (guestRef.current && dropdownRef.current && !guestRef.current.contains(t) && !dropdownRef.current.contains(t)) {
        setGuestOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuestOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const toggleGuest = useCallback(() => {
    if (guestOpen) {
      setGuestOpen(false);
      return;
    }
    const el = guestRef.current;
    if (el && !window.matchMedia('(max-width: 600px)').matches) {
      const r = el.getBoundingClientRect();
      setGuestPos({ top: r.bottom + 4, left: r.left, width: r.width });
    } else {
      setGuestPos(null);
    }
    setGuestOpen(true);
  }, [guestOpen]);

  useEffect(() => {
    if (!guestOpen || typeof window === 'undefined') return;
    if (window.matchMedia('(max-width: 600px)').matches) return;
    const update = () => {
      const el = guestRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setGuestPos({ top: r.bottom + 4, left: r.left, width: r.width });
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [guestOpen]);

  const toggleSection = useCallback((key: string) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const toggleDraftType = useCallback((key: string) => {
    setDraftTypes(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      setAppliedTypes(new Set(next));
      return next;
    });
    setPage(1);
  }, [setPage]);

  const toggleDraftDuration = useCallback((key: string) => {
    setDraftDurations(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      setAppliedDurations(new Set(next));
      return next;
    });
    setPage(1);
  }, [setPage]);

  const handleSearch = useCallback(() => {
    setGuestOpen(false);
    setAppliedDestination(draftDestination);
    setAppliedSearch(draftSearch);
    setAppliedTypes(new Set(draftTypes));
    setAppliedDurations(new Set(draftDurations));
    setAppliedPriceMin(draftPriceMin);
    setAppliedPriceMax(draftPriceMax);
    setPage(1);
  }, [draftDestination, draftSearch, draftTypes, draftDurations, draftPriceMin, draftPriceMax]);

  const hasActiveFilters = appliedDestination !== '' || appliedTypes.size > 0 || appliedDurations.size > 0 || appliedSearch.length > 0 || appliedPriceMin !== '' || appliedPriceMax !== '';

  const clearAllFilters = useCallback(() => {
    setDraftDestination('');
    setDraftSearch('');
    setDraftTypes(new Set());
    setDraftDurations(new Set());
    setDraftPriceMin('');
    setDraftPriceMax('');
    setAppliedDestination('');
    setAppliedSearch('');
    setAppliedTypes(new Set());
    setAppliedDurations(new Set());
    setAppliedPriceMin('');
    setAppliedPriceMax('');
    setPage(1);
  }, []);

  const startingPrices = useMemo(() => new Map(tours.map(tour => [tour.id, getTourStartingPrice({
    basePrice: tour.price,
    maxGuests: tour.maxGuests,
    discount: tour.discount,
    baseDescription: tour.rawDescription,
    participantPrices: tour.participantPrices,
  })])), [tours]);

  const filtered = useMemo(() => {
    let result = [...tours];

    if (appliedDestination && appliedDestination !== 'hurghada') {
      const destination = destinations.find(item => item.slug === appliedDestination);
      const selectedIds = destination ? destinationTourIds[destination.slug] : undefined;
      result = selectedIds
        ? result.filter(tour => selectedIds.includes(tour.id))
        : result.filter(tour => tour.destinationSlug === appliedDestination);
    } else if (appliedDestination === 'hurghada') {
      const destination = destinations.find(item => item.slug === 'hurghada');
      const selectedIds = destination ? destinationTourIds[destination.slug] : undefined;
      if (selectedIds) result = result.filter(tour => selectedIds.includes(tour.id));
    }

    if (appliedSearch) {
      const q = appliedSearch.toLowerCase();
      result = result.filter(
        tour =>
          tour.name.toLowerCase().includes(q) ||
          tour.destination.toLowerCase().includes(q) ||
          tour.categoryLabel.toLowerCase().includes(q)
      );
    }

    if (appliedTypes.size > 0) {
      const allowedCategories = new Set<string>();
      for (const key of appliedTypes) {
        const cats = TYPE_MAP[key];
        if (cats) cats.forEach(c => allowedCategories.add(c));
      }
      result = result.filter(tour => allowedCategories.has(tour.category));
    }

    if (appliedDurations.size > 0) {
      result = result.filter(tour => {
        const hours = tour.durationHours;
        for (const key of appliedDurations) {
          const range = DURATION_MAP[key];
          if (range && hours >= range[0] && hours < range[1]) return true;
        }
        return false;
      });
    }

    const minVal = appliedPriceMin !== '' ? parseFloat(appliedPriceMin) : null;
    const maxVal = appliedPriceMax !== '' ? parseFloat(appliedPriceMax) : null;
    if (minVal !== null || maxVal !== null) {
      result = result.filter(tour => {
        const price = startingPrices.get(tour.id)?.price;
        if (price == null) return false;
        if (minVal !== null && price < minVal) return false;
        if (maxVal !== null && price > maxVal) return false;
        return true;
      });
    }

    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => (startingPrices.get(a.id)?.price ?? Infinity) - (startingPrices.get(b.id)?.price ?? Infinity));
        break;
      case 'price-desc':
        result.sort((a, b) => (startingPrices.get(b.id)?.price ?? -Infinity) - (startingPrices.get(a.id)?.price ?? -Infinity));
        break;
      case 'duration-asc':
        result.sort((a, b) => a.durationHours - b.durationHours);
        break;
      case 'duration-desc':
        result.sort((a, b) => b.durationHours - a.durationHours);
        break;
    }

    return result;
  }, [tours, startingPrices, appliedSearch, appliedDestination, sortBy, appliedTypes, appliedDurations, appliedPriceMin, appliedPriceMax]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const categoryCounts = useMemo(() => {
    const countFor = (key: string): number => {
      const cats = TYPE_MAP[key];
      if (!cats) return 0;
      const allowed = new Set(cats);
      return tours.reduce((n, tour) => n + (allowed.has(tour.category) ? 1 : 0), 0);
    };
    return {
      cultural: countFor('cultural'),
      snorkel: countFor('snorkel'),
      safari: countFor('safari'),
    };
  }, [tours]);

  const categoryCards = [
    {
      key: 'cultural',
      image: 'https://res.cloudinary.com/sx85slkf/image/upload/v1784360310/hurghada-reiseplaner/tours/vqqsp7ra8teoydmm6yfn.jpg',
      title: t.typeCultural,
      desc: t.categoryCulturalDesc,
      count: categoryCounts.cultural,
      Icon: Pyramid,
    },
    {
      key: 'snorkel',
      image: 'https://res.cloudinary.com/sx85slkf/image/upload/v1784552895/hurghada-reiseplaner/tours/ittvyyrxy2bdegnpu7x7.jpg',
      title: t.typeSnorkel,
      desc: t.categorySnorkelDesc,
      count: categoryCounts.snorkel,
      Icon: Waves,
    },
    {
      key: 'safari',
      image: 'https://res.cloudinary.com/sx85slkf/image/upload/v1784566865/hurghada-reiseplaner/tours/ppnoc8ywf1n43zu4ophl.jpg',
      title: t.typeSafari,
      desc: t.categorySafariDesc,
      count: categoryCounts.safari,
      Icon: Compass,
    },
  ];

  return (
    <div className={styles.wrapper}>
      {/* Hero */}
      <div className={styles.hero} style={heroImage ? { backgroundImage: `url(${heroImage})` } : undefined}>
        <div className={styles.heroOverlay} />
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>{heroTitle || t.heroTitle}</h1>
          <div className={styles.searchBar}>
            <div className={styles.searchField}>
              <span className={styles.searchLabel}>{t.searchWhereLabel}</span>
              <select
                className={styles.searchInput}
                value={draftDestination}
                onChange={e => setDraftDestination(e.target.value)}
              >
                <option value="">{t.allDestinations}</option>
                {destinations.map(d => (
                  <option key={d.slug} value={d.slug}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className={styles.searchField}>
              <span className={styles.searchLabel}>{t.searchDate}</span>
              <input
                type="date"
                className={styles.searchInput}
              />
            </div>
            <div
              className={`${styles.searchField} ${styles.guestsField}${guestOpen ? ` ${styles.guestsFieldOpen}` : ''}`}
              ref={guestRef}
              style={{ position: 'relative' }}
            >
              <span className={styles.searchLabel}>{t.searchGuests}</span>
              <button
                type="button"
                className={styles.guestTrigger}
                onClick={toggleGuest}
                aria-haspopup="dialog"
                aria-expanded={guestOpen}
              >
                <span>{guestAdults + guestChildren} {t.persons}</span>
                <svg width="10" height="6" viewBox="0 0 10 6" fill="none" style={{ transform: guestOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                  <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <button className={styles.searchBtn} aria-label={t.searchBtn} onClick={handleSearch}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
            </button>
          </div>
          {mounted && guestOpen && createPortal(
            <>
              <div className={styles.guestBackdrop} onClick={() => setGuestOpen(false)} />
              <div
                ref={dropdownRef}
                className={styles.guestDropdown}
                style={guestPos ? { position: 'fixed', top: guestPos.top, left: guestPos.left, width: guestPos.width } : undefined}
              >
                <div className={styles.guestRow}>
                  <span className={styles.guestLabel}>
                    <span>{tBook('adults')}</span>
                  </span>
                  <div className={styles.guestStepper} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button type="button" className={styles.guestBtn} onClick={() => setGuestAdults(Math.max(1, guestAdults - 1))}>−</button>
                    <span className={styles.guestValue}>{guestAdults}</span>
                    <button type="button" className={styles.guestBtn} onClick={() => setGuestAdults(guestAdults + 1)}>+</button>
                  </div>
                </div>
                <div className={styles.guestRow}>
                  <span className={styles.guestLabel}>
                    <span>{tBook('children')}</span>
                  </span>
                  <div className={styles.guestStepper} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button type="button" className={styles.guestBtn} onClick={() => setGuestChildren(Math.max(0, guestChildren - 1))}>−</button>
                    <span className={styles.guestValue}>{guestChildren}</span>
                    <button type="button" className={styles.guestBtn} onClick={() => setGuestChildren(guestChildren + 1)}>+</button>
                  </div>
                </div>
                <button type="button" className={styles.guestDone} onClick={() => setGuestOpen(false)}>Fertig</button>
              </div>
            </>,
            document.body
          )}
        </div>
        {destinations.length > 0 && (
          <div className={styles.destChips}>
            {destinations.map(d => {
              const isActive = appliedDestination === d.slug;
              return (
                <button
                  key={d.slug}
                  className={`${styles.destChip} ${isActive ? styles.destChipActive : ''}`}
                  onClick={() => {
                    if (isActive) {
                      setDraftDestination('');
                      setAppliedDestination('');
                    } else {
                      setDraftDestination(d.slug);
                      setAppliedDestination(d.slug);
                    }
                    setPage(1);
                  }}
                >
                  {d.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Category Cards */}
      <div className={styles.categories}>
        <div className={styles.categoriesInner}>
          {categoryCards.map((card, index) => (
            <button
              key={card.key}
              className={`${styles.categoryCard} ${styles[`categoryCard${index + 1}`]}`}
              onClick={() => toggleDraftType(card.key)}
              aria-label={card.title}
              >
                <Image
                src={card.image}
                alt={card.title}
                className={styles.categoryImg}
                fill
                sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw"
                loader={cloudinaryLoader}
                />
              <span className={styles.categoryJourneyNumber}>0{index + 1}</span>
              <div className={styles.categoryOverlay} />
              <div className={styles.categoryIconWrap}>
                <card.Icon className={styles.categoryIcon} size={18} strokeWidth={2.4} />
              </div>
              <div className={styles.categoryContent}>
                <h3 className={styles.categoryTitle}>{card.title}</h3>
                <p className={styles.categoryDesc}>{card.desc}</p>
                <div className={styles.categoryFooter}>
                  <span className={styles.categoryBtn}>
                    <span>{t.viewTours}</span>
                    <ArrowRight className={styles.categoryBtnArrow} size={15} strokeWidth={2.2} />
                  </span>
                  <span className={styles.categoryCount}>{card.count} {t.toursWord}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div className={styles.container}>
        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <FilterSection
            title={t.filterTypes}
            open={openSections.types}
            onToggle={() => toggleSection('types')}
          >
            <CheckboxItem label={t.typeCultural} checked={draftTypes.has('cultural')} onChange={() => toggleDraftType('cultural')} />
            <CheckboxItem label={t.typeSnorkel} checked={draftTypes.has('snorkel')} onChange={() => toggleDraftType('snorkel')} />
            <CheckboxItem label={t.typeSafari} checked={draftTypes.has('safari')} onChange={() => toggleDraftType('safari')} />
          </FilterSection>

          <FilterSection
            title={t.filterDuration}
            open={openSections.duration}
            onToggle={() => toggleSection('duration')}
          >
            <CheckboxItem label="0–4 h" checked={draftDurations.has('4h')} onChange={() => toggleDraftDuration('4h')} />
            <CheckboxItem label="4–7 h" checked={draftDurations.has('7h')} onChange={() => toggleDraftDuration('7h')} />
            <CheckboxItem label="7–8 h" checked={draftDurations.has('8h')} onChange={() => toggleDraftDuration('8h')} />
            <CheckboxItem label="8–12 h" checked={draftDurations.has('12h')} onChange={() => toggleDraftDuration('12h')} />
            <CheckboxItem label="12+ h" checked={draftDurations.has('15h')} onChange={() => toggleDraftDuration('15h')} />
          </FilterSection>

          <FilterSection
            title={t.filterPrice}
            open={openSections.price}
            onToggle={() => toggleSection('price')}
          >
            <div className={styles.priceRange}>
              <div className={styles.priceField}>
                <span className={styles.priceFieldLabel}>€ Min</span>
                <input
                  type="number"
                  min={0}
                  className={styles.priceInput}
                  value={draftPriceMin}
                  onChange={e => {
                    setDraftPriceMin(e.target.value);
                    setAppliedPriceMin(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <span className={styles.priceDash}>–</span>
              <div className={styles.priceField}>
                <span className={styles.priceFieldLabel}>€ Max</span>
                <input
                  type="number"
                  min={0}
                  className={styles.priceInput}
                  value={draftPriceMax}
                  onChange={e => {
                    setDraftPriceMax(e.target.value);
                    setAppliedPriceMax(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>
          </FilterSection>
        </aside>

        {/* Right content */}
        <div className={styles.content}>
          {/* Toolbar */}
          <div className={styles.toolbar}>
            <div className={styles.toolbarLeft}>
              <span className={styles.resultCount}>
                {filtered.length} {t.toursFound}
              </span>
              {hasActiveFilters && (
                <button className={styles.clearBtn} onClick={clearAllFilters}>
                  {t.clearFilters}
                </button>
              )}
            </div>
            <div className={styles.toolbarRight}>
              <label className={styles.sortLabel}>{t.sortBy}:</label>
              <select
                className={styles.sortSelect}
                value={sortBy}
                onChange={e => { setSortBy(e.target.value); setPage(1); }}
              >
                <option value="default">{t.sortByDefault}</option>
                <option value="price-asc">{t.sortByPriceAsc}</option>
                <option value="price-desc">{t.sortByPriceDesc}</option>
                <option value="duration-asc">{t.sortByDurationAsc}</option>
                <option value="duration-desc">{t.sortByDurationDesc}</option>
              </select>
            </div>
          </div>

          {/* Card grid */}
          {paged.length === 0 ? (
            <p className={styles.noResults}>{t.showing} 0 {t.toursFound}</p>
          ) : (
            <div className={styles.grid}>
              {paged.map(tour => {
                const displayPrice = startingPrices.get(tour.id);
                return (
                <Link key={tour.slug} href={`/touren/${tour.slug}`} className={styles.card}>
                  <div className={styles.cardImgWrap}>
                    {tour.images?.[0] && (
                      <Image
                        src={tour.images[0]}
                        alt={tour.name}
                        className={styles.cardImg}
                        fill
                        sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 25vw"
                        loader={tour.images[0].includes('cloudinary.com') ? cloudinaryLoader : undefined}
                      />
                    )}
                    {displayPrice?.discountPercent && (
                      <span className={styles.saleBadge}>-{displayPrice.discountPercent}%</span>
                    )}
                  </div>
                  <div className={styles.cardBody}>
                    <p className={styles.cardLocation}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      {tour.destination || 'Hurghada'}
                    </p>
                    <h3 className={styles.cardTitle}>{tour.name}</h3>
                    <div className={styles.cardMeta}>
                      <span className={styles.metaItem}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                        {tour.duration || `${tour.durationHours} ${t.hours}`}
                      </span>
                      <span className={styles.metaItem}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                        {t.maxGuests} {tour.maxGuests} {t.persons}
                      </span>
                    </div>
                    <div className={styles.cardPrice}>
                      {displayPrice ? (
                        displayPrice.hasSale ? (
                          <>
                            <span className={styles.priceLabel}>{t.from} </span>
                            <span className={styles.oldPrice}>€{displayPrice.original.toFixed(2)}</span>{' '}
                            <span className={styles.salePrice}>€{displayPrice.price.toFixed(2)}</span>
                            <span className={styles.priceUnit}> /{t.perPerson}</span>
                          </>
                        ) : (
                          <>
                            <span className={styles.priceLabel}>{t.from} </span>
                            <span className={styles.priceValue}>€{displayPrice.price.toFixed(2)}</span>
                            <span className={styles.priceUnit}> /{t.perPerson}</span>
                          </>
                        )
                      ) : (
                        <span className={styles.priceLabel}>{t.from} {t.inquiry}</span>
                      )}
                    </div>
                  </div>
                </Link>
              );})}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button
                className={styles.pageBtn}
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
              >
                {t.prev}
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`${styles.pageBtn} ${p === page ? styles.pageBtnActive : ''}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className={styles.pageBtn}
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
              >
                {t.next}
              </button>
            </div>
          )}
          <p className={styles.paginationInfo}>
            {t.showing} {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} {t.of} {filtered.length} {t.toursFound}
          </p>
        </div>
      </div>
    </div>
  );
}

function FilterSection({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.filterSection}>
      <button className={styles.filterHeader} onClick={onToggle}>
        <span>{title}</span>
        <svg
          width="12" height="7" viewBox="0 0 12 7" fill="none"
          className={open ? styles.chevronOpen : styles.chevron}
        >
          <path d="M1 1L6 6L11 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      {open && <div className={styles.filterBody}>{children}</div>}
    </div>
  );
}

function CheckboxItem({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className={styles.checkboxItem}>
      <input
        type="checkbox"
        className={styles.checkboxInput}
        checked={checked}
        onChange={onChange}
      />
      <span className={styles.checkboxMark} />
      <span className={styles.checkboxLabel}>{label}</span>
    </label>
  );
}
