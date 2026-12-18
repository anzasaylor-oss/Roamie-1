import React, {useState} from 'react';
import {useData} from './DataContext';
import {Field, SelectField, cardCls, inputCls, primaryBtn, secondaryBtn} from './ui';
import {SEASONS, VIBES, generateItinerary, makeCode, money, personalityFor} from '../utils';

const AREAS = ['Lisbon', 'Tokyo', 'Banff'];
const BUDGETS = [
  {label: 'Under $500', min: 0, max: 500},
  {label: '$500 to $1,000', min: 500, max: 1000},
  {label: '$1,000 to $2,000', min: 1000, max: 2000},
  {label: '$2,000 to $4,000', min: 2000, max: 4000},
  {label: '$4,000 and up', min: 4000, max: 8000},
];
const VIBE_HINT: Record<string, string> = {
  Relaxed: 'Slow mornings, no rushing',
  Adventurous: 'Hikes, day trips, new things',
  Cultural: 'History, temples, old streets',
  Foodie: 'Markets and local favorites',
  Nature: 'Views, water and fresh air',
  Nightlife: 'Bars and late evenings',
};
const STEPS = 6;

function Choice({selected, onClick, children, hint}: {selected: boolean; onClick: () => void; children: React.ReactNode; hint?: string}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={selected}
      className={`min-h-[64px] w-full rounded-full px-7 py-3 text-left text-2xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 ${selected ? 'bg-accent text-accentForeground' : 'bg-surface text-foreground shadow-md hover:bg-surfaceAlt'}`}
    >
      {children}
      {hint && <span className={`block text-base font-normal ${selected ? 'text-accentForeground' : 'text-foregroundMuted'}`}>{hint}</span>}
    </button>
  );
}

export function Survey({onCancel, onDone}: {onCancel: () => void; onDone: (tripId: string, name: string) => void}) {
  const {recs, createTrip, createTraveler, createItem, reload} = useData();
  const [step, setStep] = useState(0);
  const [area, setArea] = useState('');
  const [otherArea, setOtherArea] = useState('');
  const [season, setSeason] = useState('');
  const [days, setDays] = useState('4');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [name, setName] = useState('');
  const [count, setCount] = useState('2');
  const [friends, setFriends] = useState<{name: string; contact: string}[]>([]);
  const [vibes, setVibes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const finalArea = area === 'other' ? otherArea.trim() : area;
  const n = parseInt(count, 10) || 1;
  const minN = Number(min) || 0;
  const maxN = Number(max) || 0;

  const setCountAndFriends = (v: string) => {
    setCount(v);
    const need = Math.max(0, parseInt(v, 10) - 1);
    setFriends((f) => Array.from({length: need}, (_, i) => f[i] || {name: '', contact: ''}));
  };
  const toggleVibe = (v: string) =>
    setVibes((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : cur.length < 2 ? [...cur, v] : [cur[1], v]));

  const valid = [
    !!finalArea,
    !!season,
    parseInt(days, 10) > 0,
    maxN > 0 && maxN >= minN,
    !!name.trim(),
    vibes.length > 0,
  ][step];

  const finish = async () => {
    setBusy(true);
    setErr('');
    const d = parseInt(days, 10);
    const {items, getThere} = generateItinerary({recs, area: finalArea, season, days: d, travelers: n, budgetMax: maxN, vibes});
    const trip = await createTrip({
      Name: `${finalArea} in ${season.toLowerCase()}`, 'Join code': makeCode(), Area: finalArea, Season: season,
      Days: d, 'Travelers count': n, 'Budget min': minN, 'Budget max': maxN, 'Split method': 'Evenly',
      'Travel personality': personalityFor(vibes), 'How to get there': getThere, Status: 'Planning',
    });
    if (!trip) { setErr('Could not save the trip. Try again.'); setBusy(false); return; }
    await Promise.all([
      createTraveler({Name: name.trim(), Role: 'Organizer', Trip: [trip.id]}),
      ...friends.filter((f) => f.name.trim()).map((f) => createTraveler({Name: f.name.trim(), Contact: f.contact.trim(), Role: 'Traveler', Trip: [trip.id]})),
      ...items.map((i) => createItem({Title: i.title, Trip: [trip.id], Day: i.day, 'Time of day': i.time, Category: i.category, Notes: i.notes, Cost: Math.round(i.cost), 'Added by': 'Roamie'})),
    ]);
    await reload();
    onDone(trip.id, name.trim());
  };

  const titles = [
    'Where do you want to go?', 'When are you going?', 'How many days?',
    'What is your budget for the whole group?', 'Who is coming?', 'What kind of trip feels right?',
  ];

  return (
    <main className="mx-auto min-h-screen w-full max-w-lg px-6 pb-16 pt-8">
      <div className="flex items-center justify-between">
        <button className={secondaryBtn} onClick={step === 0 ? onCancel : () => setStep(step - 1)} disabled={busy}>Back</button>
        <p className="text-lg font-semibold text-foregroundMuted">Question {step + 1} of {STEPS}</p>
      </div>
      <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-surfaceAlt" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS} aria-valuenow={step + 1} aria-label="Survey progress">
        <div className="h-full rounded-full bg-accent transition-all" style={{width: `${((step + 1) / STEPS) * 100}%`}} />
      </div>
      <h1 className="mt-10 font-display text-4xl font-semibold leading-tight">{titles[step]}</h1>

      <div className="mt-8 flex flex-col gap-4">
        {step === 0 && (
          <>
            {AREAS.map((a) => <Choice key={a} selected={area === a} onClick={() => setArea(a)}>{a}</Choice>)}
            <Choice selected={area === 'other'} onClick={() => setArea('other')}>Somewhere else</Choice>
            {area === 'other' && (
              <>
                <input className={inputCls} placeholder="City or region" value={otherArea} onChange={(e: any) => setOtherArea(e.target.value)} aria-label="Destination" />
                {otherArea.trim() && !recs.some((r) => r.area.toLowerCase() === otherArea.trim().toLowerCase()) && (
                  <p className="text-lg text-foregroundMuted">Roamie has no local picks there yet. You can still create the trip and add your own stops.</p>
                )}
              </>
            )}
          </>
        )}
        {step === 1 && SEASONS.map((s) => <Choice key={s} selected={season === s} onClick={() => setSeason(s)}>{s}</Choice>)}
        {step === 2 && (
          <SelectField label="Trip length" value={days} onChange={setDays} options={Array.from({length: 14}, (_, i) => ({value: String(i + 1), label: `${i + 1} ${i === 0 ? 'day' : 'days'}`}))} />
        )}
        {step === 3 && (
          <>
            {BUDGETS.map((b) => (
              <Choice key={b.label} selected={minN === b.min && maxN === b.max} onClick={() => { setMin(String(b.min)); setMax(String(b.max)); }}>{b.label}</Choice>
            ))}
            <div className={cardCls + ' mt-2'}>
              <p className="mb-4 text-lg font-semibold">Or type your own range</p>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Lowest"><input type="number" min={0} inputMode="numeric" className={inputCls} value={min} onChange={(e: any) => setMin(e.target.value)} placeholder="$800" /></Field>
                <Field label="Highest"><input type="number" min={0} inputMode="numeric" className={inputCls} value={max} onChange={(e: any) => setMax(e.target.value)} placeholder="$1,200" /></Field>
              </div>
              {maxN > 0 && maxN < minN && <p role="alert" className="mt-3 text-lg">The highest amount must be at least the lowest.</p>}
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <Field label="Your name"><input className={inputCls} value={name} onChange={(e: any) => setName(e.target.value)} placeholder="Name" /></Field>
            <SelectField label="How many people" value={count} onChange={setCountAndFriends} options={Array.from({length: 12}, (_, i) => ({value: String(i + 1), label: `${i + 1} ${i === 0 ? 'person' : 'people'}`}))} />
            {friends.length > 0 && (
              <div className="flex flex-col gap-5">
                <p className="text-lg text-foregroundMuted">Add friends now, or share the trip code later.</p>
                {friends.map((f, i) => (
                  <div key={i} className={cardCls + ' flex flex-col gap-4'}>
                    <input className={inputCls} aria-label={`Friend ${i + 1} name`} placeholder={`Friend ${i + 1} name`} value={f.name} onChange={(e: any) => setFriends((cur) => cur.map((x, j) => (j === i ? {...x, name: e.target.value} : x)))} />
                    <input className={inputCls} aria-label={`Friend ${i + 1} email or phone`} placeholder="Email or phone" value={f.contact} onChange={(e: any) => setFriends((cur) => cur.map((x, j) => (j === i ? {...x, contact: e.target.value} : x)))} />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        {step === 5 && (
          <>
            <p className="text-lg text-foregroundMuted">Pick up to two.</p>
            {VIBES.map((v) => <Choice key={v} selected={vibes.includes(v)} onClick={() => toggleVibe(v)} hint={VIBE_HINT[v]}>{v}</Choice>)}
            {vibes.length > 0 && (
              <div className={cardCls + ' mt-2'}>
                <p className="text-lg text-foregroundMuted">Your travel personality</p>
                <p className="mt-1 font-display text-3xl font-semibold leading-tight">{personalityFor(vibes)}</p>
                <p className="mt-3 text-lg text-foregroundMuted">{finalArea}, {season.toLowerCase()}, {days} days, {money(minN)} to {money(maxN)} for {n} {n === 1 ? 'person' : 'people'}.</p>
              </div>
            )}
          </>
        )}
      </div>

      {err && <p role="alert" className="mt-6 text-lg font-medium">{err}</p>}
      <div className="mt-10">
        {step < STEPS - 1 ? (
          <button className={primaryBtn + ' w-full'} disabled={!valid} onClick={() => setStep(step + 1)}>Next</button>
        ) : (
          <button className={primaryBtn + ' w-full'} disabled={!valid || busy} onClick={finish}>{busy ? 'Building your trip…' : 'Build my itinerary'}</button>
        )}
      </div>
    </main>
  );
}
