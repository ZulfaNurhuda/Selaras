import { Text, View } from 'react-native';

import { typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Button } from './Button';

// Konfirmasi di layar, bukan dialog peramban: dialog bisa diblokir sehingga
// tombol terasa tidak melakukan apa pun.
export function InlineConfirm({
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  busy,
}: {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <Text
        accessibilityLiveRegion="polite"
        style={[typography.body, { color: t.ink, textAlign: 'center' }]}
      >
        {message}
      </Text>
      <Button title={confirmLabel} variant="danger" onPress={onConfirm} loading={busy} />
      <Button title={cancelLabel} variant="outlined" onPress={onCancel} disabled={busy} />
    </View>
  );
}
