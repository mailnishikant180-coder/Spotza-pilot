import type {
  DemoBookingItem,
  DemoParkingSpace,
  DemoVehicle,
  ParkingFacility,
  PopularDemoLocation,
  VehicleCategory,
} from '../types/driver.types';

export const VEHICLE_CATEGORY_LABELS: Record<VehicleCategory, string> = {
  'two-wheeler': 'Two-wheeler',
  car: 'Car',
  suv: 'SUV',
  commercial: 'Commercial vehicle',
};

export const FACILITY_LABELS: Record<ParkingFacility, string> = {
  'ev-charging': 'EV Charging',
  'cctv-security': 'CCTV Monitored',
  '24-hour-access': '24-Hour Access',
  'gated-entry': 'Gated Entry',
  'well-lit': 'Well-Lit Bays',
  'accessible-bay': 'Accessible Bay',
};

export const DEMO_PARKING_SPACES: readonly DemoParkingSpace[] = [
  {
    id: 'demo-spot-1',
    name: 'Emerald Plaza Smart Garage',
    area: 'Midtown Core',
    address: '240 Market Way, Midtown (Demo Address)',
    hourlyRate: 4.5,
    dailyCap: 28,
    distanceKm: 0.4,
    parkingType: 'Underground Smart Garage',
    coverage: 'covered',
    compatibleVehicles: ['two-wheeler', 'car', 'suv'],
    facilities: [
      'ev-charging',
      'cctv-security',
      '24-hour-access',
      'well-lit',
      'accessible-bay',
    ],
    securityInfo:
      'Demo security specification: 24/7 CCTV coverage, barrier access control, and on-site attendant desk.',
    operatingHours: 'Open 24 hours (Demo Schedule)',
    ownerPlaceholderName: 'MetroBay Operators (Demo Partner)',
    ownerPlaceholderRole: 'Commercial Demo Host',
    imageUrl: '/src/assets/images/parking_covered_ev_1797360386981.jpg',
    description:
      'Demo listing showcasing an underground covered parking bay with Level 2 EV charging and clear architectural lighting.',
  },
  {
    id: 'demo-spot-2',
    name: 'Skyline Terrace Parking Deck',
    area: 'Harbor District',
    address: '88 Pier Boulevard, Harbor District (Demo Address)',
    hourlyRate: 3.25,
    dailyCap: 20,
    distanceKm: 0.9,
    parkingType: 'Rooftop Open Deck',
    coverage: 'uncovered',
    compatibleVehicles: ['two-wheeler', 'car', 'suv'],
    facilities: ['cctv-security', '24-hour-access', 'well-lit'],
    securityInfo:
      'Demo security specification: Automated license plate barrier and perimeter night lighting.',
    operatingHours: 'Open 24 hours (Demo Schedule)',
    ownerPlaceholderName: 'Harborview Properties (Demo Partner)',
    ownerPlaceholderRole: 'Commercial Demo Host',
    imageUrl: '/src/assets/images/parking_rooftop_lot_1797360387032.jpg',
    description:
      'Demo listing representing an open-air rooftop deck near business and waterfront walkways.',
  },
  {
    id: 'demo-spot-3',
    name: 'Cedar Courtyard Private Bay',
    area: 'Oakridge Residential',
    address: '14 Cedar Lane, Oakridge (Demo Address)',
    hourlyRate: 2.5,
    dailyCap: 15,
    distanceKm: 1.3,
    parkingType: 'Private Paved Driveway',
    coverage: 'uncovered',
    compatibleVehicles: ['two-wheeler', 'car', 'suv'],
    facilities: ['gated-entry', 'well-lit'],
    securityInfo:
      'Demo security specification: Residential perimeter gate and motion-activated driveway lighting.',
    operatingHours: '06:00 – 23:00 daily (Demo Schedule)',
    ownerPlaceholderName: 'Jordan K. (Demo Individual Host)',
    ownerPlaceholderRole: 'Individual Owner Placeholder',
    imageUrl: '/src/assets/images/parking_private_driveway_1797360387654.jpg',
    description:
      'Demo listing illustrating an individual residential driveway space suitable for quiet daytime or evening parking.',
  },
  {
    id: 'demo-spot-4',
    name: 'Union Transit Mobility Hub',
    area: 'Central Station',
    address: '500 Station Concourse, Central (Demo Address)',
    hourlyRate: 6.0,
    dailyCap: 36,
    distanceKm: 0.6,
    parkingType: 'Multi-Level Commercial Structure',
    coverage: 'covered',
    compatibleVehicles: ['two-wheeler', 'car', 'suv', 'commercial'],
    facilities: [
      'ev-charging',
      'cctv-security',
      '24-hour-access',
      'gated-entry',
      'well-lit',
      'accessible-bay',
    ],
    securityInfo:
      'Demo security specification: Continuous CCTV monitoring, elevator lobby security, and wide commercial clearance lanes.',
    operatingHours: 'Open 24 hours (Demo Schedule)',
    ownerPlaceholderName: 'Union Mobility Group (Demo Partner)',
    ownerPlaceholderRole: 'Commercial Demo Host',
    imageUrl: '/src/assets/images/parking_commercial_hub_1797360387193.jpg',
    description:
      'Demo listing designed to showcase high-clearance covered bays supporting cars, SUVs, and commercial vans.',
  },
  {
    id: 'demo-spot-5',
    name: 'Northgate Fleet & Van Yard',
    area: 'Industrial Park',
    address: '72 Northgate Way, North District (Demo Address)',
    hourlyRate: 5.0,
    dailyCap: 30,
    distanceKm: 2.1,
    parkingType: 'High-Clearance Covered Structure',
    coverage: 'covered',
    compatibleVehicles: ['suv', 'commercial'],
    facilities: ['cctv-security', '24-hour-access', 'gated-entry', 'well-lit'],
    securityInfo:
      'Demo security specification: Controlled keycode entry gate and reinforced overhead surveillance.',
    operatingHours: 'Open 24 hours (Demo Schedule)',
    ownerPlaceholderName: 'Northgate Logistics Park (Demo Partner)',
    ownerPlaceholderRole: 'Commercial Demo Host',
    imageUrl: '/src/assets/images/parking_commercial_hub_1797360387193.jpg',
    description:
      'Demo listing tailored for larger SUVs and commercial vehicles needing extra bay width and clearance.',
  },
  {
    id: 'demo-spot-6',
    name: 'Greenway EV Micro-Hub',
    area: 'Tech Quarter',
    address: '19 Innovation Row, Tech Quarter (Demo Address)',
    hourlyRate: 3.75,
    dailyCap: 24,
    distanceKm: 1.6,
    parkingType: 'Covered Compact & EV Bay',
    coverage: 'covered',
    compatibleVehicles: ['two-wheeler', 'car'],
    facilities: ['ev-charging', 'cctv-security', 'well-lit', 'accessible-bay'],
    securityInfo:
      'Demo security specification: Smart entry camera and dedicated two-wheeler anchor racks.',
    operatingHours: '05:30 – 23:30 daily (Demo Schedule)',
    ownerPlaceholderName: 'Greenway Hubs (Demo Partner)',
    ownerPlaceholderRole: 'Commercial Demo Host',
    imageUrl: '/src/assets/images/parking_covered_ev_1797360386981.jpg',
    description:
      'Demo listing highlighting compact urban bays for city cars and electric two-wheelers.',
  },
];

export const POPULAR_DEMO_LOCATIONS: readonly PopularDemoLocation[] = [
  {
    id: 'loc-midtown',
    name: 'Midtown Core',
    district: 'Business & Dining',
    demoCountLabel: 'Demo Area',
  },
  {
    id: 'loc-station',
    name: 'Central Station',
    district: 'Transit Hub',
    demoCountLabel: 'Demo Area',
  },
  {
    id: 'loc-harbor',
    name: 'Harbor District',
    district: 'Waterfront',
    demoCountLabel: 'Demo Area',
  },
  {
    id: 'loc-tech',
    name: 'Tech Quarter',
    district: 'Campus & Offices',
    demoCountLabel: 'Demo Area',
  },
];

export const INITIAL_DEMO_VEHICLES: readonly DemoVehicle[] = [
  {
    id: 'veh-demo-1',
    label: 'Daily Electric Sedan',
    category: 'car',
    platePlaceholder: 'SPZ-2048 (Demo)',
    color: 'Forest Silver',
    isDefault: true,
  },
  {
    id: 'veh-demo-2',
    label: 'City Commuter Scooter',
    category: 'two-wheeler',
    platePlaceholder: 'SPZ-881M (Demo)',
    color: 'Emerald Slate',
    isDefault: false,
  },
  {
    id: 'veh-demo-3',
    label: 'Weekend Crossover SUV',
    category: 'suv',
    platePlaceholder: 'SPZ-4410 (Demo)',
    color: 'Deep Charcoal',
    isDefault: false,
  },
];

export const INITIAL_DEMO_BOOKINGS: readonly DemoBookingItem[] = [
  {
    id: 'demo-bk-1',
    parkingId: 'demo-spot-1',
    parkingName: 'Emerald Plaza Smart Garage',
    area: 'Midtown Core',
    dateLabel: 'Tomorrow (Demo Date)',
    timeRangeLabel: '09:00 – 12:00',
    durationHours: 3,
    vehicleLabel: 'Daily Electric Sedan',
    estimatedTotal: 13.5,
    status: 'upcoming',
    statusLabel: 'Demo Upcoming',
  },
  {
    id: 'demo-bk-2',
    parkingId: 'demo-spot-4',
    parkingName: 'Union Transit Mobility Hub',
    area: 'Central Station',
    dateLabel: 'Next Friday (Demo Date)',
    timeRangeLabel: '14:00 – 18:00',
    durationHours: 4,
    vehicleLabel: 'Weekend Crossover SUV',
    estimatedTotal: 24.0,
    status: 'upcoming',
    statusLabel: 'Demo Scheduled',
  },
  {
    id: 'demo-bk-3',
    parkingId: 'demo-spot-2',
    parkingName: 'Skyline Terrace Parking Deck',
    area: 'Harbor District',
    dateLabel: 'Last Tuesday (Demo Date)',
    timeRangeLabel: '10:30 – 12:30',
    durationHours: 2,
    vehicleLabel: 'Daily Electric Sedan',
    estimatedTotal: 6.5,
    status: 'past',
    statusLabel: 'Demo Completed',
  },
];

export const INITIAL_SAVED_PARKING_IDS: readonly string[] = [
  'demo-spot-1',
  'demo-spot-3',
];

export const INITIAL_RECENTLY_VIEWED_IDS: readonly string[] = [
  'demo-spot-1',
  'demo-spot-2',
  'demo-spot-4',
];
