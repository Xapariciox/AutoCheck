import { create } from 'zustand';
import { deviceFiles } from './deviceFiles';

/** Vehiculo activo: toda la app filtra por el (guia, seccion 5). Se recuerda al cerrar la app. */
interface ActiveVehicleState {
  vehicleId: string | null;
  load: () => Promise<void>;
  setVehicleId: (id: string | null) => void;
}
const FILE = 'coche-activo';

export const useActiveVehicle = create<ActiveVehicleState>((set, get) => ({
  vehicleId: null,
  load: async () => {
    const saved = await deviceFiles.read<string | null>(FILE, null);
    if (!get().vehicleId) set({ vehicleId: saved });
  },
  setVehicleId: (vehicleId) => {
    set({ vehicleId });
    void deviceFiles.write(FILE, vehicleId);
  },
}));
