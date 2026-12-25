import React from 'react';
import { AppBottomSheet, Button, Text } from '../../components';
import { endpoints } from '../../api/endpoints';
import { assumptions } from '../../config/assumptions';
import { es } from '../../i18n/es';
import { EngineQuestion } from '../engine/EngineQuestion';
import { useEngineCheck } from '../engine/useEngineCheck';

const t = es.engine;

interface CoolantSheetProps {
  checklistId: string;
  code: string;
  onUnlocked: () => void;
  onWorkshop: () => void;
  onClose: () => void;
}

/** Pregunta corta antes de abrir un refrigerante. Solo frena esa pieza. */
export function CoolantSheet({
  checklistId,
  code,
  onUnlocked,
  onWorkshop,
  onClose,
}: CoolantSheetProps) {
  const engine = useEngineCheck(async (check) => {
    await endpoints.checklists.unlock(checklistId, code, check);
    onUnlocked();
  });
  return (
    <AppBottomSheet visible title={t.coolantTitle} onClose={onClose}>
      <Text variant="label">{t.coolantText}</Text>
      <EngineQuestion isShort engine={engine} onWait={onClose} />
      {assumptions.workshopSkipsEngineCheck && (
        <Button title={t.workshop} variant="outline" onPress={onWorkshop} />
      )}
    </AppBottomSheet>
  );
}
