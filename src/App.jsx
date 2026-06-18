import { useState, useEffect, useRef } from "react";
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const portfolioData = [
  { month: "Jan", value: 84200, benchmark: 80000 },
  { month: "Feb", value: 89100, benchmark: 81200 },
  { month: "Mar", value: 86500, benchmark: 79800 },
  { month: "Apr", value: 93400, benchmark: 83500 },
  { month: "May", value: 97800, benchmark: 85200 },
  { month: "Jun", value: 103200, benchmark: 87100 },
  { month: "Jul", value: 99600, benchmark: 86400 },
  { month: "Aug", value: 108700, benchmark: 89700 },
  { month: "Sep", value: 114300, benchmark: 91200 },
  { month: "Oct", value: 119800, benchmark: 93600 },
  { month: "Nov", value: 124500, benchmark: 96100 },
  { month: "Dec", value: 131200, benchmark: 98400 },
];

const sectorData = [
  { name: "Technology", value: 34, color: "#C8FF00" },
  { name: "Healthcare", value: 18, color: "#00E5A0" },
  { name: "Financials", value: 15, color: "#FF6B35" },
  { name: "Consumer", value: 13, color: "#7C9EFF" },
  { name: "Energy", value: 11, color: "#FF3D71" },
  { name: "Other", value: 9, color: "#9B59B6" },
];

const holdings = [
  { ticker: "NVDA", name: "NVIDIA Corp", weight: "12.4%", gainLoss: "+48.2%", value: "$16,269", beta: "1.82" },
  { ticker: "MSFT", name: "Microsoft Corp", weight: "10.1%", gainLoss: "+22.7%", value: "$13,251", beta: "0.91" },
  { ticker: "AMZN", name: "Amazon.com Inc", weight: "8.7%", gainLoss: "+31.5%", value: "$11,414", beta: "1.14" },
  { ticker: "UNH",  name: "UnitedHealth Group", weight: "6.2%", gainLoss: "+11.3%", value: "$8,134", beta: "0.57" },
  { ticker: "JPM",  name: "JPMorgan Chase", weight: "5.8%", gainLoss: "+19.6%", value: "$7,610", beta: "1.06" },
];

const riskMetrics = [
  { label: "Sharpe Ratio", value: "1.84", sub: "vs 1.12 benchmark" },
  { label: "Max Drawdown", value: "-8.3%", sub: "vs -14.1% benchmark" },
  { label: "Beta", value: "0.97", sub: "near market neutral" },
  { label: "Alpha (ann.)", value: "+6.2%", sub: "risk-adjusted excess" },
];

const monthlyReturns = [
  { month: "J", ret: 3.1 }, { month: "F", ret: 5.8 }, { month: "M", ret: -3.0 },
  { month: "A", ret: 7.9 }, { month: "M", ret: 4.7 }, { month: "J", ret: 5.5 },
  { month: "J", ret: -3.5 }, { month: "A", ret: 9.2 }, { month: "S", ret: 5.2 },
  { month: "O", ret: 4.8 }, { month: "N", ret: 3.9 }, { month: "D", ret: 5.4 },
];

function AnimatedNumber({ value, prefix = "", suffix = "", duration = 1500 }) {
  const [display, setDisplay] = useState(0);
  const start = useRef(null);
  const target = parseFloat(value.replace(/[^0-9.]/g, "")) || 0;

  useEffect(() => {
    let frame;
    const step = (ts) => {
      if (!start.current) start.current = ts;
      const progress = Math.min((ts - start.current) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(eased * target);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  const formatted = value.includes(",")
    ? Math.round(display).toLocaleString()
    : display.toFixed(1);

  return <span>{prefix}{formatted}{suffix}</span>;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: "#0D0D0D",
        border: "1px solid #2A2A2A",
        padding: "10px 14px",
        borderRadius: "6px",
        fontSize: "12px",
        fontFamily: "'DM Mono', monospace",
      }}>
        <p style={{ color: "#888", marginBottom: 4 }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, margin: "2px 0" }}>
            {p.name}: ${p.value?.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function FinanceDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [hovered, setHovered] = useState(null);
  const totalReturn = (((131200 - 84200) / 84200) * 100).toFixed(1);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#080808",
      color: "#E8E8E8",
      fontFamily: "'DM Sans', sans-serif",
      padding: "0",
      overflowX: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&family=Space+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #111; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
        .tab-btn { transition: all 0.2s ease; }
        .tab-btn:hover { color: #C8FF00 !important; }
        .row-hover:hover { background: #141414 !important; }
        .metric-card { transition: all 0.25s ease; }
        .metric-card:hover { transform: translateY(-2px); border-color: #C8FF00 !important; }
        .holding-row { transition: background 0.15s; }
        .badge-pos { background: rgba(200,255,0,0.12); color: #C8FF00; }
        .badge-neg { background: rgba(255,61,113,0.12); color: #FF3D71; }
      `}</style>

      {/* Header */}
      <div style={{
        borderBottom: "1px solid #1A1A1A",
        padding: "20px 32px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#080808",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{
            width: "32px", height: "32px",
            background: "#C8FF00",
            borderRadius: "6px",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <span style={{ color: "#080808", fontSize: "14px", fontWeight: 700, fontFamily: "'Space Mono', monospace" }}>Σ</span>
          </div>
          <div>
            <div style={{ fontSize: "13px", fontWeight: 600, letterSpacing: "0.08em", color: "#E8E8E8" }}>APEX CAPITAL</div>
            <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace", letterSpacing: "0.05em" }}>QUANTITATIVE EQUITY PORTFOLIO</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{
            width: "7px", height: "7px",
            background: "#C8FF00",
            borderRadius: "50%",
            animation: "pulse 2s infinite",
            boxShadow: "0 0 8px #C8FF00",
          }} />
          <span style={{ fontSize: "11px", color: "#888", fontFamily: "'DM Mono', monospace" }}>LIVE · FY2024</span>
        </div>
        <style>{`@keyframes pulse { 0%,100%{opacity:1}50%{opacity:.4} }`}</style>
      </div>

      <div style={{ padding: "28px 32px", maxWidth: "1100px", margin: "0 auto" }}>

        {/* KPI Row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "28px" }}>
          {[
            { label: "Portfolio Value", value: "$131,200", raw: "131,200", prefix: "$", isMain: true },
            { label: "Total Return", value: `+${totalReturn}%`, raw: totalReturn, prefix: "+", suffix: "%", positive: true },
            { label: "vs. S&P 500", value: "+22.4%", raw: "22.4", prefix: "+", suffix: "%", positive: true },
            { label: "Ann. Volatility", value: "13.7%", raw: "13.7", suffix: "%" },
          ].map((kpi, i) => (
            <div key={i} className="metric-card" style={{
              background: kpi.isMain ? "#0F1A00" : "#0D0D0D",
              border: `1px solid ${kpi.isMain ? "#3A5000" : "#1E1E1E"}`,
              borderRadius: "10px",
              padding: "18px 20px",
            }}>
              <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace", marginBottom: "8px", letterSpacing: "0.06em" }}>
                {kpi.label.toUpperCase()}
              </div>
              <div style={{
                fontSize: "22px",
                fontWeight: 600,
                color: kpi.isMain ? "#C8FF00" : kpi.positive ? "#00E5A0" : "#E8E8E8",
                fontFamily: "'Space Mono', monospace",
                letterSpacing: "-0.02em",
              }}>
                <AnimatedNumber value={kpi.raw} prefix={kpi.prefix || ""} suffix={kpi.suffix || ""} />
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: "4px", marginBottom: "24px", borderBottom: "1px solid #1A1A1A", paddingBottom: "0" }}>
          {["overview", "holdings", "risk", "attribution"].map(tab => (
            <button key={tab} className="tab-btn" onClick={() => setActiveTab(tab)} style={{
              background: "none", border: "none", cursor: "pointer",
              padding: "10px 18px",
              fontSize: "12px",
              fontWeight: 500,
              fontFamily: "'DM Sans', sans-serif",
              color: activeTab === tab ? "#C8FF00" : "#555",
              borderBottom: activeTab === tab ? "2px solid #C8FF00" : "2px solid transparent",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              marginBottom: "-1px",
              transition: "all 0.2s",
            }}>
              {tab}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "16px" }}>
            {/* Main Chart */}
            <div style={{
              background: "#0D0D0D",
              border: "1px solid #1E1E1E",
              borderRadius: "10px",
              padding: "24px",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
                <div>
                  <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", marginBottom: "6px" }}>PORTFOLIO PERFORMANCE</div>
                  <div style={{ fontSize: "13px", color: "#888" }}>FY2024 · vs. S&P 500 Benchmark</div>
                </div>
                <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "12px", height: "2px", background: "#C8FF00" }} />
                    <span style={{ fontSize: "11px", color: "#666", fontFamily: "'DM Mono', monospace" }}>Portfolio</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "12px", height: "2px", background: "#333", borderTop: "1px dashed #555" }} />
                    <span style={{ fontSize: "11px", color: "#666", fontFamily: "'DM Mono', monospace" }}>Benchmark</span>
                  </div>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={portfolioData}>
                  <defs>
                    <linearGradient id="portGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C8FF00" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#C8FF00" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" tick={{ fill: "#555", fontSize: 11, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#555", fontSize: 10, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="value" stroke="#C8FF00" strokeWidth={2} fill="url(#portGrad)" name="Portfolio" dot={false} />
                  <Line type="monotone" dataKey="benchmark" stroke="#333" strokeWidth={1.5} strokeDasharray="4 3" name="Benchmark" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Sector Allocation */}
            <div style={{
              background: "#0D0D0D",
              border: "1px solid #1E1E1E",
              borderRadius: "10px",
              padding: "24px",
            }}>
              <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", marginBottom: "20px" }}>SECTOR ALLOCATION</div>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie
                    data={sectorData}
                    cx="50%" cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {sectorData.map((s, i) => (
                      <Cell key={i} fill={s.color} opacity={hovered === null || hovered === i ? 1 : 0.3}
                        onMouseEnter={() => setHovered(i)}
                        onMouseLeave={() => setHovered(null)} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }}>
                {sectorData.map((s, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div style={{ width: "8px", height: "8px", borderRadius: "2px", background: s.color }} />
                      <span style={{ fontSize: "12px", color: hovered === i ? "#E8E8E8" : "#777" }}>{s.name}</span>
                    </div>
                    <span style={{ fontSize: "12px", fontFamily: "'DM Mono', monospace", color: hovered === i ? s.color : "#555" }}>{s.value}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Monthly Returns Bar Chart */}
            <div style={{
              background: "#0D0D0D",
              border: "1px solid #1E1E1E",
              borderRadius: "10px",
              padding: "24px",
            }}>
              <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", marginBottom: "20px" }}>MONTHLY RETURNS (%)</div>
              <ResponsiveContainer width="100%" height={130}>
                <BarChart data={monthlyReturns} barSize={18}>
                  <XAxis dataKey="month" tick={{ fill: "#555", fontSize: 11, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#555", fontSize: 10, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                  <Tooltip formatter={(v) => [`${v}%`, "Return"]} contentStyle={{ background: "#0D0D0D", border: "1px solid #2A2A2A", borderRadius: 6, fontFamily: "'DM Mono', monospace", fontSize: 12 }} />
                  <Bar dataKey="ret" radius={[3, 3, 0, 0]}>
                    {monthlyReturns.map((m, i) => (
                      <Cell key={i} fill={m.ret >= 0 ? "#C8FF00" : "#FF3D71"} opacity={0.85} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Risk Metrics */}
            <div style={{
              background: "#0D0D0D",
              border: "1px solid #1E1E1E",
              borderRadius: "10px",
              padding: "24px",
            }}>
              <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", marginBottom: "20px" }}>KEY METRICS</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {riskMetrics.map((m, i) => (
                  <div key={i}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "4px" }}>
                      <span style={{ fontSize: "12px", color: "#666" }}>{m.label}</span>
                      <span style={{ fontFamily: "'Space Mono', monospace", fontSize: "14px", color: m.value.startsWith("+") ? "#C8FF00" : "#E8E8E8" }}>{m.value}</span>
                    </div>
                    <div style={{ fontSize: "11px", color: "#444", fontFamily: "'DM Mono', monospace" }}>{m.sub}</div>
                    <div style={{ height: "1px", background: "#1A1A1A", marginTop: "14px" }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* HOLDINGS TAB */}
        {activeTab === "holdings" && (
          <div style={{
            background: "#0D0D0D",
            border: "1px solid #1E1E1E",
            borderRadius: "10px",
            overflow: "hidden",
          }}>
            <div style={{ padding: "20px 24px", borderBottom: "1px solid #1A1A1A", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em" }}>TOP HOLDINGS · 5 OF 47 POSITIONS</div>
              <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace" }}>Total AUM: $131,200</div>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #1A1A1A" }}>
                  {["Ticker", "Company", "Weight", "P&L", "Market Value", "Beta"].map(h => (
                    <th key={h} style={{ padding: "12px 20px", textAlign: "left", fontSize: "10px", color: "#444", fontFamily: "'DM Mono', monospace", fontWeight: 500, letterSpacing: "0.08em" }}>
                      {h.toUpperCase()}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {holdings.map((h, i) => (
                  <tr key={i} className="holding-row" style={{ borderBottom: "1px solid #141414", cursor: "default" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#121212"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                    <td style={{ padding: "14px 20px" }}>
                      <span style={{
                        background: "#161600", color: "#C8FF00",
                        padding: "3px 8px", borderRadius: "4px",
                        fontFamily: "'Space Mono', monospace", fontSize: "12px", fontWeight: 700,
                        border: "1px solid #2A2A00",
                      }}>{h.ticker}</span>
                    </td>
                    <td style={{ padding: "14px 20px", fontSize: "13px", color: "#999" }}>{h.name}</td>
                    <td style={{ padding: "14px 20px", fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#E8E8E8" }}>{h.weight}</td>
                    <td style={{ padding: "14px 20px" }}>
                      <span className="badge-pos" style={{ padding: "3px 8px", borderRadius: "4px", fontFamily: "'DM Mono', monospace", fontSize: "12px" }}>
                        {h.gainLoss}
                      </span>
                    </td>
                    <td style={{ padding: "14px 20px", fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#E8E8E8" }}>{h.value}</td>
                    <td style={{ padding: "14px 20px", fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#888" }}>{h.beta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* RISK TAB */}
        {activeTab === "risk" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            {[
              { label: "Value at Risk (95%)", value: "-$2,847", sub: "1-day 95% confidence interval", color: "#FF3D71" },
              { label: "Sharpe Ratio", value: "1.84", sub: "Annualized risk-adjusted return", color: "#C8FF00" },
              { label: "Sortino Ratio", value: "2.41", sub: "Downside deviation adjusted", color: "#00E5A0" },
              { label: "Calmar Ratio", value: "6.72", sub: "Return / Max drawdown", color: "#7C9EFF" },
              { label: "Information Ratio", value: "1.19", sub: "Active return / tracking error", color: "#C8FF00" },
              { label: "Tracking Error", value: "5.2%", sub: "Annualized standard deviation", color: "#FF6B35" },
            ].map((m, i) => (
              <div key={i} className="metric-card" style={{
                background: "#0D0D0D",
                border: "1px solid #1E1E1E",
                borderRadius: "10px",
                padding: "24px",
              }}>
                <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", marginBottom: "12px" }}>{m.label.toUpperCase()}</div>
                <div style={{ fontSize: "28px", fontFamily: "'Space Mono', monospace", color: m.color, marginBottom: "8px", letterSpacing: "-0.02em" }}>{m.value}</div>
                <div style={{ fontSize: "12px", color: "#555" }}>{m.sub}</div>
              </div>
            ))}
          </div>
        )}

        {/* ATTRIBUTION TAB */}
        {activeTab === "attribution" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "16px" }}>
            <div style={{
              background: "#0D0D0D",
              border: "1px solid #1E1E1E",
              borderRadius: "10px",
              padding: "24px",
            }}>
              <div style={{ fontSize: "11px", color: "#555", fontFamily: "'DM Mono', monospace", letterSpacing: "0.06em", marginBottom: "20px" }}>RETURN ATTRIBUTION ANALYSIS</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {[
                  { factor: "Stock Selection", contribution: "+8.4%", bar: 84 },
                  { factor: "Sector Allocation", contribution: "+3.1%", bar: 31 },
                  { factor: "Market Timing", contribution: "+1.7%", bar: 17 },
                  { factor: "Currency Effect", contribution: "+0.3%", bar: 3 },
                  { factor: "Transaction Costs", contribution: "-0.8%", bar: -8, neg: true },
                  { factor: "Management Fees", contribution: "-0.5%", bar: -5, neg: true },
                ].map((f, i) => (
                  <div key={i}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <span style={{ fontSize: "13px", color: "#999" }}>{f.factor}</span>
                      <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: f.neg ? "#FF3D71" : "#C8FF00" }}>{f.contribution}</span>
                    </div>
                    <div style={{ height: "6px", background: "#141414", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{
                        height: "100%",
                        width: `${Math.abs(f.bar)}%`,
                        background: f.neg ? "#FF3D71" : "#C8FF00",
                        borderRadius: "3px",
                        transition: "width 1s ease",
                        opacity: 0.7,
                      }} />
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: "24px", paddingTop: "20px", borderTop: "1px solid #1A1A1A", display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: "13px", color: "#888", fontWeight: 500 }}>Total Active Return</span>
                <span style={{ fontFamily: "'Space Mono', monospace", fontSize: "16px", color: "#C8FF00" }}>+12.2%</span>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{
          marginTop: "28px",
          paddingTop: "20px",
          borderTop: "1px solid #141414",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}>
          <span style={{ fontSize: "11px", color: "#333", fontFamily: "'DM Mono', monospace" }}>
            BUILT WITH REACT · RECHARTS · SIMULATED DATA FOR PORTFOLIO DEMONSTRATION
          </span>
          <span style={{ fontSize: "11px", color: "#333", fontFamily: "'DM Mono', monospace" }}>
            FY2024 · APEX CAPITAL
          </span>
        </div>
      </div>
    </div>
  );
}