import type { ComponentType } from 'react';

type Props = {
  onDetected: (code: string) => void;
  onCancel: () => void;
};

declare const Scanner: ComponentType<Props>;
export default Scanner;
