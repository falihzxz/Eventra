import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, QrCode, Users, CheckCircle2, Sparkles, ArrowUpRight, Server } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  SquiggleWord,
  PrimaryButton,
  GhostButton,
  TagBadge,
  AdoraCard,
} from '../components/ui';
import EventCard from '../components/EventCard';
import { useApp } from '../context/AppContext';

export default function LandingPage() {
  const { events, categories, orgs, activeServer } = useApp();

  const approvedOrgs = orgs.filter((o) => o.status === 'approved');
  const approvedOrgIds = new Set(approvedOrgs.map((o) => o.id));
  const publishedEvents = events.filter(
    (e) => e.status === 'published' && approvedOrgIds.has(e.org_id)
  );
  const featuredEvents = publishedEvents.slice(0, 3);

  const getCategory = (id) => categories.find((c) => c.id === id);
  const getOrg = (id) => orgs.find((o) => o.id === id);

  return (
    <div className="space-y-16 sm:space-y-20 pb-8">
      {/* 1. HERO SECTION — Centered stack on Pure White */}
      <section className="px-4 sm:px-6 pt-10 sm:pt-16">
        <div className="mx-auto max-w-page text-center">
          <div className="inline-flex justify-center">
            <TagBadge tone="cyan">Platform Event & E-Tiket QR Kampus</TagBadge>
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl font-display text-[40px] xs:text-[44px] sm:text-[58px] lg:text-[68px] font-bold leading-[1.08] tracking-tight2 text-plum">
            Temukan <SquiggleWord color="#ffaae6">event</SquiggleWord> kampus yang bikin kamu
            berkembang
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-[17px] sm:text-[20px] leading-[1.6] text-slate">
            Jelajahi seminar, workshop, lomba, hingga konser dari berbagai UKM. Daftar dalam satu
            klik, terima e-tiket QR instan, dan check-in tanpa antre panjang.
          </p>

          {/* Dual Button Row: 1 Electric Violet CTA + 1 Ghost Button */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <PrimaryButton to="/events" className="px-6 py-3">
              <span>Jelajahi Event</span>
              <ArrowRight className="h-4 w-4 stroke-[1.5]" />
            </PrimaryButton>
            <GhostButton to="/dashboard" className="px-6 py-3">
              <span>Kelola Event UKM</span>
            </GhostButton>
          </div>
        </div>

        {/* 2. PRODUCT SHOWCASE FRAME — Oversized 64px radius sitting on painterly wash */}
        <div className="mx-auto mt-12 sm:mt-16 max-w-page">
          <div className="adora-painterly rounded-[36px] sm:rounded-frame p-4 sm:p-8 lg:p-10">
            <div className="relative z-10 rounded-[26px] sm:rounded-card border border-pearl bg-white p-5 sm:p-8 lg:p-10">
              {/* Mockup Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-pearl">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full bg-cyan shrink-0" />
                  <span className="h-2.5 w-2.5 rounded-full bg-limepop shrink-0" />
                  <span className="h-2.5 w-2.5 rounded-full bg-magenta shrink-0" />
                  <span className="ml-1 font-mono text-[12px] sm:text-[13px] text-slate truncate">
                    eventra.kampus.ac.id/dashboard
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <TagBadge tone="lime">ALB · {activeServer.hostname} aktif</TagBadge>
                </div>
              </div>

              {/* Mockup Body: Dashboard Stats + Live E-Ticket Preview */}
              <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-[13px] font-medium uppercase tracking-wider text-slate">
                      Ringkasan Real-Time Panitia
                    </p>
                    <h2 className="mt-1 font-display text-[26px] sm:text-[32px] font-bold text-plum">
                      Cloud Architecture Bootcamp
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 xs:grid-cols-3 gap-3">
                    <div className="rounded-[24px] border border-pearl bg-white p-4">
                      <Users className="h-5 w-5 stroke-[1.5] text-charcoal" />
                      <p className="mt-3 font-display text-[28px] font-bold text-plum">68/80</p>
                      <p className="text-[13px] text-slate">Kuota terisi</p>
                    </div>
                    <div className="rounded-[24px] border border-pearl bg-white p-4">
                      <CheckCircle2 className="h-5 w-5 stroke-[1.5] text-charcoal" />
                      <p className="mt-3 font-display text-[28px] font-bold text-plum">92%</p>
                      <p className="text-[13px] text-slate">Tingkat hadir</p>
                    </div>
                    <div className="rounded-[24px] border border-pearl bg-white p-4">
                      <Server className="h-5 w-5 stroke-[1.5] text-charcoal" />
                      <p className="mt-3 font-display text-[28px] font-bold text-plum">0</p>
                      <p className="text-[13px] text-slate">Oversold</p>
                    </div>
                  </div>

                  <div className="rounded-[24px] bg-concrete p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <QrCode className="h-5 w-5 shrink-0 stroke-[1.5] text-charcoal" />
                      <p className="text-[14px] text-charcoal truncate">
                        Contoh scan QR · <strong className="font-semibold">Contoh Peserta</strong>{' '}
                        (Mahasiswa)
                      </p>
                    </div>
                    <TagBadge tone="lime">Checked-in</TagBadge>
                  </div>
                </div>

                {/* Live E-Ticket Preview */}
                <div className="lg:col-span-5 rounded-[28px] border border-pearl bg-white p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-slate">Preview E-Tiket</span>
                    <span className="font-mono text-[12px] font-semibold text-plum">
                      EVT-DEMO-QR01
                    </span>
                  </div>
                  <div className="my-4 flex flex-col items-center justify-center">
                    <div className="rounded-[20px] border border-pearl p-3.5 bg-white">
                      <QRCodeSVG
                        value="EVT-DEMO-QR01"
                        size={132}
                        fgColor="#21164c"
                        bgColor="#ffffff"
                      />
                    </div>
                    <p className="mt-3 text-[14px] font-semibold text-plum">Contoh Peserta</p>
                    <p className="text-[13px] text-slate">Ilustrasi e-tiket QR · Gedung C</p>
                  </div>
                  <div className="pt-3 border-t border-dashed border-pearl flex items-center justify-between text-[13px] text-slate">
                    <span>UKM Cloud & Dev</span>
                    <span className="font-medium text-charcoal">Gratis · 1 Kursi</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SOCIAL PROOF LOGO STRIP — Monochrome #353241 UKM partners */}
      <section className="px-4 sm:px-6">
        <div className="mx-auto max-w-page text-center">
          <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-slate">
            Dipercaya UKM & Himpunan Kampus
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
            {approvedOrgs.map((org) => (
              <Link
                key={org.id}
                to={`/orgs/${org.slug}`}
                className="font-display text-[20px] sm:text-[22px] font-bold tracking-tight2 text-charcoal opacity-80 hover:opacity-100 transition-opacity"
              >
                {org.shortName}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FEATURED EVENTS — 3-up Adora Feature Cards */}
      <section className="px-4 sm:px-6">
        <div className="mx-auto max-w-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-slate">Pilihan minggu ini</p>
              <h2 className="mt-1 font-display text-[32px] sm:text-[42px] font-bold leading-[1.1] text-plum">
                Event <SquiggleWord color="#dfff9d">unggulan</SquiggleWord> terdekat
              </h2>
            </div>
            <GhostButton to="/events" className="self-start sm:self-auto">
              <span>Lihat semua event</span>
              <ArrowUpRight className="h-4 w-4 stroke-[1.5]" />
            </GhostButton>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                category={getCategory(event.category_id)}
                org={getOrg(event.org_id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 5. KATEGORI EVENT */}
      <section className="px-4 sm:px-6">
        <div className="mx-auto max-w-page">
          <div className="max-w-xl">
            <h2 className="font-display text-[32px] sm:text-[38px] font-bold leading-[1.1] text-plum">
              Jelajahi sesuai <SquiggleWord color="#bcf2ff">minatmu</SquiggleWord>
            </h2>
            <p className="mt-3 text-[16px] sm:text-[18px] text-slate">
              Dari workshop teknis sampai panggung seni akhir semester — semua gratis dengan kuota
              terjamin.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-5 gap-4">
            {categories.map((cat) => {
              const count = publishedEvents.filter((e) => e.category_id === cat.id).length;
              return (
                <Link
                  key={cat.id}
                  to={`/events?category=${cat.slug}`}
                  className="group rounded-[28px] border border-pearl bg-white p-5 flex flex-col justify-between gap-5 hover:border-charcoal transition-colors"
                >
                  <TagBadge tone={cat.tone}>{cat.name}</TagBadge>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="font-display text-[24px] font-bold text-plum">{count}</p>
                      <p className="text-[13px] text-slate">event aktif</p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 stroke-[1.5] text-charcoal group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. UKM POPULER */}
      <section className="px-4 sm:px-6">
        <div className="mx-auto max-w-page">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-[32px] sm:text-[38px] font-bold leading-[1.1] text-plum">
                UKM aktif di Eventra
              </h2>
              <p className="mt-2 text-[16px] sm:text-[18px] text-slate">
                Kenali organisasi penyelenggara dan ikuti jadwal kegiatan mereka.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {approvedOrgs.map((org) => {
              const orgEventCount = publishedEvents.filter((e) => e.org_id === org.id).length;
              return (
                <AdoraCard key={org.id} className="flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <TagBadge tone={org.accent || 'cyan'}>{org.shortName}</TagBadge>
                      <span className="text-[13px] text-slate">{org.members_count} anggota</span>
                    </div>
                    <h3 className="mt-4 font-display text-[24px] font-bold text-plum">
                      {org.name}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-slate line-clamp-2">
                      {org.description}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-pearl flex items-center justify-between gap-3">
                    <span className="text-[14px] text-slate">
                      {orgEventCount} event dipublikasikan
                    </span>
                    <Link
                      to={`/orgs/${org.slug}`}
                      className="inline-flex items-center gap-1 text-[15px] font-medium text-charcoal underline underline-offset-4 hover:text-plum"
                    >
                      <span>Profil UKM</span>
                      <ArrowUpRight className="h-4 w-4 stroke-[1.5]" />
                    </Link>
                  </div>
                </AdoraCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. BOTTOM CTA BANNER */}
      <section className="px-4 sm:px-6">
        <div className="mx-auto max-w-page">
          <div className="adora-painterly rounded-[36px] sm:rounded-frame p-4 sm:p-8">
            <div className="relative z-10 rounded-[26px] sm:rounded-card border border-pearl bg-white p-6 sm:p-12 text-center">
              <div className="inline-flex items-center gap-2 rounded-pill border border-pearl px-3.5 py-1 text-[13px] font-medium text-charcoal">
                <Sparkles className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>Siap untuk war tiket tanpa oversold</span>
              </div>
              <h2 className="mx-auto mt-4 max-w-2xl font-display text-[30px] sm:text-[44px] font-bold leading-[1.1] text-plum">
                Pengurus UKM? Publikasikan eventmu dalam hitungan menit.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-[16px] sm:text-[18px] text-slate">
                Kelola kuota, pantau grafik pendaftar, export peserta CSV, dan scan QR check-in
                langsung dari browser.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <PrimaryButton to="/dashboard/events/new" className="px-6 py-3">
                  Buat Event Pertama
                </PrimaryButton>
                <GhostButton to="/status" className="px-6 py-3">
                  Lihat Arsitektur Server
                </GhostButton>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
