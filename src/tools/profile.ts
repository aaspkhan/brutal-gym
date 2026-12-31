import { useStored } from '../ui/store';
import type { BodyInput } from './calc';

export interface Profile extends BodyInput { target: number }

/** Shared by every tool, kept on this phone only. */
export const START: Profile = { sex: 'm', age: 25, cm: 170, kg: 72, activity: 1, goal: 'lose', target: 65 };
export const useProfile = () => useStored<Profile>('me', START);
