import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { useSession } from '@/features/auth/session-provider';

import { handoverMs, launchTimeline } from './launch-timeline';

/** `logo` until the session is known and 1.2 s have passed, then `handover`, then `done`. */
export type LaunchPhase = 'logo' | 'handover' | 'done';
export type LaunchTarget = 'signedIn' | 'signedOut';
export type Point = { x: number; y: number };

type LaunchValue = {
  phase: LaunchPhase;
  /** Where the hand-over goes; null while the logo shows. */
  target: LaunchTarget | null;
  /**
   * True once, for the onboarding screen that mounts during launch: it then
   * plays its build-in. Onboarding reached any other way (log out) gets false.
   */
  takeIntro: () => boolean;
  /** Centre of onboarding's bag on screen, so the splash logo lands on it. */
  anchor: Point | null;
  setAnchor: (point: Point) => void;
};

const done: LaunchValue = {
  phase: 'done',
  target: null,
  takeIntro: () => false,
  anchor: null,
  setAnchor: () => {},
};

const LaunchContext = createContext<LaunchValue>(done);

/** Runs the launch splash's phases for this app start. */
export function LaunchProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const reduceMotion = useReducedMotion();
  const [logoShown, setLogoShown] = useState(false);
  const [phase, setPhase] = useState<LaunchPhase>('logo');
  const [target, setTarget] = useState<LaunchTarget | null>(null);
  const [anchor, setAnchorState] = useState<Point | null>(null);
  const phaseRef = useRef(phase);
  const introTaken = useRef(false);
  phaseRef.current = phase;

  useEffect(() => {
    const timer = setTimeout(() => setLogoShown(true), launchTimeline.logoMin);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (phase !== 'logo' || !logoShown || status === 'loading') return;
    setTarget(status);
    setPhase('handover');
  }, [phase, logoShown, status]);

  useEffect(() => {
    if (phase !== 'handover' || !target) return;
    const timer = setTimeout(() => setPhase('done'), handoverMs(target, reduceMotion));
    return () => clearTimeout(timer);
  }, [phase, target, reduceMotion]);

  const takeIntro = useCallback(() => {
    if (introTaken.current || phaseRef.current === 'done') return false;
    introTaken.current = true;
    return true;
  }, []);

  const setAnchor = useCallback((point: Point) => setAnchorState(point), []);

  const value = useMemo(
    () => ({ phase, target, takeIntro, anchor, setAnchor }),
    [phase, target, takeIntro, anchor, setAnchor],
  );
  return <LaunchContext.Provider value={value}>{children}</LaunchContext.Provider>;
}

/** The launch state. Outside `LaunchProvider` the launch is already done. */
export function useLaunch() {
  return useContext(LaunchContext);
}
