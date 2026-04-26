import { useRouter } from 'expo-router';
import Scanner from '../src/components/Scanner';
import { scanBus } from '../src/scan-bus';

export default function ScannerScreen() {
  const router = useRouter();
  const onDetected = (code: string) => {
    scanBus.emit(code);
    router.back();
  };
  return <Scanner onDetected={onDetected} onCancel={() => router.back()} />;
}
