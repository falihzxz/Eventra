import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Check,
  X,
  Plus,
  Trash2,
  Users,
  Building2,
  Calendar,
  Tag,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { AdoraCard, PrimaryButton, SquiggleWord, TagBadge } from '../components/ui';
import { ADMIN_GLOBAL_STATS } from '../data/mock';
import { useApp } from '../context/AppContext';

export default function AdminPage() {
  const {
    dataMode,
    currentUser,
    orgs,
    categories,
    users,
    events,
    registrations,
    updateOrgStatus,
    addCategory,
    removeCategory,
    updateUserRole,
    deleteUser,
    toggleEventStatus,
    deleteEvent,
    fetchAdminStats,
  } = useApp();

  const [newCatName, setNewCatName] = useState('');
  const [newCatTone, setNewCatTone] = useState('cyan');
  const [adminStats, setAdminStats] = useState(null);

  useEffect(() => {
    if (dataMode !== 'api') return undefined;
    const poll = () => {
      if (document.visibilityState === 'visible') {
        fetchAdminStats()
          .then((data) => setAdminStats(data))
          .catch(() => {});
      }
    };
    poll();
    const timer = setInterval(poll, 5000);
    return () => clearInterval(timer);
  }, [dataMode, fetchAdminStats]);

  const totalTickets = adminStats?.summary?.total_registrations ?? registrations.length;
  const monthlyChartData = dataMode === 'api' ? adminStats?.monthly || [] : ADMIN_GLOBAL_STATS;

  const pendingOrgs = orgs.filter((o) => o.status === 'pending');
  const managedUsers = users.filter((u) => u.role !== 'admin');

  const handleAddCat = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory(newCatName, newCatTone);
    setNewCatName('');
  };

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-10">
      <div className="mx-auto max-w-page space-y-8">
        <div>
          <TagBadge tone="magenta">Super Admin Panel</TagBadge>
          <h1 className="mt-3 font-display text-[34px] sm:text-[46px] font-bold leading-[1.1] text-plum">
            Kontrol platform <SquiggleWord color="#bcf2ff">Eventra</SquiggleWord>
          </h1>
          <p className="mt-2 text-[16px] text-slate">
            Verifikasi pengajuan UKM baru, kelola kategori event, atur role pengguna, dan pantau
            statistik global kampus.
          </p>
        </div>

        {/* Global KPI */}
        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4">
          <AdoraCard className="!p-6">
            <Building2 className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <p className="mt-4 font-display text-[32px] font-bold text-plum">{orgs.length}</p>
            <p className="text-[14px] text-slate">
              UKM terdaftar ({pendingOrgs.length} menunggu)
            </p>
          </AdoraCard>

          <AdoraCard className="!p-6">
            <Calendar className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <p className="mt-4 font-display text-[32px] font-bold text-plum">{events.length}</p>
            <p className="text-[14px] text-slate">Total event dibuat</p>
          </AdoraCard>

          <AdoraCard className="!p-6">
            <Users className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <p className="mt-4 font-display text-[32px] font-bold text-plum">{users.length}</p>
            <p className="text-[14px] text-slate">Akun pengguna aktif</p>
          </AdoraCard>

          <AdoraCard className="!p-6">
            <ShieldCheck className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <p className="mt-4 font-display text-[32px] font-bold text-plum">
              {totalTickets}
            </p>
            <p className="text-[14px] text-slate">Total e-tiket diterbitkan</p>
          </AdoraCard>
        </div>

        {/* Row: Org Verification + Global Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Org Approval */}
          <AdoraCard className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[24px] font-bold text-plum">Verifikasi UKM</h2>
                <p className="text-[14px] text-slate">
                  Approve atau reject pengajuan organisasi penyelenggara.
                </p>
              </div>
              <TagBadge tone={pendingOrgs.length > 0 ? 'warning' : 'lime'}>
                {pendingOrgs.length} Pending
              </TagBadge>
            </div>

            <div className="divide-y divide-pearl">
              {orgs.map((org) => (
                <div
                  key={org.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-plum">{org.name}</p>
                      <TagBadge
                        tone={
                          org.status === 'approved'
                            ? 'lime'
                            : org.status === 'rejected'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        {org.status}
                      </TagBadge>
                    </div>
                    <p className="text-[13px] text-slate truncate">
                      {org.email} · {org.members_count} anggota
                      {org.instagram ? ` · ${org.instagram}` : ''}
                    </p>
                    {org.description && (
                      <p className="text-[13px] text-charcoal/80 line-clamp-2">{org.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {org.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => updateOrgStatus(org.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-btn border border-limepop bg-white px-3 py-1.5 text-[13px] font-medium text-charcoal hover:border-charcoal"
                      >
                        <Check className="h-3.5 w-3.5 stroke-[1.5]" />
                        Approve
                      </button>
                    )}
                    {org.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => updateOrgStatus(org.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-btn border border-pearl bg-white px-3 py-1.5 text-[13px] font-medium text-danger hover:border-danger"
                      >
                        <X className="h-3.5 w-3.5 stroke-[1.5]" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </AdoraCard>

          {/* Global Growth Chart */}
          <AdoraCard className="lg:col-span-5 space-y-5">
            <div>
              <h2 className="font-display text-[24px] font-bold text-plum">
                Pertumbuhan Peserta
              </h2>
              <p className="text-[14px] text-slate">Total pendaftaran bulanan seluruh kampus.</p>
            </div>

            <div className="h-64 w-full">
              {monthlyChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center rounded-[20px] border border-dashed border-pearl text-[14px] text-slate">
                  Belum ada data pendaftaran bulanan di database.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0db" vertical={false} />
                    <XAxis dataKey="bulan" tick={{ fill: '#5f5f69', fontSize: 13 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#5f5f69', fontSize: 13 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '16px',
                        border: '1px solid #e0e0db',
                        boxShadow: 'none',
                        fontSize: '13px',
                      }}
                    />
                    <Bar dataKey="peserta" name="Peserta" fill="#592eff" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </AdoraCard>
        </div>

        {/* Categories Management */}
        <AdoraCard className="space-y-5">
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <h2 className="font-display text-[24px] font-bold text-plum">Kelola Kategori Event</h2>
          </div>

          <form onSubmit={handleAddCat} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nama kategori baru (contoh: Bakti Sosial)"
                className="adora-input"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={newCatTone}
                onChange={(e) => setNewCatTone(e.target.value)}
                className="adora-input"
              >
                <option value="cyan">Warna Cyan</option>
                <option value="magenta">Warna Magenta</option>
                <option value="lime">Warna Lime</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <PrimaryButton type="submit" className="w-full py-3">
                <Plus className="h-4 w-4 stroke-[1.5]" />
                <span>Tambah</span>
              </PrimaryButton>
            </div>
          </form>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="inline-flex items-center gap-2 rounded-pill border border-pearl bg-white pl-3 pr-2 py-1.5"
              >
                <TagBadge tone={cat.tone} className="!border-0 !p-0">
                  {cat.name}
                </TagBadge>
                <button
                  type="button"
                  onClick={() => removeCategory(cat.id)}
                  aria-label={`Hapus kategori ${cat.name}`}
                  className="rounded-full p-1 text-slate hover:text-danger transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                </button>
              </div>
            ))}
          </div>
        </AdoraCard>

        {/* Event Moderation */}
        <AdoraCard className="!p-0 overflow-hidden">
          <div className="p-5 sm:p-8 pb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[24px] font-bold text-plum">Moderasi Event</h2>
              <p className="text-[14px] text-slate">
                Pantau seluruh event dari semua UKM, ubah status tayang, atau hapus jika melanggar.
              </p>
            </div>
            <TagBadge tone="cyan">{events.length} Total Event</TagBadge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-y border-pearl text-[13px] font-medium text-slate">
                  <th className="py-3.5 px-6">Event</th>
                  <th className="py-3.5 px-4">UKM</th>
                  <th className="py-3.5 px-4">Kuota</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pearl text-[14px]">
                {events.map((ev) => {
                  const org = orgs.find((o) => o.id === ev.org_id);
                  const cat = categories.find((c) => c.id === ev.category_id);
                  return (
                    <tr key={ev.id} className="hover:bg-concrete/40 transition-colors">
                      <td className="py-3.5 px-6">
                        <p className="font-semibold text-plum">{ev.title}</p>
                        <p className="text-[12px] text-slate">
                          {cat?.name || 'Event'} · {ev.location}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-charcoal">
                        <p className="font-medium">{org?.name || '-'}</p>
                        {org && org.status !== 'approved' && (
                          <span className="text-[12px] text-warning capitalize">
                            UKM {org.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[13px] text-charcoal">
                        {ev.registered_count}/{ev.quota}
                      </td>
                      <td className="py-3.5 px-4">
                        <TagBadge tone={ev.status === 'published' ? 'lime' : 'warning'}>
                          {ev.status === 'published' ? 'Published' : 'Draft'}
                        </TagBadge>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleEventStatus(ev.id)}
                            className="inline-flex items-center gap-1 rounded-btn border border-pearl bg-white px-2.5 py-1.5 text-[12px] font-medium text-charcoal hover:border-charcoal"
                          >
                            {ev.status === 'published' ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5 stroke-[1.5]" />
                                Unpublish
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5 stroke-[1.5]" />
                                Publish
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEvent(ev.id)}
                            aria-label={`Hapus event ${ev.title}`}
                            className="inline-flex items-center gap-1 rounded-btn border border-pearl bg-white px-2.5 py-1.5 text-[12px] font-medium text-danger hover:border-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {events.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[14px] text-slate">
                      Belum ada event yang terdaftar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </AdoraCard>

        {/* User Management */}
        <AdoraCard className="!p-0 overflow-hidden">
          <div className="p-5 sm:p-8 pb-4">
            <h2 className="font-display text-[24px] font-bold text-plum">Manajemen Pengguna</h2>
            <p className="text-[14px] text-slate">
              Ubah role pengguna antara student dan organizer, atau hapus akun yang tidak valid.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] text-left border-collapse">
              <thead>
                <tr className="border-y border-pearl text-[13px] font-medium text-slate">
                  <th className="py-3.5 px-6">Nama</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">NIM</th>
                  <th className="py-3.5 px-4 text-right">Role</th>
                  <th className="py-3.5 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pearl text-[14px]">
                {managedUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3.5 px-6 font-semibold text-plum">{u.name}</td>
                    <td className="py-3.5 px-4 text-slate">{u.email}</td>
                    <td className="py-3.5 px-4 font-mono text-[13px] text-charcoal">{u.nim}</td>
                    <td className="py-3.5 px-4 text-right">
                      <select
                        value={u.role}
                        onChange={(e) => updateUserRole(u.id, e.target.value)}
                        aria-label={`Role untuk ${u.name}`}
                        className="rounded-btn border border-pearl bg-white px-3 py-1.5 text-[13px] font-medium text-charcoal focus:border-violet focus:outline-none"
                      >
                        <option value="student">student</option>
                        <option value="organizer">organizer</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        disabled={u.id === currentUser?.id}
                        onClick={() => deleteUser(u.id)}
                        className="inline-flex items-center gap-1 rounded-btn border border-pearl bg-white px-2.5 py-1.5 text-[12px] font-medium text-danger hover:border-danger disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
                {managedUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[14px] text-slate">
                      Belum ada pengguna mahasiswa atau organizer.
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
