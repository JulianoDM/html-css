type Listener = (code: string) => void;

let currentListener: Listener | null = null;

export const scanBus = {
  setListener(cb: Listener) {
    currentListener = cb;
  },
  clearListener() {
    currentListener = null;
  },
  emit(code: string) {
    if (currentListener) {
      const cb = currentListener;
      currentListener = null;
      cb(code);
    }
  },
  hasListener(): boolean {
    return currentListener !== null;
  },
};
