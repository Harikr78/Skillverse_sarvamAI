import { useCallback, useEffect, useRef, useState } from 'react';

export type SimulationStatus = 'idle' | 'running' | 'paused' | 'stopped' | 'completed';

export interface UseSimulationClockOptions {
  /** Total virtual simulation duration in arbitrary simulation units (e.g. seconds). */
  duration: number;
  /** Default playback speed multiplier (sim units per real second). */
  initialSpeed?: number;
  /** Optional step size used when clicking Step. */
  stepSize?: number;
  /** Loop continuously (e.g., for live circuit current flow). */
  loop?: boolean;
  /** Called once when a non-looping simulation reaches `duration`. */
  onComplete?: () => void;
}

export interface SimulationClockApi {
  status: SimulationStatus;
  simTime: number;
  progress: number; // 0..1
  speed: number;
  setSpeed: (s: number) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  reset: () => void;
  step: (customDelta?: number) => void;
  seek: (targetTime: number) => void;
  isRunning: boolean;
}

/**
 * Controlled requestAnimationFrame simulation time engine.
 * Guarantees true pause (freezes simTime), resume, stop, reset, step, speed control,
 * and automatic animation-frame cleanup on unmount.
 */
export function useSimulationClock({
  duration,
  initialSpeed = 1,
  stepSize = 1,
  loop = false,
  onComplete,
}: UseSimulationClockOptions): SimulationClockApi {
  const [status, setStatus] = useState<SimulationStatus>('idle');
  const [simTime, setSimTime] = useState(0);
  const [speed, setSpeed] = useState(initialSpeed);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const simTimeRef = useRef(0);
  const completedFiredRef = useRef(false);
  const speedRef = useRef(speed);
  const durationRef = useRef(duration);
  const loopRef = useRef(loop);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    durationRef.current = Math.max(duration, 0.001);
  }, [duration]);

  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (status === 'completed' && !completedFiredRef.current) {
      completedFiredRef.current = true;
      onCompleteRef.current?.();
    } else if (status !== 'completed') {
      completedFiredRef.current = false;
    }
  }, [status]);

  const cancelLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastFrameRef.current = null;
  }, []);

  useEffect(() => {
    if (status !== 'running') {
      cancelLoop();
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      // Clamp frame delta to avoid jumps when tab is backgrounded
      const realDtSec = Math.min((now - lastFrameRef.current) / 1000, 0.12);
      lastFrameRef.current = now;
      const simDelta = realDtSec * speedRef.current;

      const total = durationRef.current;
      const next = simTimeRef.current + simDelta;
      if (next >= total) {
        if (loopRef.current) {
          const wrapped = next % total;
          simTimeRef.current = wrapped;
          setSimTime(wrapped);
        } else {
          simTimeRef.current = total;
          setSimTime(total);
          setStatus('completed');
          cancelLoop();
          return;
        }
      } else {
        simTimeRef.current = next;
        setSimTime(next);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return cancelLoop;
  }, [status, cancelLoop]);

  const start = useCallback(() => {
    if (simTimeRef.current >= durationRef.current) {
      simTimeRef.current = 0;
      setSimTime(0);
    }
    completedFiredRef.current = false;
    setStatus('running');
  }, []);

  const pause = useCallback(() => {
    setStatus((prev) => (prev === 'running' ? 'paused' : prev));
  }, []);

  const resume = useCallback(() => {
    setStatus((prev) => (prev === 'paused' || prev === 'stopped' ? 'running' : prev));
  }, []);

  const stop = useCallback(() => {
    cancelLoop();
    setStatus((prev) => (prev === 'idle' ? 'idle' : 'stopped'));
  }, [cancelLoop]);

  const reset = useCallback(() => {
    cancelLoop();
    simTimeRef.current = 0;
    completedFiredRef.current = false;
    setSimTime(0);
    setStatus('idle');
  }, [cancelLoop]);

  const step = useCallback(
    (customDelta?: number) => {
      cancelLoop();
      const delta = customDelta ?? stepSize;
      const total = durationRef.current;
      const next = Math.min(total, simTimeRef.current + delta);
      simTimeRef.current = next;
      setSimTime(next);
      if (!loopRef.current && next >= total) {
        setStatus('completed');
      } else {
        setStatus('paused');
      }
    },
    [cancelLoop, stepSize]
  );

  const seek = useCallback((targetTime: number) => {
    const clamped = Math.max(0, Math.min(durationRef.current, targetTime));
    simTimeRef.current = clamped;
    setSimTime(clamped);
    setStatus((prev) => (prev === 'idle' ? 'paused' : prev));
  }, []);

  const safeDuration = Math.max(duration, 0.001);
  const progress = Math.min(1, Math.max(0, simTime / safeDuration));

  return {
    status,
    simTime,
    progress,
    speed,
    setSpeed,
    start,
    pause,
    resume,
    stop,
    reset,
    step,
    seek,
    isRunning: status === 'running',
  };
}
