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
import { GRADIENT, Headline, LABEL, Wordmark, pulseGlow, useRise } from "./Story";

export type Week2ReelProps = {
  roomCode: string;
  segmentName: string;
};

export const WEEK2_REEL_DURATION = 420;

const CUES = { start: 75, amber: 150, msgTap: 195, send: 240, red: 315, end: 375 };
/** The message clears itself a little after the timer goes red. */
const MESSAGE_CLEARS = 345;
const MESSAGE = "Please wrap up";
const TYPE_DELAY = 4;
const MESSAGE_FPC = 1.5;
const START_MS = 78_000;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Fast-forwarded through the segment's last minute (the real screen counts in real time). The amber
 * stretch runs at a steady pace so the "please wrap up" message lands with a believable amount of
 * time still on the clock, and it still reaches zero exactly on the red cue.
 */
const remainingAt = (frame: number): number => {
  if (frame < CUES.start) return START_MS;
  if (frame < CUES.amber)
    return interpolate(frame, [CUES.start, CUES.amber], [START_MS, 60_400], { ...clamp, easing: easeOut });
  if (frame < CUES.red)
    return interpolate(frame, [CUES.amber, CUES.red], [60_000, 400], clamp);
  return interpolate(frame, [CUES.red, WEEK2_REEL_DURATION], [-1_000, -14_000], { ...clamp, easing: easeOut });
};

const OPERATOR = { x: 60, y: 450, w: 960, h: 600, scale: 1.06 };
const MONITOR = { w: 676, h: 380, y: 1078 };

/**
 * Week 2 reel (Thursday 14 January 2027): "How does a speaker know when to wrap up?" — 14 seconds,
 * 9:16, dark. Start, the timer turns amber, the operator sends a message, the timer turns red,
 * brand card. The operator panel is on top and the stage screen below it, both from the same
 * mirrored app components as the Instagram story, so the two pieces look like one product.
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
  const shown = progress(frame, CUES.send + 3, 6) - progress(frame, MESSAGE_CLEARS, 8);
  const operator = useRise(4);
  const monitor = useRise(10);
  // Each screen lands a beat after the action that caused it, like a real round trip.
  const glow = pulseGlow(frame, [CUES.start + 2, CUES.send + 2]);
  const backdrop = 0.26 + 0.12 * interpolate((frame - 15) % 15, [0, 10], [1, 0], clamp) * (frame >= 30 ? 1 : 0);
  const endCard = progress(frame, CUES.end, 12);

  return (
    <AbsoluteFill
      className="text-foreground antialiased"
      style={
        {
          "--font-geist-sans": geistSans,
          "--font-geist-mono": geistMono,
          fontFamily: geistSans,
          background: `radial-gradient(90% 45% at 50% 0%, rgba(236,48,19,${backdrop}), transparent 70%), radial-gradient(80% 35% at 50% 100%, rgba(236,48,19,${backdrop / 2}), transparent 70%), #0a0a0a`,
        } as React.CSSProperties
      }
    >
      <Soundtrack />

      <Sequence durationInFrames={CUES.start} layout="none">
        <Headline lines={["How does a speaker", "know when to wrap up?"]} top={250} />
      </Sequence>
      <Sequence from={CUES.start} durationInFrames={CUES.amber - CUES.start} layout="none">
        <Headline lines={["One tap.", "Every screen counts."]} top={250} />
      </Sequence>
      <Sequence from={CUES.amber} durationInFrames={CUES.send - CUES.amber} layout="none">
        <Headline lines={["Amber says", "wrap up."]} top={250} />
      </Sequence>
      <Sequence from={CUES.send} durationInFrames={CUES.red - CUES.send} layout="none">
        <Headline lines={["Send a message.", "Every screen sees it."]} top={250} />
      </Sequence>
      <Sequence from={CUES.red} durationInFrames={CUES.end - CUES.red} layout="none">
        <Headline lines={["Red means", "overtime."]} top={250} />
      </Sequence>

      <div className="absolute" style={{ left: OPERATOR.x, top: OPERATOR.y, ...operator }}>
        <BrowserFrame path={`/r/${roomCode}/control`} width={OPERATOR.w} height={OPERATOR.h}>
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
        <Wordmark size={136} />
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
