// Narration caption band + fake pointer. Ported from mailAutopilotForFS
// (src/components/demo/Tooltip.tsx, FakeCursor.tsx) with plain CSS transitions
// instead of framer-motion to keep IntakeMe's dependency list lean.
import { useDemoStore } from "../../demo/demoStore.ts";

/** Height reserved for the playback bar. */
const BAND = 92;
/** Tallest caption we render. */
const BAND_MAX = 150;

function Tooltip({ text, position }: { text: string; position: { x: number; y: number } }) {
  const highlight = useDemoStore((s) => s.highlight);
  if (!text) return null;
  const floor = window.innerHeight - BAND - BAND_MAX - 24;
  let style: { top?: number; bottom?: number } = { bottom: BAND };
  const subject = highlight ? highlight.rect : { ...position, h: 0 };
  if (subject.y + subject.h > floor) {
    const above = subject.y - BAND_MAX - 16;
    style = above >= 56 ? { top: above } : { top: Math.min(subject.y + subject.h + 12, floor) };
  }
  return (
    <div
      key={text}
      className="demo-caption pointer-events-none fixed left-1/2 z-[9998] w-[min(740px,92vw)] rounded-2xl bg-brand-950/95 px-5 py-3 text-center text-[16px] font-medium leading-relaxed text-white shadow-2xl ring-1 ring-white/10 backdrop-blur"
      style={style}
      data-demo="demo.caption"
    >
      {text}
    </div>
  );
}

export function FakeCursor() {
  const visible = useDemoStore((s) => s.visible);
  const position = useDemoStore((s) => s.cursor);
  const clicking = useDemoStore((s) => s.clicking);
  const tooltip = useDemoStore((s) => s.tooltip);
  const agenda = useDemoStore((s) => s.agendaScriptId);

  if (!visible || agenda) return null;

  return (
    <>
      <Tooltip text={tooltip} position={position} />
      <div
        className="demo-cursor pointer-events-none fixed left-0 top-0 z-[9999]"
        data-demo="demo.cursor"
        style={{
          transform: `translate(${position.x}px, ${position.y}px) scale(${clicking ? 0.76 : 1})`,
        }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ marginLeft: -11, marginTop: -13 }}>
          <path
            d="M4 2L20 10.6667L12 13L10 21L4 2Z"
            fill="white"
            stroke="#0a2421"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
        {clicking && <span className="demo-click-ring" />}
      </div>
    </>
  );
}
