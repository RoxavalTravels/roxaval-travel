import { useState } from 'react';
import type { ReactNode } from 'react';
import { Loader2Icon } from 'lucide-react';
import { apiPatch, ApiRequestError } from '../../../lib/api';
import { TRAVEL_STYLES } from '../../../lib/travelStyles';
import { useToast } from '../../components/ToastProvider';

const HOTEL_CATEGORIES = ['Budget', 'Standard', 'Deluxe', 'Boutique', 'Luxury', 'Resort'];
const TRANSPORT_OPTIONS = ['Private Car', 'Van', 'SUV', 'Minibus', 'No Preference'];

export interface EditableRequest {
  _id: string;
  travelers: { adults: number; children: number; infants: number; childAges?: number[]; infantAges?: number[] };
  hotelCategory: string;
  roomTypePreference?: string;
  travelStyle: string;
  transportPreference?: string;
  guideRequired?: boolean;
  estimatedBudget?: { amount?: number; currency: string };
}

const field = 'w-full rounded-lg border border-forest/15 bg-white px-2 py-1.5 text-xs text-forest outline-none focus:border-emerald';
const num = (v: string, min: number) => Math.max(min, Math.floor(Number(v) || 0));
const ages = (v: string) => v.split(/[,\s]+/).filter(Boolean).map((a) => Math.floor(Number(a))).filter((a) => Number.isFinite(a) && a >= 0);

function Labelled({ text, children }: { text: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1 block text-[11px] text-forest/50">{text}</span>{children}</label>;
}

/** Admin edits what a lead (e.g. a Meta lead ad) left incomplete: travellers, style, hotel category, vehicle, guide. */
export function RequestDetailsForm({ request, onSaved, onCancel }: { request: EditableRequest; onSaved: () => void; onCancel: () => void }) {
  const toast = useToast();
  const [adults, setAdults] = useState(String(request.travelers.adults));
  const [children, setChildren] = useState(String(request.travelers.children));
  const [infants, setInfants] = useState(String(request.travelers.infants));
  const [childAges, setChildAges] = useState((request.travelers.childAges ?? []).join(', '));
  const [infantAges, setInfantAges] = useState((request.travelers.infantAges ?? []).join(', '));
  const [hotelCategory, setHotelCategory] = useState(request.hotelCategory);
  const [travelStyle, setTravelStyle] = useState(request.travelStyle);
  const [transport, setTransport] = useState(request.transportPreference || 'No Preference');
  const [guide, setGuide] = useState(!!request.guideRequired);
  const [room, setRoom] = useState(request.roomTypePreference ?? '');
  const [budget, setBudget] = useState(request.estimatedBudget?.amount != null ? String(request.estimatedBudget.amount) : '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const a = num(adults, 1);
    const c = num(children, 0);
    const i = num(infants, 0);
    const ca = ages(childAges);
    const ia = ages(infantAges);
    if (ca.length !== c) { toast(`Enter ${c} child age${c === 1 ? '' : 's'} (separated by commas), or set the number of children to ${ca.length}.`, 'error'); return; }
    if (ia.length !== i) { toast(`Enter ${i} infant age${i === 1 ? '' : 's'} (separated by commas), or set the number of infants to ${ia.length}.`, 'error'); return; }
    setSaving(true);
    try {
      await apiPatch(`/custom-tours/${request._id}/details`, {
        travelers: { adults: a, children: c, infants: i, childAges: ca, infantAges: ia },
        hotelCategory, travelStyle, transportPreference: transport, guideRequired: guide, roomTypePreference: room.trim(),
        ...(budget.trim() !== '' ? { estimatedBudget: { amount: Number(budget) } } : {}),
      });
      toast('Request details updated.');
      onSaved();
    } catch (e) {
      toast(e instanceof ApiRequestError ? e.message : 'Could not update the request details.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-emerald/30 bg-emerald/5 p-3">
      <div className="grid grid-cols-3 gap-2">
        <Labelled text="Adults"><input type="number" min={1} value={adults} onChange={(e) => setAdults(e.target.value)} className={field} /></Labelled>
        <Labelled text="Children"><input type="number" min={0} value={children} onChange={(e) => setChildren(e.target.value)} className={field} /></Labelled>
        <Labelled text="Infants"><input type="number" min={0} value={infants} onChange={(e) => setInfants(e.target.value)} className={field} /></Labelled>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Labelled text="Child ages (e.g. 5, 9)"><input value={childAges} onChange={(e) => setChildAges(e.target.value)} className={field} /></Labelled>
        <Labelled text="Infant ages (e.g. 1)"><input value={infantAges} onChange={(e) => setInfantAges(e.target.value)} className={field} /></Labelled>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Labelled text="Travel style"><select value={travelStyle} onChange={(e) => setTravelStyle(e.target.value)} className={field}>{TRAVEL_STYLES.map((s) => <option key={s}>{s}</option>)}</select></Labelled>
        <Labelled text="Hotel category"><select value={hotelCategory} onChange={(e) => setHotelCategory(e.target.value)} className={field}>{HOTEL_CATEGORIES.map((s) => <option key={s}>{s}</option>)}</select></Labelled>
        <Labelled text="Vehicle type"><select value={transport} onChange={(e) => setTransport(e.target.value)} className={field}>{TRANSPORT_OPTIONS.map((s) => <option key={s}>{s}</option>)}</select></Labelled>
        <Labelled text="Guide required"><select value={guide ? 'yes' : 'no'} onChange={(e) => setGuide(e.target.value === 'yes')} className={field}><option value="no">No</option><option value="yes">Yes</option></select></Labelled>
        <Labelled text="Room type preference"><input value={room} onChange={(e) => setRoom(e.target.value)} maxLength={255} className={field} /></Labelled>
        <Labelled text={`Budget${request.estimatedBudget?.currency ? ` (${request.estimatedBudget.currency})` : ''}`}><input type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} className={field} /></Labelled>
      </div>
      <p className="text-[11px] text-forest/40">A quotation that was already sent does not change. The new values are used the next time the quotation is built.</p>
      <div className="flex justify-end gap-2">
        <button type="button" disabled={saving} onClick={onCancel} className="rounded-full px-3 py-1 text-xs font-semibold text-forest/60 hover:bg-forest/5 disabled:opacity-60">Cancel</button>
        <button type="button" disabled={saving} onClick={save} className="flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-xs font-semibold text-cream hover:bg-emerald disabled:opacity-60">
          {saving && <Loader2Icon className="h-3 w-3 animate-spin" />} Save
        </button>
      </div>
    </div>
  );
}
