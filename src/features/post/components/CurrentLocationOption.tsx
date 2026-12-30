import type { CurrentLocation } from '@/features/address/use-current-location';
import { AddressOption } from './AddressOption';

export type CurrentLocationOptionProps = {
  location: CurrentLocation;
  look: 'card' | 'plain';
  selected: boolean;
  onChoose: (address: string) => void;
  onAllow: () => void;
  onRetry: () => void;
};

/** The first row of the address sheets: the buyer's location in whatever state it's in. */
export function CurrentLocationOption({ location, look, selected, onChoose, onAllow, onRetry }: CurrentLocationOptionProps) {
  const label = look === 'card' ? 'CURRENT LOCATION' : 'Current location';
  switch (location.status) {
    case 'found':
      return (
        <AddressOption
          kind="current"
          look={look}
          title={location.address}
          label={label}
          labelTone="primary"
          selected={selected}
          onPress={() => onChoose(location.address)}
          testID="address-current"
        />
      );
    case 'off':
      return (
        <AddressOption
          kind="current"
          look={look}
          title="Use my current location"
          label="Location is off. Tap to allow it, or pick an address below."
          onPress={onAllow}
          testID="address-current"
        />
      );
    case 'failed':
      return (
        <AddressOption
          kind="current"
          look={look}
          title="We couldn’t find your location"
          label="Tap to try again, or pick an address below."
          onPress={onRetry}
          testID="address-current"
        />
      );
    default:
      return (
        <AddressOption
          kind="current"
          look={look}
          title="Finding your location…"
          label={label}
          labelTone="primary"
          busy
          onPress={() => undefined}
          testID="address-current"
        />
      );
  }
}
