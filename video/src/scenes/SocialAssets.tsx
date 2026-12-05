import type React from "react";
import { AbsoluteFill } from "remotion";
import { Device } from "../components/Device";
import { AgendaCard, ParticipantsCard } from "../components/app/ControlPage";
import { OperatorPanel } from "../components/app/OperatorPanel";
import { ViewerScreen } from "../components/app/ViewerScreen";
import { makeT } from "../lib/i18n";
import { geistMono, geistSans } from "../lib/theme";

export type SocialAssetProps = { asset: "agenda" | "adjust" | "handover" };

/** Canvas size per asset, in composition px. Render with `--scale=2` for crisp PNGs. */
export const SOCIAL_ASSET_SIZES: Record<SocialAssetProps["asset"], { width: number; height: number }> = {
  agenda: { width: 760, height: 470 },
  adjust: { width: 920, height: 700 },
  handover: { width: 960, height: 500 },
};

const SEGMENT = "Keynote";

/**
 * Still images of real app surfaces for the social posts, with a transparent background so a design
 * can place them on any slide: the agenda, a +1 min adjustment mirrored on every screen, and the
 * "Give control" hand-over with the phone's "you've been made an operator" banner. Render one with
 * `npx remotion still SocialAssets out/<name>.png --props='{"asset":"agenda"}' --scale=2`.
 * No CSS filters (see Week2Reel): shadows come from the shared components' own box-shadows.
 */
export const SocialAssets: React.FC<SocialAssetProps> = ({ asset }) => {
  const t = makeT("en");
  return (
    <AbsoluteFill
      className="text-foreground antialiased"
      style={{ "--font-geist-sans": geistSans, "--font-geist-mono": geistMono, fontFamily: geistSans } as React.CSSProperties}
    >
      {asset === "agenda" && (
        <div className="p-4">
          <AgendaCard
            t={t}
            activeIndex={1}
            segments={[
              { name: "Welcome", durationMs: 5 * 60_000 },
              { name: "Keynote", durationMs: 20 * 60_000 },
              { name: "Panel discussion", durationMs: 15 * 60_000 },
              { name: "Q&A", durationMs: 10 * 60_000 },
            ]}
          />
        </div>
      )}

      {asset === "adjust" && (
        <>
          <div className="absolute w-full p-4" style={{ left: 0, top: 0 }}>
            <OperatorPanel t={t} timerName={SEGMENT} remainingMs={312_000} isRunning flash="plus" />
          </div>
          <Device kind="monitor" x={60} y={350} width={500} height={282} label="Stage screen">
            <ViewerScreen timerName={SEGMENT} remainingMs={312_000} liveLabel={t("connectionBadge", "live")} size={116} />
          </Device>
          <Device kind="phone" x={650} y={330} width={200} height={340} label="Phone">
            <ViewerScreen timerName={SEGMENT} remainingMs={312_000} liveLabel={t("connectionBadge", "live")} size={44} compact />
          </Device>
        </>
      )}

      {asset === "handover" && (
        <>
          <div className="absolute p-4" style={{ left: 0, top: 30, width: 580 }}>
            <ParticipantsCard
              t={t}
              rows={[
                { name: "Alex", operator: false },
                { name: "Sam", operator: false },
                { name: "Jordan", operator: true },
              ]}
            />
          </div>
          <Device kind="phone" x={640} y={10} width={290} height={440} label="Jordan">
            <ViewerScreen
              timerName={SEGMENT}
              remainingMs={270_000}
              liveLabel={t("connectionBadge", "live")}
              size={64}
              compact
              promotedLabel={t("screen", "promotedBanner")}
            />
          </Device>
        </>
      )}
    </AbsoluteFill>
  );
};
