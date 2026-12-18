import React, {createContext, useCallback, useContext, useRef} from 'react';
import {
  useBase, useRecords, useCreateRecord, useUpdateRecord, useDeleteRecord,
  ALL_ROWS, getSelectValue, getLinkedRecordIds,
} from '../lib/airtable-hooks';
import type {Rec, Trip, Traveler, Item, Expense} from '../utils';

type Ctx = {
  tables: any;
  trips: Trip[]; travelers: Traveler[]; items: Item[]; expenses: Expense[]; recs: Rec[];
  loading: boolean; loadError: string | null; mutationError: string | null; mutating: boolean;
  reload: () => Promise<void>;
  createTrip: (f: any) => Promise<any>;
  updateTrip: (id: string, f: any) => Promise<any>;
  createTraveler: (f: any) => Promise<any>;
  deleteTraveler: (id: string) => Promise<any>;
  createItem: (f: any) => Promise<any>;
  updateItem: (id: string, f: any) => Promise<any>;
  deleteItem: (id: string) => Promise<any>;
  createExpense: (f: any) => Promise<any>;
  deleteExpense: (id: string) => Promise<any>;
};

const DataCtx = createContext<Ctx | null>(null);
export const useData = () => useContext(DataCtx) as Ctx;

const num = (v: any) => (typeof v === 'number' ? v : 0);
const str = (v: any) => (typeof v === 'string' ? v : '');

export function DataProvider({children}: {children: React.ReactNode}) {
  const {base} = useBase();
  const tripsT = base?.getTableByName('Trips');
  const travelersT = base?.getTableByName('Travelers');
  const itemsT = base?.getTableByName('Itinerary Items');
  const expensesT = base?.getTableByName('Expenses');
  const recsT = base?.getTableByName('Recommendations');

  const tripsQ = useRecords(tripsT, {fields: ['Name', 'Join code', 'Area', 'Season', 'Days', 'Travelers count', 'Budget min', 'Budget max', 'Split method', 'Travel personality', 'How to get there', 'Status'], where: ALL_ROWS});
  const travelersQ = useRecords(travelersT, {fields: ['Name', 'Contact', 'Role', 'Trip'], where: ALL_ROWS});
  const itemsQ = useRecords(itemsT, {fields: ['Title', 'Trip', 'Day', 'Time of day', 'Category', 'Notes', 'Cost', 'Added by'], where: ALL_ROWS});
  const expensesQ = useRecords(expensesT, {fields: ['Description', 'Trip', 'Amount', 'Paid by', 'Split among'], where: ALL_ROWS});
  const recsQ = useRecords(recsT, {fields: ['Name', 'Area', 'Season', 'Category', 'Vibe', 'Typical cost', 'Description', 'Getting there'], where: ALL_ROWS});

  const tripCreate = useCreateRecord(tripsT, {fields: ['Name', 'Join code', 'Area', 'Season', 'Days', 'Travelers count', 'Budget min', 'Budget max', 'Split method', 'Travel personality', 'How to get there', 'Status'], where: ALL_ROWS});
  const tripUpdate = useUpdateRecord(tripsT, {fields: ['Days', 'Travelers count', 'Budget min', 'Budget max', 'Split method', 'Status'], where: ALL_ROWS});
  const travelerCreate = useCreateRecord(travelersT, {fields: ['Name', 'Contact', 'Role', 'Trip'], where: ALL_ROWS});
  const travelerDelete = useDeleteRecord(travelersT, {where: ALL_ROWS});
  const itemCreate = useCreateRecord(itemsT, {fields: ['Title', 'Trip', 'Day', 'Time of day', 'Category', 'Notes', 'Cost', 'Added by'], where: ALL_ROWS});
  const itemUpdate = useUpdateRecord(itemsT, {fields: ['Title', 'Day', 'Time of day', 'Category', 'Notes', 'Cost', 'Added by'], where: ALL_ROWS});
  const itemDelete = useDeleteRecord(itemsT, {where: ALL_ROWS});
  const expenseCreate = useCreateRecord(expensesT, {fields: ['Description', 'Trip', 'Amount', 'Paid by', 'Split among'], where: ALL_ROWS});
  const expenseDelete = useDeleteRecord(expensesT, {where: ALL_ROWS});

  const queries = [tripsQ, travelersQ, itemsQ, expensesQ, recsQ];
  const anyLoading = queries.some((q) => q.loading);
  const loadedOnce = useRef(false);
  if (!anyLoading && base) loadedOnce.current = true;
  const loadError = queries.find((q) => q.error)?.error?.message ?? null;

  const reload = useCallback(async () => {
    await Promise.all([tripsQ.refetch(), travelersQ.refetch(), itemsQ.refetch(), expensesQ.refetch()]);
  }, [tripsQ.refetch, travelersQ.refetch, itemsQ.refetch, expensesQ.refetch]);

  const trips: Trip[] = tripsQ.records.map((r: any) => ({
    id: r.id, rec: r,
    name: r.getCellValueAsString('Name'), code: r.getCellValueAsString('Join code'),
    area: r.getCellValueAsString('Area'), season: getSelectValue(r.getCellValue('Season')) || '',
    days: num(r.getCellValue('Days')), count: num(r.getCellValue('Travelers count')),
    min: num(r.getCellValue('Budget min')), max: num(r.getCellValue('Budget max')),
    split: getSelectValue(r.getCellValue('Split method')) || 'Evenly',
    personality: r.getCellValueAsString('Travel personality'),
    getThere: str(r.getCellValue('How to get there')),
    status: getSelectValue(r.getCellValue('Status')) || 'Planning',
  }));
  const travelers: Traveler[] = travelersQ.records.map((r: any) => ({
    id: r.id, rec: r, name: r.getCellValueAsString('Name'), contact: r.getCellValueAsString('Contact'),
    role: getSelectValue(r.getCellValue('Role')) || 'Traveler', tripIds: getLinkedRecordIds(r.getCellValue('Trip')),
  }));
  const items: Item[] = itemsQ.records.map((r: any) => ({
    id: r.id, rec: r, title: r.getCellValueAsString('Title'), tripIds: getLinkedRecordIds(r.getCellValue('Trip')),
    day: num(r.getCellValue('Day')) || 1, time: getSelectValue(r.getCellValue('Time of day')) || 'Morning',
    category: getSelectValue(r.getCellValue('Category')) || 'Spot', notes: str(r.getCellValue('Notes')),
    cost: num(r.getCellValue('Cost')), addedBy: r.getCellValueAsString('Added by'),
  }));
  const expenses: Expense[] = expensesQ.records.map((r: any) => ({
    id: r.id, rec: r, description: r.getCellValueAsString('Description'), amount: num(r.getCellValue('Amount')),
    tripIds: getLinkedRecordIds(r.getCellValue('Trip')), paidBy: getLinkedRecordIds(r.getCellValue('Paid by')),
    splitAmong: getLinkedRecordIds(r.getCellValue('Split among')),
  }));
  const recs: Rec[] = recsQ.records.map((r: any) => ({
    id: r.id, name: r.getCellValueAsString('Name'), area: r.getCellValueAsString('Area'),
    seasons: ((r.getCellValue('Season') as any[]) || []).map((s) => getSelectValue(s) || ''),
    category: getSelectValue(r.getCellValue('Category')) || '',
    vibes: ((r.getCellValue('Vibe') as any[]) || []).map((s) => getSelectValue(s) || ''),
    cost: num(r.getCellValue('Typical cost')), desc: str(r.getCellValue('Description')),
    getting: str(r.getCellValue('Getting there')),
  }));

  const mutationError =
    [tripCreate, tripUpdate, travelerCreate, travelerDelete, itemCreate, itemUpdate, itemDelete, expenseCreate, expenseDelete]
      .find((m) => m.error)?.error?.message ?? null;
  const mutating = [tripCreate, tripUpdate, travelerCreate, travelerDelete, itemCreate, itemUpdate, itemDelete, expenseCreate, expenseDelete]
    .some((m) => m.loading);

  const value: Ctx = {
    tables: {trips: tripsT, travelers: travelersT, items: itemsT, expenses: expensesT, recs: recsT},
    trips, travelers, items, expenses, recs,
    loading: !loadedOnce.current, loadError, mutationError, mutating, reload,
    createTrip: (f) => tripCreate.mutate(f),
    updateTrip: (id, f) => tripUpdate.mutate({recordId: id, fields: f}),
    createTraveler: (f) => travelerCreate.mutate(f),
    deleteTraveler: (id) => travelerDelete.mutate(id),
    createItem: (f) => itemCreate.mutate(f),
    updateItem: (id, f) => itemUpdate.mutate({recordId: id, fields: f}),
    deleteItem: (id) => itemDelete.mutate(id),
    createExpense: (f) => expenseCreate.mutate(f),
    deleteExpense: (id) => expenseDelete.mutate(id),
  };
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}
