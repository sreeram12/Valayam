import { Capacitor } from '@capacitor/core';

/**
 * True inside the Android/iOS app (the Capacitor shell), false on the
 * website. Native-only behaviour lives in src/native/ and is switched on
 * with this, so the website keeps using plain web APIs.
 */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}
