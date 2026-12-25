import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { CarFront, Lock, UserRound } from 'lucide-react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { endpoints } from '../api/endpoints';
import { applyApiError } from '../api/errorText';
import { queryKeys, useVehicles } from '../api/hooks';
import { useSubmitKey } from '../api/useSubmitKey';
import {
  Button,
  ChipGroup,
  FormInput,
  IconOption,
  Notice,
  Screen,
  ScreenHeader,
  Section,
  StatusPill,
  Text,
} from '../components';
import { decisions } from '../config/assumptions';
import { goBack } from '../features/shell/goBack';
import { CatalogSheet } from '../features/vehicle/CatalogSheet';
import { PermitHelp } from '../features/vehicle/PermitHelp';
import { vehicleHints } from '../features/vehicle/vinHints';
import {
  maskPlate,
  maskVin,
  onlyDigits,
  vehicleSchema,
} from '../features/vehicle/schemas';
import { es } from '../i18n/es';
import { useActiveVehicle } from '../store/activeVehicle';
import { privateVehicles } from '../store/privateVehicle';
import { theme } from '../theme';

const t = es.vehicle;

export default function AddVehicleRoute() {
  const client = useQueryClient();
  const count = useVehicles().data?.length ?? 0;
  const keyFor = useSubmitKey();
  const setVehicleId = useActiveVehicle((state) => state.setVehicleId);
  const [showCatalog, setShowCatalog] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, setError, setValue, formState } = useForm({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      ownership: 'OWN',
      ownerName: '',
      ownerRelation: null,
      plate: '',
      vin: '',
      brand: '',
      model: '',
      year: '',
      segment: null,
    },
  });
  const [ownership, powertrain, vin, plate, brand, year] = useWatch({
    control,
    name: ['ownership', 'powertrain', 'vin', 'plate', 'brand', 'year'],
  });
  const hints = vehicleHints(vin, plate);
  const { brand: brandTouched, year: yearTouched } = formState.dirtyFields;

  // Solo se rellena lo que el usuario no ha escrito
  useEffect(() => {
    if (!brandTouched) setValue('brand', hints.brand ?? '');
  }, [hints.brand, brandTouched, setValue]);
  useEffect(() => {
    if (!yearTouched) setValue('year', hints.year ?? '');
  }, [hints.year, yearTouched, setValue]);
  const isThirdParty = ownership === 'THIRD_PARTY';

  const submit = handleSubmit(async (form) => {
    setFailure(null);
    // Ni el bastidor entero ni los datos del dueño salen del movil
    const body = {
      plate: form.plate,
      vinFragment: form.vin.slice(0, decisions.vinFragmentLength),
      brand: form.brand,
      model: form.model,
      year: Number(form.year),
      powertrain: form.powertrain,
      ownership: form.ownership,
      purchaseDate: null,
    };
    try {
      const vehicle = await endpoints.vehicles.create(body, keyFor(body));
      await privateVehicles.write(vehicle.id, {
        vin: form.vin,
        segment: form.segment,
        ownerName: isThirdParty ? form.ownerName : null,
        ownerRelation: isThirdParty ? form.ownerRelation : null,
      });
      await client.invalidateQueries({ queryKey: queryKeys.vehicles });
      setVehicleId(vehicle.id);
      router.replace('/calibrate-km');
    } catch (error) {
      setFailure(
        applyApiError(error, setError, [
          'plate',
          'vin',
          'brand',
          'model',
          'year',
        ])
      );
    }
  });

  return (
    <Screen>
      <ScreenHeader
        title={count > 0 ? t.titleMore : t.title}
        subtitle={count > 0 ? t.subtitleMore : t.subtitle}
        onBack={goBack}
        right={
          count > 0 ? (
            <StatusPill label={t.ordinal(count + 1)} tone="DIESEL" />
          ) : undefined
        }
      />

      <Controller
        control={control}
        name="ownership"
        render={({ field }) => (
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t.ownership}
            style={styles.pair}
          >
            {t.ownershipOptions.map(({ value, label, description }) => (
              <IconOption
                key={value}
                title={label}
                description={description}
                Icon={value === 'OWN' ? CarFront : UserRound}
                selected={field.value === value}
                onPress={() => field.onChange(value)}
              />
            ))}
          </View>
        )}
      />
      {isThirdParty && (
        <Section title={t.ownerTitle} description={t.ownerPrivacy}>
          <FormInput
            control={control}
            name="ownerName"
            label={t.ownerName}
            placeholder={t.ownerExample}
          />
          <Controller
            control={control}
            name="ownerRelation"
            render={({ field }) => (
              <ChipGroup
                label={t.relation}
                options={t.relationOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Section>
      )}

      <PermitHelp />
      <View>
        <FormInput
          control={control}
          name="plate"
          label={t.plate}
          placeholder="1234-BCD"
          isPlate
          format={maskPlate}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <FormInput
          control={control}
          name="vin"
          label={t.vin}
          placeholder="VF1JK0A0642189034"
          mono
          format={maskVin}
          autoCapitalize="characters"
          autoCorrect={false}
          suffix={`${vin.length}/17`}
          helperText={t.vinHelp}
        />
        <View style={styles.privacy}>
          <Lock
            aria-hidden
            size={14}
            color={theme.colors.trafficLight.green.text}
          />
          <Text
            variant="caption"
            color={theme.colors.trafficLight.green.text}
            style={styles.flex}
          >
            {t.vinPrivacy}
          </Text>
        </View>
      </View>

      <Controller
        control={control}
        name="powertrain"
        render={({ field, fieldState }) => (
          <ChipGroup
            inPairs
            label={t.powertrain}
            options={t.powertrainOptions}
            value={field.value ?? null}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />

      <Section title={t.modelTitle}>
        {powertrain && (
          <Button
            title={t.catalogAction}
            variant="outline"
            onPress={() => setShowCatalog(true)}
          />
        )}
        <View>
          <FormInput
            control={control}
            name="brand"
            label={t.brand}
            placeholder="Renault"
            helperText={
              brand && brand === hints.brand ? t.brandHint : undefined
            }
          />
          <FormInput
            control={control}
            name="model"
            label={t.model}
            placeholder="Mégane"
          />
          <FormInput
            control={control}
            name="year"
            label={t.year}
            placeholder="2021"
            helperText={year && year === hints.year ? t.yearHint : undefined}
            keyboardType="number-pad"
            maxLength={4}
            format={onlyDigits}
          />
        </View>
        <Controller
          control={control}
          name="segment"
          render={({ field }) => (
            <ChipGroup
              inPairs
              label={t.segment}
              options={t.segmentOptions}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </Section>

      {failure && <Notice tone="danger" text={failure} />}
      {formState.submitCount > 0 && !formState.isValid && !failure && (
        <Notice tone="danger" text={es.common.checkFields} />
      )}
      <Button
        title={t.submit}
        isLoading={formState.isSubmitting}
        onPress={() => void submit()}
      />

      {powertrain && (
        <CatalogSheet
          visible={showCatalog}
          powertrain={powertrain}
          onClose={() => setShowCatalog(false)}
          onSelect={({ brand, model }) => {
            const chosen = { shouldValidate: true, shouldDirty: true };
            setValue('brand', brand, chosen);
            setValue('model', model, chosen);
            setShowCatalog(false);
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: theme.spacing.sm },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  flex: { flex: 1 },
});
