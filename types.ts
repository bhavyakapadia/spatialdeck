export enum Theme {
  CRYPTIX = 'Cryptix', // Dark, Neon, Glass, Monospace
  DREELIO = 'Dreelio', // Light, Soft, Rounded, Modern Sans
  FIZENS = 'Fizens',   // Professional, Navy/Slate, Serif headers, High Contrast
}

export interface ChartDataPoint {
  name: string;
  value: number;
  id?: string;
  secondary?: number;
}

// --- Data Pipeline Types ---

export type ColumnRole = 'date' | 'metric' | 'category' | 'identifier' | 'ignore';

export interface ColumnAnalysis {
  name: string;
  type: 'date' | 'number' | 'string' | 'unknown';
  role: ColumnRole;
  uniqueValues: number;
  sample: any;
  isValid: boolean;
}

export interface DatasetSchema {
  columns: ColumnAnalysis[];
  rowCount: number;
  dateRange?: { start: string; end: string };
}

export interface ComputedInsight {
  key: string; // "Total Revenue"
  value: string; // "$1.5M"
  change?: string; // "+5%"
}

export interface MetricDefinition {
  id: string; // e.g. "metric_revenue_sum"
  label: string; // e.g. "Total Revenue"
  sourceColumn: string;
  aggregation: 'sum' | 'count' | 'avg' | 'max' | 'distribution';
  value: number | string;
  format: 'currency' | 'number' | 'percent';
  explanation: string; // "Sum of Revenue column (12 rows)"
}

export type MetricRegistry = MetricDefinition[];

export interface ProcessingResult {
  success: boolean;
  cards: CardData[];
  rawData: any[];
  schema?: DatasetSchema;
  insights?: any[];
  registry?: MetricRegistry; // Added Registry
  error?: string; // General error message
  validationErrors?: string[]; // Specific validation issues
}

export enum CardType {
  OVERVIEW = 'overview',
  REVENUE = 'revenue',
  CUSTOMERS = 'customers',
  RISK = 'risk',
  REVIEW = 'review' // Added for Insight Summary
}

export interface CardData {
  id: string;
  type: CardType;
  title: string;
  subtitle: string;
  primaryMetric: string;
  trend: string;
  trendDirection: 'up' | 'down' | 'neutral';
  chartData: ChartDataPoint[];
  insight: string;
  isPlaceholder?: boolean;
}

export interface ThemeConfig {
  bg: string; // App background
  cardBg: string; // Card surface
  fontMain: string;
  fontHeader: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  borderRadius: string;
  shadow: string;
  border: string;
  chartColors: string[];
}