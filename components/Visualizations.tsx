import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, LineChart, Line, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { CardType, ChartDataPoint, Theme } from '../types';

interface VizProps {
  type: CardType;
  data: ChartDataPoint[];
  colors: string[];
  theme: Theme;
  isPlaceholder?: boolean;
}

// Custom Tooltip for premium feel
const CustomTooltip = ({ active, payload, label, theme }: any) => {
  if (active && payload && payload.length) {
    const isDark = theme === Theme.CRYPTIX || theme === Theme.FIZENS;
    return (
      <div className={`p-3 border ${isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-800'} rounded shadow-lg text-sm`}>
        <p className="font-bold mb-1">{label}</p>
        <p style={{ color: payload[0].color }}>
          {payload[0].name}: {payload[0].value}
        </p>
      </div>
    );
  }
  return null;
};

// Skeleton Component
const SkeletonViz: React.FC<{ type: CardType; theme: Theme }> = ({ type, theme }) => {
  const isDark = theme === Theme.CRYPTIX || theme === Theme.FIZENS;
  const baseColor = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
  const strokeColor = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)";

  if (type === CardType.OVERVIEW) {
    return (
      <svg width="100%" height="100%" viewBox="0 0 400 200" preserveAspectRatio="none" className="animate-pulse">
         <path d="M0,150 Q100,100 200,140 T400,100 V200 H0 Z" fill={baseColor} />
         <path d="M0,150 Q100,100 200,140 T400,100" fill="none" stroke={strokeColor} strokeWidth="2" strokeDasharray="4 4" />
      </svg>
    );
  }
  if (type === CardType.REVENUE) {
    return (
      <div className="w-full h-full flex flex-col justify-around animate-pulse p-4">
        {[0.8, 0.6, 0.9, 0.4, 0.7].map((w, i) => (
          <div key={i} className="flex items-center gap-4">
             <div className="w-8 h-3 rounded bg-current opacity-10" />
             <div className="h-4 rounded bg-current opacity-10" style={{ width: `${w * 100}%`, backgroundColor: strokeColor }} />
          </div>
        ))}
      </div>
    );
  }
  if (type === CardType.CUSTOMERS) {
    return (
      <svg width="100%" height="100%" viewBox="0 0 400 200" preserveAspectRatio="none" className="animate-pulse">
        <path d="M0,160 L50,140 L100,150 L150,100 L200,120 L250,80 L300,90 L350,50 L400,60" fill="none" stroke={strokeColor} strokeWidth="2" />
        <circle cx="50" cy="140" r="3" fill={strokeColor} />
        <circle cx="150" cy="100" r="3" fill={strokeColor} />
        <circle cx="250" cy="80" r="3" fill={strokeColor} />
        <circle cx="350" cy="50" r="3" fill={strokeColor} />
      </svg>
    );
  }
  if (type === CardType.RISK) {
    return (
      <div className="w-full h-full flex items-center justify-center animate-pulse">
        <svg width="200" height="200" viewBox="0 0 200 200">
          <polygon points="100,10 190,90 150,190 50,190 10,90" fill={baseColor} stroke={strokeColor} strokeWidth="2" />
          <polygon points="100,50 150,90 130,150 70,150 50,90" fill="none" stroke={strokeColor} strokeWidth="1" />
          <line x1="100" y1="100" x2="100" y2="10" stroke={strokeColor} strokeWidth="1" />
          <line x1="100" y1="100" x2="190" y2="90" stroke={strokeColor} strokeWidth="1" />
          <line x1="100" y1="100" x2="150" y2="190" stroke={strokeColor} strokeWidth="1" />
          <line x1="100" y1="100" x2="50" y2="190" stroke={strokeColor} strokeWidth="1" />
          <line x1="100" y1="100" x2="10" y2="90" stroke={strokeColor} strokeWidth="1" />
        </svg>
      </div>
    );
  }
  return null;
}

export const Visualization: React.FC<VizProps> = ({ type, data, colors, theme, isPlaceholder }) => {
  const isCryptix = theme === Theme.CRYPTIX;
  const isDreelio = theme === Theme.DREELIO;

  if (isPlaceholder) {
    return <SkeletonViz type={type} theme={theme} />;
  }

  if (type === CardType.OVERVIEW) {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors[0]} stopOpacity={0.3} />
              <stop offset="95%" stopColor={colors[0]} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isCryptix ? '#333' : '#eee'} />
          <XAxis 
            dataKey="name" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: isCryptix ? '#666' : '#999', fontSize: 10 }} 
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: isCryptix ? '#666' : '#999', fontSize: 10 }} 
          />
          <Tooltip content={<CustomTooltip theme={theme} />} cursor={{ stroke: colors[0], strokeWidth: 1 }} />
          <Area 
            type={isDreelio ? "monotone" : "linear"} 
            dataKey="value" 
            stroke={colors[0]} 
            fillOpacity={1} 
            fill="url(#colorVal)" 
            strokeWidth={isCryptix ? 1 : 3}
          />
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  if (type === CardType.REVENUE) {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke={isCryptix ? '#333' : '#eee'} />
          <XAxis type="number" hide />
          <YAxis 
            dataKey="name" 
            type="category" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: isCryptix ? '#888' : '#666', fontSize: 11 }}
            width={60}
          />
          <Tooltip content={<CustomTooltip theme={theme} />} cursor={{fill: isCryptix ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}} />
          <Bar dataKey="value" fill={colors[0]} radius={isDreelio ? [0, 4, 4, 0] : 0} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  if (type === CardType.CUSTOMERS) {
     return (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isCryptix ? '#333' : '#eee'} />
          <XAxis 
            dataKey="name" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: isCryptix ? '#666' : '#999', fontSize: 10 }} 
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: isCryptix ? '#666' : '#999', fontSize: 10 }} 
          />
          <Tooltip content={<CustomTooltip theme={theme} />} />
          <Line 
            type={isDreelio ? "natural" : "step"} 
            dataKey="value" 
            stroke={colors[1]} 
            strokeWidth={2} 
            dot={isCryptix ? {r: 3, fill: colors[1]} : false} 
          />
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (type === CardType.RISK) {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke={isCryptix ? '#444' : '#ddd'} />
          <PolarAngleAxis dataKey="name" tick={{ fill: isCryptix ? '#888' : '#666', fontSize: 10 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name="Score"
            dataKey="value"
            stroke={colors[2]}
            strokeWidth={2}
            fill={colors[2]}
            fillOpacity={0.3}
          />
          <Tooltip content={<CustomTooltip theme={theme} />} />
        </RadarChart>
      </ResponsiveContainer>
    );
  }

  return <div>Unknown Data Type</div>;
};