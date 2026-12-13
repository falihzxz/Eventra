import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Search, QrCode, CheckCircle2 } from 'lucide-react';
import {
  AdoraCard,
  GhostButton,
  PrimaryButton,
  TagBadge,
  formatDateTime,
} from '../components/ui';
import { useApp } from '../context/AppContext';

export default function ParticipantsPage() {
  const { id } = useParams();
  const { dataMode, events, registrations, checkInTicket, fetchEventParticipants } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [apiParticipants, setApiParticipants] = useState([]);

  const event = events.find((e) => e.id === Number(id)) || events[0];

  const loadParticipants = useCallback(async () => {
    if (!event || dataMode !== 'api') return;
    try {
      const list = await fetchEventParticipants(event.id);
      setApiParticipants(list);
    } catch {
      setApiParticipants([]);
    }
  }, [dataMode, event, fetchEventParticipants]);

  useEffect(() => {
    if (dataMode !== 'api') return undefined;
    const poll = () => {
      if (document.visibilityState === 'visible') {
        loadParticipants();
      }
    };
    poll();
    const timer = setInterval(poll, 2000);
    return () => clearInterval(timer);
  }, [dataMode, loadParticipants]);

  const eventRegs = useMemo(() => {
    if (!event) return [];
    if (dataMode === 'api') return apiParticipants;
    return registrations.filter((r) => r.event_id === event.id);
  }, [dataMode, apiParticipants, registrations, event]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return eventRegs.filter((r) => {
      const matchText =
        !q ||
        (r.user_name || '').toLowerCase().includes(q) ||
        (r.user_email || '').toLowerCase().includes(q) ||
        (r.user_nim || '').toLowerCase().includes(q) ||
        (r.ticket_code || '').toLowerCase().includes(q);
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'checkedin' && Boolean(r.checked_in_at)) ||
        (statusFilter === 'pending' && !r.checked_in_at && r.status === 'registered') ||
        (statusFilter === 'waitlist' && r.status === 'waitlist');
      return matchText && matchStatus;
    });
  }, [eventRegs, search, statusFilter]);

  const handleManualCheckIn = async (ticketCode) => {
    if (!event) return;
    await checkInTicket(event.id, ticketCode);
    await loadParticipants();
  };

  if (!event) {
    return (
      <div className="px-4 sm:px-6 pt-12">
        <div className="mx-auto max-w-page">
          <AdoraCard className="text-center py-14">
            <p className="text-[16px] text-slate">Memuat data event...</p>
          </AdoraCard>
        </div>
      </div>
    );
  }

  const checkedInCount = eventRegs.filter((r) => Boolean(r.checked_in_at)).length;

  const exportCsv = () => {
    const headers = ['Ticket Code', 'Nama', 'NIM', 'Email', 'Status', 'Checked-in At'];
    const rows = filtered.map((r) => [
      r.ticket_code,
      `"${r.user_name}"`,
      r.user_nim,
      r.user_email,
      r.status,
      r.checked_in_at || '-',
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `peserta-${event.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-10">
      <div className="mx-auto max-w-page space-y-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-[15px] font-medium text-charcoal hover:text-plum"
        >
          <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
          <span>Kembali ke Dashboard</span>
        </Link>

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <TagBadge tone="cyan">Daftar Peserta · Event #{event.id}</TagBadge>
            <h1 className="mt-3 font-display text-[30px] sm:text-[40px] font-bold leading-[1.1] text-plum">
              {event.title}
            </h1>
            <p className="mt-2 text-[15px] text-slate">
              {eventRegs.length} data terdaftar · {checkedInCount} sudah check-in · Kuota{' '}
              {event.registered_count}/{event.quota}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <GhostButton onClick={exportCsv}>
              <Download className="h-4 w-4 stroke-[1.5]" />
              <span>Export CSV</span>
            </GhostButton>
            <PrimaryButton to={`/dashboard/events/${event.id}/checkin`}>
              <QrCode className="h-4 w-4 stroke-[1.5]" />
              <span>Buka Scanner QR</span>
            </PrimaryButton>
          </div>
        </div>

        {/* Search & Filter */}
        <AdoraCard className="!p-5 sm:!p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 stroke-[1.5] text-slate" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NIM, email, atau kode tiket..."
                className="adora-input !pl-11"
              />
            </div>
            <div className="md:col-span-5 flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'checkedin', label: 'Checked-in' },
                { id: 'pending', label: 'Belum Hadir' },
                { id: 'waitlist', label: 'Waitlist' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`rounded-pill border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                    statusFilter === f.id
                      ? 'border-violet text-plum bg-white'
                      : 'border-pearl text-charcoal hover:border-charcoal'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </AdoraCard>

        {/* Responsive Table */}
        <AdoraCard className="!p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-pearl text-[13px] font-medium text-slate">
                  <th className="py-4 px-6">Peserta</th>
                  <th className="py-4 px-4">NIM</th>
                  <th className="py-4 px-4">Kode Tiket</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-4">Waktu Check-in</th>
                  <th className="py-4 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pearl text-[14px]">
                {filtered.map((reg) => (
                  <tr key={reg.id} className="hover:bg-concrete/40 transition-colors">
                    <td className="py-4 px-6">
                      <p className="font-semibold text-plum">{reg.user_name}</p>
                      <p className="text-[13px] text-slate">{reg.user_email}</p>
                    </td>
                    <td className="py-4 px-4 font-mono text-[13px] text-charcoal">{reg.user_nim}</td>
                    <td className="py-4 px-4 font-mono text-[13px] font-semibold text-plum">
                      {reg.ticket_code}
                    </td>
                    <td className="py-4 px-4">
                      {reg.status === 'cancelled' ? (
                        <TagBadge tone="danger">Batal</TagBadge>
                      ) : reg.status === 'waitlist' ? (
                        <TagBadge tone="warning">Waitlist</TagBadge>
                      ) : reg.checked_in_at ? (
                        <TagBadge tone="lime">Checked-in</TagBadge>
                      ) : (
                        <TagBadge tone="cyan">Terdaftar</TagBadge>
                      )}
                    </td>
                    <td className="py-4 px-4 text-[13px] text-slate">
                      {reg.checked_in_at ? formatDateTime(reg.checked_in_at) : '—'}
                    </td>
                    <td className="py-4 px-6 text-right">
                      {!reg.checked_in_at && reg.status === 'registered' ? (
                        <button
                          type="button"
                          onClick={() => handleManualCheckIn(reg.ticket_code)}
                          className="inline-flex items-center gap-1.5 rounded-btn border border-pearl bg-white px-3 py-1.5 text-[13px] font-medium text-charcoal hover:border-charcoal"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.5]" />
                          <span>Check-in</span>
                        </button>
                      ) : (
                        <span className="text-[13px] text-slate">Selesai</span>
                      )}
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[15px] text-slate">
                      Belum ada peserta yang sesuai pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </AdoraCard>
      </div>
    </div>
  );
}
