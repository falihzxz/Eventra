import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowUpRight } from 'lucide-react';
import { EventPosterArtwork, TagBadge, formatDate } from './ui';

export default function EventCard({ event, category, org }) {
  const remaining = Math.max(0, event.quota - event.registered_count);
  const percent = Math.min(100, Math.round((event.registered_count / Math.max(1, event.quota)) * 100));
  const isFull = remaining === 0;
  const isAlmostFull = !isFull && remaining <= Math.ceil(event.quota * 0.2);

  return (
    <article className="flex flex-col rounded-card-sm sm:rounded-card border border-pearl bg-white p-5 sm:p-7 transition-colors hover:border-charcoal">
      {/* Poster inside painterly frame */}
      <Link to={`/events/${event.slug}`} className="block">
        <EventPosterArtwork event={event} orgName={org?.name} />
      </Link>

      {/* Badges row */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <TagBadge tone={category?.tone || 'cyan'}>{category?.name || 'Event'}</TagBadge>
        {isFull ? (
          <TagBadge tone="danger">Kuota Penuh</TagBadge>
        ) : isAlmostFull ? (
          <TagBadge tone="warning">Sisa {remaining}</TagBadge>
        ) : (
          <TagBadge tone="lime">Tersedia</TagBadge>
        )}
      </div>

      {/* Title */}
      <h3 className="mt-4 font-display text-[22px] sm:text-[24px] font-bold leading-[1.15] text-plum">
        <Link to={`/events/${event.slug}`} className="hover:underline decoration-pearl underline-offset-4">
          {event.title}
        </Link>
      </h3>

      {/* Metadata */}
      <div className="mt-3.5 space-y-2 text-[14px] sm:text-[15px] text-slate">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal" />
          <span className="truncate">{formatDate(event.start_at)}</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 stroke-[1.5] text-charcoal" />
          <span className="truncate">{event.location}</span>
        </div>
      </div>

      {/* Quota bar */}
      <div className="mt-5 pt-4 border-t border-pearl">
        <div className="flex items-center justify-between text-[13px] font-medium">
          <span className="inline-flex items-center gap-1.5 text-slate">
            <Users className="h-3.5 w-3.5 stroke-[1.5] text-charcoal" />
            {event.registered_count}/{event.quota} terdaftar
          </span>
          <span className="font-mono text-charcoal">{percent}%</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-pill bg-concrete">
          <div
            className="h-full rounded-pill transition-all duration-300"
            style={{
              width: `${percent}%`,
              backgroundColor: isFull ? '#e5484d' : isAlmostFull ? '#f5a524' : '#592eff',
            }}
          />
        </div>
      </div>

      {/* Adora Learn More Ghost Link at bottom */}
      <div className="mt-5 flex items-center justify-between gap-2">
        {org ? (
          <Link
            to={`/orgs/${org.slug}`}
            className="text-[14px] font-medium text-slate hover:text-plum truncate"
          >
            {org.name}
          </Link>
        ) : (
          <span />
        )}
        <Link
          to={`/events/${event.slug}`}
          className="inline-flex items-center gap-1 text-[15px] font-medium text-charcoal underline decoration-charcoal underline-offset-4 hover:text-plum shrink-0"
        >
          <span>Lihat detail</span>
          <ArrowUpRight className="h-4 w-4 stroke-[1.5]" />
        </Link>
      </div>
    </article>
  );
}
