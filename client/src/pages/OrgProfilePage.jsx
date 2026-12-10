import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Users, Mail, Calendar, CheckCircle2, Globe } from 'lucide-react';
import { AdoraCard, GhostButton, TagBadge } from '../components/ui';
import EventCard from '../components/EventCard';
import { useApp } from '../context/AppContext';

export default function OrgProfilePage() {
  const { slug } = useParams();
  const { orgs, events, categories } = useApp();

  const approvedOrgs = orgs.filter((o) => o.status === 'approved');
  const org = orgs.find((o) => o.slug === slug) || approvedOrgs[0];

  if (!org) {
    return (
      <div className="px-4 sm:px-6 pt-12">
        <div className="mx-auto max-w-page">
          <AdoraCard className="text-center py-14">
            <h1 className="font-display text-[28px] font-bold text-plum">UKM tidak ditemukan</h1>
            <div className="mt-6">
              <GhostButton to="/events">Kembali ke Explore</GhostButton>
            </div>
          </AdoraCard>
        </div>
      </div>
    );
  }

  const orgEvents = events.filter((e) => e.org_id === org.id && e.status === 'published');

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-8">
      <div className="mx-auto max-w-page space-y-10">
        {/* UKM Switcher strip */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-medium text-slate mr-1">Direktori UKM:</span>
          {approvedOrgs.map((item) => (
            <Link
              key={item.id}
              to={`/orgs/${item.slug}`}
              className={`rounded-pill border px-3.5 py-1.5 text-[14px] font-medium transition-colors ${
                item.slug === org.slug
                  ? 'border-violet text-plum bg-white'
                  : 'border-pearl text-charcoal hover:border-charcoal'
              }`}
            >
              {item.name}
            </Link>
          ))}
        </div>

        {/* Profile Hero Card */}
        <div className="overflow-hidden rounded-card-sm sm:rounded-card border border-pearl bg-white">
          <div className="adora-painterly h-28 sm:h-36 px-5 sm:px-8 flex items-end pb-4">
            <div className="relative z-10 flex flex-wrap items-center gap-2">
              <TagBadge tone={org.accent || 'cyan'}>{org.shortName}</TagBadge>
              {org.status === 'approved' ? (
                <TagBadge tone="lime">Terverifikasi</TagBadge>
              ) : (
                <TagBadge tone="warning">Menunggu Verifikasi</TagBadge>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-8 lg:p-10 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <h1 className="font-display text-[32px] sm:text-[44px] font-bold leading-[1.1] text-plum">
                  {org.name}
                </h1>
                <p className="text-[16px] sm:text-[18px] leading-[1.6] text-charcoal">
                  {org.description}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-3 shrink-0 lg:w-64">
                <div className="rounded-[20px] border border-pearl px-4 py-3 flex items-center gap-3">
                  <Users className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal" />
                  <div>
                    <p className="text-[12px] text-slate">Anggota Aktif</p>
                    <p className="text-[15px] font-semibold text-plum">{org.members_count} mahasiswa</p>
                  </div>
                </div>
                <div className="rounded-[20px] border border-pearl px-4 py-3 flex items-center gap-3">
                  <Calendar className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal" />
                  <div>
                    <p className="text-[12px] text-slate">Berdiri Sejak</p>
                    <p className="text-[15px] font-semibold text-plum">{org.founded_year}</p>
                  </div>
                </div>
                <div className="rounded-[20px] border border-pearl px-4 py-3 flex items-center gap-3 col-span-2 sm:col-span-1">
                  <CheckCircle2 className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal" />
                  <div>
                    <p className="text-[12px] text-slate">Total Event</p>
                    <p className="text-[15px] font-semibold text-plum">{orgEvents.length} dipublikasikan</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-pearl flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px] text-slate">
              <span className="inline-flex items-center gap-2">
                <Mail className="h-4 w-4 stroke-[1.5] text-charcoal" />
                {org.email}
              </span>
              <span className="inline-flex items-center gap-2">
                <Globe className="h-4 w-4 stroke-[1.5] text-charcoal" />
                Instagram {org.instagram}
              </span>
            </div>
          </div>
        </div>

        {/* Events by this UKM */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-[28px] sm:text-[34px] font-bold text-plum">
                Event dari {org.name}
              </h2>
              <p className="mt-1 text-[15px] text-slate">
                Semua kegiatan yang sedang dibuka maupun arsip terbaru.
              </p>
            </div>
            <GhostButton to="/events">Lihat Semua Event Kampus</GhostButton>
          </div>

          {orgEvents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {orgEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  category={categories.find((c) => c.id === event.category_id)}
                  org={org}
                />
              ))}
            </div>
          ) : (
            <AdoraCard className="text-center py-12">
              <p className="text-[16px] text-slate">
                Belum ada event yang dipublikasikan oleh {org.name}.
              </p>
            </AdoraCard>
          )}
        </section>
      </div>
    </div>
  );
}
