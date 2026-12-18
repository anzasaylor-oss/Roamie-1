import React, {useMemo, useState} from 'react';
import {useData} from './DataContext';
import {Agg, Field, SelectField, Sheet, Val, cardCls, inputCls, primaryBtn, secondaryBtn} from './ui';
import {SPLIT_METHODS, computeBalances, money, money2, type Trip} from '../utils';

function BudgetSheet({trip, onClose}: {trip: Trip; onClose: () => void}) {
  const {updateTrip, reload, mutating} = useData();
  const [min, setMin] = useState(String(trip.min));
  const [max, setMax] = useState(String(trip.max));
  const bad = Number(max) < Number(min) || !Number(max);
  const save = async () => {
    const ok = await updateTrip(trip.id, {'Budget min': Number(min) || 0, 'Budget max': Number(max) || 0});
    if (ok) { await reload(); onClose(); }
  };
  return (
    <Sheet title="Budget range" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Lowest"><input type="number" min={0} className={inputCls} value={min} onChange={(e: any) => setMin(e.target.value)} /></Field>
          <Field label="Highest"><input type="number" min={0} className={inputCls} value={max} onChange={(e: any) => setMax(e.target.value)} /></Field>
        </div>
        {bad && <p role="alert" className="text-lg">The highest amount must be at least the lowest.</p>}
        <button className={primaryBtn} onClick={save} disabled={bad || mutating}>Save budget</button>
      </div>
    </Sheet>
  );
}

function ExpenseSheet({trip, onClose}: {trip: Trip; onClose: () => void}) {
  const {travelers, createExpense, reload, mutating} = useData();
  const people = travelers.filter((t) => t.tripIds.includes(trip.id));
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [payer, setPayer] = useState(people[0]?.id ?? '');
  const [among, setAmong] = useState<string[]>(people.map((p) => p.id));
  const toggle = (id: string) => setAmong((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const save = async () => {
    const ok = await createExpense({Description: desc.trim(), Amount: Number(amount), Trip: [trip.id], 'Paid by': payer ? [payer] : [], 'Split among': among});
    if (ok) { await reload(); onClose(); }
  };
  return (
    <Sheet title="Add an expense" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <Field label="What was it for?"><input className={inputCls} value={desc} onChange={(e: any) => setDesc(e.target.value)} placeholder="Taxi from the airport" /></Field>
        <Field label="Amount"><input type="number" min={0} step="0.01" inputMode="decimal" className={inputCls} value={amount} onChange={(e: any) => setAmount(e.target.value)} placeholder="$0.00" /></Field>
        <SelectField label="Who paid" value={payer} onChange={setPayer} options={people.map((p) => ({value: p.id, label: p.name}))} />
        {trip.split === 'By person' && (
          <fieldset>
            <legend className="mb-2 text-base font-semibold text-foregroundMuted">Split between</legend>
            <div className="flex flex-wrap gap-3">
              {people.map((p) => (
                <button key={p.id} type="button" aria-pressed={among.includes(p.id)} onClick={() => toggle(p.id)} className={`min-h-[48px] rounded-full px-5 text-lg font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 ${among.includes(p.id) ? 'bg-foreground text-background' : 'bg-surfaceAlt text-foreground'}`}>{p.name}</button>
              ))}
            </div>
          </fieldset>
        )}
        <button className={primaryBtn} onClick={save} disabled={!desc.trim() || !(Number(amount) > 0) || !payer || mutating}>Add expense</button>
      </div>
    </Sheet>
  );
}

export function Budget({trip}: {trip: Trip}) {
  const {items, travelers, expenses, updateTrip, deleteExpense, reload, tables, mutating} = useData();
  const [sheet, setSheet] = useState<'budget' | 'expense' | null>(null);
  const [pct, setPct] = useState<Record<string, number>>({});
  const people = travelers.filter((t) => t.tripIds.includes(trip.id));
  const mine = items.filter((i) => i.tripIds.includes(trip.id));
  const exp = expenses.filter((e) => e.tripIds.includes(trip.id));
  const planned = mine.reduce((s, i) => s + i.cost, 0);
  const spent = exp.reduce((s, e) => s + e.amount, 0);
  const n = Math.max(1, people.length || trip.count);
  const pcts = useMemo(() => {
    const o: Record<string, number> = {};
    people.forEach((p) => (o[p.id] = pct[p.id] ?? Math.round(100 / n)));
    return o;
  }, [people.length, pct, n]);
  const {rows, settlements} = computeBalances(people, exp, trip.split, pcts);
  const pctTotal = Object.values(pcts).reduce((a, b) => a + b, 0);
  const fit = trip.max > 0 ? Math.min(100, (planned / trip.max) * 100) : 0;
  const over = trip.max > 0 && planned > trip.max;
  const under = planned < trip.min;

  const setSplit = async (v: string) => {
    const ok = await updateTrip(trip.id, {'Split method': v});
    if (ok) await reload();
  };
  const remove = async (id: string) => { const ok = await deleteExpense(id); if (ok) await reload(); };

  return (
    <div className="flex flex-col gap-10">
      <section className={cardCls} aria-labelledby="budget-h">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 id="budget-h" className="font-display text-4xl font-semibold leading-tight">Budget</h1>
            <p className="mt-2 text-xl text-foregroundMuted">{money(trip.min)} to {money(trip.max)} for the group</p>
          </div>
          <button className={secondaryBtn} onClick={() => setSheet('budget')}>Change</button>
        </div>
        <div className="mt-6 h-4 w-full overflow-hidden rounded-full bg-surfaceAlt" role="img" aria-label={`Planned cost is ${Math.round(fit)} percent of the highest budget`}>
          <div className={`h-full rounded-full ${over ? 'bg-foreground' : 'bg-accent'}`} style={{width: `${fit}%`}} />
        </div>
        <div className="mt-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-base text-foregroundMuted">Planned in itinerary</p>
            <p className="font-display text-3xl font-semibold"><Agg value={planned} display={money(planned)} records={mine.map((i) => i.rec)} table={tables.items} fields={['Cost']} label="Planned itinerary cost" /></p>
          </div>
          <div className="text-right">
            <p className="text-base text-foregroundMuted">Per person</p>
            <p className="font-display text-3xl font-semibold">{money(planned / n)}</p>
          </div>
        </div>
        <p className="mt-4 text-lg">{over ? `${money(planned - trip.max)} over the highest budget.` : under ? `${money(trip.min - planned)} below the lowest budget, room for more.` : 'Inside the budget range.'}</p>
      </section>

      <section aria-labelledby="split-h">
        <h2 id="split-h" className="mb-4 font-display text-3xl font-semibold">Split costs</h2>
        <SelectField label="How to split" value={trip.split} onChange={setSplit} options={SPLIT_METHODS.map((m) => ({value: m, label: m === 'Evenly' ? 'Split evenly' : m === 'By person' ? 'Choose who shares each cost' : 'Split by percentage'}))} />
        {trip.split === 'By percentage' && (
          <div className={cardCls + ' mt-5'}>
            <p className="mb-4 text-lg text-foregroundMuted">Percentages apply on this device only.</p>
            <div className="flex flex-col gap-4">
              {people.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-4">
                  <span className="text-xl font-semibold">{p.name}</span>
                  <div className="flex w-32 items-center gap-2">
                    <input type="number" min={0} max={100} aria-label={`${p.name} percentage`} className={inputCls + ' text-right'} value={pcts[p.id]} onChange={(e: any) => setPct((c) => ({...c, [p.id]: Number(e.target.value) || 0}))} />
                    <span className="text-lg">%</span>
                  </div>
                </div>
              ))}
            </div>
            {pctTotal !== 100 && <p role="alert" className="mt-4 text-lg">Shares add up to {pctTotal}%. Aim for 100%.</p>}
          </div>
        )}
      </section>

      <section aria-labelledby="exp-h">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="exp-h" className="font-display text-3xl font-semibold">Expenses</h2>
          <button className={secondaryBtn} onClick={() => setSheet('expense')} disabled={people.length === 0}>Add expense</button>
        </div>
        {exp.length === 0 ? (
          <p className="rounded bg-surfaceAlt p-6 text-lg text-foregroundMuted">No shared expenses yet. Add what each person pays and Roamie works out who owes whom.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {exp.map((e) => {
              const payer = people.find((p) => p.id === e.paidBy[0]);
              return (
                <li key={e.id} className="flex items-center justify-between gap-4 rounded bg-surface p-6 shadow-md">
                  <div className="min-w-0">
                    <p className="text-xl font-semibold"><Val record={e.rec} field="Description" /></p>
                    <p className="text-base text-foregroundMuted">Paid by {payer?.name ?? 'someone'}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <p className="text-xl font-semibold tabular-nums"><Val record={e.rec} field="Amount" format={() => money2(e.amount)} /></p>
                    <button className={secondaryBtn} aria-label={`Remove ${e.description}`} onClick={() => remove(e.id)} disabled={mutating}>Remove</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {exp.length > 0 && <p className="mt-4 text-lg text-foregroundMuted">Total spent: <Agg value={spent} display={money2(spent)} records={exp.map((e) => e.rec)} table={tables.expenses} fields={['Amount']} label="Total expenses" className="font-semibold text-foreground" /></p>}
      </section>

      {exp.length > 0 && (
        <section className={cardCls} aria-labelledby="owe-h">
          <h2 id="owe-h" className="font-display text-3xl font-semibold">Who owes what</h2>
          <ul className="mt-5 flex flex-col gap-3">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 text-xl">
                <span className="font-semibold">{r.name}</span>
                <span className="tabular-nums">{r.net > 0.005 ? `gets back ${money2(r.net)}` : r.net < -0.005 ? `owes ${money2(-r.net)}` : 'settled'}</span>
              </li>
            ))}
          </ul>
          {settlements.length > 0 && (
            <div className="mt-6 rounded bg-surfaceAlt p-5">
              <p className="mb-2 text-lg font-semibold">To settle up</p>
              <ul className="flex flex-col gap-2">
                {settlements.map((s, i) => <li key={i} className="text-lg">{s.from} pays {s.to} <span className="font-semibold tabular-nums">{money2(s.amount)}</span></li>)}
              </ul>
            </div>
          )}
        </section>
      )}
      {sheet === 'budget' && <BudgetSheet trip={trip} onClose={() => setSheet(null)} />}
      {sheet === 'expense' && <ExpenseSheet trip={trip} onClose={() => setSheet(null)} />}
    </div>
  );
}
