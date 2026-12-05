import type React from "react";
import { useRef } from "react";
import { AbsoluteFill, Html5Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { MessageCircle } from "lucide-react";
import { BROWSER_BAR_HEIGHT, BrowserFrame } from "../components/BrowserFrame";
import { Cursor } from "../components/Cursor";
import { Device } from "../components/Device";
import { Page, Screen } from "../components/Screen";
import { MessageCard } from "../components/app/MessageCard";
import { OperatorPanel } from "../components/app/OperatorPanel";
import { ViewerScreen } from "../components/app/ViewerScreen";
import { makeT } from "../lib/i18n";
import { pressScale, progress, typed } from "../lib/motion";
import { easeOut, geistMono, geistSans } from "../lib/theme";
import { GRADIENT, Headline, LABEL, Wordmark, useRise } from "./Story";

export type Week2ReelProps = {
  roomCode: string;
  segmentName: string;
};

export const WEEK2_REEL_DURATION = 420;

const FPS = 30;
const CUES = { start: 75, amber: 150, msgTap: 165, send: 195, skipStart: 225, skipMid: 255, skipEnd: 285, red: 315, end: 375 };
/** The message clears itself a little after the timer goes red. */
const MESSAGE_CLEARS = 345;
const MESSAGE = "Please wrap up";
const TYPE_DELAY = 4;
const MESSAGE_FPC = 1.5;
/** Chosen so the countdown reaches exactly 1:00 (where the app's default wrap-up warning starts) on the amber cue. */
const START_MS = 62_500;
const SKIP_TO_MS = 1_000;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The clock runs in real time wherever the digits are readable, because digits that change many
 * times a second read as flicker. The one stretch that can't be real time (the app's wrap-up
 * warning is a whole minute) is a labelled fast-forward: the digits dim, jump once at their dimmest
 * moment (`skipMid`), and come back counting in real time at about 0:02. The colours still change
 * on cue, and nothing ever counts fast.
 */
const remainingAt = (frame: number): number => {
  if (frame < CUES.start) return START_MS;
  if (frame < CUES.skipMid) return START_MS - ((frame - CUES.start) / FPS) * 1000;
  if (frame < CUES.red) return SKIP_TO_MS - ((frame - CUES.skipEnd) / FPS) * 1000;
  return -700 - ((frame - CUES.red) / FPS) * 1000;
};

/**
 * A soft "this screen just updated" glow. Deliberately a box-shadow, not a CSS filter: the headless
 * renderer intermittently dropped whole devices from single frames when a filter sat on them, which
 * showed up as flicker in the finished video.
 */
const softGlow = (frame: number, ats: number[]): React.CSSProperties => {
  const p = Math.max(0, ...ats.map((at) => interpolate(frame, [at, at + 6, at + 30], [0, 1, 0], clamp)));
  return { boxShadow: `0 0 ${40 * p}px ${8 * p}px rgba(255, 90, 60, ${0.45 * p})` };
};

const OPERATOR = { x: 60, y: 450, w: 960, h: 600, scale: 1.06 };
const MONITOR = { w: 676, h: 380, y: 1078 };

/** Fades a headline out over its last few frames so a swap never leaves one blank frame between lines. */
export const FadeOut: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return <AbsoluteFill style={{ opacity: interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 0], clamp) }}>{children}</AbsoluteFill>;
};

const HEADLINES: { from: number; to: number; lines: [string, string] }[] = [
  { from: 0, to: CUES.start, lines: ["How does a speaker", "know when to wrap up?"] },
  { from: CUES.start, to: CUES.amber, lines: ["One tap.", "Every screen counts."] },
  { from: CUES.amber, to: CUES.skipStart, lines: ["Amber says wrap up.", "Send a message."] },
  { from: CUES.skipStart, to: CUES.skipEnd, lines: ["Fast-forward.", "Every screen keeps up."] },
  { from: CUES.skipEnd, to: CUES.end, lines: ["Red means", "overtime."] },
];

/**
 * Week 2 reel (Thursday 14 January 2027): "How does a speaker know when to wrap up?" — 14 seconds,
 * 9:16, dark. Start, the timer turns amber, the operator sends a message, a fast-forward to the
 * end, the timer turns red, brand card. The operator panel is on top and the stage screen below
 * it, both from the same mirrored app components as the Instagram story, so the two pieces look
 * like one product. The address bar is hidden: a reel shouldn't advertise a staging-style domain.
 *
 * Like the story, every cue sits on a multiple of 15 frames (120 BPM at 30 fps) so clicks and
 * colour changes land on the kick of `public/story/music.wav` — run `npm run story:audio` once
 * before opening it in the Studio. Instagram overlays its own UI on roughly the top 250px and
 * bottom 380px of a reel, so every headline and device sits between those bands.
 */
export const Week2Reel: React.FC<Week2ReelProps> = ({ roomCode, segmentName }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = makeT("en");
  const startRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);

  const remainingMs = remainingAt(frame);
  const running = frame >= CUES.start;
  const draft = typed(frame, CUES.msgTap + TYPE_DELAY, MESSAGE, MESSAGE_FPC);
  const sent = frame >= CUES.send;
  const live = frame >= CUES.send + 2 && frame < MESSAGE_CLEARS;
  const shown = progress(frame, CUES.send + 3, 10) - progress(frame, MESSAGE_CLEARS, 10);
  const operator = useRise(4);
  const monitor = useRise(10);
  // Each screen lands a beat after the action that caused it, like a real round trip.
  const glow = softGlow(frame, [CUES.start + 2, CUES.send + 2]);
  // 0 → 1 while the clock skips ahead: the digits dim instead of strobing (opacity only, no filter).
  const skip = progress(frame, CUES.skipStart, 8) - progress(frame, CUES.skipEnd - 8, 8);
  const readoutStyle: React.CSSProperties = { opacity: 1 - 0.85 * skip };
  const endCard = progress(frame, CUES.end, 12);

  return (
    <AbsoluteFill
      className="text-foreground antialiased"
      style={
        {
          "--font-geist-sans": geistSans,
          "--font-geist-mono": geistMono,
          fontFamily: geistSans,
          // Steady glow: a pulse on every beat reads as flicker on a screen this size.
          background:
            "radial-gradient(90% 45% at 50% 0%, rgba(236,48,19,0.28), transparent 70%), radial-gradient(80% 35% at 50% 100%, rgba(236,48,19,0.14), transparent 70%), #0a0a0a",
        } as React.CSSProperties
      }
    >
      <Soundtrack />

      {HEADLINES.map(({ from, to, lines }) => (
        <Sequence key={from} from={from} durationInFrames={to - from} layout="none">
          <FadeOut>
            <Headline lines={lines} top={250} />
          </FadeOut>
        </Sequence>
      ))}

      <div className="absolute" style={{ left: OPERATOR.x, top: OPERATOR.y, ...operator }}>
        <BrowserFrame hideUrl path={`/r/${roomCode}/control`} width={OPERATOR.w} height={OPERATOR.h}>
          <Screen
            width={OPERATOR.w}
            height={OPERATOR.h - BROWSER_BAR_HEIGHT}
            scale={OPERATOR.scale}
            overlay={
              <Cursor
                waypoints={[
                  { at: 0, to: [420, 260] },
                  { at: CUES.start, to: startRef, click: true, move: 20 },
                  { at: CUES.msgTap, to: inputRef, click: true, move: 24 },
                  { at: CUES.send, to: sendRef, click: true, move: 18 },
                  { at: CUES.send + 30, to: [560, 300], move: 24 },
                ]}
              />
            }
          >
            <Page opacity={1}>
              <div className="flex flex-col gap-4 p-4">
                <OperatorPanel
                  t={t}
                  timerName={segmentName}
                  remainingMs={remainingMs}
                  isRunning={running}
                  readoutStyle={readoutStyle}
                  startRef={startRef}
                  startStyle={{ scale: String(pressScale(frame, CUES.start)) }}
                />
                <MessageCard
                  t={t}
                  draft={sent ? "" : draft}
                  focused={frame >= CUES.msgTap && !sent}
                  liveMessage={live ? MESSAGE : null}
                  inputRef={inputRef}
                  sendRef={sendRef}
                  sendStyle={{ scale: String(pressScale(frame, CUES.send)) }}
                />
              </div>
            </Page>
          </Screen>
        </BrowserFrame>
      </div>

      <Device
        kind="monitor"
        x={(1080 - MONITOR.w) / 2}
        y={MONITOR.y}
        width={MONITOR.w}
        height={MONITOR.h}
        label="Stage screen"
        labelStyle={LABEL}
        style={{ ...monitor, ...glow }}
      >
        <ViewerScreen
          timerName={segmentName}
          remainingMs={remainingMs}
          liveLabel={t("connectionBadge", "live")}
          message={shown > 0 ? MESSAGE : null}
          messageOpacity={shown}
          size={136}
          readoutStyle={readoutStyle}
        />
      </Device>

      <EndCard opacity={endCard} fps={fps} />
    </AbsoluteFill>
  );
};

// --- Brand card -----------------------------------------------------------------------------------

const EndCard: React.FC<{ opacity: number; fps: number }> = ({ opacity, fps }) => {
  const frame = useCurrentFrame();
  const local = Math.max(0, frame - CUES.end);
  const brand = spring({ frame: local, fps, config: { damping: 12, mass: 0.7 } });
  const handle = interpolate(local, [10, 24], [0, 1], { ...clamp, easing: easeOut });
  const cta = interpolate(local, [18, 32], [0, 1], { ...clamp, easing: easeOut });
  if (opacity <= 0) return null;
  return (
    <AbsoluteFill
      className="items-center justify-center gap-12 px-20"
      style={{
        opacity,
        background:
          "radial-gradient(90% 45% at 50% 0%, rgba(236,48,19,0.4), transparent 70%), radial-gradient(80% 35% at 50% 100%, rgba(236,48,19,0.2), transparent 70%), #0a0a0a",
      }}
    >
      <div style={{ scale: String(0.7 + 0.3 * Math.min(1, brand)) }}>
        <Wordmark size={150} />
      </div>
      <p className="font-mono text-[56px] text-white/80" style={{ opacity: handle }}>
        @clepsy.timer
      </p>
      <div style={{ opacity: cta }}>
        <div
          className="flex items-center gap-4 rounded-full px-12 py-6 text-[44px] font-semibold text-white"
          style={{ backgroundImage: GRADIENT, boxShadow: "0 20px 60px -10px rgba(236,48,19,0.6)" }}
        >
          <MessageCircle className="size-11" />
          Message us to get started
        </div>
      </div>
    </AbsoluteFill>
  );
};

// --- Soundtrack -----------------------------------------------------------------------------------

const Sfx: React.FC<{ at: number; name: string; volume: number }> = ({ at, name, volume }) => (
  <Sequence from={at} durationInFrames={40} layout="none">
    <Html5Audio src={staticFile(`story/${name}.wav`)} volume={volume} />
  </Sequence>
);

const Soundtrack: React.FC = () => {
  const keys = Array.from(MESSAGE, (_, i) => CUES.msgTap + TYPE_DELAY + Math.ceil(i * MESSAGE_FPC));
  const cues: [number, string, number][] = [
    [CUES.start, "click", 0.7],
    [CUES.start + 2, "sync", 0.4],
    [CUES.amber, "warn", 0.5],
    [CUES.msgTap, "tap", 0.6],
    ...keys.map((at): [number, string, number] => [at, "key", 0.25]),
    [CUES.send, "click", 0.7],
    [CUES.send + 2, "sync", 0.4],
    [CUES.skipStart - 3, "whoosh", 0.45],
    [CUES.skipEnd - 3, "whoosh", 0.35],
    [CUES.red, "alert", 0.4],
  ];
  return (
    <>
      <Html5Audio
        src={staticFile("story/music.wav")}
        volume={(f) => 0.55 * interpolate(f, [WEEK2_REEL_DURATION - 36, WEEK2_REEL_DURATION], [1, 0], clamp)}
      />
      {cues.map(([at, name, volume], i) => (
        <Sfx key={i} at={at} name={name} volume={volume} />
      ))}
    </>
  );
};
