import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_CATEGORIES,
  INITIAL_EVENTS,
  INITIAL_ORGS,
  INITIAL_REGISTRATIONS,
  INITIAL_USERS,
  SERVER_INSTANCES,
} from '../data/mock';
import { apiRequest, setServedByListener } from '../lib/api';

const AppContext = createContext(null);

function generateTicketCode(eventId) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `EVT-${eventId}-${suffix}`;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 64);
}

export function AppProvider({ children }) {
  // 'mock' saat dev tanpa SQL Server, otomatis beralih ke 'api' ketika /api/status melaporkan dbStatus === 'connected'
  const [dataMode, setDataMode] = useState('mock');
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [orgs, setOrgs] = useState(INITIAL_ORGS);
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [users, setUsers] = useState(INITIAL_USERS);
  const [registrations, setRegistrations] = useState(INITIAL_REGISTRATIONS);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [serverIndex, setServerIndex] = useState(0);
  const [instances, setInstances] = useState(SERVER_INSTANCES);
  const [liveServer, setLiveServer] = useState(null);
  const [observedNodes, setObservedNodes] = useState({});
  const syncInFlightRef = useRef(false);

  const activeServer = liveServer || instances[serverIndex] || instances[0];

  const recordLiveStatus = useCallback((status) => {
    if (!status?.hostname) return;
    setLiveServer(status);
    setObservedNodes((prev) => {
      const existing = prev[status.hostname];
      return {
        ...prev,
        [status.hostname]: {
          ...status,
          requestsHandled: (existing?.requestsHandled || 0) + 1,
          lastSeenAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const syncLiveData = useCallback(async () => {
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    try {
      const [catsRes, orgsRes, evRes] = await Promise.all([
        apiRequest('/api/categories'),
        apiRequest('/api/orgs'),
        apiRequest('/api/events?includeDraft=true'),
      ]);
      setCategories(catsRes.categories || []);
      setOrgs(orgsRes.orgs || []);
      setEvents(evRes.events || []);

      try {
        const meRes = await apiRequest('/api/auth/me');
        setCurrentUser(meRes.user || null);
        const ticketsRes = await apiRequest('/api/me/tickets');
        setRegistrations(ticketsRes.tickets || []);
        if (meRes.user?.role === 'admin') {
          const usersRes = await apiRequest('/api/admin/users');
          setUsers(usersRes.users || []);
        }
      } catch {
        setCurrentUser(null);
        setRegistrations([]);
      }
    } catch {
      // Tetap di mode mock jika gagal
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  const refreshTickets = useCallback(async () => {
    if (dataMode !== 'api') return;
    try {
      const ticketsRes = await apiRequest('/api/me/tickets');
      setRegistrations(ticketsRes.tickets || []);
    } catch {
      // ignore transient errors during polling
    }
  }, [dataMode]);

  useEffect(() => {
    setServedByListener((hostname) => {
      setObservedNodes((prev) => {
        const existing = prev[hostname];
        if (!existing) return prev;
        return {
          ...prev,
          [hostname]: {
            ...existing,
            requestsHandled: (existing.requestsHandled || 0) + 1,
            lastSeenAt: new Date().toISOString(),
          },
        };
      });
    });

    // Cek apakah backend + RDS sudah terhubung
    apiRequest('/api/status')
      .then(async (status) => {
        if (status && status.dbStatus === 'connected') {
          recordLiveStatus(status);
          setDataMode('api');
          await syncLiveData();
        }
      })
      .catch(() => {
        // Backend belum aktif — tetap di mode mock dalam keadaan belum login
      })
      .finally(() => {
        setAuthLoading(false);
      });
  }, [syncLiveData, recordLiveStatus]);

  // Auto-sync global untuk seluruh halaman (Explore, Detail Event, UKM, Organizer, Admin)
  useEffect(() => {
    if (dataMode !== 'api') return undefined;

    const triggerSync = () => {
      if (document.visibilityState === 'visible') {
        syncLiveData();
      }
    };

    const intervalId = setInterval(triggerSync, 3000);
    window.addEventListener('focus', triggerSync);
    document.addEventListener('visibilitychange', triggerSync);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', triggerSync);
      document.removeEventListener('visibilitychange', triggerSync);
    };
  }, [dataMode, syncLiveData]);

  const rotateServer = async () => {
    if (dataMode === 'api') {
      try {
        const status = await apiRequest('/api/status');
        recordLiveStatus(status);
      } catch {
        // ignore
      }
      return;
    }
    const healthyIndexes = instances
      .map((inst, idx) => (inst.status === 'healthy' ? idx : -1))
      .filter((idx) => idx !== -1);
    if (healthyIndexes.length === 0) return;
    const currentPos = healthyIndexes.indexOf(serverIndex);
    const nextIdx = healthyIndexes[(currentPos + 1) % healthyIndexes.length];
    setServerIndex(nextIdx);
    setInstances((prev) =>
      prev.map((inst, idx) =>
        idx === nextIdx ? { ...inst, requestsHandled: inst.requestsHandled + 1 } : inst
      )
    );
  };

  const toggleServerHealth = (hostname) => {
    setInstances((prev) => {
      const updated = prev.map((inst) =>
        inst.hostname === hostname
          ? { ...inst, status: inst.status === 'healthy' ? 'unhealthy' : 'healthy' }
          : inst
      );
      const activeStillHealthy = updated[serverIndex]?.status === 'healthy';
      if (!activeStillHealthy) {
        const fallbackIdx = updated.findIndex((i) => i.status === 'healthy');
        if (fallbackIdx !== -1) setServerIndex(fallbackIdx);
      }
      return updated;
    });
  };

  // Auth helpers
  const login = async ({ email, password = 'password123' }) => {
    if (dataMode === 'api') {
      try {
        const res = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        setCurrentUser(res.user);
        await syncLiveData();
        return { ok: true, user: res.user };
      } catch (err) {
        return { ok: false, message: err.message };
      }
    }

    const found = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (found) {
      setCurrentUser(found);
      return { ok: true, user: found };
    }
    const guestStudent = {
      id: Date.now(),
      name: email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      email: email.trim().toLowerCase(),
      nim: '2301999001',
      role: 'student',
      org_id: null,
      created_at: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, guestStudent]);
    setCurrentUser(guestStudent);
    return { ok: true, user: guestStudent };
  };

  const register = async ({ name, email, password = 'password123', nim, role = 'student', orgName }) => {
    if (dataMode === 'api') {
      try {
        const res = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: { name, email, password, nim, role, orgName },
        });
        setCurrentUser(res.user);
        await syncLiveData();
        return { ok: true, user: res.user };
      } catch (err) {
        return { ok: false, message: err.message };
      }
    }

    const existing = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) {
      return { ok: false, message: 'Email sudah terdaftar. Silakan masuk.' };
    }
    let orgId = null;
    if (role === 'organizer' && orgName?.trim()) {
      orgId = Date.now() + 1;
      const newOrg = {
        id: orgId,
        name: orgName.trim(),
        slug: slugify(orgName.trim()),
        shortName: orgName.trim().slice(0, 10).toUpperCase().replace(/\s+/g, ''),
        description: `Unit Kegiatan Mahasiswa ${orgName.trim()} terdaftar di Eventra.`,
        status: 'pending',
        members_count: 1,
        founded_year: 2026,
        instagram: `@${slugify(orgName.trim())}`,
        email: email.trim().toLowerCase(),
        accent: 'cyan',
      };
      setOrgs((prev) => [newOrg, ...prev]);
    }
    const newUser = {
      id: Date.now(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      nim: nim?.trim() || '-',
      role,
      org_id: orgId,
      created_at: new Date().toISOString(),
    };
    setUsers((prev) => [newUser, ...prev]);
    setCurrentUser(newUser);
    return { ok: true, user: newUser };
  };

  const logout = async () => {
    if (dataMode === 'api') {
      await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
      setRegistrations([]);
    }
    setCurrentUser(null);
  };

  const switchDemoRole = async (role) => {
    if (dataMode === 'api') {
      try {
        const res = await apiRequest('/api/auth/demo-switch', {
          method: 'POST',
          body: { role },
        });
        setCurrentUser(res.user);
        await syncLiveData();
        return { ok: true, user: res.user };
      } catch (err) {
        return { ok: false, message: err.message };
      }
    }
    const target = users.find((u) => u.role === role);
    if (target) {
      setCurrentUser(target);
      return { ok: true, user: target };
    }
    return { ok: false, message: 'Role demo tidak ditemukan.' };
  };

  const uploadPoster = async (file) => {
    if (!file) return '';
    if (dataMode === 'api') {
      const formData = new FormData();
      formData.append('poster', file);
      const res = await apiRequest('/api/uploads/poster', {
        method: 'POST',
        body: formData,
      });
      return res.url || '';
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  const fetchEventParticipants = useCallback(
    async (eventId) => {
      if (dataMode === 'api') {
        const res = await apiRequest(`/api/events/${eventId}/participants`);
        return res.participants || [];
      }
      return registrations.filter((r) => r.event_id === Number(eventId));
    },
    [dataMode, registrations]
  );

  const fetchOrgStats = useCallback(async () => {
    if (dataMode === 'api') {
      return apiRequest('/api/stats/org');
    }
    return null;
  }, [dataMode]);

  const fetchAdminStats = useCallback(async () => {
    if (dataMode === 'api') {
      return apiRequest('/api/stats/admin');
    }
    return null;
  }, [dataMode]);

  // Event Registration
  const registerForEvent = async (eventId) => {
    if (!currentUser) {
      return { ok: false, reason: 'auth', message: 'Silakan masuk terlebih dahulu.' };
    }
    if (dataMode === 'api') {
      try {
        const res = await apiRequest(`/api/events/${eventId}/register`, { method: 'POST' });
        await syncLiveData();
        return { ok: true, registration: res.registration, message: res.message };
      } catch (err) {
        return { ok: false, message: err.message };
      }
    }

    const event = events.find((e) => e.id === eventId);
    if (!event) return { ok: false, message: 'Event tidak ditemukan.' };

    const existing = registrations.find(
      (r) => r.event_id === eventId && r.user_id === currentUser.id && r.status !== 'cancelled'
    );
    if (existing) {
      return { ok: false, message: 'Kamu sudah terdaftar di event ini.' };
    }

    const isFull = event.registered_count >= event.quota;
    const status = isFull ? 'waitlist' : 'registered';
    const newReg = {
      id: Date.now(),
      event_id: eventId,
      user_id: currentUser.id,
      user_name: currentUser.name,
      user_email: currentUser.email,
      user_nim: currentUser.nim || '-',
      ticket_code: generateTicketCode(eventId),
      status,
      checked_in_at: null,
      created_at: new Date().toISOString(),
    };

    setRegistrations((prev) => [newReg, ...prev]);
    if (!isFull) {
      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId ? { ...e, registered_count: e.registered_count + 1 } : e
        )
      );
    }
    return {
      ok: true,
      registration: newReg,
      message: isFull
        ? 'Kuota penuh. Kamu berhasil masuk daftar waitlist otomatis.'
        : 'Pendaftaran berhasil! E-tiket QR sudah tersedia di Tiket Saya.',
    };
  };

  const cancelRegistration = async (registrationId) => {
    const reg = registrations.find((r) => r.id === registrationId);
    if (!reg || reg.status === 'cancelled') return;

    if (dataMode === 'api') {
      await apiRequest(`/api/events/${reg.event_id}/register`, { method: 'DELETE' });
      await syncLiveData();
      return;
    }

    setRegistrations((prev) =>
      prev.map((r) => (r.id === registrationId ? { ...r, status: 'cancelled' } : r))
    );
    if (reg.status === 'registered') {
      setEvents((prev) =>
        prev.map((e) =>
          e.id === reg.event_id
            ? { ...e, registered_count: Math.max(0, e.registered_count - 1) }
            : e
        )
      );
    }
  };

  // Organizer Event CRUD
  const createEvent = async (payload) => {
    if (dataMode === 'api') {
      const res = await apiRequest('/api/events', { method: 'POST', body: payload });
      await syncLiveData();
      return res.event;
    }

    const id = Math.max(100, ...events.map((e) => e.id)) + 1;
    const orgId = currentUser?.org_id || 1;
    const newEvent = {
      id,
      org_id: orgId,
      category_id: Number(payload.category_id),
      title: payload.title.trim(),
      slug: `${slugify(payload.title)}-${id}`,
      description: payload.description.trim(),
      poster_theme: payload.poster_theme || 'cloud-mesh',
      poster_url: payload.poster_url || '',
      location: payload.location.trim(),
      start_at: payload.start_at,
      end_at: payload.end_at,
      reg_close_at: payload.reg_close_at,
      quota: Number(payload.quota),
      registered_count: 0,
      status: payload.status || 'published',
      featured: false,
      highlights: payload.highlights?.length ? payload.highlights : ['E-tiket QR resmi Eventra'],
    };
    setEvents((prev) => [newEvent, ...prev]);
    return newEvent;
  };

  const updateEvent = async (eventId, payload) => {
    if (dataMode === 'api') {
      await apiRequest(`/api/events/${eventId}`, { method: 'PUT', body: payload });
      await syncLiveData();
      return;
    }

    setEvents((prev) =>
      prev.map((e) =>
        e.id === Number(eventId)
          ? {
              ...e,
              ...payload,
              category_id: Number(payload.category_id ?? e.category_id),
              quota: Number(payload.quota ?? e.quota),
            }
          : e
      )
    );
  };

  const deleteEvent = async (eventId) => {
    if (dataMode === 'api') {
      await apiRequest(`/api/events/${eventId}`, { method: 'DELETE' });
      await syncLiveData();
      return;
    }
    setEvents((prev) => prev.filter((e) => e.id !== Number(eventId)));
  };

  const toggleEventStatus = async (eventId) => {
    const target = events.find((e) => e.id === Number(eventId));
    if (!target) return;
    const nextStatus = target.status === 'published' ? 'draft' : 'published';
    if (dataMode === 'api') {
      await apiRequest(`/api/events/${eventId}`, { method: 'PUT', body: { status: nextStatus } });
      await syncLiveData();
      return;
    }
    setEvents((prev) =>
      prev.map((e) => (e.id === Number(eventId) ? { ...e, status: nextStatus } : e))
    );
  };

  // Check-in Scanner
  const checkInTicket = async (eventId, rawCode) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      return {
        ok: false,
        tone: 'danger',
        title: 'Kode kosong',
        message: 'Masukkan atau pindai kode tiket terlebih dahulu.',
      };
    }

    if (dataMode === 'api') {
      try {
        const res = await apiRequest('/api/checkin', {
          method: 'POST',
          body: { ticket_code: code, event_id: Number(eventId) },
        });
        return res;
      } catch (err) {
        return (
          err.data || {
            ok: false,
            tone: 'danger',
            title: 'Check-in Gagal',
            message: err.message,
          }
        );
      }
    }

    const reg = registrations.find(
      (r) => r.ticket_code.toUpperCase() === code && r.event_id === Number(eventId)
    );
    if (!reg) {
      const otherEventReg = registrations.find((r) => r.ticket_code.toUpperCase() === code);
      if (otherEventReg) {
        return {
          ok: false,
          tone: 'danger',
          title: 'Tiket bukan untuk event ini',
          message: `Kode ${code} terdaftar di event lain.`,
        };
      }
      return {
        ok: false,
        tone: 'danger',
        title: 'Tiket tidak ditemukan',
        message: `Kode ${code} tidak valid atau belum terdaftar.`,
      };
    }
    if (reg.status === 'cancelled') {
      return {
        ok: false,
        tone: 'danger',
        title: 'Tiket dibatalkan',
        message: `Pendaftaran atas nama ${reg.user_name} sudah dibatalkan.`,
      };
    }
    if (reg.status === 'waitlist') {
      return {
        ok: false,
        tone: 'warning',
        title: 'Masih di Waitlist',
        message: `${reg.user_name} berada di daftar tunggu dan belum mendapat kursi.`,
      };
    }
    if (reg.checked_in_at) {
      return {
        ok: false,
        tone: 'warning',
        title: 'Sudah Check-in Sebelumnya',
        message: `${reg.user_name} (${reg.user_nim}) sudah melakukan check-in.`,
        registration: reg,
      };
    }

    const now = new Date().toISOString();
    setRegistrations((prev) =>
      prev.map((r) => (r.id === reg.id ? { ...r, checked_in_at: now } : r))
    );
    return {
      ok: true,
      tone: 'lime',
      title: 'Check-in Berhasil',
      message: `${reg.user_name} (${reg.user_nim}) terverifikasi masuk.`,
      registration: { ...reg, checked_in_at: now },
    };
  };

  // Admin actions
  const updateOrgStatus = async (orgId, status) => {
    if (dataMode === 'api') {
      await apiRequest(`/api/admin/orgs/${orgId}`, { method: 'PATCH', body: { status } });
      await syncLiveData();
      return;
    }
    setOrgs((prev) => prev.map((o) => (o.id === orgId ? { ...o, status } : o)));
  };

  const addCategory = async (name, tone = 'cyan') => {
    const clean = name.trim();
    if (!clean) return;
    if (dataMode === 'api') {
      await apiRequest('/api/admin/categories', { method: 'POST', body: { name: clean, tone } });
      await syncLiveData();
      return;
    }
    const id = Math.max(0, ...categories.map((c) => c.id)) + 1;
    setCategories((prev) => [...prev, { id, name: clean, slug: slugify(clean), tone }]);
  };

  const removeCategory = async (catId) => {
    if (dataMode === 'api') {
      await apiRequest(`/api/admin/categories/${catId}`, { method: 'DELETE' });
      await syncLiveData();
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== catId));
  };

  const updateUserRole = async (userId, role) => {
    if (dataMode === 'api') {
      await apiRequest(`/api/admin/users/${userId}`, { method: 'PATCH', body: { role } });
      await syncLiveData();
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    if (currentUser?.id === userId) {
      setCurrentUser((prev) => ({ ...prev, role }));
    }
  };

  const deleteUser = async (userId) => {
    if (currentUser?.id === userId) return;
    if (dataMode === 'api') {
      await apiRequest(`/api/admin/users/${userId}`, { method: 'DELETE' });
      await syncLiveData();
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const value = useMemo(
    () => ({
      dataMode,
      categories,
      orgs,
      events,
      users,
      registrations,
      currentUser,
      authLoading,
      activeServer,
      instances,
      observedNodes,
      rotateServer,
      toggleServerHealth,
      login,
      register,
      logout,
      switchDemoRole,
      uploadPoster,
      fetchEventParticipants,
      fetchOrgStats,
      fetchAdminStats,
      refreshTickets,
      syncLiveData,
      registerForEvent,
      cancelRegistration,
      createEvent,
      updateEvent,
      deleteEvent,
      toggleEventStatus,
      checkInTicket,
      updateOrgStatus,
      addCategory,
      removeCategory,
      updateUserRole,
      deleteUser,
    }),
    [
      dataMode,
      categories,
      orgs,
      events,
      users,
      registrations,
      currentUser,
      authLoading,
      activeServer,
      instances,
      observedNodes,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
