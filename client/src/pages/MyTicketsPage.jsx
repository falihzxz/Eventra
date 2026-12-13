import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Calendar, MapPin, Ticket } from 'lucide-react';
import { AdoraCard, PrimaryButton, SquiggleWord, TagBadge, formatDateTime } from '../components/ui';
import TicketCard from '../components/TicketCard';
import { useApp } from '../context/AppContext';

export default function MyTicketsPage() {
  const { dataMode, currentUser, registrations, events, orgs, cancelRegistration, refreshTickets } =
    useApp();
  const [tab, setTab] = useState('upcoming');
  const [activeModal, setActiveModal] = useState(null);

  useEffect(() => {
    if (dataMode !== 'api' || !currentUser) return undefined;
    const poll = () => {
      if (document.visibilityState === 'visible') {
        refreshTickets();
      }
    };
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [dataMode, currentUser, refreshTickets]);

  const userTickets = useMemo(() => {
    if (!currentUser) return [];
    return registrations.filter((r) => r.user_id === currentUser.id);
  }, [registrations, currentUser]);

  const enriched = useMemo(() => {
    const now = new Date();
    return userTickets.map((reg) => {
      const event = events.find((e) => e.id === reg.event_id);
      const org = event ? orgs.find((o) => o.id === event.org_id) : null;
      const isPast = event ? new Date(event.end_at) < now : false;
      const isCompleted = Boolean(reg.checked_in_at) || isPast;
      return { reg, event, org, isPast, isCompleted };
    });
  }, [userTickets, events, orgs]);

  const filtered = useMemo(() => {
    if (tab === 'upcoming') {
      return enriched.filter((t) => t.reg.status !== 'cancelled' && !t.isCompleted);
    }
    if (tab === 'past') {
      return enriched.filter((t) => t.reg.status !== 'cancelled' && t.isCompleted);
    }
    return enriched.filter((t) => t.reg.status === 'cancelled');
  }, [enriched, tab]);

  if (!currentUser) {
    return (
      <div className="px-4 sm:px-6 pt-12">
        <div className="mx-auto max-w-page">
          <AdoraCard className="text-center py-14">
            <h1 className="font-display text-[30px] font-bold text-plum">
              Masuk untuk melihat tiketmu
            </h1>
            <p className="mt-2 text-[16px] text-slate">
              Semua e-tiket QR yang kamu daftarkan tersimpan di halaman ini.
            </p>
            <div className="mt-6">
              <PrimaryButton to="/login">Masuk Sekarang</PrimaryButton>
            </div>
          </AdoraCard>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-8">
      <div className="mx-auto max-w-page space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[36px] sm:text-[48px] font-bold leading-[1.1] text-plum">
              <SquiggleWord color="#dfff9d">Tiket</SquiggleWord> Saya
            </h1>
            <p className="mt-2 text-[16px] sm:text-[18px] text-slate">
              Tunjukkan kode QR ke panitia saat hari-H untuk proses check-in instan.
            </p>
          </div>
          <PrimaryButton to="/events" className="self-start sm:self-auto">
            Cari Event Lainnya
          </PrimaryButton>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'upcoming', label: 'Akan Datang' },
            { id: 'past', label: 'Selesai' },
            { id: 'cancelled', label: 'Dibatalkan' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-pill border px-4 py-2 text-[14px] font-medium transition-colors ${
                tab === item.id
                  ? 'border-violet text-plum bg-white'
                  : 'border-pearl text-charcoal hover:border-charcoal'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Ticket Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filtered.map(({ reg, event, org }) => (
              <TicketCard
                key={reg.id}
                registration={reg}
                event={event}
                org={org}
                onOpenModal={(r, e, o) => setActiveModal({ reg: r, event: e, org: o })}
                onCancel={cancelRegistration}
              />
            ))}
          </div>
        ) : (
          <AdoraCard className="text-center py-14">
            <Ticket className="mx-auto h-8 w-8 stroke-[1.5] text-slate" />
            <h2 className="mt-4 font-display text-[24px] font-bold text-plum">
              Belum ada tiket di tab ini
            </h2>
            <p className="mt-2 text-[15px] text-slate">
              Jelajahi event UKM terdekat dan daftar gratis dalam satu klik.
            </p>
          </AdoraCard>
        )}
      </div>

      {/* Fullscreen QR Modal */}
      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-plum/45 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-card-sm sm:rounded-card border border-pearl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="adora-painterly px-6 py-4 flex items-center justify-between">
              <TagBadge tone="lime" className="relative z-10">
                E-Tiket Resmi Eventra
              </TagBadge>
              <button
                type="button"
                aria-label="Tutup modal QR"
                onClick={() => setActiveModal(null)}
                className="relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-pill border border-pearl bg-white text-charcoal"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </div>

            <div className="p-6 sm:p-8 text-center space-y-5">
              <div>
                <p className="text-[13px] font-medium text-slate">
                  {activeModal.org?.name || 'UKM Kampus'}
                </p>
                <h3 className="mt-1 font-display text-[22px] font-bold leading-snug text-plum">
                  {activeModal.event?.title}
                </h3>
              </div>

              <div className="mx-auto inline-block rounded-[28px] border border-pearl bg-white p-5">
                <QRCodeSVG
                  value={activeModal.reg.ticket_code}
                  size={210}
                  fgColor="#21164c"
                  bgColor="#ffffff"
                  level="H"
                />
              </div>

              <div>
                <p className="text-[12px] uppercase tracking-wider text-slate">Kode Tiket</p>
                <p className="mt-1 font-mono text-[22px] font-semibold text-plum">
                  {activeModal.reg.ticket_code}
                </p>
              </div>

              <div className="rounded-[20px] bg-concrete p-4 text-left space-y-1.5 text-[14px] text-charcoal">
                <p className="font-semibold text-plum">
                  {activeModal.reg.user_name} ({activeModal.reg.user_nim})
                </p>
                {activeModal.event && (
                  <>
                    <div className="flex items-center gap-2 text-slate">
                      <Calendar className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal" />
                      <span>{formatDateTime(activeModal.event.start_at)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate">
                      <MapPin className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal" />
                      <span>{activeModal.event.location}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
