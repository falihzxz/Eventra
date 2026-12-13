import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AdoraCard, GhostButton, PrimaryButton } from './ui';
import { useApp } from '../context/AppContext';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { currentUser, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="px-4 sm:px-6 pt-12 pb-10">
        <div className="mx-auto max-w-xl">
          <AdoraCard className="text-center py-12">
            <p className="text-[15px] text-slate">Memuat sesi akun...</p>
          </AdoraCard>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    const homeByRole =
      currentUser.role === 'organizer'
        ? { to: '/dashboard', label: 'Ke Dashboard Organizer' }
        : currentUser.role === 'admin'
          ? { to: '/admin', label: 'Ke Admin Panel' }
          : { to: '/events', label: 'Explore Event' };

    return (
      <div className="px-4 sm:px-6 pt-12 pb-10">
        <div className="mx-auto max-w-xl">
          <AdoraCard className="text-center py-12 space-y-4">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-pearl bg-concrete text-plum">
              <ShieldAlert className="h-6 w-6 stroke-[1.5]" />
            </div>
            <h1 className="font-display text-[28px] font-bold text-plum">Akses Dibatasi</h1>
            <p className="text-[15px] text-slate">
              Halaman ini tidak tersedia untuk role{' '}
              <span className="font-semibold capitalize text-charcoal">{currentUser.role}</span>.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <PrimaryButton to={homeByRole.to}>{homeByRole.label}</PrimaryButton>
              <GhostButton to="/">Kembali ke Beranda</GhostButton>
            </div>
          </AdoraCard>
        </div>
      </div>
    );
  }

  return children;
}
