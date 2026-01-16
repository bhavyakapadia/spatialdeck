import React from 'react';
import { CardData, Theme, ThemeConfig } from '../types';
import { Visualization } from './Visualizations';
import {
  MoreHorizontal,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Upload
} from 'lucide-react';

interface CardProps {
  data: CardData;
  theme: Theme;
  config: ThemeConfig;
  onUploadTrigger?: () => void;
}

export const Card: React.FC<CardProps> = ({ data, theme, config, onUploadTrigger }) => {
  const TrendIcon = data.trendDirection === 'up'
    ? TrendingUp
    : data.trendDirection === 'down'
      ? TrendingDown
      : Minus;

  const trendColor = data.trendDirection === 'up'
    ? 'text-emerald-500'
    : data.trendDirection === 'down'
      ? 'text-rose-500'
      : 'text-gray-400';

  return (
    <div
      className={`
        w-full h-full flex flex-col p-8 relative overflow-hidden select-none
        ${config.cardBg}
        ${config.borderRadius}
        ${config.border}
        ${config.fontMain}
        ${config.shadow}
        transition-all duration-500
      `}
    >
      {/* Decorative Glow for Cryptix */}
      {theme === Theme.CRYPTIX && (
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-cyan-500/10 blur-[80px] rounded-full pointer-events-none" />
      )}

      {/* Header */}
      <div className="flex justify-between items-start mb-6 z-10">
        <div>
          <h2 className={`text-2xl font-bold ${config.textPrimary} ${config.fontHeader} tracking-tight`}>
            {data.title}
          </h2>
          <p className={`text-sm ${config.textSecondary} mt-1 uppercase tracking-wider font-medium`}>
            {data.subtitle}
          </p>
        </div>
        <button className={`p-2 rounded-full hover:bg-black/5 transition-colors ${config.textSecondary}`}>
          <MoreHorizontal size={20} />
        </button>
      </div>

      {/* Primary Metric */}
      <div className="flex items-end gap-4 mb-8 z-10 h-16">
        <span className={`text-6xl font-light ${config.textPrimary} tracking-tighter ${data.primaryMetric === 'No Data' ? 'text-4xl opacity-50' : ''}`}>
          {data.primaryMetric === 'No Data' ? '--' : data.primaryMetric}
        </span>

        {data.isPlaceholder ? (
          <span className="text-sm text-gray-400 mb-2">No data</span>
        ) : (
          <div className={`flex items-center gap-1 mb-2 ${trendColor} font-medium bg-opacity-10 px-2 py-1 rounded`}>
            <TrendIcon size={16} />
            <span className="text-sm">{data.trend}</span>
          </div>
        )}
      </div>

      {/* Visualization Zone */}
      <div className="flex-1 w-full min-h-0 relative z-10 mb-6">
        {/* Removed Upload Button Overlay to respect 'leave blank' preference. 
            If isPlaceholder is true, Chart component should render nothing or a simple grid. */}
        <div className={`w-full h-full ${data.isPlaceholder ? 'opacity-30' : ''}`}>
          <Visualization
            type={data.type}
            data={data.chartData}
            colors={config.chartColors}
            theme={theme}
            isPlaceholder={data.isPlaceholder}
          />
        </div>
      </div>

      {/* Insight Footer */}
      <div className={`
        relative z-10 mt-auto p-4 rounded-lg
        ${theme === Theme.CRYPTIX ? 'bg-cyan-900/10 border border-cyan-500/20' : ''}
        ${theme === Theme.DREELIO ? 'bg-indigo-50/50' : ''}
        ${theme === Theme.FIZENS ? 'bg-slate-900/30 border-l-2 border-emerald-500 rounded-none' : ''}
      `}>
        <div className="flex items-start gap-3">
          <Sparkles
            size={18}
            className={`mt-0.5 flex-shrink-0 ${config.accent} ${data.isPlaceholder ? 'opacity-50' : ''}`}
          />
          <p className={`text-sm leading-relaxed ${config.textSecondary}`}>
            {data.insight}
          </p>
        </div>
      </div>
    </div>
  );
};