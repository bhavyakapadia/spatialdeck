import { CardData, CardType, Theme, ThemeConfig } from './types';

// --- PLACEHOLDER DATA FOR EMPTY STATE ---
// This deck MUST be used when no user data is present.
// It ensures the spatial stage is never empty.

export const PLACEHOLDER_DECK: CardData[] = [
  {
    id: 'ph-start',
    type: CardType.OVERVIEW,
    title: 'Performance Overview',
    subtitle: 'Revenue (USD) Trend',
    primaryMetric: '$1.5M',
    trend: '+400.0% vs Prev',
    trendDirection: 'up',
    chartData: [
      { name: 'Jan', value: 4000 },
      { name: 'Feb', value: 3000 },
      { name: 'Mar', value: 5000 },
      { name: 'Apr', value: 4500 },
      { name: 'May', value: 8000 },
      { name: 'Jun', value: 6000 },
      { name: 'Jul', value: 9000 },
      { name: 'Aug', value: 7500 },
      { name: 'Sep', value: 12000 }
    ],
    insight: 'Total Revenue (USD) accumulation reached 1.5M with a positive trajectory in the latest period.',
    isPlaceholder: false
  },
  {
    id: 'ph-client',
    type: CardType.REVENUE,
    title: 'Client Segment Composition',
    subtitle: 'Top Drivers by Revenue (USD)',
    primaryMetric: '900.0K',
    trend: '59% of Total',
    trendDirection: 'neutral',
    chartData: [
      { name: 'Enterprise', value: 900000 },
      { name: 'Mid-Market', value: 450000 },
      { name: 'SMB', value: 150000 }
    ],
    insight: 'Enterprise leads the composition, contributing 59% to the overall Revenue (USD).',
    isPlaceholder: false
  },
  {
    id: 'ph-velocity',
    type: CardType.CUSTOMERS,
    title: 'Active Users Velocity',
    subtitle: 'Recent Activity',
    primaryMetric: '2.7K',
    trend: 'Avg 1.3K',
    trendDirection: 'up',
    chartData: [
      { name: 'Mar', value: 1200 },
      { name: 'Apr', value: 1100 },
      { name: 'May', value: 1400 },
      { name: 'Jun', value: 1300 },
      { name: 'Jul', value: 2100 },
      { name: 'Aug', value: 1800 },
      { name: 'Sep', value: 2700 }
    ],
    insight: 'Activity across Active Users indicates stable throughput with an average of 1.3K per period.',
    isPlaceholder: false
  },
  {
    id: 'ph-status',
    type: CardType.RISK,
    title: 'Status Distribution',
    subtitle: 'Operational Health',
    primaryMetric: 'Low',
    trend: '0 Alerts',
    trendDirection: 'up', // Positive sentiment for Low risk
    chartData: [
      { name: 'Closed', value: 80 },
      { name: 'Active', value: 15 },
      { name: 'Pending', value: 5 }
    ],
    insight: 'Monitoring Status reveals 0 items requiring immediate attention within the current dataset.',
    isPlaceholder: false
  }
];

// --- THEME TOKENS ---

export const THEME_CONFIGS: Record<Theme, ThemeConfig> = {
  [Theme.CRYPTIX]: {
    bg: 'bg-black', // Deep void
    cardBg: 'bg-gray-900/60 backdrop-blur-xl',
    fontMain: 'font-mono', // JetBrains Mono
    fontHeader: 'font-mono',
    accent: 'text-cyan-400',
    textPrimary: 'text-gray-100',
    textSecondary: 'text-gray-400',
    borderRadius: 'rounded-none', // Sharp corners
    shadow: 'shadow-[0_0_40px_-10px_rgba(34,211,238,0.3)]', // Neon glow
    border: 'border border-cyan-500/30',
    chartColors: ['#22d3ee', '#c084fc', '#f472b6', '#818cf8']
  },
  [Theme.DREELIO]: {
    bg: 'bg-slate-50', // Clean light
    cardBg: 'bg-white/90 backdrop-blur-md',
    fontMain: 'font-sans', // Inter / Outfit
    fontHeader: 'font-sans',
    accent: 'text-indigo-600',
    textPrimary: 'text-slate-800',
    textSecondary: 'text-slate-500',
    borderRadius: 'rounded-[2.5rem]', // Super soft
    shadow: 'shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)]', // Soft diffusion
    border: 'border border-white/50',
    chartColors: ['#4f46e5', '#818cf8', '#c7d2fe', '#e0e7ff']
  },
  [Theme.FIZENS]: {
    bg: 'bg-slate-900', // Professional Navy
    cardBg: 'bg-slate-800', // Solid, weighty
    fontMain: 'font-sans', // Inter
    fontHeader: 'font-serif', // Playfair Display
    accent: 'text-emerald-400',
    textPrimary: 'text-slate-50',
    textSecondary: 'text-slate-400',
    borderRadius: 'rounded-lg', // Standard professional
    shadow: 'shadow-2xl',
    border: 'border-t-4 border-emerald-500', // Top border accent
    chartColors: ['#34d399', '#f59e0b', '#60a5fa', '#94a3b8']
  }
};