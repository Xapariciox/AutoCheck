import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Car, Gauge, Mail, ShieldCheck, Wrench } from 'lucide-react-native';
import { endpoints } from '../api/endpoints';
import { db } from '../api/mock/state';
import {
  ActionTile,
  AppBottomSheet,
  Button,
  Input,
  KmBar,
  LicensePlateBadge,
  Notice,
  OptionCard,
  ProgressBar,
  Screen,
  ScreenHeader,
  SegmentedToggle,
  StatusCard,
  StatusPill,
} from '../components';
import { useConnection } from '../store/connection';
import { theme } from '../theme';

const noop = () => undefined;

/** Muestrario de componentes. Solo existe en desarrollo (sustituye al antiguo App.tsx). */
export default function CatalogRoute() {
  const [owner, setOwner] = useState<'OWN' | 'THIRD_PARTY'>('OWN');
  const [profile, setProfile] = useState('MIXED');
  const [sheet, setSheet] = useState(false);
  const isOffline = useConnection((state) => state.status === 'offline');
  // Corta la red del simulador, no la del movil
  const toggleNetwork = () => {
    db.offline = !isOffline;
    void endpoints.me.get().catch(() => undefined);
  };

  return (
    <Screen>
      <ScreenHeader
        title="Componentes"
        subtitle="Solo en desarrollo"
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace('/')
        }
      />
      <View style={styles.list}>
        <Button
          title={
            isOffline ? 'Simular que vuelve la red' : 'Simular sin conexión'
          }
          variant="outline"
          onPress={toggleNetwork}
        />
        <LicensePlateBadge plate="1234-BCD" onPress={() => setSheet(true)} />
        <StatusCard
          status="PENDING"
          subtitle="Registra tu kilometraje para activar el diagnóstico"
        />
        <StatusCard
          status="OK"
          subtitle="Próxima revisión en 5.500 km"
          onPress={noop}
        />
        <StatusCard
          status="WARNING"
          subtitle="Revisión en ~1.500 km · ITV en 28 días"
          onPress={noop}
        />
        <StatusCard
          status="CRITICAL"
          subtitle="Nivel de refrigerante bajo"
          onPress={noop}
        />
        <KmBar km={124500} dailyAverage={35} onAdjust={noop} />
        <View style={styles.tiles}>
          <ActionTile
            title="Calibrar Km"
            subtitle="Ajuste en 5 s"
            Icon={Gauge}
            onPress={noop}
          />
          <ActionTile
            title="Checklist Seguro"
            subtitle="1 pieza vencida"
            Icon={ShieldCheck}
            alert="danger"
            onPress={noop}
          />
          <ActionTile
            title="Modo Viaje"
            subtitle="Bloqueado por seguridad"
            Icon={Car}
            locked
            onPress={noop}
          />
          <ActionTile
            title="Pasaporte"
            subtitle="Historial"
            Icon={ShieldCheck}
            alert="warning"
            onPress={noop}
          />
        </View>
        <View style={styles.pills}>
          <StatusPill label="Gasolina" tone="GASOLINE" />
          <StatusPill label="Diésel" tone="DIESEL" />
          <StatusPill label="Híbrido" tone="HYBRID" />
          <StatusPill label="Eléctrico" tone="ELECTRIC" />
          <StatusPill label="Al día" tone="success" />
          <StatusPill label="Vencido" tone="danger" />
        </View>
        <SegmentedToggle
          label="Titularidad"
          options={[
            { value: 'OWN', label: 'Propio' },
            { value: 'THIRD_PARTY', label: 'De terceros' },
          ]}
          value={owner}
          onChange={setOwner}
        />
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Uso"
          style={styles.list}
        >
          <OptionCard
            title="Mixto / Diario"
            description="Unos 35 km al día"
            selected={profile === 'MIXED'}
            onPress={() => setProfile('MIXED')}
          />
          <OptionCard
            title="Motor caliente"
            description="Menos de 2 horas"
            tone="danger"
            selected={profile === 'HOT'}
            onPress={() => setProfile('HOT')}
          />
        </View>
        <ProgressBar label="Paso 2 de 5" value={2 / 5} segments={5} />
        <ProgressBar
          label="Desgaste del aceite"
          value={0.85}
          status="WARNING"
        />
        <Notice text="Este dato lo calcula el servidor." />
        <Notice tone="success" text="Guardado." />
        <Notice
          tone="warning"
          title="Atención"
          text="Este registro no se podrá editar."
        />
        <Notice
          tone="danger"
          title="Peligro de quemaduras"
          text="No abras el tapón."
        />
        <Input label="Correo" placeholder="tu@correo.com" Icon={Mail} />
        <Input
          label="Kilómetros"
          defaultValue="124000"
          suffix="km"
          error="No puede ser menor que 124.500 km"
        />
        <Input label="Contraseña" secureTextEntry defaultValue="Simulada1" />
        <Button title="Continuar" onPress={noop} />
        <Button title="Cancelar" variant="outline" onPress={noop} />
        <Button title="Asumir el riesgo" variant="warning" onPress={noop} />
        <Button
          title="Buscar taller"
          variant="danger"
          Icon={Wrench}
          onPress={noop}
        />
        <Button title="Desactivado" disabled />
        <Button title="Cargando" isLoading />
      </View>
      <AppBottomSheet
        visible={sheet}
        title="Mis vehículos"
        onClose={() => setSheet(false)}
      >
        <LicensePlateBadge plate="1234-BCD" size="sm" />
        <Button title="Cerrar" onPress={() => setSheet(false)} />
      </AppBottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: theme.spacing.md },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
});
