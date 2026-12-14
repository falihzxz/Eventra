import React from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Server } from 'lucide-react';
import { LogoLockup } from './ui';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { dataMode, currentUser, orgs, activeServer, rotateServer } = useApp();
  const myOrg =
    currentUser?.role === 'organizer'
      ? orgs.find((o) => o.id === currentUser.org_id) || orgs[0]
      : null;
  const myOrgPath = `/orgs/${myOrg?.slug || 'ukm-cloud-dev'}`;

  return (
    <footer className="mt-20 border-t border-pearl bg-white">
      <div className="mx-auto max-w-page px-4 sm:px-6 py-12">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div className="space-y-3 max-w-sm">
            <LogoLockup />
            <p className="text-[15px] leading-relaxed text-slate">
              Platform publikasi event kampus dan e-tiket QR gratis untuk seluruh UKM. Dirancang
              untuk arsitektur high-availability di AWS.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2.5 text-[15px] font-medium text-charcoal">
            {currentUser?.role === 'organizer' ? (
              <>
                <Link to="/dashboard" className="hover:text-plum transition-colors">
                  Dashboard Organizer
                </Link>
                <Link to={myOrgPath} className="hover:text-plum transition-colors">
                  Profil UKM Saya
                </Link>
              </>
            ) : currentUser?.role === 'admin' ? (
              <Link to="/admin" className="hover:text-plum transition-colors">
                Admin Panel
              </Link>
            ) : (
              <>
                <Link to="/events" className="hover:text-plum transition-colors">
                  Explore Event
                </Link>
                <Link to="/orgs/ukm-cloud-dev" className="hover:text-plum transition-colors">
                  Profil UKM
                </Link>
                {currentUser?.role === 'student' && (
                  <Link to="/me/tickets" className="hover:text-plum transition-colors">
                    Tiket Saya
                  </Link>
                )}
              </>
            )}
            <Link to="/status" className="hover:text-plum transition-colors">
              Status Server
            </Link>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-pearl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-[14px] text-slate">
            © 2026 Eventra · Tugas Besar Komputasi Awan · Desain sistem Adora
          </p>

          {/* F-11: Mandatory Load Balancer demo badge */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/status"
              className="inline-flex items-center gap-2 rounded-pill border border-limepop bg-white px-3.5 py-1.5 text-[13px] font-medium text-charcoal hover:border-charcoal transition-colors"
            >
              <span className="h-2 w-2 rounded-full bg-limepop" />
              <Server className="h-3.5 w-3.5 stroke-[1.5] text-charcoal" />
              <span>
                Served by:{' '}
                <strong className="font-mono font-semibold text-plum">
                  {activeServer.hostname}
                </strong>{' '}
                <span className="text-slate">({activeServer.az})</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={rotateServer}
              title={
                dataMode === 'api'
                  ? 'Kirim request baru ke ALB untuk cek server (web-1 ↔ web-2)'
                  : 'Simulasi refresh Load Balancer (web-1 ↔ web-2)'
              }
              className="inline-flex items-center gap-1.5 rounded-pill border border-pearl bg-white px-3 py-1.5 text-[13px] font-medium text-slate hover:border-charcoal hover:text-charcoal transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{dataMode === 'api' ? 'Refresh LB' : 'Simulasi LB'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
