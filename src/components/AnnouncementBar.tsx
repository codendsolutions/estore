import { Truck } from 'lucide-react';
import { Announcement } from '../types';
import { useSiteSettings } from '../hooks/useSiteSettings';

function AnnouncementRow({ items, duplicate }: { items: Announcement[]; duplicate?: boolean }) {
  return (
    <div className={`flex items-center shrink-0 ${duplicate ? 'marquee-dup' : ''}`} aria-hidden={duplicate}>
      {items.map((item) => (
        <span key={item.id} className="flex items-center text-amber-200 px-4">
          <Truck className="w-3.5 h-3.5 mr-2 shrink-0" />
          <span className="font-medium tracking-wide whitespace-nowrap">{item.text}</span>
          <span className="mx-4 text-stone-600">•</span>
        </span>
      ))}
    </div>
  );
}

export default function AnnouncementBar() {
  const settings = useSiteSettings();
  return (
    <div className="flex-1 overflow-hidden">
      <div className="flex animate-marquee">
        <AnnouncementRow items={settings.announcements} />
        <AnnouncementRow items={settings.announcements} duplicate />
      </div>
    </div>
  );
}
