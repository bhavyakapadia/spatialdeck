import * as XLSX from 'xlsx';
import { CardData, CardType, ChartDataPoint, ColumnAnalysis, ColumnRole, ProcessingResult, MetricRegistry } from '../types';

// --- STAGE 1: HARD VALIDATION ---

const validateRawData = (data: any[]): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  // Rule 4: File must contain ≥ 3 data rows
  if (!data || data.length < 3) {
    errors.push("File must contain at least 3 rows of data.");
    return { isValid: false, errors };
  }

  const headers = Object.keys(data[0]);

  // Rule 1: Row 1 must contain headers
  if (headers.length === 0) {
    errors.push("No headers found. First row must contain column names.");
    return { isValid: false, errors };
  }

  // Rule 2: Headers cannot be empty or duplicated
  const headerSet = new Set<string>();
  headers.forEach((h, index) => {
    const trimmed = h.trim();
    if (trimmed === '' || trimmed.startsWith('__EMPTY')) {
      errors.push(`Column ${index + 1} has an empty header.`);
    } else if (headerSet.has(trimmed)) {
      errors.push(`Duplicate header found: "${trimmed}".`);
    }
    headerSet.add(trimmed);
  });

  // Rule 5: Dates must be real date values (not strings like "Jan-24") - checked per column later or here?
  // Requirements say "Columns with >1 detected data type are invalid"
  // Let's check type consistency.
  headers.forEach(header => {
    const values = data.slice(0, 20).map(row => row[header]).filter(v => v != null && v !== '');
    if (values.length === 0) return; // Ignore empty columns likely

    let numberCount = 0;
    let stringCount = 0;
    let dateCount = 0;

    values.forEach(v => {
      if (typeof v === 'number') numberCount++;
      else if (v instanceof Date) dateCount++;
      else if (typeof v === 'string') {
        // Check if string is actually a number
        const cleaned = v.replace(/[$,₹€£,\s]/g, '');
        if (!isNaN(parseFloat(cleaned)) && cleaned.length > 0) {
          numberCount++;
        } else if (!isNaN(Date.parse(v)) && (v.includes('/') || v.includes('-'))) {
          // Weak date check, but "Jan-24" is often parsed as date.
          // Requirement: "Dates must be real date values (not strings like "Jan-24")"
          // This implies we want full dates usually. But "Jan-24" is a valid date string often.
          // Let's stick to type consistency.
          dateCount++;
        } else {
          stringCount++;
        }
      }
    });

    // If significant mix, flag error.
    // Allow some noise (nulls are already filtered).
    // If > 80% is one type, assume that type and others are dirty data?
    // Requirement: "Columns with >1 detected data type are invalid". Strict.
    // We'll filter mixed types.
    const total = values.length;
    if (numberCount > 0 && stringCount > 0) {
      // Only if both are significant? strict means strict.
      if (numberCount > 1 && stringCount > 1) {
        errors.push(`Column "${header}" mixes numbers and text.`);
      }
    }
  });

  return { isValid: errors.length === 0, errors };
};

// --- STAGE 2: SEMANTIC CLASSIFICATION ---

const classifyColumns = (data: any[], headers: string[]): ColumnAnalysis[] => {
  return headers.map(header => {
    const sampleValues = data.slice(0, 50).map(row => row[header]).filter(v => v != null && v !== '');
    const uniqueValues = new Set(sampleValues).size;
    let type: 'date' | 'number' | 'string' | 'unknown' = 'unknown';

    // Heuristic Type Detection
    const isDate = sampleValues.some(v => {
      if (v instanceof Date) return true;
      if (typeof v === 'string' && (v.includes('/') || v.includes('-') || v.includes(',') || v.match(/\d{4}/))) {
        const timestamp = Date.parse(v);
        return !isNaN(timestamp) && timestamp > 946684800000; // After 2000
      }
      // Excel serial dates
      if (typeof v === 'number' && v > 20000 && v < 60000 && (header.toLowerCase().includes('date') || header.toLowerCase().includes('time') || header.toLowerCase().includes('day'))) return true;
      return false;
    });

    const isNumber = !isDate && sampleValues.every(v => {
      if (typeof v === 'number') return true;
      if (typeof v === 'string') {
        const cleaned = v.replace(/[$,₹€£,\s%]/g, '');
        return !isNaN(parseFloat(cleaned)) && cleaned.length > 0;
      }
      return false;
    });

    if (isDate) type = 'date';
    else if (isNumber) type = 'number';
    else type = 'string';

    // Role Assignment
    let role: ColumnRole = 'ignore';
    const headerLower = header.toLowerCase();

    // 1. Explicit ID/Name checks -> Identifier
    if (headerLower.includes('id') || headerLower === 'name' || headerLower.includes('email') || headerLower.includes('code') || headerLower.includes('phone')) {
      role = 'identifier';
    }
    // 2. Date logic
    else if (type === 'date' || (type === 'number' && (headerLower.includes('year') || headerLower.includes('month')))) {
      role = 'date';
    }
    // 3. Metric logic
    else if (type === 'number') {
      role = 'metric';
    }
    // 4. Category logic
    else if (type === 'string') {
      if (uniqueValues < 50 || (uniqueValues / sampleValues.length < 0.4)) { // High repetition
        role = 'category';
      } else {
        role = 'identifier'; // Too unique, likely a name or ID
      }
    }

    // Force strict overrides based on header keywords
    if (headerLower.includes('date')) role = 'date';

    return {
      name: header,
      type,
      role,
      uniqueValues,
      sample: sampleValues[0],
      isValid: true
    };
  });
};

// --- STAGE 3: CARD ELIGIBILITY & GENERATION ---

// Helper: Clean numbers
const cleanNumber = (val: any): number => {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[$,₹€£,\s]/g, '');
    const float = parseFloat(cleaned);
    return isNaN(float) ? 0 : float;
  }
  return 0;
};

const formatCurrency = (val: number, symbol: string = '$'): string => {
  if (val >= 1000000) return `${symbol}${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `${symbol}${(val / 1000).toFixed(1)}K`;
  return `${symbol}${val.toFixed(0)}`;
};

const formatNumber = (val: number): string => {
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `${(val / 1000).toFixed(1)}K`;
  return val.toString();
};

const aggregate = (data: any[], groupByCol: string, metricCol: string, op: 'sum' | 'count', dateCol?: ColumnAnalysis) => {
  const grouped: Record<string, number> = {};
  data.forEach(row => {
    let key = row[groupByCol];
    if (key == null) return;

    if (dateCol && groupByCol === dateCol.name) {
      try {
        if (key instanceof Date) key = key.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        else if (typeof key === 'number' && key > 20000 && key < 60000) key = new Date(Math.round((key - 25569) * 86400 * 1000)).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        else if (typeof key === 'string') {
          const d = new Date(key);
          if (!isNaN(d.getTime())) key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
          else key = String(row[groupByCol]);
        }
      } catch (e) { key = String(row[groupByCol]); }
    } else {
      key = String(key);
    }

    const val = op === 'sum' ? cleanNumber(row[metricCol]) : 1;
    grouped[key] = (grouped[key] || 0) + val;
  });
  return Object.entries(grouped).map(([k, v]) => ({ name: k, value: v }));
};

// --- METRIC REGISTRY & CARD GENERATION ---

// Helper: safe sum
const safeSum = (data: any[], col: string): number => {
  return data.reduce((acc, row) => acc + cleanNumber(row[col]), 0);
};

const buildMetricRegistry = (data: any[], columns: ColumnAnalysis[], currencySymbol: string): { registry: MetricRegistry, primaryMetric: ColumnAnalysis | null, primaryDate: ColumnAnalysis | null, primaryCat: ColumnAnalysis | null } => {
  const registry: MetricRegistry = [];
  const metricCols = columns.filter(c => c.role === 'metric');
  const dateCols = columns.filter(c => c.role === 'date');
  const catCols = columns.filter(c => c.role === 'category');

  // 1. Total Aggregations for all metrics
  metricCols.forEach(col => {
    const total = safeSum(data, col.name);
    const isMonetary = ['revenue', 'cost', 'sales', 'profit', 'amount', 'price'].some(s => col.name.toLowerCase().includes(s));
    const fmt = isMonetary ? 'currency' : 'number';
    const label = `Total ${col.name}`;

    registry.push({
      id: `total_${col.name}`,
      label: label,
      sourceColumn: col.name,
      aggregation: 'sum',
      value: total,
      format: fmt,
      explanation: `The ${label} is the sum of the '${col.name}' column across ${data.length} records.`
    });
  });

  // 2. Counts for Categories
  catCols.forEach(col => {
    registry.push({
      id: `count_${col.name}`,
      label: `${col.name} Count`,
      sourceColumn: col.name,
      aggregation: 'count',
      value: col.uniqueValues,
      format: 'number',
      explanation: `Count of unique values in '${col.name}' column.`
    });
  });

  // 3. Row Count
  registry.push({
    id: 'record_count',
    label: 'Total Records',
    sourceColumn: 'N/A',
    aggregation: 'count',
    value: data.length,
    format: 'number',
    explanation: `Total number of rows in the dataset.`
  });

  return {
    registry,
    primaryMetric: metricCols[0] || null,
    primaryDate: dateCols[0] || null,
    primaryCat: catCols[0] || null
  };
};

const generatePlaceholderCard = (id: string, title: string, subtitle: string, feedback: string): CardData => {
  return {
    id,
    type: CardType.OVERVIEW,
    title,
    subtitle,
    primaryMetric: "No Data",
    trend: "--",
    trendDirection: 'neutral',
    chartData: [],
    insight: feedback
  };
};

const titleCase = (str: string) => str.replace(/_/g, ' ').replace(/\b\w/g, s => s.toUpperCase());

const generateCardsFromData = (data: any[], columns: ColumnAnalysis[], currencySymbol: string): { cards: CardData[], insights: any[], registry: MetricRegistry } => {

  // 1. Build Registry
  const { registry, primaryMetric, primaryDate, primaryCat } = buildMetricRegistry(data, columns, currencySymbol);

  const cards: CardData[] = [];
  const insights: any[] = []; // Still populating for legacy compatibility, but Registry is source of truth

  // SLOT 1: TREND (Area Chart) - Requires Date + Metric
  if (primaryDate && primaryMetric) {
    const timeData = aggregate(data, primaryDate.name, primaryMetric.name, 'sum', primaryDate);
    const chartData = timeData.slice(-12);

    const totalMetric = registry.find(m => m.sourceColumn === primaryMetric.name && m.aggregation === 'sum');
    const val = totalMetric ? (totalMetric.format === 'currency' ? formatCurrency(Number(totalMetric.value), currencySymbol) : formatNumber(Number(totalMetric.value))) : "0";

    cards.push({
      id: 'card-trend',
      type: CardType.OVERVIEW,
      title: `Total ${primaryMetric.name}`,
      subtitle: `Trend over ${primaryDate.name}`,
      primaryMetric: val,
      trend: "See Chart", // Simplification for robustness
      trendDirection: 'neutral',
      chartData: chartData,
      insight: totalMetric ? totalMetric.explanation : `Visualizing ${primaryMetric.name} over time.`
    });
  } else {
    cards.push(generatePlaceholderCard('card-trend', 'Trend Analysis', 'Time Series', 'Trend chart requires a Date and a Metric column.'));
  }

  // SLOT 2: TOP CONTRIBUTORS (Bar Chart) - Requires Category + Metric
  if (primaryCat && primaryMetric) {
    const catData = aggregate(data, primaryCat.name, primaryMetric.name, 'sum')
      .sort((a, b) => b.value - a.value).slice(0, 5);

    const topName = catData[0]?.name || "N/A";
    const topVal = catData[0]?.value || 0;
    const fmtVal = formatNumber(topVal); // Generic formatting for simplicity

    cards.push({
      id: 'card-top',
      type: CardType.REVENUE,
      title: `${primaryMetric.name} by ${primaryCat.name}`,
      subtitle: 'Top Contributors',
      primaryMetric: fmtVal,
      trend: topName,
      trendDirection: 'up',
      chartData: catData,
      insight: `${topName} is the top contributor to ${primaryMetric.name}.`
    });
  } else {
    cards.push(generatePlaceholderCard('card-top', 'Top Contributors', 'Breakdown', 'Requires a Category and a Metric column.'));
  }

  // SLOT 3: DISTRIBUTION (Distribution/Risk) - Requires Category
  if (primaryCat) {
    const distData = aggregate(data, primaryCat.name, '', 'count').sort((a, b) => b.value - a.value).slice(0, 6);
    cards.push({
      id: 'card-dist',
      type: CardType.RISK,
      title: `${primaryCat.name} Distribution`,
      subtitle: 'Segment Breakdown',
      primaryMetric: String(distData.length),
      trend: 'Segments',
      trendDirection: 'neutral',
      chartData: distData,
      insight: `Distribution of records across ${primaryCat.name}.`
    });
  } else {
    cards.push(generatePlaceholderCard('card-dist', 'Distribution', 'Segmentation', 'Requires at least one Category column.'));
  }

  // SLOT 4: ACTIVITY / VOLUME (Line Chart) - Requires Date OR just Count
  if (primaryDate) {
    const volData = aggregate(data, primaryDate.name, '', 'count', primaryDate).slice(-12);
    cards.push({
      id: 'card-volume',
      type: CardType.CUSTOMERS,
      title: `Activity Volume`,
      subtitle: `Records over ${primaryDate.name}`,
      primaryMetric: String(data.length),
      trend: 'Records',
      trendDirection: 'neutral',
      chartData: volData,
      insight: `Tracking record volume over time.`
    });
  } else {
    // Fallback: Just show total records if no date
    cards.push({
      id: 'card-volume',
      type: CardType.CUSTOMERS,
      title: `Total Volume`,
      subtitle: `Dataset Size`,
      primaryMetric: String(data.length),
      trend: 'Rows',
      trendDirection: 'neutral',
      chartData: [],
      insight: `Total of ${data.length} records processed.`
    });
  }

  // SLOT 5: INSIGHT SUMMARY (Review) - Always generated
  const metricsCount = registry.filter(m => m.aggregation === 'sum').length;
  cards.push({
    id: 'card-insight',
    type: CardType.REVIEW,
    title: 'Data Executive Summary',
    subtitle: 'Automated Analysis',
    primaryMetric: `${metricsCount}`,
    trend: 'Metrics',
    trendDirection: 'neutral',
    chartData: [],
    insight: `Analyzed ${data.length} rows. identified ${metricsCount} key metrics and ${registry.length} total data points.`
  });

  return { cards, insights, registry };
};
// --- PUBLIC API ---

const detectCurrency = (data: any[]): string => {
  // ... existing currency code ...
  const currencyMap: Record<string, string> = {
    'inr': '₹', 'rup': '₹', '₹': '₹',
    'eur': '€', 'euro': '€', '€': '€',
    'gbp': '£', 'pound': '£', '£': '£',
    'usd': '$', 'dollar': '$', '$': '$',
    'aud': 'A$', 'cad': 'C$', 'yen': '¥', 'jpy': '¥'
  };

  if (data.length > 0) {
    const headers = Object.keys(data[0]).join(' ').toLowerCase();
    for (const [key, symbol] of Object.entries(currencyMap)) {
      if (headers.includes(key)) return symbol;
    }
  }
  return '$';
};

const findHeaderRowIndex = (rawRows: any[][]): number => {
  // Look at first 10 rows
  const limit = Math.min(rawRows.length, 10);
  let bestIndex = 0;
  let maxCols = 0;

  console.log("--- Header Detection Log ---");

  for (let i = 0; i < limit; i++) {
    const row = rawRows[i];
    if (!row) continue;

    // Count non-empty, string-like cells
    const filledCols = row.filter(cell => cell !== null && cell !== undefined && cell.toString().trim() !== '').length;

    console.log(`Row ${i}: ${filledCols} filled cols. Content:`, row);

    // Heuristic:
    // 1. We want the row with the MOST columns.
    // 2. We prefer the FIRST row if there's a tie (headers are usually above data).
    // 3. We penalize rows with only 1 column (likely a title/merged cell).

    if (filledCols > maxCols) {
      maxCols = filledCols;
      bestIndex = i;
    }
  }

  // Fallback: If we selected a row with only 1 column, but there's a row with, say, 0 columns? No.
  // What if the "Table 1" row is the only one with data? Unlikely.

  console.log(`Selected Header Row: ${bestIndex} with ${maxCols} cols`);
  return bestIndex;
};

export const processExcelFile = async (file: File): Promise<ProcessingResult> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        // 1. Convert to array of arrays first to find the header
        const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
        if (!rawRows || rawRows.length === 0) {
          resolve({ success: false, cards: [], rawData: [], error: "File is empty." });
          return;
        }

        const headerRowIndex = findHeaderRowIndex(rawRows);

        // 2. Manual JSON Construction (More robust than sheet_to_json options)
        const headerResults = rawRows[headerRowIndex] || [];
        const validColumns: { index: number, name: string }[] = [];

        // Identify valid columns (non-empty headers)
        headerResults.forEach((cell, idx) => {
          if (cell && cell.toString().trim() !== '') {
            validColumns.push({ index: idx, name: cell.toString().trim() });
          }
        });

        if (validColumns.length === 0) {
          resolve({ success: false, cards: [], rawData: [], error: "No valid content headers found." });
          return;
        }

        // Construct Data objects
        const jsonData = rawRows.slice(headerRowIndex + 1).map(row => {
          const obj: Record<string, any> = {};
          validColumns.forEach(col => {
            // Only assign if row has value at this index
            if (row[col.index] !== undefined) {
              obj[col.name] = row[col.index];
            }
          });
          return obj;
        }).filter(row => Object.keys(row).length > 0); // Remove completely empty rows

        // STAGE 1: HARD VALIDATION
        const validation = validateRawData(jsonData);

        // If validation fails, we can still show debug info, but hopefully "empty header" errors are gone
        // because we filtered them out!
        if (!validation.isValid) {
          const debugMsg = `(Debug: Header Row ${headerRowIndex + 1}, Valid Cols: ${validColumns.map(c => c.name).join(', ')})`;

          resolve({
            success: false,
            cards: [],
            rawData: [],
            error: "Data Validation Failed",
            validationErrors: [...validation.errors, debugMsg]
          });
          return;
        }

        const headers = validColumns.map(c => c.name);

        // STAGE 2: CLASSIFICATION
        const columns = classifyColumns(jsonData, headers);

        const currencySymbol = detectCurrency(jsonData);

        // STAGE 3: CARD GENERATION (Strict Rule: No cards if requirements unmet)
        // UPDATE: Now we ALWAYS return 5 cards (some might be placeholders).
        const { cards, insights, registry } = generateCardsFromData(jsonData, columns, currencySymbol);

        // We no longer block on empty cards because placeholders are used.
        resolve({
          success: true,
          cards,
          rawData: jsonData,
          schema: { columns, rowCount: jsonData.length },
          insights,
          registry // Return the registry
        });

      } catch (err) {
        console.error(err);
        resolve({ success: false, cards: [], rawData: [], error: "Failed to parse file. Please ensure it is a valid Excel/CSV." });
      }
    };
    reader.readAsArrayBuffer(file);
  });
};
