'use client';
import { useState } from 'react';
import { setNeed, useNeed } from '@/lib/need';
import { clampQty, inr } from '@/lib/price';
import { BUDGETS } from '@/lib/site';

/** "For 50 people, any price each". Two blanks that set the price on every page. */
export function NeedLine({ className = '', id = 'n' }: { className?: string; id?: string }) {
  const { people, budget } = useNeed(), [text, setText] = useState<string | null>(null), shown = text ?? String(people);
  return (
    <span className={className}>For{' '}
      <input id={`${id}-people`} aria-label="Number of people" type="number" inputMode="numeric" min={1} max={50000} value={shown} className="blank text-center tabular-nums" style={{ width: `${Math.max(2, shown.length) + 0.9}ch` }}
        onChange={e => { setText(e.target.value); const n = +e.target.value; if (n >= 1) setNeed({ people: clampQty(n) }); }} onBlur={() => setText(null)} /> people,{' '}
      <select id={`${id}-budget`} aria-label="Budget for each person" className="blank" value={budget} onChange={e => setNeed({ budget: +e.target.value })}><option value={0}>any price</option>{BUDGETS.map(b => <option key={b} value={b}>up to {inr(b)}</option>)}</select> each</span>
  );
}
