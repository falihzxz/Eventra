import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown, LogOut, Ticket, LayoutDashboard, ShieldCheck, User } from 'lucide-react';
import { LogoLockup, PrimaryButton, GhostButton } from './ui';
import { useApp } from '../context/AppContext';

export default function Navbar() {
  const { currentUser, logout, switchDemoRole } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-pill text-[15px] font-medium tracking-tight2 transition-colors ${
      isActive
        ? 'border border-violet text-plum bg-white'
        : 'border border-transparent text-charcoal hover:text-plum'
    }`;

  const handleLogout = () => {
    logout();
    setRoleMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const handleRoleSwitch = async (role) => {
    setRoleMenuOpen(false);
    setMobileOpen(false);
    const res = await switchDemoRole(role);
    if (res?.ok === false) return;
    if (role === 'organizer') navigate('/dashboard');
    else if (role === 'admin') navigate('/admin');
    else navigate('/me/tickets');
  };

  const navItems = [
    { to: '/events', label: 'Explore', mobileLabel: 'Explore Event' },
    { to: '/orgs/ukm-cloud-dev', label: 'UKM', mobileLabel: 'Profil UKM' },
    ...(currentUser && currentUser.role !== 'admin'
      ? [{ to: '/me/tickets', label: 'Tiket Saya', mobileLabel: 'Tiket Saya' }]
      : []),
    ...(currentUser?.role === 'organizer'
      ? [{ to: '/dashboard', label: 'Organizer', mobileLabel: 'Dashboard Organizer' }]
      : []),
    ...(currentUser?.role === 'admin'
      ? [
          { to: '/admin', label: 'Admin', mobileLabel: 'Admin Panel' },
          { to: '/status', label: 'Status', mobileLabel: 'Status Server' },
        ]
      : []),
  ];

  return (
    <header className="sticky top-3 sm:top-5 z-40 px-3 sm:px-6 pointer-events-none">
      <div className="mx-auto max-w-page pointer-events-auto">
        <nav
          aria-label="Navigasi utama"
          className="flex items-center justify-between gap-2 rounded-[40px] border border-pearl bg-white px-4 sm:px-6 py-2.5 sm:py-3"
        >
          <LogoLockup />

          {/* Desktop Links */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
          </div>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2.5 relative">
            {currentUser ? (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setRoleMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-2 rounded-pill border border-pearl bg-white px-3.5 py-2 text-[14px] font-medium text-charcoal hover:border-charcoal transition-colors"
                  >
                    <User className="h-4 w-4 stroke-[1.5]" />
                    <span className="max-w-[120px] truncate">{currentUser.name}</span>
                    <span className="rounded-pill bg-concrete px-2 py-0.5 text-[12px] font-medium text-slate capitalize">
                      {currentUser.role}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 stroke-[1.5] text-slate" />
                  </button>

                  {roleMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 rounded-[24px] border border-pearl bg-white p-3 z-50">
                      <p className="px-2.5 py-1 text-[12px] font-medium uppercase tracking-wider text-slate">
                        Ganti Role Demo
                      </p>
                      <div className="mt-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => handleRoleSwitch('student')}
                          className={`w-full flex items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[14px] font-medium transition-colors ${
                            currentUser.role === 'student'
                              ? 'border border-violet text-plum'
                              : 'text-charcoal hover:bg-concrete'
                          }`}
                        >
                          <Ticket className="h-4 w-4 stroke-[1.5]" />
                          Mahasiswa (Nadia)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRoleSwitch('organizer')}
                          className={`w-full flex items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[14px] font-medium transition-colors ${
                            currentUser.role === 'organizer'
                              ? 'border border-violet text-plum'
                              : 'text-charcoal hover:bg-concrete'
                          }`}
                        >
                          <LayoutDashboard className="h-4 w-4 stroke-[1.5]" />
                          Organizer (Raka · UKM)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRoleSwitch('admin')}
                          className={`w-full flex items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[14px] font-medium transition-colors ${
                            currentUser.role === 'admin'
                              ? 'border border-violet text-plum'
                              : 'text-charcoal hover:bg-concrete'
                          }`}
                        >
                          <ShieldCheck className="h-4 w-4 stroke-[1.5]" />
                          Super Admin (Sinta)
                        </button>
                      </div>
                      <div className="my-2 border-t border-pearl" />
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-[14px] font-medium text-danger hover:bg-concrete transition-colors"
                      >
                        <LogOut className="h-4 w-4 stroke-[1.5]" />
                        Keluar
                      </button>
                    </div>
                  )}
                </div>

                {currentUser.role === 'organizer' ? (
                  <PrimaryButton to="/dashboard/events/new">Buat Event</PrimaryButton>
                ) : currentUser.role === 'admin' ? (
                  <PrimaryButton to="/admin">Admin Panel</PrimaryButton>
                ) : (
                  <PrimaryButton to="/events">Daftar Event</PrimaryButton>
                )}
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-[15px] font-medium text-charcoal hover:text-plum transition-colors"
                >
                  Masuk
                </Link>
                <PrimaryButton to="/register">Daftar</PrimaryButton>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-pill border border-pearl text-charcoal"
          >
            {mobileOpen ? (
              <X className="h-5 w-5 stroke-[1.5]" />
            ) : (
              <Menu className="h-5 w-5 stroke-[1.5]" />
            )}
          </button>
        </nav>

        {/* Mobile Drawer inside floating rhythm */}
        {mobileOpen && (
          <div className="lg:hidden mt-2 rounded-[28px] border border-pearl bg-white p-4 space-y-3">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-2.5 rounded-[12px] text-[15px] font-medium ${
                      isActive
                        ? 'border border-violet text-plum bg-white'
                        : 'text-charcoal hover:bg-concrete'
                    }`
                  }
                >
                  {item.mobileLabel}
                </NavLink>
              ))}
            </div>

            <div className="border-t border-pearl pt-3">
              {currentUser ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-2">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-plum truncate">
                        {currentUser.name}
                      </p>
                      <p className="text-[13px] text-slate truncate">{currentUser.email}</p>
                    </div>
                    <span className="rounded-pill border border-pearl px-2.5 py-0.5 text-[12px] font-medium capitalize text-charcoal">
                      {currentUser.role}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['student', 'organizer', 'admin'].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleRoleSwitch(r)}
                        className={`rounded-btn border px-2 py-1.5 text-[13px] font-medium capitalize ${
                          currentUser.role === r
                            ? 'border-violet text-plum bg-white'
                            : 'border-pearl text-slate'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <GhostButton onClick={handleLogout} className="w-full">
                    <LogOut className="h-4 w-4 stroke-[1.5]" />
                    Keluar
                  </GhostButton>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <GhostButton to="/login" onClick={() => setMobileOpen(false)}>
                    Masuk
                  </GhostButton>
                  <PrimaryButton to="/register" onClick={() => setMobileOpen(false)}>
                    Daftar
                  </PrimaryButton>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
