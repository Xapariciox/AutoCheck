import React from 'react';
import { Screen, ScreenHeader } from '../components';
import { goBack } from '../features/shell/goBack';
import { VehicleGate } from '../features/shell/VehicleGate';
import { FirstReading } from '../features/vehicle/FirstReading';
import { ReadingReminder } from '../features/vehicle/ReadingReminder';
import { es } from '../i18n/es';

/** La primera vez pide km y uso. Despues solo confirma o corrige lo estimado. */
export default function CalibrateKmRoute() {
  return (
    <Screen>
      <ScreenHeader title={es.odometer.title} onBack={goBack} />
      <VehicleGate>
        {(vehicle, status) =>
          status.odometer ? (
            <ReadingReminder
              vehicleId={vehicle.id}
              estimate={status.odometer}
            />
          ) : (
            <FirstReading vehicleId={vehicle.id} />
          )
        }
      </VehicleGate>
    </Screen>
  );
}
