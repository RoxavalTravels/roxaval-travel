import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangleIcon, CheckIcon, ChevronDownIcon, ChevronUpIcon, DownloadIcon, EyeIcon, Loader2Icon, MessageCircleIcon, PencilIcon, PlusIcon, SaveIcon, SendIcon, TrashIcon, UserCheckIcon, WandSparklesIcon, XIcon } from 'lucide-react';
import { apiGetAll, apiGetOne, apiPatch, apiPost, ApiRequestError } from '../../../lib/api';
import { whatsAppLink } from '../../../lib/contact';
import { formatMoney } from '../../../lib/money';
import { QUOTE_CURRENCIES, usdRate, convertPricingFromUsd, convertPricingToUsd } from '../../../lib/quoteCurrency';
import { formatDate, formatDateTime } from '../../../lib/date';
import { useToast } from '../../components/ToastProvider';
import { useConfirm } from '../../components/ConfirmDialog';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { PriorityBadge } from '../../components/PriorityBadge';
import { RequestDetailsForm } from './RequestDetailsForm';
import { Timeline } from '../../../components/ui/Timeline';
import { resolveRequestStage } from '../../../lib/tourTimeline';
import { MessagingPanel } from '../../../components/messaging/MessagingPanel';
import { NotesBlock } from '../../../components/quotation/NotesBlock';
import { TranslatedTextarea, emptyLocalizedString, type LocalizedString } from '../../components/fields/TranslatedFields';
import { ImageUploader } from '../../components/fields/Fields';
import {
  TextField,
  TextAreaField,
  NumberField,
  SelectField,
  CheckboxField,
  RepeatSection,
  CollapsibleRow,
  TagListInput,
  FieldWrap } from
'../../components/fields/Fields';
import { HotelPickerModal, type RoomOccupancy } from '../../components/itinerary-picker/HotelPickerModal';
import { ActivityPickerModal } from '../../components/itinerary-picker/ActivityPickerModal';
import { TransferPickerModal } from '../../components/itinerary-picker/TransferPickerModal';
import { HotelVouchersPanel } from '../../components/HotelVouchersPanel';

const PRIORITY_OPTIONS = ['Low', 'Medium', 'High'];

const MEAL_OPTIONS = ['Breakfast', 'Lunch', 'Dinner'];

const DEFAULT_INCLUSIONS_EN = `Accommodation in 3-Star or 4-Star Hotels
Comfortable rooms with modern amenities, including daily breakfast and dinner as per the itinerary.

Chauffeur Guide With Luxury Car/Van
Professional, English-speaking chauffeur guide to accompany you throughout the journey.

All Sightseeing & Excursions
Visits to all major attractions mentioned in the itinerary.

Airport Pickup & Drop-off
Meet-and-greet on arrival and smooth departure transfer at the end of the tour.

Private Transport Throughout the Tour
Fully air-conditioned luxury vehicle for your exclusive use.`;

const DEFAULT_INCLUSIONS_DE = `Unterkunft in 3- oder 4-Sterne-Hotels
Komfortable Zimmer mit moderner Ausstattung, einschließlich täglichem Frühstück und Abendessen gemäß Reiseplan.

Chauffeur-Guide mit Luxus-PKW/Van
Professioneller, englischsprachiger Chauffeur-Guide, der Sie während der gesamten Reise begleitet.

Alle Besichtigungen & Ausflüge
Besuche aller im Reiseplan genannten Hauptattraktionen.

Flughafenabholung & -transfer
Empfang bei der Ankunft und reibungsloser Abreisetransfer am Ende der Reise.

Privater Transport während der gesamten Reise
Vollklimatisiertes Luxusfahrzeug zur exklusiven Nutzung.`;

const DEFAULT_INCLUSIONS_FR = `Hébergement en Hôtels 3 ou 4 Étoiles
Chambres confortables avec équipements modernes, incluant le petit-déjeuner et le dîner quotidiens selon l'itinéraire.

Chauffeur-Guide avec Voiture/Van de Luxe
Chauffeur-guide professionnel, parlant anglais, qui vous accompagne tout au long du voyage.

Toutes les Visites & Excursions
Visites de toutes les principales attractions mentionnées dans l'itinéraire.

Accueil & Transfert à l'Aéroport
Accueil à l'arrivée et transfert de départ sans encombre à la fin du circuit.

Transport Privé Pendant Tout le Circuit
Véhicule de luxe entièrement climatisé pour votre usage exclusif.`;

const DEFAULT_EXCLUSIONS_EN = `Air Tickets
Visa Fee
Lunch and any other meals not mentioned in the itinerary
Personal Expenses such as laundry, tips, telephone calls, mini-bar, etc.
Early Check-in & Late Checkout Charges at hotels
Entrance Tickets to sightseeing places and activities`;

const DEFAULT_EXCLUSIONS_DE = `Flugtickets
Visagebühr
Mittagessen und alle anderen im Reiseplan nicht genannten Mahlzeiten
Persönliche Ausgaben wie Wäsche, Trinkgelder, Telefonate, Minibar usw.
Gebühren für frühen Check-in & späten Check-out in Hotels
Eintrittskarten für Sehenswürdigkeiten und Aktivitäten`;

const DEFAULT_EXCLUSIONS_FR = `Billets d'Avion
Frais de Visa
Déjeuner et tout autre repas non mentionné dans l'itinéraire
Dépenses Personnelles telles que blanchisserie, pourboires, appels téléphoniques, minibar, etc.
Frais d'Arrivée Anticipée & de Départ Tardif dans les hôtels
Billets d'Entrée pour les sites touristiques et activités`;

const DEFAULT_CANCELLATION_POLICY_EN = `Payment Policy
- Deposit: 50% of the total package cost is required at the time of booking to secure your reservation.
- Balance Payment: The remaining 50% must be paid no later than 14 days before or on arrival day in Sri Lanka.
- For last-minute bookings (within 14 days of travel), full payment is required upon confirmation.
- Payments can be made via online bank transfer or WhatsApp-coordinated payment.

Cancellation Policy
- More than 30 days before arrival: Full refund of deposit (minus any bank/transaction charges).
- 15–29 days before arrival: 50% of the deposit will be refunded.
- 14 days or less before arrival / No-show: No refund.
- Hotel cancellation policies may vary and will be applied accordingly.`;

const DEFAULT_CANCELLATION_POLICY_DE = `Zahlungsrichtlinie
- Anzahlung: 50 % der Gesamtreisekosten sind bei der Buchung zur Sicherung Ihrer Reservierung fällig.
- Restzahlung: Die restlichen 50 % müssen spätestens 14 Tage vor oder am Ankunftstag in Sri Lanka bezahlt werden.
- Bei kurzfristigen Buchungen (innerhalb von 14 Tagen vor Reisebeginn) ist die vollständige Zahlung bei Bestätigung fällig.
- Zahlungen können per Online-Banküberweisung oder über WhatsApp koordinierte Zahlung erfolgen.

Stornierungsrichtlinie
- Mehr als 30 Tage vor Ankunft: Vollständige Rückerstattung der Anzahlung (abzüglich etwaiger Bank-/Transaktionsgebühren).
- 15–29 Tage vor Ankunft: 50 % der Anzahlung werden zurückerstattet.
- 14 Tage oder weniger vor Ankunft / Nichterscheinen: Keine Rückerstattung.
- Die Stornierungsbedingungen der Hotels können variieren und werden entsprechend angewendet.`;

const DEFAULT_CANCELLATION_POLICY_FR = `Politique de Paiement
- Acompte : 50 % du coût total du forfait est requis au moment de la réservation pour garantir votre réservation.
- Solde : Les 50 % restants doivent être payés au plus tard 14 jours avant ou le jour de l'arrivée au Sri Lanka.
- Pour les réservations de dernière minute (dans les 14 jours précédant le voyage), le paiement intégral est requis à la confirmation.
- Les paiements peuvent être effectués par virement bancaire en ligne ou par paiement coordonné via WhatsApp.

Politique d'Annulation
- Plus de 30 jours avant l'arrivée : Remboursement intégral de l'acompte (moins les éventuels frais bancaires/de transaction).
- 15 à 29 jours avant l'arrivée : 50 % de l'acompte seront remboursés.
- 14 jours ou moins avant l'arrivée / Non-présentation : Aucun remboursement.
- Les politiques d'annulation des hôtels peuvent varier et seront appliquées en conséquence.`;

const DEFAULT_CUSTOMER_FACING_NOTES_EN = `IMPORTANT NOTES
This is just a quote; no reservations have been held yet or booking has not proceeded yet.
The rooms & rates are subject to availability at the time of booking / confirmation.
Hotel, sightseeing, meals, and transfer rates might change without prior notice until & unless the tour has been booked or confirmed from your end.
The change in dates will attract a re-quote.
Normal hotel check-in time is from 14:00 hours onwards & check-out time is at 12:00 hrs.
The above cost does not include any kind of surcharge, if applicable, during the given travel period.
Quotation might change due to currency rate fluctuation during confirmation & booking process (for international tours).
We are not responsible for any loss of your valuables like mobiles, bags, jewellery & money.

ADDITIONAL INFORMATION
Booking & Confirmation: A booking is confirmed once Roxaval Travels receives the initial deposit and a written/email/WhatsApp confirmation from the client.
All bookings are subject to availability of hotels, transport, and activities at the time of reservation.
Passport copies for all travelers must be provided at the time of booking for hotel check-in purposes.

Account Details
Bank Name: Hatton National Bank
Account Number: 119010103701
Bank Code: 119
Company Name: Roxaval Travels Pvt Ltd
Swift Code: HBLILKLX

Note: Above quote is based on the current rate of exchange. If the rate of exchange changes at the time of final billing, the package quote will change accordingly.

+94 77 880 3522 | bookings@roxavaltravels.com | www.roxavaltravels.com`;

const DEFAULT_CUSTOMER_FACING_NOTES_DE = `WICHTIGE HINWEISE
Dies ist lediglich ein Angebot; es wurden noch keine Reservierungen vorgenommen und keine Buchung ist erfolgt.
Zimmer & Preise unterliegen der Verfügbarkeit zum Zeitpunkt der Buchung/Bestätigung.
Hotel-, Besichtigungs-, Verpflegungs- und Transferpreise können sich ohne vorherige Ankündigung ändern, bis die Reise von Ihrer Seite gebucht oder bestätigt wurde.
Eine Änderung der Reisedaten erfordert ein neues Angebot.
Der reguläre Hotel-Check-in ist ab 14:00 Uhr, der Check-out um 12:00 Uhr.
Die oben genannten Kosten beinhalten keine Zuschläge, falls diese im jeweiligen Reisezeitraum anfallen.
Das Angebot kann sich aufgrund von Wechselkursschwankungen während des Bestätigungs- und Buchungsvorgangs ändern (bei internationalen Reisen).
Wir übernehmen keine Verantwortung für den Verlust Ihrer Wertsachen wie Mobiltelefone, Taschen, Schmuck & Geld.

ZUSÄTZLICHE INFORMATIONEN
Buchung & Bestätigung: Eine Buchung ist bestätigt, sobald Roxaval Travels die Anzahlung sowie eine schriftliche Bestätigung per E-Mail/WhatsApp vom Kunden erhalten hat.
Alle Buchungen unterliegen der Verfügbarkeit von Hotels, Transport und Aktivitäten zum Zeitpunkt der Reservierung.
Passkopien aller Reisenden müssen bei der Buchung für den Hotel-Check-in vorgelegt werden.

Kontodaten
Bankname: Hatton National Bank
Kontonummer: 119010103701
Bankleitzahl: 119
Firmenname: Roxaval Travels Pvt Ltd
Swift-Code: HBLILKLX

Hinweis: Das obige Angebot basiert auf dem aktuellen Wechselkurs. Sollte sich der Wechselkurs bis zur endgültigen Abrechnung ändern, wird sich der Angebotspreis entsprechend anpassen.

+94 77 880 3522 | bookings@roxavaltravels.com | www.roxavaltravels.com`;

const DEFAULT_CUSTOMER_FACING_NOTES_FR = `REMARQUES IMPORTANTES
Ceci est uniquement un devis ; aucune réservation n'a encore été effectuée et aucune réservation n'a été confirmée.
Les chambres et les tarifs sont soumis à disponibilité au moment de la réservation/confirmation.
Les tarifs des hôtels, visites, repas et transferts peuvent changer sans préavis tant que le circuit n'a pas été réservé ou confirmé de votre part.
Tout changement de dates entraînera un nouveau devis.
L'heure normale d'enregistrement à l'hôtel est à partir de 14h00 et le départ à 12h00.
Le coût ci-dessus n'inclut aucun supplément éventuellement applicable pendant la période de voyage indiquée.
Le devis peut changer en raison des fluctuations du taux de change lors de la confirmation et de la réservation (pour les circuits internationaux).
Nous ne sommes pas responsables de la perte de vos objets de valeur tels que téléphones, bagages, bijoux et argent.

INFORMATIONS COMPLÉMENTAIRES
Réservation & Confirmation : Une réservation est confirmée dès que Roxaval Travels reçoit l'acompte initial ainsi qu'une confirmation écrite par e-mail/WhatsApp du client.
Toutes les réservations sont soumises à la disponibilité des hôtels, transports et activités au moment de la réservation.
Des copies de passeport pour tous les voyageurs doivent être fournies au moment de la réservation pour l'enregistrement à l'hôtel.

Coordonnées Bancaires
Nom de la Banque : Hatton National Bank
Numéro de Compte : 119010103701
Code Banque : 119
Nom de l'Entreprise : Roxaval Travels Pvt Ltd
Code Swift : HBLILKLX

Remarque : Le devis ci-dessus est basé sur le taux de change actuel. Si le taux de change venait à changer au moment de la facturation finale, le prix du forfait sera ajusté en conséquence.

+94 77 880 3522 | bookings@roxavaltravels.com | www.roxavaltravels.com`;

const DEFAULT_INCLUSIONS: LocalizedString = { en: DEFAULT_INCLUSIONS_EN, de: DEFAULT_INCLUSIONS_DE, fr: DEFAULT_INCLUSIONS_FR };
const DEFAULT_EXCLUSIONS: LocalizedString = { en: DEFAULT_EXCLUSIONS_EN, de: DEFAULT_EXCLUSIONS_DE, fr: DEFAULT_EXCLUSIONS_FR };
const DEFAULT_CANCELLATION_POLICY: LocalizedString = { en: DEFAULT_CANCELLATION_POLICY_EN, de: DEFAULT_CANCELLATION_POLICY_DE, fr: DEFAULT_CANCELLATION_POLICY_FR };
const DEFAULT_CUSTOMER_FACING_NOTES: LocalizedString = { en: DEFAULT_CUSTOMER_FACING_NOTES_EN, de: DEFAULT_CUSTOMER_FACING_NOTES_DE, fr: DEFAULT_CUSTOMER_FACING_NOTES_FR };

interface RefOption {
  value: string;
  label: string;
}

interface ActivityPricingEntry {
  activity: string;
  name?: string;
  adultCount: number;
  childCount: number;
  infantCount: number;
  cost: number;
  selected: boolean;
}

interface TransferEntry {
  transfer: string;
  name?: string;
  withDriver: boolean;
  vehicleCount: number;
  cost: number;
  selected: boolean;
}

interface FlightEntry {
  airline: string;
  flightNumber: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  cost: number;
  selected: boolean;
}

interface HotelOptionEntry {
  optionKey?: string;
  hotel: string;
  hotelName?: string;
  roomType: string;
  roomTypeId: string;
  mealPlan: string;
  numberOfRooms: number;
  roomOccupancy: RoomOccupancy;
  roomCost: number;
  selected: boolean;
  /** Client-only: set when this room was picked with a rate that could not be verified for the day's date. */
  rateWarning?: string;
}

interface ItineraryDayForm {
  _key: string;
  // Links this day back to the Route Builder leg that generated it (one leg
  // = one night by default, or several consecutive days when extra nights
  // are added on that leg). Empty for days that predate Route Builder or
  // were added manually — those are left alone by all leg sync logic below.
  legId: string;
  dayNumber: number;
  date: string;
  title: LocalizedString;
  schedule: string;
  destinations: string[];
  activities: string[];
  customDestinations: string[];
  customActivities: string[];
  hotel: string;
  roomType: string;
  roomTypeId: string;
  mealPlan: string;
  numberOfRooms: number;
  roomOccupancy: RoomOccupancy;
  roomCost: number;
  hotelOptions: HotelOptionEntry[];
  meals: string[];
  transport: string;
  activityPricing: ActivityPricingEntry[];
  transfers: TransferEntry[];
  flights: FlightEntry[];
  dayCost: number;
  arrivalTime: string;
  departureTime: string;
  travelTime: string;
  notes: LocalizedString;
}

interface RouteLeg {
  id: string;
  departure: string;
  arrival: string;
  fromDate: string;
  toDate: string;
  nights: number;
}

interface ItineraryVersion {
  version: number;
  title: string;
  changedAt: string;
  changedBy?: { user?: { fullName?: string } };
}

interface ItineraryDetail {
  _id: string;
  title: string;
  summary: string;
  bannerImage?: string;
  days: { dayNumber: number; date?: string; title: string; schedule: string; destinations?: { _id: string; name: string }[]; activities?: { _id: string; name: string }[]; customDestinations?: string[]; customActivities?: string[]; hotel?: { _id: string; name: string }; roomType?: string; roomTypeRef?: { _id: string; name: string }; mealPlan?: string; numberOfRooms?: number; roomOccupancy?: RoomOccupancy; roomCost?: number; hotelOptions?: { optionKey?: string; hotel?: { _id: string; name: string }; roomType?: string; roomTypeRef?: { _id: string; name: string }; mealPlan?: string; numberOfRooms?: number; roomOccupancy?: RoomOccupancy; roomCost?: number; selected?: boolean }[]; meals: string[]; transport: string; activityPricing?: { activity?: { _id: string; name: string }; adultCount: number; childCount: number; infantCount: number; cost: number; selected?: boolean }[]; transfers?: { transfer?: { _id: string; name: string; supplier?: string }; withDriver: boolean; vehicleCount: number; cost: number; selected?: boolean }[]; flights?: { airline?: string; flightNumber?: string; from?: string; to?: string; departureTime?: string; arrivalTime?: string; cost?: number; selected?: boolean }[]; dayCost?: number; arrivalTime?: string; departureTime?: string; travelTime?: string; notes: string }[];
  hotels: { _id: string; name: string }[];
  tourGuide?: { _id: string; name: string };
  vehicle?: { _id: string; name: string };
  pricing: { basePrice: number; markupAmount?: number; discount: number; totalPrice: number; currency: string; fxRate?: number | null; pricePerPerson: boolean; showPrice?: boolean };
  sightseeingIncluded?: boolean;
  adminNotes: string;
  customerFacingNotes: string;
  visaRequirements?: string;
  travelInsurance?: string;
  cancellationPolicy?: string;
  inclusions?: string;
  exclusions?: string;
  status: string;
  version: number;
  versionHistory: ItineraryVersion[];
  hotelOptionLabels?: Record<string, string> | null;
  hotelOptionPrices?: Record<string, { basePrice: number; discount: number; totalPrice: number }> | null;
  confirmedHotelOption?: string | null;
}

// Separate from ItineraryDetail on purpose: the normal (non-raw) fetch
// flattens every translatable field to the admin's own site language, which
// is exactly right for all the read-only display uses of `request` below --
// but editing day titles/policy text in all 3 languages needs the actual
// {en,de,fr} objects, fetched once via ?raw=true and used only to seed the
// form state, never to replace the localized `request` object itself.
interface RawItineraryFields {
  days: { dayNumber: number; title: LocalizedString; notes?: LocalizedString }[];
  customerFacingNotes?: LocalizedString;
  visaRequirements?: LocalizedString;
  travelInsurance?: LocalizedString;
  cancellationPolicy?: LocalizedString;
  inclusions?: LocalizedString;
  exclusions?: LocalizedString;
}

interface RequestDetail {
  _id: string;
  referenceNumber: string;
  customer?: { _id: string; user?: { fullName?: string; email?: string; phone?: string }; country?: string; dateOfBirth?: string; passportNumber?: string };
  travelDates: { startDate: string; endDate: string; isFlexible: boolean };
  travelers: { adults: number; children: number; infants: number; childAges?: number[]; infantAges?: number[] };
  leadSource?: string;
  operationPerson?: { _id: string; user?: { fullName?: string } };
  salesPerson?: { _id: string; user?: { fullName?: string } };
  company?: string;
  preferredDestinations: { _id: string; name: string }[];
  preferredActivities: { _id: string; name: string }[];
  customDestinations: string[];
  customActivities: string[];
  hotelCategory: string;
  mealPreferences: string[];
  roomTypePreference?: string;
  travelStyle: string;
  transportPreference?: string;
  guideRequired?: boolean;
  estimatedBudget?: { amount?: number; currency: string; perPerson: boolean };
  sightseeingPreference?: string;
  specialRequests: string;
  status: string;
  priority: string;
  assignedAdmin?: string;
  itinerary?: ItineraryDetail;
  revisionHistory: { action: string; note: string; at: string }[];
  // The booking created once the customer accepts this request's itinerary
  // (see booking.service.js#createFromItinerary) — null until then, and
  // still not Confirmed until payment is verified, at which point hotel
  // vouchers become available.
  linkedBooking?: { _id: string; bookingReference: string; status: string } | null;
}

// Mirrors QuotationView's own auto-pick set exactly -- picking one of these
// here overrides that automatic guess with the admin's explicit choice.
const BANNER_PRESETS = [
  { label: 'Couple', url: '/banner-images/couple-banner.jpg' },
  { label: 'Family', url: '/banner-images/family-banner.jpg' },
  { label: 'Nature', url: '/banner-images/nature-banner.jpg' },
  { label: 'Traditional', url: '/banner-images/anuradhapura-banner.jpg' },
  { label: 'Default', url: '/banner-images/default-banner.jpg' },
];

const makeKey = () => Math.random().toString(36).slice(2);

const emptyOccupancy = (): RoomOccupancy => ({ single: 0, double: 0, triple: 0, quad: 0, extraBed: 0, childWithBed: 0, childNoBed: 0, infant: 0 });

const emptyDay = (n: number): ItineraryDayForm => ({
  _key: makeKey(), legId: '', dayNumber: n, date: '', title: emptyLocalizedString(), schedule: '', destinations: [], activities: [], customDestinations: [], customActivities: [],
  hotel: '', roomType: '', roomTypeId: '', mealPlan: '', numberOfRooms: 1, roomOccupancy: emptyOccupancy(), roomCost: 0, hotelOptions: [], meals: [], transport: '',
  activityPricing: [], transfers: [], flights: [], dayCost: 0,
  arrivalTime: '', departureTime: '', travelTime: '', notes: emptyLocalizedString()
});

const shiftDateString = (iso: string, days: number) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

// Route Builder is the single source of truth for the route: every leg
// (after the first) inherits its departure and start date from the leg
// before it, and its own end date from its own night count. Re-run after
// any add/remove/edit so the whole chain — including everything after the
// point of the edit — stays continuously connected, exactly like deleting a
// leg is supposed to reconnect the ones on either side of it.
const reconnectLegs = (legs: RouteLeg[]): RouteLeg[] => {
  let prevArrival = '';
  let prevToDate = '';
  return legs.map((leg, i) => {
    const departure = i === 0 ? leg.departure : prevArrival;
    const fromDate = i === 0 ? leg.fromDate : prevToDate || leg.fromDate;
    const nights = Math.max(leg.nights, 1);
    const toDate = fromDate ? shiftDateString(fromDate, nights) : leg.toDate;
    prevArrival = leg.arrival;
    prevToDate = toDate;
    return { ...leg, departure, fromDate, toDate, nights };
  });
};

// Expands each leg into `nights` day(s) (2+ nights = several days at the
// same arrival destination), reusing whatever content already exists for
// that leg's nights so hotel/activity/notes picks survive a date shift or a
// sibling leg being added/removed. Days with no legId (pre-Route-Builder or
// manually added) are left exactly as they are and kept at the end.
const deriveDaysFromLegs = (legs: RouteLeg[], prevDays: ItineraryDayForm[], destOptions: RefOption[]): ItineraryDayForm[] => {
  const manualDays = prevDays.filter((d) => !d.legId);
  const generated: ItineraryDayForm[] = [];

  for (const leg of legs) {
    const existingForLeg = prevDays.filter((d) => d.legId === leg.id);
    const matchedDestId = destOptions.find((d) => d.label.trim().toLowerCase() === leg.arrival.trim().toLowerCase())?.value;

    for (let night = 0; night < leg.nights; night += 1) {
      const date = leg.fromDate ? shiftDateString(leg.fromDate, night) : '';
      const title = night === 0 ? `${leg.departure} → ${leg.arrival}` : `${leg.arrival} – Night ${night + 1}`;
      const existing = existingForLeg[night];
      if (existing) {
        // Route Builder always refreshes the English title to match the
        // recalculated route, but keeps any DE/FR translation the admin
        // already typed rather than discarding it on every regeneration.
        generated.push({ ...existing, date, title: { ...existing.title, en: title }, destinations: matchedDestId ? [matchedDestId] : existing.destinations });
      } else {
        // A later night at the same stay — carry over the previous night's
        // hotel/activities rather than starting blank, since it's the same
        // destination and very likely the same room.
        const carryFrom = generated[generated.length - 1];
        generated.push({
          ...emptyDay(0),
          legId: leg.id,
          date,
          title: { ...emptyLocalizedString(), en: title },
          destinations: matchedDestId ? [matchedDestId] : [],
          ...(carryFrom && night > 0 ? {
            hotel: carryFrom.hotel, roomType: carryFrom.roomType, roomTypeId: carryFrom.roomTypeId, mealPlan: carryFrom.mealPlan, numberOfRooms: carryFrom.numberOfRooms,
            roomOccupancy: { ...carryFrom.roomOccupancy }, roomCost: carryFrom.roomCost,
            hotelOptions: carryFrom.hotelOptions.map((h) => ({ ...h })), meals: [...carryFrom.meals], transport: carryFrom.transport,
          } : {}),
        });
      }
    }
  }

  return [...generated, ...manualDays].map((d, i) => ({ ...d, dayNumber: i + 1, dayCost: dayCostOf(d) }));
};

const dayCostOf = (d: Pick<ItineraryDayForm, 'roomCost' | 'activityPricing' | 'transfers' | 'flights'>, opts: { excludeSightseeing?: boolean } = {}) =>
(d.roomCost || 0) +
(opts.excludeSightseeing ? 0 : (d.activityPricing || []).filter((a) => a.selected !== false).reduce((s, a) => s + (a.cost || 0), 0)) +
(d.transfers || []).filter((t) => t.selected !== false).reduce((s, t) => s + (t.cost || 0), 0) +
(d.flights || []).filter((f) => f.selected !== false).reduce((s, f) => s + (f.cost || 0), 0);

function FlightMiniForm({ onAdd }: { onAdd: (f: Omit<FlightEntry, 'selected'>) => void }) {
  const [airline, setAirline] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [arrivalTime, setArrivalTime] = useState('');
  const [cost, setCost] = useState(0);

  const add = () => {
    if (!airline.trim() && !flightNumber.trim()) return;
    onAdd({ airline, flightNumber, from, to, departureTime, arrivalTime, cost });
    setAirline('');
    setFlightNumber('');
    setFrom('');
    setTo('');
    setDepartureTime('');
    setArrivalTime('');
    setCost(0);
  };

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      <input value={airline} onChange={(e) => setAirline(e.target.value)} placeholder="Airline" className="col-span-1 rounded-lg border border-forest/15 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald" />
      <input value={flightNumber} onChange={(e) => setFlightNumber(e.target.value)} placeholder="Flight #" className="col-span-1 rounded-lg border border-forest/15 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald" />
      <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="From" className="col-span-1 rounded-lg border border-forest/15 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald" />
      <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="To" className="col-span-1 rounded-lg border border-forest/15 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald" />
      <input value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} placeholder="Dep. time" className="col-span-1 rounded-lg border border-forest/15 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald" />
      <input type="number" min={0} value={cost} onChange={(e) => setCost(Number(e.target.value) || 0)} placeholder="Cost" className="col-span-1 rounded-lg border border-forest/15 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald" />
      <button type="button" onClick={add} className="col-span-1 rounded-lg bg-cream px-2 py-1.5 text-xs font-semibold text-forest hover:bg-emerald/10">+ Add Flight</button>
    </div>);

}

export function AdminCustomRequestDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const { user: adminUser } = useAdminAuth();
  const [openingChat, setOpeningChat] = useState(false);

  // WhatsApp inbox is superadmin only (the server enforces it too). Opening a chat sends nothing.
  const openWhatsAppChat = async () => {
    setOpeningChat(true);
    try {
      const c = await apiPost<{ _id: string | number }>('/meta/whatsapp/conversations/open', { customTourRequestId: Number(id) });
      handleBack(`/admin/whatsapp?c=${c._id}`);
    } catch (err) {
      toast(err instanceof ApiRequestError ? err.message : 'Could not open the WhatsApp chat.', 'error');
    } finally {
      setOpeningChat(false);
    }
  };

  const [request, setRequest] = useState<RequestDetail | null>(null);
  const [editingDetails, setEditingDetails] = useState(false);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [confirmingBooking, setConfirmingBooking] = useState(false);
  const [sending, setSending] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  // Manually re-opens the builder over an already-sent itinerary so admins
  // can tweak and resend it, without the customer having to request changes first.
  const [forceEdit, setForceEdit] = useState(false);

  const [destOptions, setDestOptions] = useState<RefOption[]>([]);
  const [activityOptions, setActivityOptions] = useState<RefOption[]>([]);
  const [hotelOptions, setHotelOptions] = useState<RefOption[]>([]);
  const [guideOptions, setGuideOptions] = useState<RefOption[]>([]);
  const [vehicleOptions, setVehicleOptions] = useState<RefOption[]>([]);
  const [vehiclePricePerDay, setVehiclePricePerDay] = useState<Record<string, number>>({});
  const [catalogError, setCatalogError] = useState('');
  const previousVehicleDays = useRef(1);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [days, setDays] = useState<ItineraryDayForm[]>([emptyDay(1)]);
  const [hotels, setHotels] = useState<string[]>([]);
  const [tourGuide, setTourGuide] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [basePrice, setBasePrice] = useState(0);
  const [markupAmount, setMarkupAmount] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [totalPrice, setTotalPrice] = useState(0);
  // Quotations are costed in USD (every number in this editor is USD). `quoteCurrency` is only what the customer
  // sees: on save the USD amounts are converted at `fxRate` (see lib/quoteCurrency.ts). A legacy quotation typed
  // directly in another currency has no rate: it is edited as-is in that currency and the picker is locked.
  const [quoteCurrency, setQuoteCurrency] = useState('USD');
  const [legacyCurrency, setLegacyCurrency] = useState<string | null>(null);
  const [savedFx, setSavedFx] = useState<{ currency: string; rate: number } | null>(null);
  const [euroRates, setEuroRates] = useState<Record<string, number>>({});
  const currency = legacyCurrency ?? 'USD'; // currency of the numbers being edited
  const currentRate = usdRate(quoteCurrency, euroRates);
  const fxRate = legacyCurrency ? 1 : savedFx && savedFx.currency === quoteCurrency ? savedFx.rate : currentRate;
  const effectiveQuoteCurrency = legacyCurrency ?? (fxRate ? quoteCurrency : 'USD'); // never save a currency without a rate
  const [showPrice, setShowPrice] = useState(true);
  const [sightseeingIncluded, setSightseeingIncluded] = useState(true);
  const [adminNotes, setAdminNotes] = useState('');
  const [customerFacingNotes, setCustomerFacingNotes] = useState<LocalizedString>(DEFAULT_CUSTOMER_FACING_NOTES);
  const [bannerImage, setBannerImage] = useState(''); // '' = auto-pick by travelers/style
  const [visaRequirements, setVisaRequirements] = useState<LocalizedString>(emptyLocalizedString());
  const [travelInsurance, setTravelInsurance] = useState<LocalizedString>(emptyLocalizedString());
  const [cancellationPolicy, setCancellationPolicy] = useState<LocalizedString>(DEFAULT_CANCELLATION_POLICY);
  const [inclusions, setInclusions] = useState<LocalizedString>(DEFAULT_INCLUSIONS);
  const [exclusions, setExclusions] = useState<LocalizedString>(DEFAULT_EXCLUSIONS);
  const [rawItinerary, setRawItinerary] = useState<RawItineraryFields | null>(null);
  const [hotelOptionLabels, setHotelOptionLabels] = useState<Record<string, string> | null>(null);
  const [hotelOptionPrices, setHotelOptionPrices] = useState<Record<string, { basePrice: number; discount: number; totalPrice: number }>>({});
  // Options whose price follows their hotels/activities. Typing a price switches that option to manual; a saved quotation always loads as manual.
  const [optionAuto, setOptionAuto] = useState<Record<string, boolean>>({});
  const [confirmedHotelOption, setConfirmedHotelOption] = useState<string | null>(null);
  const [activeOptionKey, setActiveOptionKey] = useState('A');

  const [routeLegs, setRouteLegs] = useState<RouteLeg[]>([]);
  const [legDeparture, setLegDeparture] = useState('');
  const [legArrival, setLegArrival] = useState('');
  const [legFromDate, setLegFromDate] = useState('');
  const [legToDate, setLegToDate] = useState('');
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());
  const [pickerDayIndex, setPickerDayIndex] = useState<number | null>(null);
  const [pickerKind, setPickerKind] = useState<'hotel' | 'activity' | 'transfer' | null>(null);

  const [savingPriority, setSavingPriority] = useState(false);
  const [editingDates, setEditingDates] = useState(false);
  const [savingDates, setSavingDates] = useState(false);
  const [draftStartDate, setDraftStartDate] = useState('');
  const [draftEndDate, setDraftEndDate] = useState('');
  const [cannotModifyOpen, setCannotModifyOpen] = useState(false);
  const [cannotModifyNote, setCannotModifyNote] = useState('');
  const [cannotModifySubmitting, setCannotModifySubmitting] = useState(false);
  const [versionHistoryOpen, setVersionHistoryOpen] = useState(false);

  const load = () => {
    if (!id) return;
    apiGetOne<RequestDetail>(`/custom-tours/${id}`).then(setRequest).finally(() => setLoading(false));
    apiGetOne<RequestDetail & { itinerary?: RawItineraryFields }>(`/custom-tours/${id}`, { raw: true }).
      then((r) => setRawItinerary(r.itinerary || null)).
      catch(() => {});
  };

  useEffect(load, [id]);

  useEffect(() => {
    Promise.all([
    apiGetAll<{ _id: string; name: string }>('/destinations', { status: 'published' }),
    apiGetAll<{ _id: string; name: string }>('/activities', { status: 'published' }),
    apiGetAll<{ _id: string; name: string }>('/hotels/admin/all', { sort: 'name' }),
    apiGetAll<{ _id: string; name: string }>('/tour-guides', { status: 'active' }),
    apiGetAll<{ _id: string; name: string; pricePerDay: number }>('/vehicles/admin/all')]
    ).then(([d, a, h, g, v]) => {
      setDestOptions(d.data.map((x) => ({ value: x._id, label: x.name })));
      setActivityOptions(a.data.map((x) => ({ value: x._id, label: x.name })));
      setHotelOptions(h.data.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true })).map((x) => ({ value: x._id, label: x.name })));
      setGuideOptions(g.data.map((x) => ({ value: x._id, label: x.name })));
      setVehicleOptions(v.data.map((x) => ({ value: x._id, label: x.name })));
      setVehiclePricePerDay(Object.fromEntries(v.data.map((x) => [x._id, x.pricePerDay])));
      setCatalogError('');
    }).catch(() => setCatalogError('Could not load quotation rates. Reload this page before saving or sending.'));
  }, []);

  useEffect(() => {
    apiGetOne<{ euroRates?: Record<string, number> }>('/settings').then((r) => setEuroRates(r.euroRates || {})).catch(() => setEuroRates({}));
  }, []);

  useEffect(() => {
    if (!request) return;
    setQuoteCurrency(request.estimatedBudget?.currency || 'USD');
    setLegacyCurrency(null);
    setSavedFx(null);
    if (request.itinerary && !forceEdit && !['Draft', 'Changes Requested', 'Rejected'].includes(request.itinerary.status)) return;
    previousVehicleDays.current = request.itinerary?.days.length ?? 1;
    if (request.itinerary) {
      const itin = request.itinerary;
      setTitle(itin.title);
      setSummary(itin.summary);
      setDays(itin.days.map((d) => ({
        _key: makeKey(),
        legId: '',
        dayNumber: d.dayNumber,
        date: d.date ? d.date.slice(0, 10) : '',
        title: rawItinerary?.days.find((rd) => rd.dayNumber === d.dayNumber)?.title || { ...emptyLocalizedString(), en: d.title },
        schedule: d.schedule,
        destinations: (d.destinations || []).map((x) => x._id),
        activities: Array.from(new Set([...(d.activities || []).map((x) => x._id), ...(d.activityPricing || []).flatMap((x) => x.activity?._id ? [x.activity._id] : [])])),
        customDestinations: d.customDestinations || [],
        customActivities: d.customActivities || [],
        hotel: d.hotel?._id || '',
        roomType: d.roomType || '',
        // Prefer the live room type reference's name over the frozen string
        // when both exist -- the reference is what stays translatable.
        roomTypeId: d.roomTypeRef?._id || '',
        mealPlan: d.mealPlan || '',
        numberOfRooms: d.numberOfRooms || 1,
        roomOccupancy: { ...emptyOccupancy(), ...d.roomOccupancy },
        roomCost: d.roomCost || 0,
        hotelOptions: (d.hotelOptions?.length ? d.hotelOptions : d.hotel ? [{ ...d, selected: true }] : []).map((ho) => ({
          optionKey: ho.optionKey ?? undefined,
          hotel: ho.hotel?._id || '',
          hotelName: ho.hotel?.name,
          roomType: ho.roomType || '',
          roomTypeId: ho.roomTypeRef?._id || '',
          mealPlan: ho.mealPlan || '',
          numberOfRooms: ho.numberOfRooms || 1,
          roomOccupancy: { ...emptyOccupancy(), ...ho.roomOccupancy },
          roomCost: ho.roomCost || 0,
          selected: ho.selected ?? false
        })),
        meals: d.meals || [],
        transport: d.transport || '',
        activityPricing: (d.activityPricing || []).map((ap) => ({
          activity: ap.activity?._id || '',
          name: ap.activity?.name,
          adultCount: ap.adultCount || 0,
          childCount: ap.childCount || 0,
          infantCount: ap.infantCount || 0,
          cost: ap.cost || 0,
          selected: ap.selected ?? true
        })),
        transfers: (d.transfers || []).map((t) => ({
          transfer: t.transfer?._id || '',
          name: t.transfer?.name,
          withDriver: t.withDriver ?? true,
          vehicleCount: t.vehicleCount || 1,
          cost: t.cost || 0,
          selected: t.selected ?? true
        })),
        flights: (d.flights || []).map((f) => ({
          airline: f.airline || '',
          flightNumber: f.flightNumber || '',
          from: f.from || '',
          to: f.to || '',
          departureTime: f.departureTime || '',
          arrivalTime: f.arrivalTime || '',
          cost: f.cost || 0,
          selected: f.selected ?? true
        })),
        dayCost: d.dayCost || 0,
        arrivalTime: d.arrivalTime || '',
        departureTime: d.departureTime || '',
        travelTime: d.travelTime || '',
        notes: rawItinerary?.days.find((rd) => rd.dayNumber === d.dayNumber)?.notes || emptyLocalizedString()
      })));
      setHotels(itin.hotels.map((h) => h._id));
      setTourGuide(itin.tourGuide?._id || '');
      setVehicle(itin.vehicle?._id || '');
      setHotelOptionLabels(itin.hotelOptionLabels ?? null);
      setHotelOptionPrices(itin.hotelOptionPrices ?? {});
      setOptionAuto({});
      setConfirmedHotelOption(itin.confirmedHotelOption ?? null);
      if (itin.hotelOptionLabels) {
        setActiveOptionKey(Object.keys(itin.hotelOptionLabels)[0] || 'A');
      }
      const savedCur = itin.pricing.currency || 'USD';
      const savedRate = savedCur !== 'USD' && itin.pricing.fxRate && itin.pricing.fxRate > 0 ? itin.pricing.fxRate : null;
      // Reopen a converted quotation in USD (reverse of what was saved); one with no rate is a legacy hand-typed currency.
      const toEditor = <T extends { basePrice: number; markupAmount?: number; discount: number; totalPrice: number }>(m: T): T => (savedRate ? convertPricingToUsd(m, savedRate) : m);
      const usdPricing = toEditor({ basePrice: itin.pricing.basePrice, markupAmount: itin.pricing.markupAmount ?? 0, discount: itin.pricing.discount, totalPrice: itin.pricing.totalPrice });
      setBasePrice(usdPricing.basePrice);
      setMarkupAmount(usdPricing.markupAmount ?? 0);
      setDiscount(usdPricing.discount);
      setTotalPrice(usdPricing.totalPrice);
      if (savedRate) setHotelOptionPrices(Object.fromEntries(Object.entries(itin.hotelOptionPrices ?? {}).map(([k, v]) => [k, toEditor(v)])));
      setQuoteCurrency(savedCur);
      setSavedFx(savedRate ? { currency: savedCur, rate: savedRate } : null);
      setLegacyCurrency(savedCur !== 'USD' && !savedRate ? savedCur : null);
      setShowPrice(itin.pricing.showPrice ?? true);
      setSightseeingIncluded(itin.sightseeingIncluded ?? true);
      setAdminNotes(itin.adminNotes);
      setBannerImage(itin.bannerImage || '');
      // If the saved English text is still exactly the untouched boilerplate
      // (common — most quotations never customize these), pick up the full
      // DE/FR translation instead of re-using old EN-only saved data, so
      // re-opening and re-sending an older quotation now also translates.
      setCustomerFacingNotes(rawItinerary?.customerFacingNotes?.en === DEFAULT_CUSTOMER_FACING_NOTES.en ? DEFAULT_CUSTOMER_FACING_NOTES : rawItinerary?.customerFacingNotes?.en ? rawItinerary.customerFacingNotes : DEFAULT_CUSTOMER_FACING_NOTES);
      setVisaRequirements(rawItinerary?.visaRequirements || emptyLocalizedString());
      setTravelInsurance(rawItinerary?.travelInsurance || emptyLocalizedString());
      setCancellationPolicy(rawItinerary?.cancellationPolicy?.en === DEFAULT_CANCELLATION_POLICY.en ? DEFAULT_CANCELLATION_POLICY : rawItinerary?.cancellationPolicy?.en ? rawItinerary.cancellationPolicy : DEFAULT_CANCELLATION_POLICY);
      setInclusions(rawItinerary?.inclusions?.en === DEFAULT_INCLUSIONS.en ? DEFAULT_INCLUSIONS : rawItinerary?.inclusions?.en ? rawItinerary.inclusions : DEFAULT_INCLUSIONS);
      setExclusions(rawItinerary?.exclusions?.en === DEFAULT_EXCLUSIONS.en ? DEFAULT_EXCLUSIONS : rawItinerary?.exclusions?.en ? rawItinerary.exclusions : DEFAULT_EXCLUSIONS);
      setRouteLegs([]);
      setExpandedDays(new Set());
      const firstDayDate = itin.days.find((d) => d.date)?.date;
      setLegDeparture('Colombo');
      setLegFromDate((firstDayDate || request.travelDates.startDate || '').slice(0, 10));
    } else {
      // Left blank here (not the old "Custom Itinerary for CTR-XXX" literal)
      // so the auto-title effect below fills in something the client
      // actually finds useful ("12 Days Family Tour for John Doe") the
      // moment enough days exist to count -- days aren't built yet at this
      // exact point in a brand-new request.
      setTitle('');
      // Deliberately not pre-filled from anywhere (customer budget, a Tour
      // Package price, etc.) — the admin sets this from current season
      // rates once hotels/transport/guide are actually picked below.
      setBasePrice(0);
      setTotalPrice(0);
      setShowPrice(true);
      setSightseeingIncluded(request.sightseeingPreference !== 'Exclude');
      setTourGuide('');
      setVehicle('');
      setBannerImage('');
      setVisaRequirements(emptyLocalizedString());
      setTravelInsurance(emptyLocalizedString());
      setCancellationPolicy(DEFAULT_CANCELLATION_POLICY);
      setInclusions(DEFAULT_INCLUSIONS);
      setExclusions(DEFAULT_EXCLUSIONS);
      setCustomerFacingNotes(DEFAULT_CUSTOMER_FACING_NOTES);
      setHotelOptionLabels(null);
      setHotelOptionPrices({});
      setOptionAuto({});
      setConfirmedHotelOption(null);
      setActiveOptionKey('A');
      setRouteLegs([]);
      // Route Builder's first leg needs a real start date before any day
      // gets one — without it every day.date stays '', so hotel picks never
      // resolve seasonal rates. The customer already told us both of these;
      // still fully editable, just no longer forces the admin to retype
      // what's already on screen in the Request Details panel.
      setLegDeparture('Colombo');
      setLegFromDate(request.travelDates.startDate ? request.travelDates.startDate.slice(0, 10) : '');
      if (request.roomTypePreference) {
        setDays([{ ...emptyDay(1), roomType: request.roomTypePreference }]);
      }
    }
    needsBaselineRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, rawItinerary, forceEdit]);

  // Client feedback: the quotation's heading was just repeating the query ID
  // ("Custom Itinerary for CTR-260826-38D0", already shown small underneath
  // as "Quotation No.") instead of saying anything useful. Keeps the title
  // in sync with the day count and customer name as the itinerary is built
  // -- but only while it still looks auto-generated (blank, the old literal
  // default, or the previous auto value), so an admin who's actually typed
  // a custom title never has it silently overwritten.
  const lastAutoTitleRef = useRef('');
  useEffect(() => {
    if (!request || days.length === 0) return;
    const customerName = request.customer?.user?.fullName || 'Guest';
    const auto = `${days.length} Day${days.length === 1 ? '' : 's'} ${request.travelStyle} Tour for ${customerName}`;
    const looksAutoGenerated = title === '' || title === lastAutoTitleRef.current || title === `Custom Itinerary for ${request.referenceNumber}`;
    if (looksAutoGenerated && title !== auto) {
      setTitle(auto);
    }
    lastAutoTitleRef.current = auto;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.length, request?.travelStyle, request?.customer?.user?.fullName]);

  // Builder state clicking "Back" while mid-edit used to discard silently
  // (PageHeader's default back button is a plain navigate(-1), no check) --
  // this snapshots the form right after it's loaded (or reset after a
  // successful save) so `dirty` can tell a real unsaved edit from a page
  // that just re-rendered.
  const buildFormSnapshot = () => JSON.stringify({
    title, summary, bannerImage,
    days: days.map(({ _key, ...d }) => d),
    hotels, tourGuide, vehicle,
    basePrice, markupAmount, discount, totalPrice, currency, quoteCurrency,
    showPrice,
    sightseeingIncluded, adminNotes, customerFacingNotes,
    visaRequirements, travelInsurance, cancellationPolicy, inclusions, exclusions,
  });
  const needsBaselineRef = useRef(true);
  const baselineSnapshotRef = useRef('');
  useEffect(() => {
    if (needsBaselineRef.current) {
      baselineSnapshotRef.current = buildFormSnapshot();
      needsBaselineRef.current = false;
    }
  });
  const hasUnsavedChanges = !loading && baselineSnapshotRef.current !== '' && buildFormSnapshot() !== baselineSnapshotRef.current;

  const handleBack = (to: string | null = null) => {
    const go = () => to ? navigate(to) : navigate(-1);
    if (!hasUnsavedChanges) {
      go();
      return;
    }
    confirm({
      title: 'Discard unsaved changes?',
      message: 'This itinerary has edits that haven\'t been sent or saved as a draft yet. Going back now will lose them.',
      confirmLabel: 'Discard & Go Back',
      tone: 'danger',
      onConfirm: go,
    });
  };

  const updateDay = (index: number, patch: Partial<ItineraryDayForm>) => {
    setDays((prev) => prev.map((d, i) => i === index ? { ...d, ...patch } : d));
  };
  const addDay = () => {
    setDays((prev) => {
      const newDay = emptyDay(prev.length + 1);
      const lastDate = [...prev].reverse().find((d) => d.date)?.date;
      if (lastDate) newDay.date = shiftDateString(lastDate, 1);
      setExpandedDays((exp) => new Set(exp).add(newDay._key));
      return [...prev, newDay];
    });
  };
  // Nights are managed from Route Builder only now (its +/- controls) — a
  // day generated from a leg is deleted by shrinking or removing that leg,
  // which keeps the two views from ever drifting apart. A day with no legId
  // (predates Route Builder, or added manually) still uses the plain
  // shift-and-renumber fallback.
  const removeDay = (index: number) => {
    const day = days[index];
    if (day.legId) {
      const nightsForLeg = days.filter((d) => d.legId === day.legId).length;
      if (nightsForLeg <= 1) {
        removeRouteLeg(day.legId);
      } else {
        changeLegNights(day.legId, -1);
      }
      return;
    }
    setDays((prev) => {
      const withoutDay = prev.filter((_, i) => i !== index);
      const shifted = withoutDay.map((d, i) => i < index || !d.date ? d : { ...d, date: shiftDateString(d.date, -1) });
      return shifted.map((d, i) => ({ ...d, dayNumber: i + 1 }));
    });
  };
  // For a mid-trip change ("customer wants to add Ella between Kandy and
  // Nuwara Eliya") -- inserts a blank day right after `index` without
  // touching Route Builder (which would regenerate the whole route from its
  // legs and lose any by-hand edits on the days around it). Every day after
  // the insertion point shifts its date forward a day to make room, exactly
  // like removeDay() shifts them back when a day is deleted, then the whole
  // list is renumbered so dayNumber stays sequential.
  const insertDayAfter = (index: number) => {
    setDays((prev) => {
      const afterDay = prev[index];
      const newDay = emptyDay(0);
      newDay.date = afterDay?.date ? shiftDateString(afterDay.date, 1) : '';
      const result = prev.map((d, i) => (i <= index || !d.date ? d : { ...d, date: shiftDateString(d.date, 1) }));
      result.splice(index + 1, 0, newDay);
      setExpandedDays((exp) => new Set(exp).add(newDay._key));
      return result.map((d, i) => ({ ...d, dayNumber: i + 1 }));
    });
  };

  const moveDay = (index: number, dir: -1 | 1) => {
    setDays((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((d, i) => ({ ...d, dayNumber: i + 1 }));
    });
  };
  const toggleDayExpanded = (key: string) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const patchDayWithCost = (index: number, patch: Partial<ItineraryDayForm>) => {
    setDays((prev) => prev.map((d, i) => {
      if (i !== index) return d;
      const next = { ...d, ...patch };
      return { ...next, dayCost: dayCostOf(next) };
    }));
  };

  // Hotel selections are kept as visible alternates rather than overwritten —
  // the picker appends a candidate; the first one added for a day becomes
  // primary automatically, and its fields are mirrored onto the day's legacy
  // hotel/roomType/numberOfRooms/roomOccupancy/roomCost so hotel vouchers/PDFs
  // (which only read those) are unaffected.
  const mirrorPrimaryHotel = (day: Pick<ItineraryDayForm, 'hotelOptions'>) => {
    // Multi-option: mirror the first Option A hotel; single-option: mirror selected
    const primary = hotelOptionLabels !== null
      ? day.hotelOptions.find((h) => h.optionKey === 'A') ?? day.hotelOptions[0]
      : day.hotelOptions.find((h) => h.selected);
    return primary ?
    { hotel: primary.hotel, roomType: primary.roomType, roomTypeId: primary.roomTypeId, mealPlan: primary.mealPlan, numberOfRooms: primary.numberOfRooms, roomOccupancy: primary.roomOccupancy, roomCost: primary.roomCost } :
    { hotel: '', roomType: '', roomTypeId: '', mealPlan: '', numberOfRooms: 1, roomOccupancy: emptyOccupancy(), roomCost: 0 };
  };

  const applyHotelSelection = (sel: { hotel: string; hotelName: string; roomType: string; roomTypeId: string; mealPlan: string; numberOfRooms: number; roomOccupancy: RoomOccupancy; roomCost: number; rateWarning?: string }) => {
    if (pickerDayIndex === null) return;
    const day = days[pickerDayIndex];
    let option: HotelOptionEntry;
    if (hotelOptionLabels !== null) {
      // Multi-option: assign to the currently active option key; no selected flag needed
      option = { ...sel, optionKey: activeOptionKey, selected: false };
    } else {
      option = { ...sel, selected: day.hotelOptions.length === 0 };
    }
    const nextOptions = [...day.hotelOptions, option];
    patchDayWithCost(pickerDayIndex, { hotelOptions: nextOptions, ...mirrorPrimaryHotel({ hotelOptions: nextOptions }) });
  };

  const setPrimaryHotelOption = (dayIndex: number, optionIndex: number) => {
    const day = days[dayIndex];
    const nextOptions = day.hotelOptions.map((h, i) => ({ ...h, selected: i === optionIndex }));
    patchDayWithCost(dayIndex, { hotelOptions: nextOptions, ...mirrorPrimaryHotel({ hotelOptions: nextOptions }) });
  };

  const removeHotelOption = (dayIndex: number, optionIndex: number) => {
    const day = days[dayIndex];
    const wasPrimary = day.hotelOptions[optionIndex]?.selected;
    let nextOptions = day.hotelOptions.filter((_, i) => i !== optionIndex);
    if (wasPrimary && nextOptions.length > 0) nextOptions = nextOptions.map((h, i) => ({ ...h, selected: i === 0 }));
    patchDayWithCost(dayIndex, { hotelOptions: nextOptions, ...mirrorPrimaryHotel({ hotelOptions: nextOptions }) });
  };

  const OPTION_KEY_SEQUENCE = 'ABCDEFGHIJ';

  const enableMultiOption = () => {
    const labels: Record<string, string> = { A: 'Option A', B: 'Option B' };
    setHotelOptionLabels(labels);
    setHotelOptionPrices({ A: { basePrice, discount, totalPrice }, B: { basePrice: 0, discount: 0, totalPrice: 0 } });
    setOptionAuto({ A: true, B: true });
    setActiveOptionKey('A');
    // Assign existing hotels to Option A
    setDays((prev) => prev.map((d) => ({
      ...d,
      hotelOptions: d.hotelOptions.map((h) => ({ ...h, optionKey: 'A', selected: false }))
    })));
  };

  const disableMultiOption = () => {
    // Keep only Option A hotels and restore single-option flow
    setDays((prev) => prev.map((d) => {
      const aOptions = d.hotelOptions.filter((h) => !h.optionKey || h.optionKey === 'A');
      const restored = aOptions.map((h, i) => ({ ...h, optionKey: undefined, selected: i === 0 }));
      return { ...d, hotelOptions: restored, ...mirrorPrimaryHotel({ hotelOptions: restored }) };
    }));
    setHotelOptionLabels(null);
    setHotelOptionPrices({});
    setOptionAuto({});
    setConfirmedHotelOption(null);
    setActiveOptionKey('A');
  };

  const addOptionKey = () => {
    if (!hotelOptionLabels) return;
    const usedKeys = Object.keys(hotelOptionLabels);
    const nextKey = OPTION_KEY_SEQUENCE.split('').find((k) => !usedKeys.includes(k));
    if (!nextKey) return;
    setHotelOptionLabels((prev) => ({ ...prev!, [nextKey]: `Option ${nextKey}` }));
    setHotelOptionPrices((prev) => ({ ...prev, [nextKey]: { basePrice: 0, discount: 0, totalPrice: 0 } }));
    setOptionAuto((prev) => ({ ...prev, [nextKey]: true }));
    setActiveOptionKey(nextKey);
  };

  const removeOptionKey = (key: string) => {
    if (!hotelOptionLabels || key === 'A') return;
    const { [key]: _, ...rest } = hotelOptionLabels;
    const { [key]: __, ...restPrices } = hotelOptionPrices;
    setHotelOptionLabels(rest);
    setHotelOptionPrices(restPrices);
    setDays((prev) => prev.map((d) => ({
      ...d,
      hotelOptions: d.hotelOptions.filter((h) => h.optionKey !== key)
    })));
    if (activeOptionKey === key) setActiveOptionKey('A');
  };

  const addActivitySelection = (sel: { activity: string; name: string; adultCount: number; childCount: number; infantCount: number; cost: number }) => {
    if (pickerDayIndex === null) return;
    const day = days[pickerDayIndex];
    patchDayWithCost(pickerDayIndex, {
      activities: [...day.activities, sel.activity],
      activityPricing: [...day.activityPricing, { ...sel, selected: true }]
    });
  };

  const removeActivitySelection = (dayIndex: number, activityId: string) => {
    const day = days[dayIndex];
    patchDayWithCost(dayIndex, {
      activities: day.activities.filter((a) => a !== activityId),
      activityPricing: day.activityPricing.filter((a) => a.activity !== activityId)
    });
  };

  const toggleActivitySelected = (dayIndex: number, activityId: string) => {
    const day = days[dayIndex];
    patchDayWithCost(dayIndex, {
      activityPricing: day.activityPricing.map((a) => a.activity === activityId ? { ...a, selected: !a.selected } : a)
    });
  };

  const addTransferSelection = (sel: { transfer: string; name: string; withDriver: boolean; vehicleCount: number; cost: number }) => {
    if (pickerDayIndex === null) return;
    const day = days[pickerDayIndex];
    patchDayWithCost(pickerDayIndex, { transfers: [...day.transfers, { ...sel, selected: true }] });
  };

  const removeTransferAt = (dayIndex: number, transferIndex: number) => {
    const day = days[dayIndex];
    patchDayWithCost(dayIndex, { transfers: day.transfers.filter((_, i) => i !== transferIndex) });
  };

  const toggleTransferSelected = (dayIndex: number, transferIndex: number) => {
    const day = days[dayIndex];
    patchDayWithCost(dayIndex, { transfers: day.transfers.map((t, i) => i === transferIndex ? { ...t, selected: !t.selected } : t) });
  };

  const addFlight = (dayIndex: number, flight: Omit<FlightEntry, 'selected'>) => {
    const day = days[dayIndex];
    patchDayWithCost(dayIndex, { flights: [...day.flights, { ...flight, selected: true }] });
  };

  const removeFlightAt = (dayIndex: number, flightIndex: number) => {
    const day = days[dayIndex];
    patchDayWithCost(dayIndex, { flights: day.flights.filter((_, i) => i !== flightIndex) });
  };

  const toggleFlightSelected = (dayIndex: number, flightIndex: number) => {
    const day = days[dayIndex];
    patchDayWithCost(dayIndex, { flights: day.flights.map((f, i) => i === flightIndex ? { ...f, selected: !f.selected } : f) });
  };

  const openPicker = (index: number, kind: 'hotel' | 'activity' | 'transfer') => {
    setPickerDayIndex(index);
    setPickerKind(kind);
  };
  const closePicker = () => {
    setPickerDayIndex(null);
    setPickerKind(null);
  };

  // Guide cost isn't added separately - the vehicle's day rate already
  // includes the driver/guide, so only the vehicle contributes here. The
  // Tour Guide field is still selectable for assigning who goes on the trip.
  const guideVehicleCost = vehicle ? (vehiclePricePerDay[vehicle] || 0) * days.length : 0;
  const suggestedTotalWithSightseeing = days.reduce((sum, d) => sum + dayCostOf(d), 0) + guideVehicleCost;
  const suggestedTotalWithoutSightseeing = days.reduce((sum, d) => sum + dayCostOf(d, { excludeSightseeing: true }), 0) + guideVehicleCost;
  const suggestedTotal = sightseeingIncluded ? suggestedTotalWithSightseeing : suggestedTotalWithoutSightseeing;

  const markedUpTotal = suggestedTotal + markupAmount;

  // Per-option suggested price: that option's hotel on every day (first one picked, as the voucher/PDF mirror does)
  // + the same activities/transfers/flights/vehicle as the default price + markup.
  const optionSuggested = (key: string) => {
    const rooms = days.reduce((sum, d) => sum + (d.hotelOptions.find((h) => h.optionKey === key)?.roomCost || 0), 0);
    const rest = days.reduce((sum, d) => sum + dayCostOf({ ...d, roomCost: 0 }, { excludeSightseeing: !sightseeingIncluded }), 0);
    return Math.round((rooms + rest + guideVehicleCost + markupAmount) * 100) / 100;
  };
  const optionSuggestedKey = hotelOptionLabels ? Object.keys(hotelOptionLabels).map((k) => `${k}:${optionSuggested(k)}`).join('|') : '';
  useEffect(() => {
    if (!hotelOptionLabels) return;
    setHotelOptionPrices((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const key of Object.keys(hotelOptionLabels)) {
        if (optionAuto[key] === false || optionAuto[key] === undefined) continue;
        const base = optionSuggested(key);
        const cur = prev[key] ?? { basePrice: 0, discount: 0, totalPrice: 0 };
        const total = Math.max(0, Math.round((base - cur.discount) * 100) / 100);
        if (cur.basePrice !== base || cur.totalPrice !== total) {
          next[key] = { ...cur, basePrice: base, totalPrice: total };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    // optionSuggestedKey captures every input that moves a suggestion (rooms, activities, transfers, flights, vehicle, markup, sightseeing)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionSuggestedKey, optionAuto, hotelOptionLabels]);

  const changeVehicle = (nextVehicle: string) => {
    const oldRate = vehicle ? vehiclePricePerDay[vehicle] : 0;
    const nextRate = nextVehicle ? vehiclePricePerDay[nextVehicle] : 0;
    if (!Number.isFinite(oldRate) || !Number.isFinite(nextRate)) {
      toast('Vehicle rates are unavailable. Reload before changing the vehicle.', 'error'); return;
    }
    const difference = (nextRate - oldRate) * days.length;
    setVehicle(nextVehicle);
    setBasePrice(value => Math.max(0, Math.round((value + difference) * 100) / 100));
    setTotalPrice(value => Math.max(0, Math.round((value + difference) * 100) / 100));
  };
  useEffect(() => {
    const difference = days.length - previousVehicleDays.current;
    previousVehicleDays.current = days.length;
    if (!difference || !vehicle || !Number.isFinite(vehiclePricePerDay[vehicle])) return;
    const amount = difference * vehiclePricePerDay[vehicle];
    setBasePrice(value => Math.max(0, Math.round((value + amount) * 100) / 100));
    setTotalPrice(value => Math.max(0, Math.round((value + amount) * 100) / 100));
  }, [days.length, vehicle, vehiclePricePerDay]);

  // The quotation always shows one number: hotel + vehicle (+ sightseeing,
  // if included) + markup - discount = the total cost for the whole trip.
  // No per-person division — the client explicitly doesn't want that.
  const useSuggestedTotal = () => {
    setBasePrice(Math.round(suggestedTotal * 100) / 100);
    setTotalPrice(Math.max(0, Math.round((markedUpTotal - discount) * 100) / 100));
  };

  const lastLegToDate = routeLegs.length > 0 ? routeLegs[routeLegs.length - 1].toDate : '';

  // Route Builder is the single source of truth: every leg mutation below
  // reconnects the whole chain (so a delete or a nights change ripples
  // through every leg after it) and then re-derives the Day-by-Day Plan from
  // that chain, rather than letting the two structures drift apart.
  const applyLegs = (rawLegs: RouteLeg[]) => {
    const reconnected = reconnectLegs(rawLegs);
    setRouteLegs(reconnected);
    setDays((prev) => {
      // The form always starts with one untouched blank day — once Route
      // Builder actually has legs, that placeholder (no legId, no content)
      // would otherwise sit there forever as a stray "manual" day.
      const isPristineStarterDay = prev.length === 1 && !prev[0].legId && !prev[0].title.en && !prev[0].schedule && !prev[0].hotel && prev[0].activities.length === 0;
      return deriveDaysFromLegs(reconnected, isPristineStarterDay ? [] : prev, destOptions);
    });
  };

  const addRouteLeg = () => {
    if (!legDeparture.trim() || !legArrival.trim() || !legFromDate || !legToDate) {
      toast('Please fill in departure, arrival and both dates.', 'error');
      return;
    }
    if (lastLegToDate && legFromDate < lastLegToDate) {
      toast('From Date cannot be earlier than the previous leg\'s To Date.', 'error');
      return;
    }
    if (legToDate < legFromDate) {
      toast('To Date must be on or after From Date.', 'error');
      return;
    }
    const nights = Math.max(Math.round((new Date(legToDate).getTime() - new Date(legFromDate).getTime()) / 86400000), 1);
    applyLegs([...routeLegs, { id: makeKey(), departure: legDeparture, arrival: legArrival, fromDate: legFromDate, toDate: legToDate, nights }]);
    setLegDeparture(legArrival);
    setLegArrival('');
    setLegFromDate(legToDate);
    setLegToDate('');
  };

  const removeRouteLeg = (legId: string) => applyLegs(routeLegs.filter((l) => l.id !== legId));

  const changeLegNights = (legId: string, delta: number) => {
    applyLegs(routeLegs.map((l) => l.id === legId ? { ...l, nights: Math.max(l.nights + delta, 1) } : l));
  };

  const assignToMe = async () => {
    setAssigning(true);
    try {
      await apiPatch(`/custom-tours/${id}/assign`, {});
      toast('Request assigned to you.');
      load();
    } catch (err) {
      toast(err instanceof ApiRequestError ? err.message : 'Failed to assign request.', 'error');
    } finally {
      setAssigning(false);
    }
  };

  // For a lead confirmed off-site (WhatsApp/phone/email) rather than
  // through the customer's own "Accept Itinerary" click -- creates the
  // real Booking record (same endpoint used by BookingService::adminCreateFromItinerary)
  // so it shows up on the main Bookings page and documents can be generated.
  const confirmBookingAsAdmin = () => {
    if (!request?.customer || !request.itinerary) return;
    confirm({
      title: 'Confirm this booking?',
      message: `This creates a real booking for ${request.customer.user?.fullName || 'this customer'} using the travel date and traveler count already on this request. Use this when the customer confirmed over WhatsApp/phone rather than accepting online.`,
      confirmLabel: 'Confirm Booking',
      onConfirm: async () => {
        setConfirmingBooking(true);
        try {
          const booking = await apiPost<{ _id: string; bookingReference: string }>('/bookings/admin/create', {
            customer: request.customer!._id,
            itinerary: request.itinerary!._id,
            travelDate: request.travelDates.startDate,
            travelers: request.travelers,
          });
          toast(`Booking ${booking.bookingReference} created.`);
          load();
          navigate(`/admin/bookings/${booking._id}`);
        } catch (err) {
          toast(err instanceof ApiRequestError ? err.message : 'Failed to confirm booking.', 'error');
        } finally {
          setConfirmingBooking(false);
        }
      },
    });
  };

  const [choosingOption, setChoosingOption] = useState<string | null>(null);
  // Records the option the customer chose outside the website (WhatsApp, phone, email). The booking is priced from it.
  const chooseOption = async (key: string) => {
    setChoosingOption(key);
    try {
      await apiPatch(`/custom-tours/${id}/hotel-option`, { optionKey: key });
      toast(`Option ${key} recorded as the customer's choice.`);
      load();
    } catch (err) {
      toast(err instanceof ApiRequestError ? err.message : 'Failed to record the chosen option.', 'error');
    } finally {
      setChoosingOption(null);
    }
  };

  const savePriority = async (value: string) => {
    setSavingPriority(true);
    try {
      await apiPatch(`/custom-tours/${id}/priority`, { priority: value });
      toast('Priority updated.');
      load();
    } catch (err) {
      toast(err instanceof ApiRequestError ? err.message : 'Failed to update priority.', 'error');
    } finally {
      setSavingPriority(false);
    }
  };

  const startEditingDates = () => {
    if (!request) return;
    setDraftStartDate(request.travelDates.startDate.slice(0, 10));
    setDraftEndDate(request.travelDates.endDate.slice(0, 10));
    setEditingDates(true);
  };

  // Shifts every day of the already-built itinerary (draft or already sent)
  // by the same number of days on the backend, so the quotation's day-by-day
  // dates and hotel check-in/out stay in sync automatically -- no separate
  // step needed here beyond saving the new request-level dates.
  const saveTravelDates = async () => {
    if (!draftStartDate || !draftEndDate) {
      toast('Please set both dates.', 'error');
      return;
    }
    if (draftEndDate < draftStartDate) {
      toast('Departure date can\'t be before the arrival date.', 'error');
      return;
    }
    setSavingDates(true);
    try {
      await apiPatch(`/custom-tours/${id}/travel-dates`, { startDate: draftStartDate, endDate: draftEndDate });
      toast('Travel dates updated.');
      setEditingDates(false);
      load();
    } catch (err) {
      toast(err instanceof ApiRequestError ? err.message : 'Failed to update travel dates.', 'error');
    } finally {
      setSavingDates(false);
    }
  };

  const submitCannotModify = async () => {
    if (!cannotModifyNote.trim()) return;
    setCannotModifySubmitting(true);
    try {
      await apiPost(`/custom-tours/${id}/cannot-modify`, { note: cannotModifyNote });
      toast('Explanation sent to the customer.');
      setCannotModifyOpen(false);
      setCannotModifyNote('');
      load();
    } catch (err) {
      toast(err instanceof ApiRequestError ? err.message : 'Failed to send explanation.', 'error');
    } finally {
      setCannotModifySubmitting(false);
    }
  };

  // Every night needs a hotel except the last day, which is the departure
  // day — the client flies home rather than checking in anywhere. Blocks
  // sending so an itinerary never goes to the customer with a silent gap.
  const findMissingHotelDay = (list: ItineraryDayForm[]) => {
    if (list.length === 0) return null;
    const lastDayNumber = Math.max(...list.map((d) => d.dayNumber));
    if (hotelOptionLabels !== null) {
      // Multi-option: each overnight day needs at least one hotel per option key
      const keys = Object.keys(hotelOptionLabels);
      return list.find((d) => d.dayNumber !== lastDayNumber && keys.some((k) => !d.hotelOptions.some((h) => h.optionKey === k))) || null;
    }
    return list.find((d) => d.dayNumber !== lastDayNumber && !d.hotel) || null;
  };

  // Shared by sendItinerary() and previewQuotation() — both POST the exact
  // same shape, the only difference is which endpoint (send vs draft) and
  // what happens to the response afterward.
  const buildItineraryPayload = () => ({
    title,
    summary,
    bannerImage,
    days: days.map(({ _key, ...d }) => ({ ...d, date: d.date || undefined })),
    hotels,
    tourGuide: tourGuide || undefined,
    vehicle: vehicle || undefined,
    pricing: { ...convertPricingFromUsd({ basePrice, markupAmount, discount, totalPrice }, fxRate ?? 1), currency: effectiveQuoteCurrency, fxRate: !legacyCurrency && fxRate && effectiveQuoteCurrency !== 'USD' ? fxRate : null, pricePerPerson: false, showPrice },
    sightseeingIncluded,
    adminNotes,
    customerFacingNotes,
    visaRequirements,
    travelInsurance,
    cancellationPolicy,
    inclusions,
    exclusions,
    hotelOptionLabels: hotelOptionLabels ?? undefined,
    hotelOptionPrices: hotelOptionLabels ? (fxRate && fxRate !== 1 && !legacyCurrency ? Object.fromEntries(Object.entries(hotelOptionPrices).map(([k, v]) => [k, convertPricingFromUsd(v, fxRate)])) : hotelOptionPrices) : undefined,
    confirmedHotelOption: confirmedHotelOption ?? undefined,
  });

  const sendItinerary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catalogError || (vehicle && !Number.isFinite(vehiclePricePerDay[vehicle]))) {
      toast(catalogError || 'The selected vehicle rate is unavailable. Reload before sending.', 'error'); return;
    }
    const missingHotelDay = findMissingHotelDay(days);
    if (missingHotelDay) {
      toast(`Please select a hotel for Day ${missingHotelDay.dayNumber}.`, 'error');
      return;
    }
    if (!totalPrice || totalPrice <= 0) {
      toast('Please set a total price before sending — use "Use this amount" in the pricing calculator or enter it manually.', 'error');
      return;
    }
    setSending(true);
    try {
      // The quotation is shared by WhatsApp, not the website: save it as sent (no website notification),
      // then open the customer's chat so the admin can send the quotation PDF there. Nothing is sent automatically.
      await apiPost(`/custom-tours/${id}/itinerary`, { ...buildItineraryPayload(), notifyCustomer: false });
      setForceEdit(false);
      needsBaselineRef.current = true;
      if (adminUser?.role === 'superadmin' && request?.customer?.user?.phone) {
        toast('Itinerary saved. Opening the WhatsApp chat: attach the quotation PDF and send it there.');
        load();
        await openWhatsAppChat();
      } else {
        toast('Itinerary saved as sent. Share the quotation with the customer by WhatsApp (nothing was sent from the website).');
        load();
      }
    } catch (err) {
      toast(err instanceof ApiRequestError ? err.message : 'Failed to send itinerary.', 'error');
    } finally {
      setSending(false);
    }
  };

  // Saves the current in-progress edits as a draft (no customer
  // notification, no status change) purely so the quotation preview page
  // has something fresh to fetch and render — the builder's own state only
  // holds reference ids (hotel/activity ids), not the fully-hydrated
  // objects (names, images, room types...) the quotation view needs, so a
  // true client-side-only preview isn't possible without duplicating the
  // backend's population logic. This trades one silent save for a
  // guaranteed-accurate preview.
  const previewQuotation = async () => {
    if (catalogError || (vehicle && !Number.isFinite(vehiclePricePerDay[vehicle]))) {
      toast(catalogError || 'The selected vehicle rate is unavailable. Reload before previewing.', 'error'); return;
    }
    setPreviewing(true);
    // Opened synchronously, in direct response to the click, and pointed
    // at the destination only once the draft save succeeds -- a window.open()
    // called after an `await` no longer counts as user-initiated to most
    // browsers' popup blockers, so it was getting silently blocked and the
    // preview just never appeared with no visible error.
    const previewTab = window.open('', '_blank');
    try {
      await apiPost(`/custom-tours/${id}/itinerary/draft`, buildItineraryPayload());
      if (previewTab) previewTab.location.href = `/admin/custom-requests/${id}/quotation`;
      needsBaselineRef.current = true;
      load();
    } catch (err) {
      previewTab?.close();
      toast(err instanceof ApiRequestError ? err.message : 'Failed to save draft for preview.', 'error');
    } finally {
      setPreviewing(false);
    }
  };

  // Same draft endpoint "View Quotation" already saves through, minus the
  // popup tab -- lets the admin save progress on a long-in-progress
  // itinerary (hotels/activities/notes/pricing...) without either sending it
  // to the customer or having a preview tab pop open every time.
  const saveDraft = async () => {
    if (catalogError || (vehicle && !Number.isFinite(vehiclePricePerDay[vehicle]))) {
      toast(catalogError || 'The selected vehicle rate is unavailable. Reload before saving.', 'error'); return;
    }
    setSavingDraft(true);
    try {
      await apiPost(`/custom-tours/${id}/itinerary/draft`, buildItineraryPayload());
      toast('Draft saved.');
      needsBaselineRef.current = true;
      load();
    } catch (err) {
      toast(err instanceof ApiRequestError ? err.message : 'Failed to save draft.', 'error');
    } finally {
      setSavingDraft(false);
    }
  };

  const generateQuotation = () => {
    const itin = request?.itinerary;
    if (!itin || !id) return;
    const lastDayNumber = Math.max(...itin.days.map((d) => d.dayNumber));
    const uncoveredDay = itin.days.find((d) => {
      // The last day is the departure day — the client flies home, so no
      // hotel is booked for that night.
      const hasHotel = d.dayNumber === lastDayNumber || Boolean(d.hotel);
      const hasSightseeingOrTransfer = (d.activityPricing || []).some((a) => a.selected !== false) || (d.transfers || []).some((t) => t.selected !== false) || Boolean(d.transport);
      return !hasHotel || !hasSightseeingOrTransfer;
    });
    if (uncoveredDay) {
      const missing = uncoveredDay.dayNumber === lastDayNumber ? 'at least one sightseeing/transfer' : 'a hotel and at least one sightseeing/transfer';
      toast(`Day ${uncoveredDay.dayNumber} needs ${missing} before generating the quotation.`, 'error');
      return;
    }
    window.open(`/admin/custom-requests/${id}/quotation`, '_blank');
  };

  if (loading || !request) return <div className="grid h-64 place-items-center"><Loader2Icon className="h-6 w-6 animate-spin text-forest/40" /></div>;

  // A 'Draft' itinerary (saved via "View Quotation" to preview before
  // sending) must still show the full builder + Send button, not the
  // read-only "already sent" summary — only 'Sent'/'Accepted' actually
  // went to the customer.
  const showBuilder = forceEdit || !request.itinerary || ['Draft', 'Changes Requested', 'Rejected'].includes(request.itinerary.status);

  return (
    <div>
      <PageHeader
        title={`Request ${request.referenceNumber}`}
        subtitle={`Submitted ${formatDate(request.travelDates.startDate)}`}
        onBack={() => handleBack()}
        action={<button onClick={() => handleBack('/admin/custom-requests')} className="rounded-full border border-forest/15 px-5 py-2.5 text-sm font-semibold text-forest hover:bg-cream">Back to list</button>} />


      {request.itinerary && <div className="mb-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => handleBack(`/admin/custom-requests/new?copyFrom=${id}`)} className="rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald">Copy to New Customer</button>
        <p className="text-xs text-forest/60">Copies the saved quotation into a separate draft. Save any changes you want to include first.</p>
      </div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-soft">
            <p className="font-display text-sm font-semibold text-forest">Customer</p>
            <p className="mt-3 text-sm font-medium text-forest">{request.customer?.user?.fullName}</p>
            <p className="text-xs text-forest/60">{request.customer?.user?.email}</p>
            <p className="text-xs text-forest/60">{request.customer?.user?.phone}</p>
            {adminUser?.role === 'superadmin' && request.customer?.user?.phone &&
            <button type="button" onClick={openWhatsAppChat} disabled={openingChat}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-light disabled:opacity-60">
                {openingChat ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <MessageCircleIcon className="h-3.5 w-3.5" />} WhatsApp chat
              </button>
            }
            {(request.customer?.country || request.customer?.dateOfBirth || request.customer?.passportNumber) &&
            <dl className="mt-3 space-y-1.5 border-t border-forest/10 pt-3 text-xs">
                {request.customer?.country &&
              <div className="flex justify-between"><dt className="text-forest/50">Country</dt><dd className="text-forest">{request.customer.country}</dd></div>
              }
                {request.customer?.dateOfBirth &&
              <div className="flex justify-between"><dt className="text-forest/50">Date of Birth</dt><dd className="text-forest">{formatDate(request.customer.dateOfBirth)}</dd></div>
              }
                {request.customer?.passportNumber &&
              <div className="flex justify-between"><dt className="text-forest/50">Passport No.</dt><dd className="text-forest">{request.customer.passportNumber}</dd></div>
              }
              </dl>
            }
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <p className="font-display text-sm font-semibold text-forest">Request Details</p>
              <div className="flex items-center gap-2">
                {request.status !== 'Booking Confirmed' && !editingDetails &&
                <button type="button" onClick={() => setEditingDetails(true)} className="flex items-center gap-1 text-[11px] font-semibold text-emerald hover:underline"><PencilIcon className="h-3 w-3" /> Edit details</button>}
                <StatusBadge status={request.status} />
              </div>
            </div>
            <Timeline className="mt-4" {...resolveRequestStage({ requestStatus: request.status, itineraryStatus: request.itinerary?.status })} />
            <dl className="mt-5 space-y-2.5 text-sm">
              <div className="flex justify-between"><dt className="text-forest/50">Query ID</dt><dd className="font-mono text-xs font-semibold text-forest">{request.referenceNumber}</dd></div>
              {request.leadSource &&
              <div className="flex justify-between"><dt className="text-forest/50">Lead Source</dt><dd className="text-forest">{request.leadSource}</dd></div>
              }
              {request.operationPerson?.user?.fullName &&
              <div className="flex justify-between"><dt className="text-forest/50">Operation Person</dt><dd className="text-forest">{request.operationPerson.user.fullName}</dd></div>
              }
              {request.salesPerson?.user?.fullName &&
              <div className="flex justify-between"><dt className="text-forest/50">Sales Person</dt><dd className="text-forest">{request.salesPerson.user.fullName}</dd></div>
              }
              {request.company &&
              <div className="flex justify-between"><dt className="text-forest/50">Company</dt><dd className="text-forest">{request.company}</dd></div>
              }
              {editingDates ?
              <div className="space-y-2 rounded-xl border border-emerald/30 bg-emerald/5 p-3">
                  <div className="flex items-center justify-between">
                    <dt className="text-forest/50">Travel Dates</dt>
                    <dd className="flex items-center gap-1.5">
                      <input type="date" value={draftStartDate} onChange={(e) => setDraftStartDate(e.target.value)} className="rounded-lg border border-forest/15 bg-white px-2 py-1 text-xs text-forest outline-none focus:border-emerald" />
                      <span className="text-forest/40">–</span>
                      <input type="date" value={draftEndDate} onChange={(e) => setDraftEndDate(e.target.value)} min={draftStartDate || undefined} className="rounded-lg border border-forest/15 bg-white px-2 py-1 text-xs text-forest outline-none focus:border-emerald" />
                    </dd>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" disabled={savingDates} onClick={() => setEditingDates(false)} className="rounded-full px-3 py-1 text-xs font-semibold text-forest/60 hover:bg-forest/5 disabled:opacity-60">Cancel</button>
                    <button type="button" disabled={savingDates} onClick={saveTravelDates} className="flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-xs font-semibold text-cream hover:bg-emerald disabled:opacity-60">
                      {savingDates && <Loader2Icon className="h-3 w-3 animate-spin" />} Save
                    </button>
                  </div>
                  {request.itinerary &&
                <p className="text-[11px] text-forest/40">The day-by-day plan's dates will shift by the same amount automatically.</p>
                }
                </div> :

              <div className="flex justify-between">
                  <dt className="text-forest/50">Travel Dates</dt>
                  <dd className="flex items-center gap-2 text-forest">
                    {formatDate(request.travelDates.startDate)} – {formatDate(request.travelDates.endDate)}
                    <button type="button" onClick={startEditingDates} className="text-[11px] font-semibold text-emerald hover:underline">Edit</button>
                  </dd>
                </div>
              }
              {editingDetails ?
              <RequestDetailsForm request={request} onCancel={() => setEditingDetails(false)} onSaved={() => { setEditingDetails(false); load(); }} /> :
              <>
              <div className="flex justify-between"><dt className="text-forest/50">Travelers</dt><dd className="text-forest">{request.travelers.adults} Adults, {request.travelers.children} Children, {request.travelers.infants} Infants</dd></div>
              {(request.travelers.childAges?.length ?? 0) > 0 &&
              <div className="flex justify-between"><dt className="text-forest/50">Child Ages</dt><dd className="text-forest">{request.travelers.childAges?.join(', ')}</dd></div>
              }
              {(request.travelers.infantAges?.length ?? 0) > 0 &&
              <div className="flex justify-between"><dt className="text-forest/50">Infant Ages</dt><dd className="text-forest">{request.travelers.infantAges?.join(', ')}</dd></div>
              }
              <div className="flex justify-between"><dt className="text-forest/50">Hotel Category</dt><dd className="text-forest">{request.hotelCategory}</dd></div>
              {request.roomTypePreference &&
              <div className="flex justify-between"><dt className="text-forest/50">Room Type Preference</dt><dd className="text-forest">{request.roomTypePreference}</dd></div>
              }
              <div className="flex justify-between"><dt className="text-forest/50">Travel Style</dt><dd className="text-forest">{request.travelStyle}</dd></div>
              {request.transportPreference &&
              <div className="flex justify-between"><dt className="text-forest/50">Vehicle Type</dt><dd className="text-forest">{request.transportPreference}</dd></div>
              }
              <div className="flex justify-between"><dt className="text-forest/50">Guide Required</dt><dd className="text-forest">{request.guideRequired ? 'Yes' : 'No'}</dd></div>
              {request.estimatedBudget?.amount != null &&
              <div className="flex justify-between"><dt className="text-forest/50">Budget</dt><dd className="text-forest">{request.estimatedBudget.currency} {request.estimatedBudget.amount.toLocaleString()}</dd></div>
              }
              {request.sightseeingPreference && request.sightseeingPreference !== 'No Preference' &&
              <div className="flex justify-between"><dt className="text-forest/50">Sightseeing in Budget</dt><dd className="text-forest">{request.sightseeingPreference}</dd></div>
              }
              </>
              }
              <div className="flex items-center justify-between">
                <dt className="text-forest/50">Priority</dt>
                <dd className="flex items-center gap-2">
                  <select
                    value={request.priority}
                    disabled={savingPriority}
                    onChange={(e) => savePriority(e.target.value)}
                    className="rounded-lg border border-forest/15 bg-white px-2 py-1 text-xs font-semibold text-forest outline-none focus:border-emerald disabled:opacity-60">

                    {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <PriorityBadge priority={request.priority} />
                </dd>
              </div>
            </dl>
            {request.preferredDestinations.length > 0 &&
            <div className="mt-3">
                <p className="text-xs font-semibold uppercase text-forest/40">Preferred Destinations</p>
                <p className="mt-1 text-sm text-forest/70">{request.preferredDestinations.map((d) => d.name).join(', ')}</p>
              </div>
            }
            {request.customDestinations?.length > 0 &&
            <div className="mt-3">
                <p className="text-xs font-semibold uppercase text-forest/40">Custom Destinations</p>
                <p className="mt-1 text-sm text-forest/70">{request.customDestinations.join(', ')}</p>
              </div>
            }
            {request.preferredActivities?.length > 0 &&
            <div className="mt-3">
                <p className="text-xs font-semibold uppercase text-forest/40">Preferred Activities</p>
                <p className="mt-1 text-sm text-forest/70">{request.preferredActivities.map((a) => a.name).join(', ')}</p>
              </div>
            }
            {request.customActivities?.length > 0 &&
            <div className="mt-3">
                <p className="text-xs font-semibold uppercase text-forest/40">Custom Activities</p>
                <p className="mt-1 text-sm text-forest/70">{request.customActivities.join(', ')}</p>
              </div>
            }
            {request.specialRequests &&
            <div className="mt-3">
                <p className="text-xs font-semibold uppercase text-forest/40">Special Requests</p>
                <p className="mt-1 text-sm text-forest/70">{request.specialRequests}</p>
              </div>
            }
          </div>

          {!request.assignedAdmin &&
          <button onClick={assignToMe} disabled={assigning} className="flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-emerald disabled:opacity-70">
              {assigning ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <UserCheckIcon className="h-4 w-4" />}
              Assign to Me
            </button>
          }

          {request.revisionHistory.length > 0 &&
          <div className="rounded-2xl bg-white p-6 shadow-soft">
              <p className="font-display text-sm font-semibold text-forest">Revision History</p>
              <div className="mt-3 space-y-3">
                {request.revisionHistory.map((h, i) =>
              <div key={i} className="border-b border-forest/5 pb-2.5 last:border-0">
                    <p className="text-xs font-semibold capitalize text-forest">{h.action.replace(/_/g, ' ')}</p>
                    {h.note && <p className="mt-0.5 text-xs text-forest/60">{h.note}</p>}
                    <p className="mt-0.5 text-[11px] text-forest/40">{formatDateTime(h.at)}</p>
                  </div>
              )}
              </div>
            </div>
          }

          {request.itinerary && request.itinerary.versionHistory.length > 0 &&
          <div className="rounded-2xl bg-white p-6 shadow-soft">
              <button type="button" onClick={() => setVersionHistoryOpen((v) => !v)} className="flex w-full items-center justify-between">
                <p className="font-display text-sm font-semibold text-forest">Version History ({request.itinerary.versionHistory.length})</p>
                {versionHistoryOpen ? <ChevronUpIcon className="h-4 w-4 text-forest/40" /> : <ChevronDownIcon className="h-4 w-4 text-forest/40" />}
              </button>
              {versionHistoryOpen &&
            <div className="mt-3 space-y-3">
                  {[...request.itinerary.versionHistory].reverse().map((v, i) =>
              <div key={i} className="border-b border-forest/5 pb-2.5 last:border-0">
                      <p className="text-xs font-semibold text-forest">Version {v.version}: {v.title}</p>
                      <p className="mt-0.5 text-[11px] text-forest/40">
                        {v.changedBy?.user?.fullName ? `Edited by ${v.changedBy.user.fullName} · ` : ''}
                        {formatDateTime(v.changedAt)}
                      </p>
                    </div>
              )}
                </div>
            }
            </div>
          }

          <MessagingPanel requestId={request._id} />
        </div>

        <div>
          {!showBuilder && request.itinerary ?
          <div className="rounded-2xl bg-white p-6 shadow-soft">
              <div className="flex items-center justify-between">
                <p className="font-display text-lg font-semibold text-forest">{request.itinerary.title}</p>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setForceEdit(true)} className="flex items-center gap-1.5 rounded-full border border-forest/15 px-3.5 py-1.5 text-xs font-semibold text-forest hover:bg-cream">
                    <PencilIcon className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button type="button" onClick={generateQuotation} className="flex items-center gap-1.5 rounded-full border border-forest/15 px-3.5 py-1.5 text-xs font-semibold text-forest hover:bg-cream">
                    <DownloadIcon className="h-3.5 w-3.5" /> Generate Quotation
                  </button>
                  {request.customer?.user?.phone &&
                <a
                  href={whatsAppLink(
                    `Hi ${request.customer.user.fullName || ''}, your Roxaval Travels quotation for ${request.referenceNumber} is ready! View it here: ${window.location.origin}/my-tours/requests/${request._id}/quotation`,
                    request.customer.user.phone.replace(/\D/g, '')
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 rounded-full bg-emerald px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-light">

                      <MessageCircleIcon className="h-3.5 w-3.5" /> Send via WhatsApp
                    </a>
                }
                  {request.linkedBooking ?
                <Link to={`/admin/bookings/${request.linkedBooking._id}`} className="flex items-center gap-1.5 rounded-full border border-forest/15 px-3.5 py-1.5 text-xs font-semibold text-forest hover:bg-cream">
                      <EyeIcon className="h-3.5 w-3.5" /> View Booking
                    </Link> :
                ['Sent', 'Accepted'].includes(request.itinerary.status) &&
                <button type="button" disabled={confirmingBooking} onClick={confirmBookingAsAdmin} className="flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-emerald disabled:opacity-60">
                      <CheckIcon className="h-3.5 w-3.5" /> Confirm Booking
                    </button>
                }
                  <StatusBadge status={request.itinerary.status} />
                </div>
              </div>
              {request.itinerary.summary && <p className="mt-2 text-sm text-forest/60">{request.itinerary.summary}</p>}
              {request.itinerary.confirmedHotelOption && request.itinerary.hotelOptionLabels && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald/10 px-3 py-1 text-xs font-semibold text-emerald">
                  <CheckIcon className="h-3 w-3" />
                  Option {request.itinerary.confirmedHotelOption} chosen: {request.itinerary.hotelOptionLabels[request.itinerary.confirmedHotelOption]}
                </div>
              )}
              {(request.itinerary.tourGuide || request.itinerary.vehicle) &&
            <p className="mt-2 text-xs text-forest/60">
                  {request.itinerary.tourGuide && <span>Guide: {request.itinerary.tourGuide.name}</span>}
                  {request.itinerary.vehicle && <span>{request.itinerary.tourGuide ? ' · ' : ''}Vehicle: {request.itinerary.vehicle.name}</span>}
                </p>
            }
              <div className="mt-4 space-y-3">
                {request.itinerary.days.map((d) =>
              <div key={d.dayNumber} className="rounded-xl bg-cream/50 p-4">
                    <p className="text-sm font-semibold text-forest">Day {d.dayNumber}{d.date ? ` · ${formatDate(d.date)}` : ''}: {d.title}</p>
                    <p className="mt-1 text-xs text-forest/60">{d.schedule}</p>
                    {d.hotel &&
                <p className="mt-1.5 text-xs text-forest/50">{d.hotel.name}{d.roomType ? ` (${d.roomType})` : ''}</p>
                }
                    {(d.arrivalTime || d.departureTime || d.travelTime) &&
                <p className="mt-1 text-xs text-forest/50">
                        {d.arrivalTime && <span>Arrive {d.arrivalTime}</span>}
                        {d.departureTime && <span>{d.arrivalTime ? ' · ' : ''}Depart {d.departureTime}</span>}
                        {d.travelTime && <span>{d.arrivalTime || d.departureTime ? ' · ' : ''}Travel {d.travelTime}</span>}
                      </p>
                }
                    {((d.customDestinations && d.customDestinations.length > 0) || (d.customActivities && d.customActivities.length > 0)) &&
                <p className="mt-1 text-xs italic text-forest/40">
                        {[...(d.customDestinations || []), ...(d.customActivities || [])].join(', ')}
                      </p>
                }
                  </div>
              )}
              </div>
              {(request.itinerary.visaRequirements || request.itinerary.travelInsurance || request.itinerary.cancellationPolicy || request.itinerary.inclusions || request.itinerary.exclusions) &&
              <div className="mt-4 grid gap-4 border-t border-forest/10 pt-4 sm:grid-cols-2">
                  {request.itinerary.visaRequirements &&
                <div>
                      <p className="text-xs font-semibold text-forest">Visa Requirements</p>
                      <div className="mt-1.5"><NotesBlock text={request.itinerary.visaRequirements} /></div>
                    </div>
                }
                  {request.itinerary.travelInsurance &&
                <div>
                      <p className="text-xs font-semibold text-forest">Travel Insurance</p>
                      <div className="mt-1.5"><NotesBlock text={request.itinerary.travelInsurance} /></div>
                    </div>
                }
                  {request.itinerary.cancellationPolicy &&
                <div>
                      <p className="text-xs font-semibold text-forest">Cancellation Policy</p>
                      <div className="mt-1.5"><NotesBlock text={request.itinerary.cancellationPolicy} /></div>
                    </div>
                }
                  {request.itinerary.inclusions &&
                <div>
                      <p className="text-xs font-semibold text-forest">Inclusions</p>
                      <div className="mt-1.5"><NotesBlock text={request.itinerary.inclusions} /></div>
                    </div>
                }
                  {request.itinerary.exclusions &&
                <div>
                      <p className="text-xs font-semibold text-forest">Exclusions</p>
                      <div className="mt-1.5"><NotesBlock text={request.itinerary.exclusions} /></div>
                    </div>
                }
                </div>
              }
              <div className="mt-4 border-t border-forest/10 pt-4">
                <p className="mb-3 text-xs text-forest/40">{request.itinerary.sightseeingIncluded === false ? 'Sightseeing & activities not included' : 'Includes sightseeing & activities'}</p>
                {request.itinerary.hotelOptionLabels && request.itinerary.hotelOptionPrices ? (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-forest/10 text-forest/40">
                        <th className="pb-1.5 text-left font-semibold">Option</th>
                        <th className="pb-1.5 text-right font-semibold">Base</th>
                        <th className="pb-1.5 text-right font-semibold">Discount</th>
                        <th className="pb-1.5 text-right font-semibold">Total</th>
                        <th className="pb-1.5 text-right font-semibold">Customer's choice</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(request.itinerary.hotelOptionLabels).map(([key, label]) => {
                        const p = request.itinerary!.hotelOptionPrices?.[key];
                        const isConfirmed = request.itinerary!.confirmedHotelOption === key;
                        const cur = request.itinerary!.pricing.currency;
                        return (
                          <tr key={key} className={`border-b border-forest/5 ${isConfirmed ? 'text-emerald' : 'text-forest'}`}>
                            <td className="py-1.5 font-semibold">{key}: {label}{isConfirmed ? ' ✓' : ''}</td>
                            <td className="py-1.5 text-right">{p ? `${cur} ${p.basePrice.toLocaleString()}` : '—'}</td>
                            <td className="py-1.5 text-right">{p?.discount ? `${cur} ${p.discount.toLocaleString()}` : '—'}</td>
                            <td className="py-1.5 text-right font-semibold">{p ? `${cur} ${p.totalPrice.toLocaleString()}` : '—'}</td>
                            <td className="py-1.5 text-right">
                              {isConfirmed ? <span className="font-semibold">Chosen</span> : (
                                <button type="button" disabled={choosingOption !== null} onClick={() => chooseOption(key)} className="rounded-full border border-emerald/40 px-2.5 py-0.5 text-[11px] font-semibold text-emerald hover:bg-emerald/10 disabled:opacity-50">
                                  {choosingOption === key ? 'Saving…' : 'Customer chose this'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-forest/60">Total Price</span>
                    <span className="font-display text-xl font-semibold text-forest">{request.itinerary.pricing.currency} {request.itinerary.pricing.totalPrice.toLocaleString()}</span>
                  </div>
                )}
              </div>
            </div> :

          <form onSubmit={sendItinerary} className="space-y-6">
              {forceEdit &&
            <div className="flex items-center justify-between rounded-2xl border border-forest/15 bg-cream/60 px-5 py-3">
                  <p className="text-xs text-forest/60">Editing the itinerary that was already sent. Resend below to update the customer, or discard your changes.</p>
                  <button type="button" onClick={() => setForceEdit(false)} className="shrink-0 rounded-full border border-forest/15 px-3.5 py-1.5 text-xs font-semibold text-forest hover:bg-white">
                    Discard &amp; Go Back
                  </button>
                </div>
            }
              {request.itinerary?.status === 'Changes Requested' &&
            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-6">
                  <div className="flex items-start gap-3">
                    <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                    <div className="flex-1">
                      <p className="font-display text-sm font-semibold text-forest">Can't make this change?</p>
                      <p className="mt-1 text-xs text-forest/60">If the requested change isn't possible, explain why instead of editing below - the customer will see your note and the original itinerary again.</p>
                      {!cannotModifyOpen ?
                  <button type="button" onClick={() => setCannotModifyOpen(true)} className="mt-3 rounded-full border border-forest/20 px-4 py-2 text-xs font-semibold text-forest hover:bg-white">
                          Cannot Modify - Explain Why
                        </button> :

                  <div className="mt-3 space-y-2">
                          <textarea
                      value={cannotModifyNote}
                      onChange={(e) => setCannotModifyNote(e.target.value)}
                      rows={3}
                      minLength={10}
                      placeholder="e.g. We cannot change this hotel because it is fully booked."
                      className="w-full rounded-xl border border-forest/15 bg-white p-3 text-sm outline-none focus:border-emerald" />

                          <div className="flex gap-2">
                            <button type="button" onClick={submitCannotModify} disabled={cannotModifySubmitting || cannotModifyNote.trim().length < 10} className="flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-emerald disabled:opacity-60">
                              {cannotModifySubmitting && <Loader2Icon className="h-3.5 w-3.5 animate-spin" />} Send Explanation
                            </button>
                            <button type="button" onClick={() => { setCannotModifyOpen(false); setCannotModifyNote(''); }} className="rounded-full border border-forest/15 px-4 py-2 text-xs font-semibold text-forest hover:bg-white">
                              Cancel
                            </button>
                          </div>
                        </div>
                  }
                    </div>
                  </div>
                </div>
            }

              <div className="rounded-2xl bg-white p-6 shadow-soft">
                <p className="mb-1 font-display text-sm font-semibold text-forest">Route Builder</p>
                <p className="mb-4 text-xs text-forest/50">Quickly lay out the day-by-day route - each leg you add creates the matching day cards below, ready to fill in one by one.</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
                  <TextField label="Departure Destination" value={legDeparture} onChange={setLegDeparture} placeholder="e.g. Colombo Airport" />
                  <div>
                    <TextField label="Arrival Destination" value={legArrival} onChange={setLegArrival} placeholder="e.g. Sigiriya" list="route-arrival-destinations" />
                    <datalist id="route-arrival-destinations">
                      {destOptions.map((d) => <option key={d.value} value={d.label} />)}
                    </datalist>
                  </div>
                  <TextField label="From Date" type="date" value={legFromDate} onChange={setLegFromDate} min={lastLegToDate || undefined} />
                  <TextField label="To Date" type="date" value={legToDate} onChange={setLegToDate} min={legFromDate || undefined} />
                  <button type="button" onClick={addRouteLeg} className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-light">
                    <PlusIcon className="h-4 w-4" /> Add
                  </button>
                </div>
                {routeLegs.length > 0 &&
              <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="text-xs uppercase text-forest/40">
                          <th className="pb-2 pr-3 font-semibold">Departure</th>
                          <th className="pb-2 pr-3 font-semibold">Arrival</th>
                          <th className="pb-2 pr-3 font-semibold">From</th>
                          <th className="pb-2 pr-3 font-semibold">To</th>
                          <th className="pb-2 pr-3 font-semibold">Nights</th>
                          <th className="pb-2 font-semibold" />
                        </tr>
                      </thead>
                      <tbody>
                        {routeLegs.map((leg) =>
                    <tr key={leg.id} className="border-t border-forest/5">
                            <td className="py-2 pr-3 text-forest">{leg.departure}</td>
                            <td className="py-2 pr-3 text-forest">{leg.arrival}</td>
                            <td className="py-2 pr-3 text-forest/70">{formatDate(leg.fromDate)}</td>
                            <td className="py-2 pr-3 text-forest/70">{formatDate(leg.toDate)}</td>
                            <td className="py-2 pr-3 text-forest/70">
                              <div className="flex items-center gap-1.5">
                                <button type="button" title="Remove a night" onClick={() => changeLegNights(leg.id, -1)} disabled={leg.nights <= 1} className="grid h-5 w-5 place-items-center rounded-full border border-forest/15 text-forest/50 hover:border-emerald hover:text-emerald disabled:opacity-30">–</button>
                                <span className="w-4 text-center">{leg.nights}</span>
                                <button type="button" title="Stay an extra night here" onClick={() => changeLegNights(leg.id, 1)} className="grid h-5 w-5 place-items-center rounded-full border border-forest/15 text-forest/50 hover:border-emerald hover:text-emerald">+</button>
                              </div>
                            </td>
                            <td className="py-2 text-right">
                              <button type="button" title="Remove this leg" onClick={() => removeRouteLeg(leg.id)} className="text-forest/30 hover:text-red-500"><XIcon className="h-4 w-4" /></button>
                            </td>
                          </tr>
                    )}
                      </tbody>
                    </table>
                  </div>
              }
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-soft">
                <div className="mb-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-display text-sm font-semibold text-forest">Multiple Hotel Options</p>
                      <p className="mt-0.5 text-xs text-forest/50">Present Option A, B, C… per day so the customer can choose their preferred tier.</p>
                    </div>
                    <label className="flex cursor-pointer items-center gap-2">
                      <span className="text-xs text-forest/60">{hotelOptionLabels !== null ? 'On' : 'Off'}</span>
                      <span className="relative inline-block h-5 w-9">
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={hotelOptionLabels !== null}
                          onChange={() => hotelOptionLabels !== null ? disableMultiOption() : enableMultiOption()}
                        />
                        <span className={`block h-5 w-9 rounded-full transition-colors ${hotelOptionLabels !== null ? 'bg-emerald' : 'bg-forest/20'}`} />
                        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${hotelOptionLabels !== null ? 'translate-x-4' : 'translate-x-0.5'}`} />
                      </span>
                    </label>
                  </div>
                  {hotelOptionLabels !== null && (
                    <div className="mt-3 rounded-xl border border-forest/10 bg-cream/50 p-3">
                      <p className="mb-2 text-xs font-semibold uppercase text-forest/50">Option Labels</p>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(hotelOptionLabels).map(([key, label]) => (
                          <div key={key} className="flex items-center gap-1 rounded-lg border border-forest/15 bg-white px-2 py-1">
                            <span className="text-xs font-bold text-emerald">{key}</span>
                            <input
                              className="w-28 bg-transparent text-xs text-forest outline-none"
                              value={label}
                              onChange={(e) => setHotelOptionLabels((prev) => ({ ...prev!, [key]: e.target.value }))}
                            />
                            {key !== 'A' && (
                              <button type="button" onClick={() => removeOptionKey(key)} className="ml-1 text-forest/30 hover:text-red-500">
                                <XIcon className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        ))}
                        {Object.keys(hotelOptionLabels).length < 5 && (
                          <button type="button" onClick={addOptionKey} className="flex items-center gap-1 rounded-lg border border-dashed border-emerald/40 px-2 py-1 text-xs text-emerald hover:border-emerald">
                            <PlusIcon className="h-3 w-3" /> Add Option
                          </button>
                        )}
                      </div>
                      <p className="mt-2 text-[11px] text-forest/40">Option A is the default. Hotels are assigned per day per option key using the tab in each day below.</p>
                      {confirmedHotelOption && (
                        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-emerald">
                          <CheckIcon className="h-3 w-3" />
                          Customer confirmed: Option {confirmedHotelOption} — {hotelOptionLabels![confirmedHotelOption] ?? ''}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <RepeatSection label="Day-by-Day Plan" onAdd={addDay} addLabel="Add Day">
                  {days.map((day, i) =>
                <CollapsibleRow
                  key={day._key}
                  isOpen={expandedDays.has(day._key)}
                  onToggle={() => toggleDayExpanded(day._key)}
                  summary={
                  <>
                        Day {day.dayNumber}{day.date ? ` · ${formatDate(day.date)}` : ''} · {day.title.en || '(untitled)'}
                        {hotelOptionLabels !== null
                          ? Object.keys(hotelOptionLabels).map((k) => {
                              const h = day.hotelOptions.find((o) => o.optionKey === k);
                              return h ? ` · ${k}: ${h.hotelName || hotelOptions.find((o) => o.value === h.hotel)?.label || ''}` : ` · ${k}: —`;
                            }).join('')
                          : day.hotel ? ` · ${hotelOptions.find((h) => h.value === day.hotel)?.label || ''}` : ''}
                      </>}

                  actions={
                  <>
                        {/* Order for leg-derived days comes entirely from Route Builder now — reordering here would just get overwritten by the next leg edit, so only plain manual days can be moved. */}
                        <button type="button" disabled={i === 0 || !!day.legId} onClick={() => moveDay(i, -1)} title={day.legId ? 'Reorder this from Route Builder' : undefined} className="text-forest/40 hover:text-forest disabled:opacity-20"><ChevronUpIcon className="h-4 w-4" /></button>
                        <button type="button" disabled={i === days.length - 1 || !!day.legId} onClick={() => moveDay(i, 1)} title={day.legId ? 'Reorder this from Route Builder' : undefined} className="text-forest/40 hover:text-forest disabled:opacity-20"><ChevronDownIcon className="h-4 w-4" /></button>
                        <button type="button" title="Insert a new day after this one (e.g. a destination the customer asked to add mid-trip) — later days shift automatically" onClick={() => insertDayAfter(i)} className="ml-1 text-emerald hover:text-emerald-light"><PlusIcon className="h-4 w-4" /></button>
                        {days.length > 1 &&
                    <button type="button" title={day.legId ? 'Remove this night (also removes it from Route Builder)' : 'Remove this day'} onClick={() => removeDay(i)} className="ml-1 text-red-500 hover:text-red-700"><TrashIcon className="h-4 w-4" /></button>
                    }
                      </>}>


                      <div className="grid gap-3 sm:grid-cols-2">
                        <TranslatedTextarea label="Title" value={day.title} onChange={(v) => updateDay(i, { title: v })} required rows={2} />
                        <TextField label="Date" type="date" value={day.date} onChange={(v) => updateDay(i, { date: v })} />
                        <div className="sm:col-span-2 rounded-xl border border-forest/10 p-3">
                          {hotelOptionLabels !== null ? (
                            <>
                              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                                {Object.entries(hotelOptionLabels).map(([key, lbl]) => (
                                  <button
                                    key={key}
                                    type="button"
                                    onClick={() => setActiveOptionKey(key)}
                                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${activeOptionKey === key ? 'bg-emerald text-white' : 'bg-forest/5 text-forest/60 hover:bg-forest/10'}`}
                                  >
                                    {key}: {lbl}
                                  </button>
                                ))}
                                <button type="button" onClick={() => openPicker(i, 'hotel')} className="ml-auto text-xs font-semibold text-emerald hover:underline">
                                  + Add for {activeOptionKey}
                                </button>
                              </div>
                              {(() => {
                                const optHotels = day.hotelOptions.filter((h) => h.optionKey === activeOptionKey);
                                return optHotels.length > 0 ? (
                                  <div className="space-y-1.5">
                                    {optHotels.map((ho) => {
                                      const hi = day.hotelOptions.indexOf(ho);
                                      return (
                                        <div key={hi} className="flex items-center justify-between rounded-lg bg-emerald/5 p-2 text-sm text-forest">
                                          <span>{ho.hotelName || hotelOptions.find((h) => h.value === ho.hotel)?.label} — {ho.roomType}{ho.mealPlan ? ` (${ho.mealPlan})` : ''} ({ho.numberOfRooms} room{ho.numberOfRooms > 1 ? 's' : ''}){ho.rateWarning && <span data-testid="day-rate-warning" title={ho.rateWarning} className="ml-2 inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700"><AlertTriangleIcon className="h-3 w-3" />Rate unverified - cannot be sent</span>}</span>
                                          <span className="flex items-center gap-2">
                                            <span>${ho.roomCost.toLocaleString()}</span>
                                            <button type="button" onClick={() => removeHotelOption(i, hi)} className="rounded p-2 text-forest/50 hover:text-red-500"><XIcon className="h-4 w-4" /></button>
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <p className="text-xs text-forest/40">No hotel for Option {activeOptionKey} yet.</p>
                                );
                              })()}
                            </>
                          ) : (
                            <>
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-semibold uppercase text-forest/50">Hotel {day.hotelOptions.length > 0 ? `(${day.hotelOptions.length} option${day.hotelOptions.length > 1 ? 's' : ''})` : ''}</p>
                                <button type="button" onClick={() => openPicker(i, 'hotel')} className="text-xs font-semibold text-emerald hover:underline">Add Option</button>
                              </div>
                              {day.hotelOptions.length > 0 ? (
                                <div className="mt-2 space-y-1.5">
                                  {day.hotelOptions.map((ho, hi) =>
                                    <div key={hi} className={`flex items-center justify-between rounded-lg p-2 text-sm ${ho.selected ? 'bg-emerald/10 text-forest' : 'text-forest/60'}`}>
                                      <label className="flex flex-1 cursor-pointer items-center gap-2">
                                        <input type="radio" checked={ho.selected} onChange={() => setPrimaryHotelOption(i, hi)} className="h-3.5 w-3.5 text-emerald focus:ring-emerald" />
                                        <span>{ho.hotelName || hotelOptions.find((h) => h.value === ho.hotel)?.label} - {ho.roomType}{ho.mealPlan ? ` (${ho.mealPlan})` : ''} ({ho.numberOfRooms} room{ho.numberOfRooms > 1 ? 's' : ''}){ho.selected ? '' : ' · alternate'}{ho.rateWarning && <span data-testid="day-rate-warning" title={ho.rateWarning} className="ml-2 inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700"><AlertTriangleIcon className="h-3 w-3" />Rate unverified - cannot be sent</span>}</span>
                                      </label>
                                      <span className="flex items-center gap-2">
                                        <span>${ho.roomCost.toLocaleString()}</span>
                                        <button type="button" aria-label={`Remove hotel option ${hi + 1} from day ${day.dayNumber}`} onClick={() => removeHotelOption(i, hi)} className="rounded p-2 text-forest/50 hover:text-red-500"><XIcon className="h-4 w-4" /></button>
                                      </span>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <p className="mt-1 text-xs text-forest/40">Not selected yet.</p>
                              )}
                            </>
                          )}
                        </div>
                        <div className="sm:col-span-2">
                          <TextAreaField label="Schedule" value={day.schedule} onChange={(v) => updateDay(i, { schedule: v })} rows={2} />
                        </div>
                        <div className="sm:col-span-2 rounded-xl border border-forest/10 p-3">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase text-forest/50">Sightseeing</p>
                            <button type="button" onClick={() => openPicker(i, 'activity')} className="text-xs font-semibold text-emerald hover:underline">Browse & Price</button>
                          </div>
                          {day.activityPricing.length > 0 ?
                        <div className="mt-2 space-y-1.5">
                              {day.activityPricing.map((a) =>
                          <div key={a.activity} className={`flex items-center justify-between rounded-lg p-1.5 text-sm ${a.selected ? 'text-forest' : 'text-forest/40'}`}>
                                  <span className="truncate">{a.name || activityOptions.find((o) => o.value === a.activity)?.label}</span>
                                  <span className="flex shrink-0 items-center gap-2">
                                    <span>${a.cost.toLocaleString()}</span>
                                    <button type="button" onClick={() => toggleActivitySelected(i, a.activity)} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${a.selected ? 'bg-emerald/10 text-emerald' : 'bg-forest/5 text-forest/50'}`}>{a.selected ? 'Included' : 'Alternate'}</button>
                                    <button type="button" aria-label={`Remove activity ${a.name || a.activity} from day ${day.dayNumber}`} onClick={() => removeActivitySelection(i, a.activity)} className="rounded p-2 text-forest/50 hover:text-red-500"><XIcon className="h-4 w-4" /></button>
                                  </span>
                                </div>
                          )}
                            </div> :

                        <p className="mt-1 text-xs text-forest/40">Not selected yet.</p>
                        }
                        </div>
                        <TagListInput label="+ Add Custom Activity" value={day.customActivities} onChange={(v) => updateDay(i, { customActivities: v })} />
                        <div className="rounded-xl border border-forest/10 p-3">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase text-forest/50">Transfers</p>
                            <button type="button" onClick={() => openPicker(i, 'transfer')} className="text-xs font-semibold text-emerald hover:underline">Add Transfer</button>
                          </div>
                          {day.transfers.length > 0 ?
                        <div className="mt-2 space-y-1.5">
                              {day.transfers.map((t, ti) =>
                          <div key={ti} className={`flex items-center justify-between text-sm ${t.selected ? 'text-forest' : 'text-forest/40'}`}>
                                  <span className="truncate">{t.name} {t.withDriver ? '(w/ driver)' : '(w/o driver)'} × {t.vehicleCount}</span>
                                  <span className="flex shrink-0 items-center gap-2">
                                    <span>${t.cost.toLocaleString()}</span>
                                    <button type="button" onClick={() => toggleTransferSelected(i, ti)} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.selected ? 'bg-emerald/10 text-emerald' : 'bg-forest/5 text-forest/50'}`}>{t.selected ? 'Included' : 'Alternate'}</button>
                                    <button type="button" onClick={() => removeTransferAt(i, ti)} className="text-forest/30 hover:text-red-500"><XIcon className="h-3.5 w-3.5" /></button>
                                  </span>
                                </div>
                          )}
                            </div> :

                        <p className="mt-1 text-xs text-forest/40">None added yet.</p>
                        }
                        </div>
                        <div className="sm:col-span-2 rounded-xl border border-forest/10 p-3">
                          <p className="mb-2 text-xs font-semibold uppercase text-forest/50">Flights</p>
                          {day.flights.length > 0 &&
                        <div className="mb-2 space-y-1.5">
                              {day.flights.map((f, fi) =>
                          <div key={fi} className={`flex items-center justify-between text-sm ${f.selected ? 'text-forest' : 'text-forest/40'}`}>
                                  <span className="truncate">{f.airline} {f.flightNumber} · {f.from} → {f.to} {f.departureTime && `(${f.departureTime})`}</span>
                                  <span className="flex shrink-0 items-center gap-2">
                                    <span>${f.cost.toLocaleString()}</span>
                                    <button type="button" onClick={() => toggleFlightSelected(i, fi)} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${f.selected ? 'bg-emerald/10 text-emerald' : 'bg-forest/5 text-forest/50'}`}>{f.selected ? 'Included' : 'Alternate'}</button>
                                    <button type="button" onClick={() => removeFlightAt(i, fi)} className="text-forest/30 hover:text-red-500"><XIcon className="h-3.5 w-3.5" /></button>
                                  </span>
                                </div>
                          )}
                            </div>
                        }
                          <FlightMiniForm onAdd={(f) => addFlight(i, f)} />
                        </div>
                        <div className="sm:col-span-2 flex justify-end border-t border-forest/5 pt-2">
                          <p className="text-sm font-semibold text-forest">Day Cost: ${day.dayCost.toLocaleString()}</p>
                        </div>
                        <FieldWrap label="Meals">
                          <div className="flex gap-3 pt-1.5">
                            {MEAL_OPTIONS.map((m) =>
                        <label key={m} className="flex items-center gap-1.5 text-sm text-forest">
                                <input
                            type="checkbox"
                            checked={day.meals.includes(m)}
                            onChange={() => updateDay(i, { meals: day.meals.includes(m) ? day.meals.filter((x) => x !== m) : [...day.meals, m] })}
                            className="h-4 w-4 rounded border-forest/30 text-emerald focus:ring-emerald" />

                                {m}
                              </label>
                        )}
                          </div>
                        </FieldWrap>
                        <div className="sm:col-span-2">
                          <TranslatedTextarea label="Notes (shown to the customer at the top of this day)" value={day.notes} onChange={(v) => updateDay(i, { notes: v })} rows={2} />
                        </div>
                      </div>
                    </CollapsibleRow>
                )}
                </RepeatSection>
              </div>

              <div className={`rounded-2xl p-6 shadow-soft ${request.guideRequired ? 'border border-emerald/20 bg-emerald/5' : 'bg-white'}`}>
                <p className="flex items-center gap-2 font-display text-sm font-semibold text-forest">
                  {request.guideRequired && <WandSparklesIcon className="h-4 w-4 text-emerald" />} Tour Guide & Vehicle
                </p>
                {request.guideRequired && <p className="mt-1 text-xs text-forest/60">The customer asked for a tour guide for this trip.</p>}
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <SelectField label="Tour Guide" value={tourGuide} onChange={setTourGuide} options={[{ label: 'None', value: '' }, ...guideOptions]} />
                  <SelectField label="Vehicle" value={vehicle} onChange={changeVehicle} options={[{ label: 'None', value: '' }, ...vehicleOptions]} />
                </div>
                <p className="mt-2 text-xs text-forest/50">Guide cost isn't added to the total separately - the vehicle's day rate already covers the driver/guide.</p>
                {catalogError && <p role="alert" className="mt-2 text-sm text-red-700">{catalogError}</p>}
                {vehicle && <p className="mt-2 text-sm text-forest">Vehicle: {currency} {vehiclePricePerDay[vehicle]?.toLocaleString() ?? 'Unavailable'} per day × {days.length} days = {currency} {guideVehicleCost.toLocaleString()}. Selection changes update Base Price and Total Price automatically.</p>}
              </div>

              <div className="rounded-2xl border border-emerald/20 bg-emerald/5 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-semibold text-forest">Suggested Total (from selections)</p>
                    <p className="mt-1 text-xs text-forest/60">
                      {sightseeingIncluded ?
                    "Sum of every day's hotel, sightseeing and transfer costs, plus the vehicle's day rate." :
                    "Sum of every day's hotel and transfer costs, plus the vehicle's day rate - sightseeing/activity costs excluded."}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="font-display text-xl font-semibold text-forest">{currency} {suggestedTotal.toLocaleString()}</span>
                      <p className="text-[11px] text-forest/50">hotel + vehicle{sightseeingIncluded ? ' + sightseeing' : ''} (total cost, not per person)</p>
                      {markupAmount > 0 &&
                      <p className="text-xs text-emerald">+ {currency} {markupAmount.toLocaleString()} markup = {currency} {markedUpTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} total cost</p>
                      }
                    </div>
                    <button type="button" onClick={useSuggestedTotal} className="rounded-full bg-emerald px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-light">Use this amount</button>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-emerald/15 pt-4">
                  <CheckboxField label="Include sightseeing costs in this quotation" checked={sightseeingIncluded} onChange={setSightseeingIncluded} />
                  <p className="text-xs text-forest/50">
                    With: {currency} {suggestedTotalWithSightseeing.toLocaleString()} &nbsp;·&nbsp; Without: {currency} {suggestedTotalWithoutSightseeing.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-soft">
                <p className="mb-4 font-display text-sm font-semibold text-forest">Pricing</p>
                {hotelOptionLabels !== null && (
                  <div className="mb-4 rounded-xl border border-forest/10 bg-cream/50 p-3">
                    <p className="mb-2 text-xs font-semibold uppercase text-forest/50">Per-Option Prices ({currency})</p>
                    <div className="space-y-2">
                      {Object.entries(hotelOptionLabels).map(([key, lbl]) => (
                        <div key={key} className="grid grid-cols-[6rem_1fr_1fr_1fr] items-end gap-2">
                          <p className="pb-2 text-sm font-semibold text-forest">{key}: {lbl}</p>
                          <NumberField
                            label="Base Price"
                            value={hotelOptionPrices[key]?.basePrice ?? 0}
                            onChange={(v) => { setOptionAuto((a) => ({ ...a, [key]: false })); setHotelOptionPrices((p) => ({ ...p, [key]: { ...p[key] ?? { discount: 0, totalPrice: 0 }, basePrice: v, totalPrice: Math.max(0, v - (p[key]?.discount ?? 0)) } })); }}
                            min={0}
                          />
                          <NumberField
                            label="Discount"
                            value={hotelOptionPrices[key]?.discount ?? 0}
                            onChange={(v) => { setOptionAuto((a) => ({ ...a, [key]: false })); setHotelOptionPrices((p) => ({ ...p, [key]: { ...p[key] ?? { basePrice: 0, totalPrice: 0 }, discount: v, totalPrice: Math.max(0, (p[key]?.basePrice ?? 0) - v) } })); }}
                            min={0}
                          />
                          <NumberField
                            label="Total Price"
                            value={hotelOptionPrices[key]?.totalPrice ?? 0}
                            onChange={(v) => { setOptionAuto((a) => ({ ...a, [key]: false })); setHotelOptionPrices((p) => ({ ...p, [key]: { ...p[key] ?? { basePrice: 0, discount: 0 }, totalPrice: v } })); }}
                            min={0}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] text-forest/40">Each option's price is calculated from its hotels, the activities, transfers, vehicle and markup. Typing a price keeps that option's price as you set it.</p>
                      <button type="button" onClick={() => setOptionAuto(Object.fromEntries(Object.keys(hotelOptionLabels).map((k) => [k, true])))} className="rounded-lg border border-forest/20 px-3 py-1 text-xs font-medium text-forest hover:bg-forest/5">Recalculate from hotels &amp; activities</button>
                    </div>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <NumberField label={hotelOptionLabels !== null ? 'Default Total Price' : 'Base Price'} value={basePrice} onChange={value => { setBasePrice(value); setTotalPrice(Math.max(0, Math.round((value + markupAmount - discount) * 100) / 100)); }} min={0} />
                  <NumberField label="Markup ($)" value={markupAmount} onChange={value => { setMarkupAmount(value); setTotalPrice(Math.max(0, Math.round((basePrice + value - discount) * 100) / 100)); }} min={0} />
                  <NumberField label="Discount" value={discount} onChange={value => { setDiscount(value); setTotalPrice(Math.max(0, Math.round((basePrice + markupAmount - value) * 100) / 100)); }} min={0} />
                  <NumberField label="Total Price" value={totalPrice} onChange={setTotalPrice} min={0} />
                  <SelectField
                    label="Quotation currency"
                    value={legacyCurrency ?? quoteCurrency}
                    onChange={setQuoteCurrency}
                    options={legacyCurrency
                      ? [{ label: legacyCurrency, value: legacyCurrency }]
                      : QUOTE_CURRENCIES.map((c) => ({ label: usdRate(c, euroRates) || (savedFx?.currency === c) ? c : `${c} (set rate in Settings)`, value: c }))}
                  />
                </div>
                <p className="mt-2 text-xs text-forest/60">
                  {legacyCurrency
                    ? `This older quotation was entered directly in ${legacyCurrency}; amounts are saved as typed.`
                    : <>All amounts above are in USD.{' '}
                      {quoteCurrency !== 'USD' && fxRate
                        ? <>The customer, PDF and booking will use <strong>{quoteCurrency}</strong>: total {formatMoney(convertPricingFromUsd({ basePrice, markupAmount, discount, totalPrice }, fxRate).totalPrice, quoteCurrency, 'en')} (1 USD = {fxRate} {quoteCurrency}).</>
                        : quoteCurrency !== 'USD'
                          ? <span className="text-red-700">No {quoteCurrency} rate is set in Settings, so this will be saved in USD.</span>
                          : null}</>}
                </p>
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-forest/10 bg-cream/50 px-3 py-2">
                  <div>
                    <p className="text-sm font-semibold text-forest">Customer-facing price</p>
                    <p className="text-xs text-forest/50">Enable this to send the quotation without showing a cost.</p>
                  </div>
                  <CheckboxField label="Hide price / price on request" checked={!showPrice} onChange={(hide) => setShowPrice(!hide)} />
                </div>
                <p className="mt-2 text-xs text-forest/50">
                  Markup and discount update Total Price automatically. Use "Use this amount" to apply the complete day-by-day cost calculation. Markup is never shown to the customer directly. Total Price is the full trip cost, not per person.
                </p>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-soft">
                <p className="mb-4 font-display text-sm font-semibold text-forest">Quotation Details</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TranslatedTextarea label="Visa Requirements" value={visaRequirements} onChange={setVisaRequirements} rows={3} />
                  <TranslatedTextarea label="Travel Insurance" value={travelInsurance} onChange={setTravelInsurance} rows={3} />
                  <TranslatedTextarea label="Cancellation Policy" value={cancellationPolicy} onChange={setCancellationPolicy} rows={3} />
                  <TranslatedTextarea label="Inclusions" value={inclusions} onChange={setInclusions} rows={3} />
                  <TranslatedTextarea label="Exclusions" value={exclusions} onChange={setExclusions} rows={3} />
                </div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-soft">
                <p className="font-display text-sm font-semibold text-forest">Quotation Banner</p>
                <p className="mt-1 text-xs text-forest/45">
                  By default the banner is picked automatically from who's travelling (couple, family, etc.). Pick one below to override it, or upload your own.
                </p>
                <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
                  <button
                    type="button"
                    onClick={() => setBannerImage('')}
                    className={`relative flex h-20 flex-col items-center justify-center gap-1 rounded-xl border-2 text-[11px] font-semibold text-forest/60 ${!bannerImage ? 'border-emerald bg-emerald/5 text-emerald' : 'border-forest/10 hover:border-forest/25'}`}>

                    {!bannerImage && <CheckIcon className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-emerald" />}
                    Automatic
                  </button>
                  {BANNER_PRESETS.map((p) =>
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setBannerImage(p.url)}
                    className={`relative h-20 overflow-hidden rounded-xl border-2 ${bannerImage === p.url ? 'border-emerald' : 'border-transparent hover:border-forest/25'}`}>

                      <img src={p.url} alt={p.label} className="h-full w-full object-cover" />
                      <span className="absolute inset-x-0 bottom-0 bg-forest/70 py-0.5 text-[10px] font-semibold text-white">{p.label}</span>
                      {bannerImage === p.url && <CheckIcon className="absolute right-1.5 top-1.5 h-3.5 w-3.5 rounded-full bg-emerald p-0.5 text-white" />}
                    </button>
                  )}
                  {bannerImage && !BANNER_PRESETS.some((p) => p.url === bannerImage) &&
                  <div className="relative h-20 overflow-hidden rounded-xl border-2 border-emerald">
                      <img src={bannerImage} alt="Custom banner" className="h-full w-full object-cover" />
                      <span className="absolute inset-x-0 bottom-0 bg-forest/70 py-0.5 text-[10px] font-semibold text-white">Custom</span>
                      <CheckIcon className="absolute right-1.5 top-1.5 h-3.5 w-3.5 rounded-full bg-emerald p-0.5 text-white" />
                    </div>
                  }
                </div>
                <div className="mt-3 max-w-xs">
                  <ImageUploader label="Or upload your own" value={bannerImage ? [bannerImage] : []} onChange={(v) => setBannerImage(v[0] || '')} multiple={false} />
                </div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-soft">
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextAreaField label="Admin Notes (internal)" value={adminNotes} onChange={setAdminNotes} rows={3} />
                  <TranslatedTextarea label="Customer-Facing Notes" value={customerFacingNotes} onChange={setCustomerFacingNotes} rows={3} />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                {hasUnsavedChanges && <span className="text-xs text-forest/40">Unsaved changes</span>}
                <button type="button" disabled={savingDraft} onClick={saveDraft} className="flex items-center gap-2 rounded-full border border-forest/15 px-6 py-3 text-sm font-semibold text-forest hover:bg-cream disabled:opacity-70">
                  {savingDraft ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <SaveIcon className="h-4 w-4" />}
                  Save
                </button>
                <button type="button" disabled={previewing} onClick={previewQuotation} className="flex items-center gap-2 rounded-full border border-forest/15 px-6 py-3 text-sm font-semibold text-forest hover:bg-cream disabled:opacity-70">
                  {previewing ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <EyeIcon className="h-4 w-4" />}
                  View Quotation
                </button>
                <button type="submit" disabled={sending} className="flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream hover:bg-emerald disabled:opacity-70">
                  {sending ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />}
                  Send Itinerary via WhatsApp
                </button>
              </div>
            </form>
          }
        </div>
      </div>

      {request.linkedBooking &&
      <div className="mt-6">
          <HotelVouchersPanel bookingId={request.linkedBooking._id} bookingStatus={request.linkedBooking.status} />
        </div>
      }

      {pickerDayIndex !== null &&
      <HotelPickerModal
        open={pickerKind === 'hotel'}
        onClose={closePicker}
        destinationOptions={destOptions}
        defaultDestination={days[pickerDayIndex]?.destinations[0]}
        travelDate={days[pickerDayIndex]?.date}
        onConfirm={applyHotelSelection} />

      }
      {pickerDayIndex !== null &&
      <ActivityPickerModal
        open={pickerKind === 'activity'}
        onClose={closePicker}
        destinationOptions={destOptions}
        defaultDestination={days[pickerDayIndex]?.destinations[0]}
        secondaryDestination={days[pickerDayIndex - 1]?.destinations[0]}
        travelers={request.travelers}
        selectedIds={days[pickerDayIndex]?.activities || []}
        onAdd={addActivitySelection}
        onRemove={(activityId) => { if (pickerDayIndex !== null) removeActivitySelection(pickerDayIndex, activityId); }} />

      }
      {pickerDayIndex !== null &&
      <TransferPickerModal
        open={pickerKind === 'transfer'}
        onClose={closePicker}
        destinationOptions={destOptions}
        defaultDestination={days[pickerDayIndex]?.destinations[0]}
        onAdd={addTransferSelection} />

      }
    </div>);

}
