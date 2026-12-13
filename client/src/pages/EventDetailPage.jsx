import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  Ticket,
  ArrowUpRight,
} from 'lucide-react';
import {
  AdoraCard,
  EventPosterArtwork,
  GhostButton,
  PrimaryButton,
  TagBadge,
  formatDate,
  formatTime,
  formatDateTime,
} from '../components/ui';
import { useApp } from '../context/AppContext';

export default function EventDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { events, categories, orgs, registrations, currentUser, registerForEvent } = useApp();
  const [feedback, setFeedback] = useState(null);

  const event = events.find((e) => e.slug === slug);

  if (!event) {
    return (
      <div className="px-4 sm:px-6 pt-12">
        <div className="mx-auto max-w-page">
          <AdoraCard className="text-center py-16">
            <h1 className="font-display text-[30px] font-bold text-plum">Event tidak ditemukan</h1>
            <p className="mt-2 text-[16px] text-slate">
              Tautan event mungkin sudah berubah atau dihapus oleh penyelenggara.
            </p>
            <div className="mt-6">
              <PrimaryButton to="/events">Kembali ke Explore</PrimaryButton>
            </div>
          </AdoraCard>
        </div>
      </div>
    );
  }

  const category = categories.find((c) => c.id === event.category_id);
  const org = orgs.find((o) => o.id === event.org_id);
  const remaining = Math.max(0, event.quota - event.registered_count);
  const percent = Math.min(100, Math.round((event.registered_count / Math.max(1, event.quota)) * 100));
  const isFull = remaining === 0;

  const existingTicket = currentUser
    ? registrations.find(
        (r) => r.event_id === event.id && r.user_id === currentUser.id && r.status !== 'cancelled'
      )
    : null;

  const handleRegister = async () => {
    if (!currentUser) {
      navigate('/login', { state: { from: `/events/${event.slug}` } });
      return;
    }
    const res = await registerForEvent(event.id);
    setFeedback(res);
  };

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-8">
      <div className="mx-auto max-w-page space-y-8">
        {/* Back link */}
        <div>
          <Link
            to={
              currentUser?.role === 'organizer'
                ? org
                  ? `/orgs/${org.slug}`
                  : '/dashboard'
                : currentUser?.role === 'admin'
                  ? '/admin'
                  : '/events'
            }
            className="inline-flex items-center gap-2 text-[15px] font-medium text-charcoal hover:text-plum"
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
            <span>
              {currentUser?.role === 'organizer'
                ? 'Kembali ke Profil UKM'
                : currentUser?.role === 'admin'
                  ? 'Kembali ke Admin Panel'
                  : 'Kembali ke daftar event'}
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Poster + Details */}
          <div className="lg:col-span-8 space-y-6">
            <AdoraCard className="space-y-6">
              <EventPosterArtwork event={event} orgName={org?.name} className="h-56 sm:h-72" />

              <div className="flex flex-wrap items-center gap-2">
                <TagBadge tone={category?.tone || 'cyan'}>{category?.name || 'Event'}</TagBadge>
                {isFull ? (
                  <TagBadge tone="danger">Kuota Penuh · Waitlist</TagBadge>
                ) : (
                  <TagBadge tone="lime">Gratis · Sisa {remaining} kursi</TagBadge>
                )}
              </div>

              <h1 className="font-display text-[30px] sm:text-[42px] font-bold leading-[1.1] text-plum">
                {event.title}
              </h1>

              {/* Key Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="rounded-[20px] border border-pearl p-4 flex items-start gap-3">
                  <Calendar className="h-5 w-5 shrink-0 stroke-[1.5] text-charcoal mt-0.5" />
                  <div>
                    <p className="text-[13px] text-slate">Tanggal & Waktu</p>
                    <p className="text-[15px] font-semibold text-plum">{formatDate(event.start_at)}</p>
                    <p className="text-[14px] text-charcoal">
                      {formatTime(event.start_at)} – {formatTime(event.end_at)} WIB
                    </p>
                  </div>
                </div>

                <div className="rounded-[20px] border border-pearl p-4 flex items-start gap-3">
                  <MapPin className="h-5 w-5 shrink-0 stroke-[1.5] text-charcoal mt-0.5" />
                  <div>
                    <p className="text-[13px] text-slate">Lokasi</p>
                    <p className="text-[15px] font-semibold text-plum">{event.location}</p>
                    <p className="text-[14px] text-charcoal">Tunjukkan QR di pintu masuk</p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="pt-4 border-t border-pearl space-y-4">
                <h2 className="font-display text-[22px] font-bold text-plum">Tentang Event</h2>
                <div className="space-y-3 text-[16px] sm:text-[17px] leading-[1.65] text-charcoal whitespace-pre-line">
                  {event.description}
                </div>
              </div>

              {/* Highlights */}
              {event.highlights?.length > 0 && (
                <div className="pt-4 border-t border-pearl space-y-3">
                  <h2 className="font-display text-[20px] font-bold text-plum">
                    Yang Akan Kamu Dapatkan
                  </h2>
                  <ul className="space-y-2.5">
                    {event.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-[15px] text-charcoal">
                        <CheckCircle2 className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal mt-1" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </AdoraCard>

            {/* Organizer Info Card */}
            {org && (
              <AdoraCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[13px] font-medium uppercase tracking-wider text-slate">
                    Diselenggarakan oleh
                  </p>
                  <h3 className="font-display text-[22px] font-bold text-plum">{org.name}</h3>
                  <p className="text-[14px] text-slate">
                    {org.members_count} anggota · {org.instagram}
                  </p>
                </div>
                <GhostButton to={`/orgs/${org.slug}`} className="self-start sm:self-auto shrink-0">
                  <span>Lihat Profil UKM</span>
                  <ArrowUpRight className="h-4 w-4 stroke-[1.5]" />
                </GhostButton>
              </AdoraCard>
            )}
          </div>

          {/* Right Column: Registration Sticky Card */}
          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <AdoraCard className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-medium text-slate">Biaya Pendaftaran</span>
                <span className="font-display text-[26px] font-bold text-plum">Gratis</span>
              </div>

              {/* Quota Progress */}
              <div className="space-y-2.5 pt-4 border-t border-pearl">
                <div className="flex items-center justify-between text-[14px]">
                  <span className="inline-flex items-center gap-1.5 text-slate">
                    <Users className="h-4 w-4 stroke-[1.5] text-charcoal" />
                    Kuota Peserta
                  </span>
                  <span className="font-mono font-semibold text-plum">
                    {event.registered_count} / {event.quota}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-pill bg-concrete">
                  <div
                    className="h-full rounded-pill transition-all duration-300"
                    style={{
                      width: `${percent}%`,
                      backgroundColor: isFull ? '#e5484d' : '#592eff',
                    }}
                  />
                </div>
                <p className="text-[13px] text-slate">
                  {isFull
                    ? 'Semua kursi telah terisi. Kamu bisa masuk daftar waitlist otomatis.'
                    : `Tersisa ${remaining} kursi lagi sebelum pendaftaran ditutup.`}
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-[16px] bg-concrete px-4 py-3 text-[13px] text-charcoal">
                <Clock className="h-4 w-4 shrink-0 stroke-[1.5]" />
                <span>Tutup daftar: {formatDateTime(event.reg_close_at)}</span>
              </div>

              {/* Feedback Alert */}
              {feedback && (
                <div
                  className={`rounded-[16px] border p-4 text-[14px] flex items-start gap-2.5 ${
                    feedback.ok
                      ? 'border-limepop bg-white text-charcoal'
                      : 'border-danger bg-white text-danger'
                  }`}
                >
                  {feedback.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 stroke-[1.5] mt-0.5 text-charcoal" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 stroke-[1.5] mt-0.5 text-danger" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              {/* Primary CTA */}
              {currentUser && currentUser.role !== 'student' ? (
                <div className="space-y-3">
                  <div className="rounded-[16px] border border-pearl bg-concrete/60 p-4 text-[14px] text-slate">
                    Pendaftaran e-tiket khusus untuk akun <strong className="text-plum">Mahasiswa</strong>.
                  </div>
                  {currentUser.role === 'organizer' && currentUser.org_id === event.org_id && (
                    <GhostButton to="/dashboard" className="w-full py-2.5">
                      Kelola di Dashboard Organizer
                    </GhostButton>
                  )}
                </div>
              ) : existingTicket ? (
                <div className="space-y-3">
                  <div className="rounded-[16px] border border-cyan bg-white p-4">
                    <p className="text-[13px] text-slate">Status pendaftaranmu</p>
                    <p className="mt-0.5 font-semibold text-plum capitalize">
                      {existingTicket.status === 'waitlist' ? 'Masuk Waitlist' : 'Terdaftar · E-Tiket Siap'}
                    </p>
                    <p className="mt-1 font-mono text-[13px] text-charcoal">
                      Kode: {existingTicket.ticket_code}
                    </p>
                  </div>
                  <PrimaryButton to="/me/tickets" className="w-full py-3">
                    <Ticket className="h-4 w-4 stroke-[1.5]" />
                    <span>Buka Tiket Saya</span>
                  </PrimaryButton>
                </div>
              ) : (
                <div className="space-y-3">
                  <PrimaryButton onClick={handleRegister} className="w-full py-3">
                    <Ticket className="h-4 w-4 stroke-[1.5]" />
                    <span>{isFull ? 'Masuk Waitlist' : 'Daftar & Dapatkan E-Tiket'}</span>
                  </PrimaryButton>
                  {!currentUser && (
                    <p className="text-center text-[13px] text-slate">
                      Kamu akan diarahkan ke halaman masuk terlebih dahulu.
                    </p>
                  )}
                </div>
              )}
            </AdoraCard>
          </div>
        </div>
      </div>
    </div>
  );
}
