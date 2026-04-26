import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../theme';
import { Button } from './Button';

type Props = {
  onDetected: (code: string) => void;
  onCancel: () => void;
};

export default function Scanner({ onDetected, onCancel }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [lastCode, setLastCode] = useState<string | null>(null);
  const handled = useRef(false);

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Verificando permissão de câmera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Permissão de câmera</Text>
        <Text style={styles.text}>
          Precisamos da câmera para ler códigos de barras.
        </Text>
        <Button title="Permitir câmera" onPress={requestPermission} />
        <Button title="Cancelar" variant="ghost" onPress={onCancel} style={{ marginTop: spacing.md }} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'code93', 'codabar', 'itf14', 'qr'],
        }}
        onBarcodeScanned={({ data }) => {
          if (handled.current) return;
          handled.current = true;
          setLastCode(data);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          setTimeout(() => onDetected(data), 200);
        }}
      />
      <View style={styles.overlayTop}>
        <Text style={styles.overlayText}>Aponte para o código de barras</Text>
      </View>
      <View style={styles.frame} pointerEvents="none" />
      <View style={styles.overlayBottom}>
        {lastCode ? <Text style={styles.detected}>Lido: {lastCode}</Text> : null}
        <Button title="Cancelar" variant="ghost" onPress={onCancel} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md, backgroundColor: colors.background },
  title: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text },
  text: { fontSize: fontSize.md, color: colors.textMuted, textAlign: 'center' },
  overlayTop: {
    position: 'absolute',
    top: spacing.xl,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  overlayText: {
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  frame: {
    position: 'absolute',
    top: '30%',
    left: '10%',
    right: '10%',
    bottom: '30%',
    borderWidth: 2,
    borderColor: '#A5D6A7',
    borderRadius: 12,
  },
  overlayBottom: {
    position: 'absolute',
    bottom: spacing.xl,
    left: spacing.lg,
    right: spacing.lg,
    gap: spacing.md,
  },
  detected: {
    color: '#fff',
    fontSize: fontSize.md,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: spacing.sm,
    borderRadius: 8,
    textAlign: 'center',
  },
});
