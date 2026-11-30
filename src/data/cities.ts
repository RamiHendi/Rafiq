import { CalculationMethodId } from '../types/prayer';

export interface CityPreset {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  recommendedMethod: CalculationMethodId;
}

export const GLOBAL_CITIES: CityPreset[] = [
  { city: 'Cairo', country: 'Egypt', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', recommendedMethod: 'Egyptian' },
  { city: 'Alexandria', country: 'Egypt', latitude: 31.2001, longitude: 29.9187, timezone: 'Africa/Cairo', recommendedMethod: 'Egyptian' },
  { city: 'Makkah', country: 'Saudi Arabia', latitude: 21.4225, longitude: 39.8262, timezone: 'Asia/Riyadh', recommendedMethod: 'UmmAlQura' },
  { city: 'Madinah', country: 'Saudi Arabia', latitude: 24.4672, longitude: 39.6112, timezone: 'Asia/Riyadh', recommendedMethod: 'UmmAlQura' },
  { city: 'Riyadh', country: 'Saudi Arabia', latitude: 24.7136, longitude: 46.6753, timezone: 'Asia/Riyadh', recommendedMethod: 'UmmAlQura' },
  { city: 'Jeddah', country: 'Saudi Arabia', latitude: 21.4858, longitude: 39.1925, timezone: 'Asia/Riyadh', recommendedMethod: 'UmmAlQura' },
  { city: 'Dammam', country: 'Saudi Arabia', latitude: 26.4207, longitude: 50.0888, timezone: 'Asia/Riyadh', recommendedMethod: 'UmmAlQura' },
  { city: 'Dubai', country: 'United Arab Emirates', latitude: 25.2048, longitude: 55.2708, timezone: 'Asia/Dubai', recommendedMethod: 'Dubai' },
  { city: 'Abu Dhabi', country: 'United Arab Emirates', latitude: 24.4539, longitude: 54.3773, timezone: 'Asia/Dubai', recommendedMethod: 'Dubai' },
  { city: 'Doha', country: 'Qatar', latitude: 25.2854, longitude: 51.531, timezone: 'Asia/Qatar', recommendedMethod: 'Qatar' },
  { city: 'Kuwait City', country: 'Kuwait', latitude: 29.3759, longitude: 47.9774, timezone: 'Asia/Kuwait', recommendedMethod: 'Kuwait' },
  { city: 'Muscat', country: 'Oman', latitude: 23.588, longitude: 58.3829, timezone: 'Asia/Muscat', recommendedMethod: 'UmmAlQura' },
  { city: 'Manama', country: 'Bahrain', latitude: 26.2285, longitude: 50.586, timezone: 'Asia/Bahrain', recommendedMethod: 'UmmAlQura' },
  { city: 'Amman', country: 'Jordan', latitude: 31.9454, longitude: 35.9284, timezone: 'Asia/Amman', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Jerusalem', country: 'Palestine', latitude: 31.7683, longitude: 35.2137, timezone: 'Asia/Jerusalem', recommendedMethod: 'Egyptian' },
  { city: 'Beirut', country: 'Lebanon', latitude: 33.8938, longitude: 35.5018, timezone: 'Asia/Beirut', recommendedMethod: 'Egyptian' },
  { city: 'Damascus', country: 'Syria', latitude: 33.5138, longitude: 36.2765, timezone: 'Asia/Damascus', recommendedMethod: 'Egyptian' },
  { city: 'Baghdad', country: 'Iraq', latitude: 33.3152, longitude: 44.3661, timezone: 'Asia/Baghdad', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Casablanca', country: 'Morocco', latitude: 33.5731, longitude: -7.5898, timezone: 'Africa/Casablanca', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Rabat', country: 'Morocco', latitude: 34.0209, longitude: -6.8416, timezone: 'Africa/Casablanca', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Algiers', country: 'Algeria', latitude: 36.7538, longitude: 3.0588, timezone: 'Africa/Algiers', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Tunis', country: 'Tunisia', latitude: 36.8065, longitude: 10.1815, timezone: 'Africa/Tunis', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Tripoli', country: 'Libya', latitude: 32.8872, longitude: 13.1913, timezone: 'Africa/Tripoli', recommendedMethod: 'Egyptian' },
  { city: 'Khartoum', country: 'Sudan', latitude: 15.5007, longitude: 32.5599, timezone: 'Africa/Khartoum', recommendedMethod: 'Egyptian' },
  { city: 'Istanbul', country: 'Turkey', latitude: 41.0082, longitude: 28.9784, timezone: 'Europe/Istanbul', recommendedMethod: 'Turkey' },
  { city: 'Ankara', country: 'Turkey', latitude: 39.9334, longitude: 32.8597, timezone: 'Europe/Istanbul', recommendedMethod: 'Turkey' },
  { city: 'Kuala Lumpur', country: 'Malaysia', latitude: 3.139, longitude: 101.6869, timezone: 'Asia/Kuala_Lumpur', recommendedMethod: 'Singapore' },
  { city: 'Singapore', country: 'Singapore', latitude: 1.3521, longitude: 103.8198, timezone: 'Asia/Singapore', recommendedMethod: 'Singapore' },
  { city: 'Jakarta', country: 'Indonesia', latitude: -6.2088, longitude: 106.8456, timezone: 'Asia/Jakarta', recommendedMethod: 'Singapore' },
  { city: 'Karachi', country: 'Pakistan', latitude: 24.8607, longitude: 67.0011, timezone: 'Asia/Karachi', recommendedMethod: 'Karachi' },
  { city: 'Lahore', country: 'Pakistan', latitude: 31.5204, longitude: 74.3587, timezone: 'Asia/Karachi', recommendedMethod: 'Karachi' },
  { city: 'Islamabad', country: 'Pakistan', latitude: 33.6844, longitude: 73.0479, timezone: 'Asia/Karachi', recommendedMethod: 'Karachi' },
  { city: 'Dhaka', country: 'Bangladesh', latitude: 23.8103, longitude: 90.4125, timezone: 'Asia/Dhaka', recommendedMethod: 'Karachi' },
  { city: 'Mumbai', country: 'India', latitude: 19.076, longitude: 72.8777, timezone: 'Asia/Kolkata', recommendedMethod: 'Karachi' },
  { city: 'New Delhi', country: 'India', latitude: 28.6139, longitude: 77.209, timezone: 'Asia/Kolkata', recommendedMethod: 'Karachi' },
  { city: 'London', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276, timezone: 'Europe/London', recommendedMethod: 'MoonsightingCommittee' },
  { city: 'Birmingham', country: 'United Kingdom', latitude: 52.4862, longitude: -1.8904, timezone: 'Europe/London', recommendedMethod: 'MoonsightingCommittee' },
  { city: 'Manchester', country: 'United Kingdom', latitude: 53.4808, longitude: -2.2426, timezone: 'Europe/London', recommendedMethod: 'MoonsightingCommittee' },
  { city: 'Paris', country: 'France', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.405, timezone: 'Europe/Berlin', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Munich', country: 'Germany', latitude: 48.1351, longitude: 11.582, timezone: 'Europe/Berlin', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Amsterdam', country: 'Netherlands', latitude: 52.3676, longitude: 4.9041, timezone: 'Europe/Amsterdam', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Brussels', country: 'Belgium', latitude: 50.8503, longitude: 4.3517, timezone: 'Europe/Brussels', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Madrid', country: 'Spain', latitude: 40.4168, longitude: -3.7038, timezone: 'Europe/Madrid', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Stockholm', country: 'Sweden', latitude: 59.3293, longitude: 18.0686, timezone: 'Europe/Stockholm', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York', recommendedMethod: 'NorthAmerica' },
  { city: 'Dearborn', country: 'United States', latitude: 42.3223, longitude: -83.1763, timezone: 'America/Detroit', recommendedMethod: 'NorthAmerica' },
  { city: 'Chicago', country: 'United States', latitude: 41.8781, longitude: -87.6298, timezone: 'America/Chicago', recommendedMethod: 'NorthAmerica' },
  { city: 'Houston', country: 'United States', latitude: 29.7604, longitude: -95.3698, timezone: 'America/Chicago', recommendedMethod: 'NorthAmerica' },
  { city: 'Los Angeles', country: 'United States', latitude: 34.0522, longitude: -118.2437, timezone: 'America/Los_Angeles', recommendedMethod: 'NorthAmerica' },
  { city: 'San Francisco', country: 'United States', latitude: 37.7749, longitude: -122.4194, timezone: 'America/Los_Angeles', recommendedMethod: 'NorthAmerica' },
  { city: 'Toronto', country: 'Canada', latitude: 43.6532, longitude: -79.3832, timezone: 'America/Toronto', recommendedMethod: 'NorthAmerica' },
  { city: 'Montreal', country: 'Canada', latitude: 45.5017, longitude: -73.5673, timezone: 'America/Toronto', recommendedMethod: 'NorthAmerica' },
  { city: 'Sydney', country: 'Australia', latitude: -33.8688, longitude: 151.2093, timezone: 'Australia/Sydney', recommendedMethod: 'MuslimWorldLeague' },
  { city: 'Melbourne', country: 'Australia', latitude: -37.8136, longitude: 144.9631, timezone: 'Australia/Melbourne', recommendedMethod: 'MuslimWorldLeague' },
];

export function findNearestCity(lat: number, lng: number): CityPreset | null {
  let closest: CityPreset | null = null;
  let minDistSq = Infinity;
  for (const preset of GLOBAL_CITIES) {
    const dLat = preset.latitude - lat;
    const dLng = preset.longitude - lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < minDistSq) {
      minDistSq = distSq;
      closest = preset;
    }
  }

  if (closest && minDistSq <= 1.5) {
    return closest;
  }
  return null;
}
