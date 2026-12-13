import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { AdoraCard, GhostButton, SquiggleWord } from '../components/ui';
import EventCard from '../components/EventCard';
import { useApp } from '../context/AppContext';

export default function ExplorePage() {
  const { events, categories, orgs } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [selectedOrg, setSelectedOrg] = useState(searchParams.get('org') || 'all');
  const [availability, setAvailability] = useState('all');

  const approvedOrgs = orgs.filter((o) => o.status === 'approved');
  const approvedOrgIds = new Set(approvedOrgs.map((o) => o.id));
  const publishedEvents = events.filter(
    (e) => e.status === 'published' && approvedOrgIds.has(e.org_id)
  );

  const filtered = useMemo(() => {
    return publishedEvents.filter((event) => {
      const cat = categories.find((c) => c.id === event.category_id);
      const org = orgs.find((o) => o.id === event.org_id);
      const q = query.trim().toLowerCase();

      const matchesQuery =
        !q ||
        event.title.toLowerCase().includes(q) ||
        event.location.toLowerCase().includes(q) ||
        (org?.name.toLowerCase().includes(q) ?? false);

      const matchesCat = selectedCategory === 'all' || cat?.slug === selectedCategory;
      const matchesOrg = selectedOrg === 'all' || org?.slug === selectedOrg;
      const isAvailable = event.registered_count < event.quota;
      const matchesAvail =
        availability === 'all' ||
        (availability === 'available' && isAvailable) ||
        (availability === 'full' && !isAvailable);

      return matchesQuery && matchesCat && matchesOrg && matchesAvail;
    });
  }, [publishedEvents, categories, orgs, query, selectedCategory, selectedOrg, availability]);

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedOrg('all');
    setAvailability('all');
    setSearchParams({});
  };

  const handleCategoryPick = (slug) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-8">
      <div className="mx-auto max-w-page space-y-8">
        {/* Header */}
        <div className="max-w-2xl">
          <h1 className="font-display text-[36px] sm:text-[48px] font-bold leading-[1.1] text-plum">
            Explore <SquiggleWord color="#bcf2ff">event</SquiggleWord> kampus
          </h1>
          <p className="mt-3 text-[16px] sm:text-[18px] text-slate">
            Cari kegiatan dari seluruh UKM terverifikasi, filter berdasarkan kategori, dan amankan
            e-tiket QR gratis.
          </p>
        </div>

        {/* Filter Bar Card */}
        <AdoraCard className="!p-5 sm:!p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="md:col-span-6 relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 stroke-[1.5] text-slate" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul event, lokasi, atau nama UKM..."
                className="adora-input !pl-11"
              />
            </div>

            {/* UKM Select */}
            <div className="md:col-span-3">
              <select
                value={selectedOrg}
                onChange={(e) => setSelectedOrg(e.target.value)}
                aria-label="Filter UKM"
                className="adora-input"
              >
                <option value="all">Semua UKM</option>
                {approvedOrgs.map((org) => (
                  <option key={org.id} value={org.slug}>
                    {org.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Availability Select */}
            <div className="md:col-span-3">
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                aria-label="Filter kuota"
                className="adora-input"
              >
                <option value="all">Semua Status Kuota</option>
                <option value="available">Kuota Tersedia</option>
                <option value="full">Penuh (Waitlist)</option>
              </select>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate mr-1">
                <SlidersHorizontal className="h-3.5 w-3.5 stroke-[1.5]" />
                Kategori:
              </span>
              <button
                type="button"
                onClick={() => handleCategoryPick('all')}
                className={`rounded-pill border px-3.5 py-1.5 text-[14px] font-medium transition-colors ${
                  selectedCategory === 'all'
                    ? 'border-violet text-plum bg-white'
                    : 'border-pearl text-charcoal hover:border-charcoal'
                }`}
              >
                Semua
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryPick(cat.slug)}
                  className={`rounded-pill border px-3.5 py-1.5 text-[14px] font-medium transition-colors ${
                    selectedCategory === cat.slug
                      ? 'border-violet text-plum bg-white'
                      : 'border-pearl text-charcoal hover:border-charcoal'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {(query || selectedCategory !== 'all' || selectedOrg !== 'all' || availability !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-[14px] font-medium text-slate hover:text-plum"
              >
                <RotateCcw className="h-3.5 w-3.5 stroke-[1.5]" />
                Reset filter
              </button>
            )}
          </div>
        </AdoraCard>

        {/* Results Count */}
        <div className="flex items-center justify-between text-[15px] text-slate">
          <span>
            Menampilkan <strong className="font-semibold text-plum">{filtered.length}</strong> event
          </span>
        </div>

        {/* Event Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                category={categories.find((c) => c.id === event.category_id)}
                org={orgs.find((o) => o.id === event.org_id)}
              />
            ))}
          </div>
        ) : (
          <AdoraCard className="text-center py-14">
            <h2 className="font-display text-[24px] font-bold text-plum">
              Tidak ada event yang cocok
            </h2>
            <p className="mt-2 text-[16px] text-slate">
              Coba ubah kata kunci pencarian atau reset filter kategori.
            </p>
            <div className="mt-6">
              <GhostButton onClick={resetFilters}>Tampilkan Semua Event</GhostButton>
            </div>
          </AdoraCard>
        )}
      </div>
    </div>
  );
}
