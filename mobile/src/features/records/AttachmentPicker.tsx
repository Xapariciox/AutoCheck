import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Camera,
  FileText,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react-native';
import { Button, Notice, Section, Text } from '../../components';
import { es } from '../../i18n/es';
import {
  CameraDeniedError,
  useAttachments,
  type Attachment,
  type AttachmentSource,
} from '../../store/attachments';
import { theme } from '../../theme';

const t = es.records;

interface AttachmentPickerProps {
  vehicleId: string;
  hash: string | null;
  onChange: (attachment: Attachment | null) => void;
  title?: string;
  tip?: string | null;
}

export function AttachmentPicker({
  vehicleId,
  hash,
  onChange,
  title = t.attach,
  tip = t.attachTip,
}: AttachmentPickerProps) {
  const attached = useAttachments((state) =>
    hash ? state.items[hash] : undefined
  );
  const attach = useAttachments((state) => state.attach);
  const [failure, setFailure] = useState<string | null>(null);

  const choose = async (source: AttachmentSource) => {
    setFailure(null);
    try {
      const item = await attach(vehicleId, source);
      if (item) onChange(item);
    } catch (error) {
      setFailure(
        error instanceof CameraDeniedError ? t.cameraDenied : t.attachError
      );
    }
  };

  return (
    <Section title={title} description={t.attachText}>
      {attached ? (
        <View style={styles.file}>
          <FileText aria-hidden size={20} color={theme.colors.primaryDark} />
          <Text
            variant="label"
            color={theme.colors.textPrimary}
            style={styles.name}
          >
            {attached.name}
          </Text>
          <Button
            title={t.removeAttachment}
            Icon={Trash2}
            variant="outline"
            onPress={() => onChange(null)}
          />
        </View>
      ) : (
        <>
          <View style={styles.actions}>
            <Button
              title={t.camera}
              Icon={Camera}
              variant="outline"
              onPress={() => void choose('CAMERA')}
              style={styles.action}
            />
            <Button
              title={t.gallery}
              Icon={ImageIcon}
              variant="outline"
              onPress={() => void choose('GALLERY')}
              style={styles.action}
            />
            <Button
              title={t.pdf}
              Icon={FileText}
              variant="outline"
              onPress={() => void choose('PDF')}
              style={styles.action}
            />
          </View>
          {tip && <Text variant="caption">{tip}</Text>}
        </>
      )}
      {failure && <Notice tone="danger" text={failure} />}
    </Section>
  );
}

const styles = StyleSheet.create({
  file: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  name: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  action: { flexGrow: 1, paddingHorizontal: theme.spacing.sm },
});
