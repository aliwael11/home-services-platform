/**
 * Initial catalog (PRD §5.1, §5.2). SAMPLE data for a portfolio project: the prices are
 * made up. Prices are in halalas and include 15% VAT (BR-08). `null` = priced after inspection.
 */
import type { ServiceCategory } from '../../src/generated/prisma/client';

export interface CitySeed {
  nameAr: string;
  nameEn: string;
  /** City center, about 100 m exact: where the map opens (US-07). From OpenStreetMap. */
  latitude: number;
  longitude: number;
}

/** All Asir cities from PRD §5.2, in display order. */
export const CITIES: CitySeed[] = [
  { nameAr: 'أبها', nameEn: 'Abha', latitude: 18.216, longitude: 42.504 },
  {
    nameAr: 'خميس مشيط',
    nameEn: 'Khamis Mushait',
    latitude: 18.3,
    longitude: 42.733,
  },
  { nameAr: 'بيشة', nameEn: 'Bisha', latitude: 20.0, longitude: 42.6 },
  { nameAr: 'النماص', nameEn: 'Al-Namas', latitude: 19.117, longitude: 42.133 },
  {
    nameAr: 'محايل عسير',
    nameEn: 'Muhayil',
    latitude: 18.546,
    longitude: 42.049,
  },
  {
    nameAr: 'أحد رفيدة',
    nameEn: 'Ahad Rufaidah',
    latitude: 18.181,
    longitude: 42.841,
  },
  {
    nameAr: 'سراة عبيدة',
    nameEn: 'Sarat Abidah',
    latitude: 18.087,
    longitude: 43.133,
  },
  {
    nameAr: 'ظهران الجنوب',
    nameEn: 'Dhahran Al-Janub',
    latitude: 17.662,
    longitude: 43.519,
  },
  {
    nameAr: 'رجال ألمع',
    nameEn: 'Rijal Alma',
    latitude: 18.212,
    longitude: 42.273,
  },
  { nameAr: 'تثليث', nameEn: 'Tathlith', latitude: 19.533, longitude: 43.5 },
  {
    nameAr: 'المجاردة',
    nameEn: 'Al-Majardah',
    latitude: 19.13,
    longitude: 41.924,
  },
  { nameAr: 'بلقرن', nameEn: 'Balqarn', latitude: 19.563, longitude: 41.957 },
  { nameAr: 'تنومة', nameEn: 'Tanomah', latitude: 18.954, longitude: 42.17 },
  { nameAr: 'طريب', nameEn: 'Tarib', latitude: 18.565, longitude: 43.204 },
  { nameAr: 'البرك', nameEn: 'Al-Birk', latitude: 18.217, longitude: 41.536 },
  { nameAr: 'بارق', nameEn: 'Bariq', latitude: 18.938, longitude: 41.946 },
];

export interface OptionSeed {
  labelAr: string;
  labelEn: string;
  /** Halalas incl. VAT; null = priced after inspection. */
  price: number | null;
}

export interface ServiceSeed {
  slug: string;
  category: ServiceCategory;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  icon: string;
  options: OptionSeed[];
}

const sar = (riyals: number): number => riyals * 100;

export const SERVICES: ServiceSeed[] = [
  // ---------------------------------------------------------------- Cleaning
  {
    slug: 'home-villa-cleaning',
    category: 'CLEANING',
    nameAr: 'تنظيف المنازل والفلل',
    nameEn: 'Homes & villas cleaning',
    descriptionAr:
      'تنظيف شامل للغرف والمطابخ ودورات المياه والأرضيات بأدوات ومواد آمنة.',
    descriptionEn:
      'Full cleaning of rooms, kitchens, bathrooms and floors with safe tools and products.',
    icon: 'house',
    options: [
      { labelAr: 'دور واحد', labelEn: 'One floor', price: sar(450) },
      { labelAr: 'دوران', labelEn: 'Two floors', price: sar(750) },
      { labelAr: 'فيلا كاملة', labelEn: 'Whole villa', price: sar(1100) },
    ],
  },
  {
    slug: 'apartment-cleaning',
    category: 'CLEANING',
    nameAr: 'تنظيف الشقق',
    nameEn: 'Apartment cleaning',
    descriptionAr: 'تنظيف كامل للشقة حسب عدد الغرف.',
    descriptionEn: 'Complete apartment cleaning, priced by number of rooms.',
    icon: 'apartment',
    options: [
      {
        labelAr: 'غرفة وصالة',
        labelEn: '1 bedroom + living room',
        price: sar(250),
      },
      {
        labelAr: 'غرفتان وصالة',
        labelEn: '2 bedrooms + living room',
        price: sar(350),
      },
      {
        labelAr: '3 غرف وصالة',
        labelEn: '3 bedrooms + living room',
        price: sar(450),
      },
    ],
  },
  {
    slug: 'majlis-sofa-cleaning',
    category: 'CLEANING',
    nameAr: 'تنظيف المجالس والكنب',
    nameEn: 'Majlis & sofa cleaning',
    descriptionAr: 'غسيل بالبخار وإزالة البقع والروائح من المجالس والكنب.',
    descriptionEn:
      'Steam washing and stain and odour removal for majlis seating and sofas.',
    icon: 'weekend',
    options: [
      {
        labelAr: 'كنب حتى 5 مقاعد',
        labelEn: 'Sofa up to 5 seats',
        price: sar(150),
      },
      {
        labelAr: 'مجلس عربي (حتى 6 أمتار)',
        labelEn: 'Arabic majlis (up to 6 m)',
        price: sar(200),
      },
      { labelAr: 'مجلس كبير', labelEn: 'Large majlis', price: null },
    ],
  },
  {
    slug: 'carpet-cleaning',
    category: 'CLEANING',
    nameAr: 'تنظيف السجاد',
    nameEn: 'Carpet cleaning',
    descriptionAr: 'غسيل وتعقيم السجاد والموكيت في الموقع.',
    descriptionEn: 'On-site washing and sanitising of rugs and fitted carpets.',
    icon: 'texture',
    options: [
      {
        labelAr: 'سجادة صغيرة (حتى 6 م²)',
        labelEn: 'Small rug (up to 6 m²)',
        price: sar(60),
      },
      {
        labelAr: 'سجادة كبيرة (حتى 12 م²)',
        labelEn: 'Large rug (up to 12 m²)',
        price: sar(100),
      },
      {
        labelAr: 'موكيت غرفة كاملة',
        labelEn: 'Fitted carpet, whole room',
        price: sar(180),
      },
    ],
  },
  {
    slug: 'water-tank-cleaning',
    category: 'CLEANING',
    nameAr: 'تنظيف وتعقيم الخزانات',
    nameEn: 'Water tank cleaning & sterilization',
    descriptionAr: 'تفريغ الخزان وتنظيفه وتعقيمه بمواد معتمدة.',
    descriptionEn:
      'Draining, cleaning and sterilizing the tank with approved products.',
    icon: 'water_drop',
    options: [
      { labelAr: 'خزان علوي', labelEn: 'Rooftop tank', price: sar(200) },
      { labelAr: 'خزان أرضي', labelEn: 'Underground tank', price: sar(350) },
    ],
  },
  {
    slug: 'post-renovation-cleaning',
    category: 'CLEANING',
    nameAr: 'تنظيف ما بعد الترميم',
    nameEn: 'Post-renovation cleaning',
    descriptionAr:
      'إزالة الغبار وبقايا الدهان والأسمنت بعد أعمال البناء والترميم.',
    descriptionEn:
      'Removing dust, paint and cement residue after building or renovation work.',
    icon: 'construction',
    options: [
      { labelAr: 'شقة', labelEn: 'Apartment', price: sar(600) },
      { labelAr: 'فيلا', labelEn: 'Villa', price: null },
    ],
  },
  // ---------------------------------------------------------------- Pest control
  {
    slug: 'cockroach-control',
    category: 'PEST_CONTROL',
    nameAr: 'مكافحة الصراصير',
    nameEn: 'Cockroach control',
    descriptionAr: 'رش وجل آمن للمطابخ ودورات المياه مع زيارة متابعة.',
    descriptionEn:
      'Safe spray and gel treatment for kitchens and bathrooms, with a follow-up visit.',
    icon: 'pest_control',
    options: [
      { labelAr: 'شقة', labelEn: 'Apartment', price: sar(200) },
      { labelAr: 'فيلا', labelEn: 'Villa', price: sar(350) },
    ],
  },
  {
    slug: 'ant-termite-control',
    category: 'PEST_CONTROL',
    nameAr: 'مكافحة النمل والنمل الأبيض',
    nameEn: 'Ant & termite control',
    descriptionAr: 'علاج مستعمرات النمل والنمل الأبيض وحماية الأخشاب.',
    descriptionEn: 'Treating ant and termite colonies and protecting woodwork.',
    icon: 'bug_report',
    options: [
      {
        labelAr: 'نمل عادي - شقة',
        labelEn: 'Ants - apartment',
        price: sar(180),
      },
      { labelAr: 'نمل أبيض', labelEn: 'Termites', price: null },
    ],
  },
  {
    slug: 'bed-bug-control',
    category: 'PEST_CONTROL',
    nameAr: 'مكافحة بق الفراش',
    nameEn: 'Bed bug control',
    descriptionAr: 'معالجة الأسرة والمفروشات على زيارتين.',
    descriptionEn: 'Treatment of beds and furniture over two visits.',
    icon: 'bed',
    options: [
      { labelAr: 'حتى 3 غرف', labelEn: 'Up to 3 rooms', price: sar(400) },
      {
        labelAr: 'أكثر من 3 غرف',
        labelEn: 'More than 3 rooms',
        price: sar(600),
      },
    ],
  },
  {
    slug: 'rodent-control',
    category: 'PEST_CONTROL',
    nameAr: 'مكافحة القوارض',
    nameEn: 'Rodent control',
    descriptionAr: 'مصائد وطعوم آمنة وسد منافذ الدخول.',
    descriptionEn: 'Safe traps and baits, and sealing entry points.',
    icon: 'pest_control_rodent',
    options: [
      { labelAr: 'منزل', labelEn: 'House', price: sar(300) },
      { labelAr: 'مستودع أو محل', labelEn: 'Warehouse or shop', price: null },
    ],
  },
  {
    slug: 'mosquito-fly-control',
    category: 'PEST_CONTROL',
    nameAr: 'مكافحة البعوض والذباب',
    nameEn: 'Mosquito & fly control',
    descriptionAr: 'رش داخلي وخارجي للحدائق والأحواش.',
    descriptionEn: 'Indoor and outdoor spraying, including gardens and yards.',
    icon: 'flutter_dash',
    options: [
      { labelAr: 'شقة', labelEn: 'Apartment', price: sar(180) },
      {
        labelAr: 'فيلا مع حديقة',
        labelEn: 'Villa with garden',
        price: sar(320),
      },
    ],
  },
  {
    slug: 'preventive-spraying',
    category: 'PEST_CONTROL',
    nameAr: 'رش وقائي عام',
    nameEn: 'General preventive spraying',
    descriptionAr: 'رش دوري ضد جميع أنواع الحشرات.',
    descriptionEn: 'Periodic spraying against all insect types.',
    icon: 'shield',
    options: [
      { labelAr: 'شقة', labelEn: 'Apartment', price: sar(150) },
      { labelAr: 'فيلا', labelEn: 'Villa', price: sar(280) },
    ],
  },
  // ---------------------------------------------------------------- Pigeon control
  {
    slug: 'pigeon-control',
    category: 'PIGEON_CONTROL',
    nameAr: 'تركيب طارد الحمام',
    nameEn: 'Pigeon-repellent installation',
    descriptionAr:
      'تركيب شبك أو أشواك أو أسلاك لمنع الحمام. السعر بعد المعاينة في الموقع.',
    descriptionEn:
      'Installing nets, spikes or wires to keep pigeons away. Priced after an on-site inspection.',
    icon: 'roofing',
    options: [
      { labelAr: 'شبك', labelEn: 'Nets', price: null },
      { labelAr: 'أشواك', labelEn: 'Spikes', price: null },
      { labelAr: 'أسلاك', labelEn: 'Wires', price: null },
    ],
  },
];

export interface TeamSeed {
  name: string;
  category: ServiceCategory;
  /** English city name from CITIES. */
  city: string;
  /** Made-up work number, E.164 (US-29). */
  phone: string;
}

/** SAMPLE teams (US-19) so orders can be assigned in local runs: each category in the two big cities. */
export const TEAMS: TeamSeed[] = [
  {
    name: 'فريق التنظيف 1',
    category: 'CLEANING',
    city: 'Abha',
    phone: '+966500000101',
  },
  {
    name: 'فريق التنظيف 2',
    category: 'CLEANING',
    city: 'Khamis Mushait',
    phone: '+966500000102',
  },
  {
    name: 'فريق مكافحة 1',
    category: 'PEST_CONTROL',
    city: 'Abha',
    phone: '+966500000103',
  },
  {
    name: 'فريق مكافحة 2',
    category: 'PEST_CONTROL',
    city: 'Khamis Mushait',
    phone: '+966500000104',
  },
  {
    name: 'فريق طارد الحمام 1',
    category: 'PIGEON_CONTROL',
    city: 'Abha',
    phone: '+966500000105',
  },
];
