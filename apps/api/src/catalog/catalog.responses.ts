import type {
  City,
  Service,
  ServiceCategory,
  ServiceOption,
} from '../generated/prisma/client';

export interface LocalizedText {
  ar: string;
  en: string;
}

/** Halalas incl. VAT (BR-08). `null` = priced after inspection. */
export type NullableMoney = { amount: number; currency: 'SAR' } | null;

export interface CityResponse {
  id: string;
  name: LocalizedText;
}

/** `GET /cities`. `center` is where the map opens (US-07). */
export interface ListedCityResponse extends CityResponse {
  center: { latitude: number; longitude: number } | null;
}

export interface ServiceOptionResponse {
  id: string;
  label: LocalizedText;
  price: NullableMoney;
  sortOrder: number;
}

export interface ServiceResponse {
  id: string;
  category: ServiceCategory;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  icon: string | null;
  startingPrice: NullableMoney;
  options: ServiceOptionResponse[];
}

export type ServiceWithOptions = Service & { options: ServiceOption[] };

export function money(halalas: number | null): NullableMoney {
  return halalas === null ? null : { amount: halalas, currency: 'SAR' };
}

/**
 * "From X SAR" on the service card: the lowest fixed price among the options.
 * `null` when every option is priced after inspection (or there are no options).
 */
export function startingPrice(options: ServiceOption[]): NullableMoney {
  const fixed = options
    .map((o) => o.priceHalalas)
    .filter((p): p is number => p !== null);
  return fixed.length ? money(Math.min(...fixed)) : null;
}

export function toCityResponse(city: City): CityResponse {
  return { id: city.id, name: { ar: city.nameAr, en: city.nameEn } };
}

export function toListedCityResponse(city: City): ListedCityResponse {
  const { latitude, longitude } = city;
  return {
    ...toCityResponse(city),
    center:
      latitude && longitude
        ? { latitude: latitude.toNumber(), longitude: longitude.toNumber() }
        : null,
  };
}

/** Expects only the options that should be shown (not deleted), already in display order. */
export function toServiceResponse(s: ServiceWithOptions): ServiceResponse {
  return {
    id: s.id,
    category: s.category,
    slug: s.slug,
    name: { ar: s.nameAr, en: s.nameEn },
    description: { ar: s.descriptionAr, en: s.descriptionEn },
    icon: s.icon,
    startingPrice: startingPrice(s.options),
    options: s.options.map(toOptionResponse),
  };
}

export function toOptionResponse(o: ServiceOption): ServiceOptionResponse {
  return {
    id: o.id,
    label: { ar: o.labelAr, en: o.labelEn },
    price: money(o.priceHalalas),
    sortOrder: o.sortOrder,
  };
}
