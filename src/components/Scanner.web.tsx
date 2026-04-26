import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme';
import { Button } from './Button';

type Props = {
  onDetected: (code: string) => void;
  onCancel: () => void;
};

type Status = 'idle' | 'requesting' | 'streaming' | 'unsupported' | 'denied' | 'error';

export default function Scanner({ onDetected, onCancel }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<any>(null);
  const rafRef = useRef<number | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [manual, setManual] = useState('');

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let cancelled = false;
    const detectorAvailable = typeof window !== 'undefined' && 'BarcodeDetector' in window;
    const mediaAvailable = typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia;

    if (!mediaAvailable) {
      setStatus('unsupported');
      setErrorMsg('Câmera não disponível neste navegador. Use o campo abaixo para digitar.');
      return;
    }
    if (!detectorAvailable) {
      setStatus('unsupported');
      setErrorMsg(
        'Seu navegador não decodifica código de barras automaticamente. Funciona melhor no Chrome do Android. Você pode digitar manualmente abaixo.',
      );
      return;
    }

    setStatus('requesting');
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.setAttribute('playsinline', 'true');
          await video.play();
        }
        // @ts-ignore - BarcodeDetector is a browser global
        detectorRef.current = new (window as any).BarcodeDetector({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'code_93', 'codabar', 'itf', 'qr_code'],
        });
        setStatus('streaming');
        const tick = async () => {
          if (cancelled) return;
          const v = videoRef.current;
          if (v && v.readyState >= 2 && detectorRef.current) {
            try {
              const results = await detectorRef.current.detect(v);
              if (results && results.length > 0) {
                const code = results[0].rawValue as string;
                cancelled = true;
                stopStream();
                onDetected(code);
                return;
              }
            } catch {
              // ignore frame errors
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch (e: any) {
        setStatus(e?.name === 'NotAllowedError' ? 'denied' : 'error');
        setErrorMsg(e?.message ?? 'Falha ao acessar câmera.');
      }
    })();

    return () => {
      cancelled = true;
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopStream() {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  function submitManual() {
    const code = manual.trim();
    if (!code) return;
    stopStream();
    onDetected(code);
  }

  function cancel() {
    stopStream();
    onCancel();
  }

  return (
    <View style={styles.container}>
      <View style={styles.videoWrap}>
        <video
          ref={videoRef}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: status === 'streaming' ? 'block' : 'none' }}
          muted
          playsInline
          autoPlay
        />
        {status !== 'streaming' ? (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>
              {status === 'requesting' ? 'Solicitando acesso à câmera...' : errorMsg || 'Câmera indisponível'}
            </Text>
          </View>
        ) : (
          <Text style={styles.hint}>Aponte para o código de barras</Text>
        )}
      </View>

      <View style={styles.manualBox}>
        <Text style={styles.manualLabel}>Ou digite o código manualmente:</Text>
        <View style={styles.manualRow}>
          <TextInput
            style={styles.manualInput}
            value={manual}
            onChangeText={setManual}
            placeholder="Ex: 7891234567890"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
            autoFocus={status !== 'streaming'}
          />
          <Button title="OK" onPress={submitManual} />
        </View>
      </View>

      <Button title="Cancelar" variant="ghost" onPress={cancel} style={{ marginTop: spacing.md }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, backgroundColor: colors.background },
  videoWrap: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: '#000',
    borderRadius: radius.md,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  placeholder: { padding: spacing.lg, alignItems: 'center' },
  placeholderText: { color: '#fff', fontSize: fontSize.md, textAlign: 'center' },
  hint: {
    position: 'absolute',
    top: spacing.sm,
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 8,
  },
  manualBox: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  manualLabel: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: spacing.sm, fontWeight: '500' },
  manualRow: { flexDirection: 'row', gap: spacing.sm },
  manualInput: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
    backgroundColor: colors.background,
  },
});
