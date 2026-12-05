import type React from "react";
import { AbsoluteFill, Html5Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { MessagesSquare, Table2, UserRound, type LucideIcon } from "lucide-react";
import { Device } from "../components/Device";
import { Logo } from "../components/app/Logo";
import { ViewerScreen } from "../components/app/ViewerScreen";
import { makeT } from "../lib/i18n";
import { progress } from "../lib/motion";
import { geistMono, geistSans } from "../lib/theme";
import { useRise } from "./Story";
import { FadeOut } from "./Week2Reel";

export const WEEK1_REEL_DURATION = 360;

const INK = "#0a0a0a";
const RED = "#e7000b";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Every cut sits on a multiple of 15 frames (120 BPM at 30 fps), like the story and the Week 2 reel. */
const CUTS = { plan: 0, changes: 60, head: 120, timer: 180, end: 270 };

const Red: React.FC<{ children: React.ReactNode }> = ({ children }) => <span style={{ color: RED }}>{children}</span>;

/** A line of 96px text with an icon above it, both rising in. Text stays inside Instagram's safe zone. */
const Beat: React.FC<{ icon: LucideIcon; badge?: string; children: React.ReactNode }> = ({ icon: Icon, badge, children }) => {
  const iconStyle = useRise(0);
  const textStyle = useRise(4);
  return (
    <AbsoluteFill className="items-center px-20 text-center">
      <div className="relative mt-[520px]" style={iconStyle}>
        <Icon size={260} strokeWidth={1.4} color={INK} />
        {badge && (
          <span className="absolute -top-6 -right-14 text-[150px] leading-none font-bold" style={{ color: RED }}>
            {badge}
          </span>
        )}
      </div>
      <p className="mt-24 max-w-[920px] text-[96px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance" style={{ color: INK, ...textStyle }}>
        {children}
      </p>
    </AbsoluteFill>
  );
};

/** "One live agenda. One shared timer." with the stage screen scaling in underneath. */
const TimerBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const t = makeT("en");
  const textStyle = useRise(0);
  const pop = progress(frame, 0, 15);
  return (
    <AbsoluteFill className="items-center px-20 text-center">
      <p className="mt-[330px] max-w-[920px] text-[96px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance" style={{ color: INK, ...textStyle }}>
        One live agenda. <Red>One shared timer.</Red>
      </p>
      <Device
        kind="monitor"
        x={140}
        y={800}
        width={800}
        height={450}
        label=""
        labelStyle={{ display: "none" }}
        style={{ opacity: pop, scale: String(0.9 + 0.1 * pop) }}
      >
        <ViewerScreen timerName="Opening remarks" remainingMs={78_000} liveLabel={t("connectionBadge", "live")} size={200} />
      </Device>
    </AbsoluteFill>
  );
};

/** Clepsy Red card: white logo tile, name, handle. */
const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const brand = spring({ frame, fps, config: { damping: 12, mass: 0.7 } });
  const handle = interpolate(frame, [10, 24], [0, 1], clamp);
  return (
    <AbsoluteFill className="items-center justify-center gap-14" style={{ background: RED }}>
      <div className="flex items-center gap-10" style={{ scale: String(0.7 + 0.3 * Math.min(1, brand)), opacity: Math.min(1, brand) }}>
        <div className="flex items-center justify-center rounded-[28%] bg-white" style={{ width: 210, height: 210 }}>
          <Logo size={150} className="rounded-[22%]" />
        </div>
        <span className="text-[150px] leading-none font-semibold tracking-tight text-white">Clepsy</span>
      </div>
      <p className="font-mono text-[56px] text-white/90" style={{ opacity: handle }}>
        @clepsy.timer
      </p>
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{ at: number; name: string; volume: number }> = ({ at, name, volume }) => (
  <Sequence from={at} durationInFrames={40} layout="none">
    <Html5Audio src={staticFile(`story/${name}.wav`)} volume={volume} />
  </Sequence>
);

/**
 * Week 1 reel (Thursday 7 January 2027): text only, 12 seconds, 9:16, light. Four lines and a red
 * brand card, cut on the beat of the story's synthesised music. No CSS filters anywhere: the
 * headless renderer intermittently dropped filtered elements from single frames (see Week2Reel).
 */
export const Week1Reel: React.FC = () => (
  <AbsoluteFill
    className="antialiased"
    style={
      {
        "--font-geist-sans": geistSans,
        "--font-geist-mono": geistMono,
        fontFamily: geistSans,
        background: "#ffffff",
      } as React.CSSProperties
    }
  >
    <Html5Audio
      src={staticFile("story/music.wav")}
      volume={(f) => 0.55 * interpolate(f, [WEEK1_REEL_DURATION - 30, WEEK1_REEL_DURATION], [1, 0], clamp)}
    />
    {[CUTS.changes, CUTS.head, CUTS.timer].map((at) => (
      <Sfx key={at} at={at} name="tap" volume={0.5} />
    ))}
    <Sfx at={CUTS.end} name="success" volume={0.5} />

    <Sequence from={CUTS.plan} durationInFrames={CUTS.changes - CUTS.plan} layout="none">
      <FadeOut>
        <Beat icon={Table2}>
          Your plan lives in a <Red>spreadsheet.</Red>
        </Beat>
      </FadeOut>
    </Sequence>
    <Sequence from={CUTS.changes} durationInFrames={CUTS.head - CUTS.changes} layout="none">
      <FadeOut>
        <Beat icon={MessagesSquare}>
          Your changes live in a <Red>chat.</Red>
        </Beat>
      </FadeOut>
    </Sequence>
    <Sequence from={CUTS.head} durationInFrames={CUTS.timer - CUTS.head} layout="none">
      <FadeOut>
        <Beat icon={UserRound} badge="?">
          Your time left lives in <Red>everyone&apos;s head.</Red>
        </Beat>
      </FadeOut>
    </Sequence>
    <Sequence from={CUTS.timer} durationInFrames={CUTS.end - CUTS.timer} layout="none">
      <FadeOut>
        <TimerBeat />
      </FadeOut>
    </Sequence>
    <Sequence from={CUTS.end}>
      <EndCard />
    </Sequence>
  </AbsoluteFill>
);
