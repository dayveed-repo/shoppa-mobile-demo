import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { InlineLoader } from '@/components/ui/InlineLoader';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { getErrorMessage, getFieldErrors } from '@/lib/errors';
import { cn } from '@/lib/cn';

import type { SavedAddress } from '../address-api';
import { ADDRESS_MAX, addressError } from '../rules';
import { useAddAddress } from '../use-addresses';
import { useCurrentLocation } from '../use-current-location';

export const LOCATION_HINTS = {
  idle: 'Fills the address from where you are now',
  finding: 'Finding your location…',
  found: 'Location added. Edit it if you need to.',
  off: 'Location is off. Allow it in Settings, or type the address.',
  failed: 'We couldn’t find your location. Type the address instead.',
} as const;

export type AddAddressSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Called once the API has saved it. */
  onSaved: (address: SavedAddress) => void;
};

/**
 * "Add new address" (approved mockup), used from My Addresses and the post
 * flow: "Use my current location" fills the field (still editable), then
 * Save address. A repeat shows under the field and the sheet stays.
 */
export function AddAddressSheet({ visible, onClose, onSaved }: AddAddressSheetProps) {
  const [value, setValue] = useState('');
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  // Location is only looked up when the row is tapped, never on its own.
  const { location, allow } = useCurrentLocation(false);
  const save = useAddAddress();

  // Each opening starts empty.
  useEffect(() => {
    if (visible) {
      setValue('');
      setTouched(false);
      setServerError(null);
      setSaveError(null);
      setAsked(false);
    }
  }, [visible]);

  // A place found after the tap fills the field; it stays editable.
  const found = location.status === 'found' ? location.address : null;
  useEffect(() => {
    if (asked && found) {
      setValue(found);
      setServerError(null);
    }
  }, [asked, found]);

  const finding = asked && location.status === 'finding';
  let hint: string = LOCATION_HINTS.idle;
  if (asked) {
    if (location.status === 'finding') hint = LOCATION_HINTS.finding;
    else if (location.status === 'found') hint = LOCATION_HINTS.found;
    else if (location.status === 'off') hint = LOCATION_HINTS.off;
    else if (location.status === 'failed') hint = LOCATION_HINTS.failed;
  }
  const hintIsError = asked && (location.status === 'off' || location.status === 'failed');

  const ruleError = addressError(value);
  const fieldError = serverError ?? (touched ? ruleError : null);

  function fillFromLocation() {
    setAsked(true);
    void allow();
  }

  async function onSave() {
    setTouched(true);
    setSaveError(null);
    if (ruleError) return;
    try {
      onSaved(await save.mutateAsync(value));
    } catch (caught) {
      const field = getFieldErrors(caught).address;
      if (field) setServerError(field);
      else setSaveError(getErrorMessage(caught));
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.8} avoidKeyboard testID="add-address-sheet">
      <View className="flex-1 gap-6">
        <Text variant="display-sm" accessibilityRole="header" className="pr-11">
          Add new address
        </Text>

        <Pressable
          onPress={fillFromLocation}
          disabled={finding || save.isPending}
          accessibilityRole="button"
          accessibilityLabel={`Use my current location. ${hint}`}
          accessibilityState={{ busy: finding, disabled: finding || save.isPending }}
          className="flex-row items-center gap-3"
          testID="add-address-location"
        >
          <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-soft">
            {finding ? <InlineLoader color="primary" size={4} /> : <Icon name="navigation" size={20} color="primary" />}
          </View>
          <View className="flex-1 gap-0.5">
            <Text variant="body-sm" weight="semibold" className="text-primary">
              Use my current location
            </Text>
            <Text
              variant="caption"
              className={cn(hintIsError ? 'text-danger' : 'text-grey-300')}
              accessibilityLiveRegion="polite"
              testID="add-address-location-hint"
            >
              {hint}
            </Text>
          </View>
        </Pressable>

        <View className="gap-1.5">
          <TextField
            label="Address"
            placeholder="House number, street, area, city"
            value={value}
            onChangeText={(text) => {
              setValue(text);
              setServerError(null);
              setSaveError(null);
            }}
            onBlur={() => setTouched(true)}
            error={fieldError}
            multiline
            maxLength={ADDRESS_MAX}
            autoCapitalize="words"
            editable={!save.isPending}
            testID="add-address-field"
          />
          {value ? (
            <Text variant="caption" className="self-end text-grey-200" testID="add-address-count">
              {`${value.length}/${ADDRESS_MAX}`}
            </Text>
          ) : null}
        </View>

        <View className="flex-1" />
        <Button
          label="Save address"
          loadingLabel="Saving…"
          onPress={onSave}
          disabled={!value.trim() || finding}
          error={saveError}
          testID="add-address-save"
        />
      </View>
    </BottomSheet>
  );
}
