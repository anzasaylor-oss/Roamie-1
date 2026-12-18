import React, {useState} from 'react';
import {useData} from './DataContext';
import {Field, cardCls, inputCls, primaryBtn, secondaryBtn} from './ui';

export function Welcome({onStart, onJoined}: {onStart: () => void; onJoined: (tripId: string, name: string) => void}) {
  const {trips, travelers, createTraveler, reload, mutating} = useData();
  const [joining, setJoining] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');

  const join = async () => {
    const trip = trips.find((t) => t.code.trim().toUpperCase() === code.trim().toUpperCase());
    if (!trip) { setErr('No trip has that code. Check the letters and try again.'); return; }
    if (!name.trim()) { setErr('Add your name so friends can see who joined.'); return; }
    const exists = travelers.find((t) => t.tripIds.includes(trip.id) && t.name.toLowerCase() === name.trim().toLowerCase());
    if (!exists) {
      const rec = await createTraveler({Name: name.trim(), Role: 'Traveler', Trip: [trip.id]});
      if (!rec) { setErr('Could not add you to the trip. Try again.'); return; }
      await reload();
    }
    onJoined(trip.id, name.trim());
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-6 py-14">
      <h1 className="font-display text-6xl font-semibold leading-none text-foregroundMuted">Roamie</h1>
      <p className="mt-6 max-w-prose text-2xl leading-snug text-foregroundMuted">
        Answer a few questions and get a trip plan your whole group can edit, budget and split.
      </p>
      <div className="mt-12 flex flex-col gap-4">
        <button className={primaryBtn} onClick={onStart}>Plan a new trip</button>
        {!joining && <button className={secondaryBtn + ' min-h-[56px] text-xl'} onClick={() => setJoining(true)}>Join with a trip code</button>}
      </div>
      {joining && (
        <section className={cardCls + ' mt-8'} aria-label="Join a trip">
          <div className="flex flex-col gap-5">
            <Field label="Trip code">
              <input className={inputCls} value={code} onChange={(e: any) => { setCode(e.target.value.toUpperCase()); setErr(''); }} placeholder="LISBON1" autoCapitalize="characters" />
            </Field>
            <Field label="Your name">
              <input className={inputCls} value={name} onChange={(e: any) => { setName(e.target.value); setErr(''); }} placeholder="Name" />
            </Field>
            {err && <p role="alert" className="text-lg font-medium text-foreground">{err}</p>}
            <button className={primaryBtn} onClick={join} disabled={mutating}>Join trip</button>
          </div>
        </section>
      )}
    </main>
  );
}
