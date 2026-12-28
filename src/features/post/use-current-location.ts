import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';

/** The API keeps addresses to 200 characters. */
const ADDRESS_MAX = 200;

export type CurrentLocation =
  | { status: 'checking' }
  | { status: 'off' }
  | { status: 'finding' }
  | { status: 'found'; address: string }
  | { status: 'failed' };

type Place = Partial<
  Pick<Location.LocationGeocodedAddress, 'name' | 'streetNumber' | 'street' | 'district' | 'city' | 'subregion' | 'region'>
>;

/** "12 Admiralty Way, Lekki Phase 1, Lagos" from the phone's own geocoder (free, no API key). */
export function formatPlace(place: Place): string | null {
  const street = place.street
    ? [place.streetNumber, place.street].filter(Boolean).join(' ')
    : (place.name ?? null);
  const parts = [street, place.district, place.city ?? place.subregion, place.region]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));
  const unique = parts.filter((part, index) => parts.indexOf(part) === index);
  return unique.length ? unique.join(', ').slice(0, ADDRESS_MAX) : null;
}

/**
 * The buyer's current address for the address sheet. Starts when `active`
 * turns true: looks it up if location is already allowed, otherwise waits
 * for the buyer to tap "Use my current location" (`allow`). A place once
 * found is kept while the flow is open.
 */
export function useCurrentLocation(active: boolean) {
  const [location, setLocation] = useState<CurrentLocation>({ status: 'checking' });

  async function locate() {
    setLocation({ status: 'finding' });
    try {
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const [place] = await Location.reverseGeocodeAsync(position.coords);
      const address = place ? formatPlace(place) : null;
      setLocation(address ? { status: 'found', address } : { status: 'failed' });
    } catch {
      // Location services off, no fix, or the geocoder failed.
      setLocation({ status: 'failed' });
    }
  }

  const known = location.status === 'found' || location.status === 'finding';
  useEffect(() => {
    if (!active || known) return;
    let cancelled = false;
    Location.getForegroundPermissionsAsync()
      .then((permission) => {
        if (cancelled) return;
        if (permission.granted) locate();
        else setLocation({ status: 'off' });
      })
      .catch(() => !cancelled && setLocation({ status: 'off' }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the sheet opens
  }, [active]);

  /** Ask for location; if the buyer said no for good, open Settings instead. */
  async function allow() {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.granted) return locate();
    if (!permission.canAskAgain) await Linking.openSettings();
    setLocation({ status: 'off' });
  }

  return { location, allow, retry: locate };
}
