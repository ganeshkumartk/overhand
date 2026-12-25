'use client';
import { CLOTHS } from '@/lib/journey';

/** The box as it will be opened: cloth, a printed band and a card. It changes as the choices change. */
export function BoxPreview({ cloth, company, card, names, logo, open = false, className = '' }: { cloth: string; company: string; card: string; names: boolean; logo: boolean; open?: boolean; className?: string }) {
  const hex = CLOTHS.find(c => c[0] === cloth)?.[1] ?? '#3b2418', light = ['Marigold', 'Undyed'].includes(cloth);
  return (
    <figure aria-label={`A preview of your box in ${cloth || 'cocoa'} cloth`} className={`@container relative m-0 aspect-5/4 overflow-hidden rounded-md bg-mist ${className}`}>
      <div className="absolute top-[24%] left-[12%] h-[62%] w-[60%] rounded-sm shadow-[0_28px_40px_-24px_#1f1612aa] transition-colors duration-[1200ms]" style={{ background: hex }}>
        <div className="absolute inset-x-[5%] top-[7%] bottom-[7%] rounded-sm bg-[#efe7d8]" />
        <div className={`absolute inset-0 rounded-sm transition-[translate,rotate] duration-[1600ms] ease-slow ${open ? '-translate-y-[34%] -rotate-3' : ''}`} style={{ background: hex, backgroundImage: 'linear-gradient(115deg,#ffffff1f,transparent 45%,#00000026)', transitionProperty: 'translate,rotate,background-color' }}>
          <div className={`absolute inset-x-0 top-[18%] grid h-[24%] place-items-center bg-paper px-[6%] ${light ? 'ring-1 ring-ink/15' : ''}`}>
            <span key={company + logo} className="max-w-full animate-rise truncate font-display text-[5.4cqw] leading-none font-medium tracking-tight">{logo ? company || 'Your logo' : 'For you'}</span>
          </div>
        </div>
      </div>
      <figcaption className="absolute right-[5%] bottom-[7%] w-[41%] rotate-2 rounded-sm bg-paper p-[3.4cqw] shadow-[0_16px_28px_-18px_#1f1612aa]">
        <span className="block font-display text-[3.8cqw] leading-tight font-medium">{names ? 'Dear Ananya,' : 'Hello,'}</span>
        <span className="mt-[1.6cqw] line-clamp-5 block text-[3.2cqw] leading-snug whitespace-pre-line text-soft">{card || 'Your message goes here, set in our type on cotton paper.'}</span>
        {company && <span className="mt-[2cqw] block truncate text-[3.2cqw] leading-snug">From {company}</span>}
      </figcaption>
    </figure>
  );
}
