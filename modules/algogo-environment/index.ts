import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

interface AlgogoEnvironmentModule {
  isTestFlightAsync(): Promise<boolean>;
}

const native = Platform.OS === 'ios' ? requireOptionalNativeModule<AlgogoEnvironmentModule>('AlgogoEnvironment') : null;

/**
 * Whether this install came from TestFlight. False on Android, on App Store
 * installs, and in a binary built before this module existed.
 */
export async function isTestFlightAsync(): Promise<boolean> {
  if (!native) return false;
  try {
    return await native.isTestFlightAsync();
  } catch (e) {
    console.log('[env] TestFlight check failed:', e);
    return false;
  }
}
