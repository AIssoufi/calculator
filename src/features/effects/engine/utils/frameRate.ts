import { FRAME_RATE, REFERENCE_FRAME_MS } from '../constants';

/** Frame rate of a loop: whether it draws a frame, after measuring the device. */
export interface FrameRateGovernor {
  /**
   * Records the time between two frames of the browser, until the sample is full; a device that
   * takes longer than `slowFrameMs` on average drops to the reduced rate for good.
   */
  record: (intervalMs: number) => void;
  /** Whether the loop draws, given the time since it last drew, in milliseconds. */
  shouldDraw: (sinceLastDrawMs: number) => boolean;
  /** Whether the loop draws at the reduced rate, measured slow or reduced anyway. */
  isReduced: () => boolean;
}

/** What {@link createFrameRateGovernor} needs. */
interface CreateFrameRateGovernorParams {
  /** Number of frames measured before deciding. @default FRAME_RATE.sampleSize */
  sampleSize?: number;
  /** Average time between frames over which the device is too slow. @default 20 ms (50 Hz) */
  slowFrameMs?: number;
  /** Time between two frames at the reduced rate. @default 33.3 ms (30 Hz) */
  reducedFrameMs?: number;
  /**
   * Whether the loop draws at the reduced rate whatever the device measures, asked at each frame.
   * @default never
   */
  isReducedAnyway?: () => boolean;
}

/** What {@link isPhoneLayout} needs: the size of the page and the breakpoints that tokens give. */
interface IsPhoneLayoutParams {
  /** Width of the page, in CSS pixels. */
  width: number;
  /** Height of the page, in CSS pixels. */
  height: number;
  /** Width under which the page takes the Mobile layout: `bp-compact`. */
  compactWidth: number;
  /** Height under which the page takes the Landscape layout: `bp-short`. */
  shortHeight: number;
}

/**
 * Tells whether a page of this size takes a layout drawn for a phone: Mobile, narrower than
 * `bp-compact`, or Landscape, lower than `bp-short`. There the dust draws 30 frames a second, as
 * risk R1 of `ECARTS.md` asks when 60 make the key presses slower (journal J55).
 *
 * @example
 * isPhoneLayout({ width: 844, height: 390, compactWidth: 600, shortHeight: 500 }); // true
 */
export const isPhoneLayout = ({
  width,
  height,
  compactWidth,
  shortHeight
}: IsPhoneLayoutParams): boolean => width < compactWidth || height < shortHeight;

/**
 * Creates the governor of the frame rate of the dust: it measures the frames of the browser, and
 * when the device cannot hold 60 a second, it lets the loop draw every other frame, 30 a second
 * (design system README, « Performance »). It also draws every other frame while `isReducedAnyway`
 * says so. A frame of the browser comes up to half a frame early, so the reduced rate draws at the
 * first frame past that margin.
 *
 * @example
 * const governor = createFrameRateGovernor();
 * governor.record(16.7); // a frame of 60 Hz
 * governor.shouldDraw(16.7); // true until the device proves slow
 */
export const createFrameRateGovernor = ({
  sampleSize = FRAME_RATE.sampleSize,
  slowFrameMs = FRAME_RATE.slowFrameMs,
  reducedFrameMs = FRAME_RATE.reducedFrameMs,
  isReducedAnyway = () => false
}: CreateFrameRateGovernorParams = {}): FrameRateGovernor => {
  let sampled = 0;
  let total = 0;
  let isMeasuredSlow = false;
  const reducedThresholdMs = reducedFrameMs - REFERENCE_FRAME_MS / 2;
  const isReduced = () => isMeasuredSlow || isReducedAnyway();

  return {
    record: intervalMs => {
      const isSampleFull = sampled >= sampleSize;
      const isUsable = Number.isFinite(intervalMs) && intervalMs > 0;

      if (isMeasuredSlow || isSampleFull || !isUsable) {
        return;
      }

      sampled += 1;
      total += intervalMs;

      if (sampled === sampleSize) {
        isMeasuredSlow = total / sampled > slowFrameMs;
      }
    },
    shouldDraw: sinceLastDrawMs => !isReduced() || sinceLastDrawMs >= reducedThresholdMs,
    isReduced
  };
};
