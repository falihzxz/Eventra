import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Users,
  Calendar,
  CheckCircle2,
  QrCode,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  AdoraCard,
  GhostButton,
  PrimaryButton,
  SquiggleWord,
  TagBadge,
  formatDate,
} from '../components/ui';
import { DAILY_REGISTRATION_STATS } from '../data/mock';
import { useApp } from '../context/AppContext';

export default function OrganizerDashboardPage() {
  const {
    dataMode,
    currentUser,
    events,
    orgs,
    categories,
    registrations,
    toggleEventStatus,
    deleteEvent,
    fetchOrgStats,
  } = useApp();

  const [orgStats, setOrgStats] = useState(null);

  useEffect(() => {
    if (dataMode !== 'api') return undefined;
    const poll = () => {
      if (document.visibilityState === 'visible') {
        fetchOrgStats()
          .then((data) => setOrgStats(data))
          .catch(() => {});
      }
    };
    poll();
    const timer = setInterval(poll, 5000);
    return () => clearInterval(timer);
  }, [dataMode, fetchOrgStats]);

  const activeOrgId = currentUser?.org_id || 1;
  const org = orgs.find((o) => o.id === activeOrgId) || orgs[0];
  const orgEvents = org ? events.filter((e) => e.org_id === org.id) : [];

  const totalRegistered =
    dataMode === 'api' && orgStats?.summary
      ? Number(orgStats.summary.total_registered || 0)
      : orgEvents.reduce((sum, e) => sum + e.registered_count, 0);
  const totalQuota =
    dataMode === 'api' && orgStats?.summary
      ? Number(orgStats.summary.total_quota || 0)
      : orgEvents.reduce((sum, e) => sum + e.quota, 0);

  const orgEventIds = new Set(orgEvents.map((e) => e.id));
  const orgRegs = registrations.filter((r) => orgEventIds.has(r.event_id) && r.status === 'registered');

  const dailyChartData = dataMode === 'api' ? orgStats?.daily || [] : DAILY_REGISTRATION_STATS;
  const checkedInCount =
    dataMode === 'api'
      ? (orgStats?.daily || []).reduce((sum, d) => sum + Number(d.checkin || 0), 0)
      : orgRegs.filter((r) => Boolean(r.checked_in_at)).length;
  const attendanceDenominator =
    dataMode === 'api'
      ? (orgStats?.daily || []).reduce((sum, d) => sum + Number(d.pendaftar || 0), 0)
      : orgRegs.length;
  const attendanceRate = attendanceDenominator
    ? Math.round((checkedInCount / attendanceDenominator) * 100)
    : 0;

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-8">
      <div className="mx-auto max-w-page space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <TagBadge tone="cyan">Dashboard Organizer · {org.name}</TagBadge>
            <h1 className="mt-3 font-display text-[34px] sm:text-[46px] font-bold leading-[1.1] text-plum">
              Kelola <SquiggleWord color="#ffaae6">event</SquiggleWord> UKM
            </h1>
            <p className="mt-2 text-[16px] text-slate">
              Pantau statistik pendaftar, kelola publikasi event, export peserta, dan check-in QR.
            </p>
          </div>
          <PrimaryButton to="/dashboard/events/new" className="self-start sm:self-auto">
            <Plus className="h-4 w-4 stroke-[1.5]" />
            <span>Buat Event Baru</span>
          </PrimaryButton>
        </div>

        {org && org.status !== 'approved' && (
          <AdoraCard className="!p-5 border-warning bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <TagBadge tone={org.status === 'rejected' ? 'danger' : 'warning'}>
                    {org.status === 'rejected' ? 'UKM Ditolak' : 'Menunggu Verifikasi Admin'}
                  </TagBadge>
                  <span className="font-semibold text-plum">{org.name}</span>
                </div>
                <p className="text-[14px] text-slate">
                  {org.status === 'rejected'
                    ? 'Pengajuan UKM kamu ditolak oleh Super Admin. Event tidak akan tampil di halaman publik.'
                    : 'Kamu sudah bisa menyiapkan draft/event di sini. Event akan otomatis tampil ke publik di Explore setelah Super Admin menyetujui UKM kamu.'}
                </p>
              </div>
            </div>
          </AdoraCard>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4">
          <AdoraCard className="!p-6">
            <Calendar className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <p className="mt-4 font-display text-[32px] font-bold text-plum">{orgEvents.length}</p>
            <p className="text-[14px] text-slate">Total event UKM</p>
          </AdoraCard>

          <AdoraCard className="!p-6">
            <Users className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <p className="mt-4 font-display text-[32px] font-bold text-plum">{totalRegistered}</p>
            <p className="text-[14px] text-slate">Total pendaftar ({totalQuota} kuota)</p>
          </AdoraCard>

          <AdoraCard className="!p-6">
            <CheckCircle2 className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <p className="mt-4 font-display text-[32px] font-bold text-plum">{attendanceRate}%</p>
            <p className="text-[14px] text-slate">
              Tingkat hadir ({checkedInCount}/{attendanceDenominator} peserta)
            </p>
          </AdoraCard>

          <AdoraCard className="!p-6">
            <QrCode className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <p className="mt-4 font-display text-[32px] font-bold text-plum">
              {orgEvents.filter((e) => e.status === 'published').length}
            </p>
            <p className="text-[14px] text-slate">Event tayang (published)</p>
          </AdoraCard>
        </div>

        {/* Registration Chart */}
        <AdoraCard>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-[24px] font-bold text-plum">
                Grafik Pendaftaran 7 Hari Terakhir
              </h2>
              <p className="text-[14px] text-slate">
                Perbandingan jumlah pendaftaran baru dan check-in harian.
              </p>
            </div>
            <div className="flex items-center gap-4 text-[13px] font-medium text-charcoal">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-violet" />
                Pendaftar
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan" />
                Check-in
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {dailyChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center rounded-[20px] border border-dashed border-pearl text-[14px] text-slate">
                Belum ada data pendaftaran dari database untuk ditampilkan.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0db" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#5f5f69', fontSize: 13 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#5f5f69', fontSize: 13 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '16px',
                    border: '1px solid #e0e0db',
                    boxShadow: 'none',
                    fontSize: '13px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="pendaftar"
                  name="Pendaftar"
                  stroke="#592eff"
                  strokeWidth={2}
                  fill="#bcf2ff"
                  fillOpacity={0.45}
                />
                <Area
                  type="monotone"
                  dataKey="checkin"
                  name="Check-in"
                  stroke="#2ed6ff"
                  strokeWidth={2}
                  fill="#dfff9d"
                  fillOpacity={0.4}
                />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </AdoraCard>

        {/* Events List */}
        <AdoraCard className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[24px] font-bold text-plum">Event Saya</h2>
              <p className="text-[14px] text-slate">
                Kelola status tayang, lihat peserta, atau buka scanner check-in.
              </p>
            </div>
          </div>

          <div className="divide-y divide-pearl">
            {orgEvents.map((event) => {
              const cat = categories.find((c) => c.id === event.category_id);
              const isPublished = event.status === 'published';
              return (
                <div
                  key={event.id}
                  className="py-5 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <TagBadge tone={cat?.tone || 'cyan'}>{cat?.name || 'Event'}</TagBadge>
                      <TagBadge tone={isPublished ? 'lime' : 'neutral'}>
                        {isPublished ? 'Published' : 'Draft'}
                      </TagBadge>
                    </div>
                    <h3 className="font-display text-[20px] font-bold text-plum">
                      <Link to={`/events/${event.slug}`} className="hover:underline underline-offset-4">
                        {event.title}
                      </Link>
                    </h3>
                    <p className="text-[14px] text-slate">
                      {formatDate(event.start_at)} · {event.location} ·{' '}
                      <strong className="font-mono font-medium text-charcoal">
                        {event.registered_count}/{event.quota}
                      </strong>{' '}
                      peserta
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <GhostButton
                      to={`/dashboard/events/${event.id}/checkin`}
                      className="!px-3.5 !py-2 !text-[14px]"
                    >
                      <QrCode className="h-4 w-4 stroke-[1.5]" />
                      <span>Check-in</span>
                    </GhostButton>

                    <GhostButton
                      to={`/dashboard/events/${event.id}/participants`}
                      className="!px-3.5 !py-2 !text-[14px]"
                    >
                      <Users className="h-4 w-4 stroke-[1.5]" />
                      <span>Peserta</span>
                    </GhostButton>

                    <GhostButton
                      to={`/dashboard/events/${event.id}/edit`}
                      className="!px-3 !py-2 !text-[14px]"
                    >
                      <Pencil className="h-4 w-4 stroke-[1.5]" />
                      <span className="sr-only sm:not-sr-only">Edit</span>
                    </GhostButton>

                    <button
                      type="button"
                      onClick={() => toggleEventStatus(event.id)}
                      title={isPublished ? 'Ubah ke Draft' : 'Publish Event'}
                      className="inline-flex items-center gap-1.5 rounded-btn border border-pearl bg-white px-3 py-2 text-[14px] font-medium text-charcoal hover:border-charcoal transition-colors"
                    >
                      {isPublished ? (
                        <EyeOff className="h-4 w-4 stroke-[1.5]" />
                      ) : (
                        <Eye className="h-4 w-4 stroke-[1.5]" />
                      )}
                      <span className="sr-only sm:not-sr-only">
                        {isPublished ? 'Unpublish' : 'Publish'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteEvent(event.id)}
                      title="Hapus event"
                      className="inline-flex items-center justify-center rounded-btn border border-pearl bg-white p-2 text-danger hover:border-danger transition-colors"
                    >
                      <Trash2 className="h-4 w-4 stroke-[1.5]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </AdoraCard>
      </div>
    </div>
  );
}
