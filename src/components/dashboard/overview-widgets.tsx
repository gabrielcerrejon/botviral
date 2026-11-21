import { Check } from "lucide-react";

export function PipelineStep({
  n,
  title,
  count,
  status,
  last = false,
}: {
  n: string;
  title: string;
  count: string;
  status: string;
  last?: boolean;
}) {
  return (
    <div className={`pipeline-step ${last ? "last" : ""}`}>
      <span className={`pipeline-node ${status}`}>
        {status === "done" ? <Check size={11} /> : n}
      </span>
      <span>
        <b>{title}</b>
        <small>{count}</small>
      </span>
      <i className={`pipeline-status ${status}`}>
        {status === "active"
          ? "● Live"
          : status === "working"
            ? "In progress"
            : status === "waiting"
              ? "Waiting"
              : "Complete"}
      </i>
    </div>
  );
}

export function MomentumChart() {
  return (
    <div className="chart">
      <div className="chart-y">
        <span>100k</span>
        <span>75k</span>
        <span>50k</span>
        <span>25k</span>
      </div>
      <svg
        viewBox="0 0 620 150"
        preserveAspectRatio="none"
        aria-label="Gráfico de interés de muestra"
      >
        <defs>
          <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#45e2d2" stopOpacity=".2" />
            <stop offset="1" stopColor="#45e2d2" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          className="chart-ref"
          d="M0 104 C42 98 49 112 81 99 S128 90 155 96 S203 100 226 88 S276 86 299 91 S339 82 372 87 S418 91 447 80 S487 86 516 76 S575 83 620 70"
        />
        <path
          className="chart-fill"
          d="M0 124 C27 123 36 110 62 118 S93 101 116 108 S146 115 171 95 S199 112 226 74 S260 89 285 79 S313 91 340 63 S367 76 390 52 S419 69 439 34 S465 61 490 40 S520 53 548 20 S580 31 620 6 L620 150 L0 150 Z"
        />
        <path
          className="chart-line"
          d="M0 124 C27 123 36 110 62 118 S93 101 116 108 S146 115 171 95 S199 112 226 74 S260 89 285 79 S313 91 340 63 S367 76 390 52 S419 69 439 34 S465 61 490 40 S520 53 548 20 S580 31 620 6"
        />
        <circle cx="548" cy="20" r="4" />
      </svg>
      <div className="chart-x">
        <span>00:00</span>
        <span>04:00</span>
        <span>08:00</span>
        <span>12:00</span>
        <span>16:00</span>
        <span>20:00</span>
        <span>NOW</span>
      </div>
    </div>
  );
}

