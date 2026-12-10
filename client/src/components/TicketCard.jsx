import React from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, MapPin, Maximize2, XCircle } from 'lucide-react';
import { TagBadge, GhostButton, formatDateTime } from './ui';

export default function TicketCard({ registration, event, org, onOpenModal, onCancel }) {
  const isPast = event ? new Date(event.end_at) < new Date() : false;
  const isCheckedIn = Boolean(registration.checked_in_at);
  const isCancelled = registration.status === 'cancelled';
  const isWaitlist = registration.status === 'waitlist';

  let statusBadge = <TagBadge tone="lime">Aktif · Siap Scan</TagBadge>;
  if (isCancelled) statusBadge = <TagBadge tone="danger">Dibatalkan</TagBadge>;
  else if (isWaitlist) statusBadge = <TagBadge tone="warning">Waitlist</TagBadge>;
  else if (isCheckedIn) statusBadge = <TagBadge tone="cyan">Checked-in</TagBadge>;
  else if (isPast) statusBadge = <TagBadge tone="neutral">Selesai</TagBadge>;

  return (
    <article className="overflow-hidden rounded-card-sm sm:rounded-card border border-pearl bg-white flex flex-col">
      {/* Thin painterly strip ONLY in ticket header, with white pill badge sitting cleanly on top */}
      <div className="adora-painterly px-5 sm:px-7 py-4 flex items-center justify-between gap-2">
        <div className="relative z-10">{statusBadge}</div>
        <span className="relative z-10 rounded-pill border border-pearl bg-white px-3 py-1 font-mono text-[12px] font-semibold text-plum">
          {registration.ticket_code}
        </span>
      </div>

      {/* Main ticket body on Pure White */}
      <div className="p-5 sm:p-7 flex-1 flex flex-col">
        <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between">
          <div className="space-y-2 min-w-0 flex-1">
            <p className="text-[13px] font-medium text-slate">{org?.name || 'UKM Kampus'}</p>
            <h3 className="font-display text-[20px] sm:text-[22px] font-bold leading-snug text-plum">
              {event ? (
                <Link to={`/events/${event.slug}`} className="hover:underline underline-offset-4">
                  {event.title}
                </Link>
              ) : (
                'Event Kampus'
              )}
            </h3>
            {event && (
              <div className="pt-1 space-y-1.5 text-[14px] text-slate">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal" />
                  <span>{formatDateTime(event.start_at)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal" />
                  <span>{event.location}</span>
                </div>
              </div>
            )}
          </div>

          {/* QR Preview Box */}
          <div className="shrink-0 self-center sm:self-auto rounded-[20px] border border-pearl bg-white p-3">
            <QRCodeSVG
              value={registration.ticket_code}
              size={104}
              fgColor="#21164c"
              bgColor="#ffffff"
              level="M"
            />
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-dashed border-pearl flex flex-wrap items-center justify-between gap-3">
          <div className="text-[13px] text-slate">
            Peserta: <span className="font-medium text-charcoal">{registration.user_name}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isCancelled && !isWaitlist && (
              <GhostButton
                onClick={() => onOpenModal(registration, event, org)}
                className="!px-3.5 !py-2 !text-[14px]"
              >
                <Maximize2 className="h-4 w-4 stroke-[1.5]" />
                <span>Perbesar QR</span>
              </GhostButton>
            )}
            {!isCancelled && !isCheckedIn && !isPast && (
              <button
                type="button"
                onClick={() => onCancel(registration.id)}
                className="inline-flex items-center gap-1.5 rounded-btn border border-pearl bg-white px-3.5 py-2 text-[14px] font-medium text-danger hover:border-danger transition-colors"
              >
                <XCircle className="h-4 w-4 stroke-[1.5]" />
                <span>Batalkan</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
