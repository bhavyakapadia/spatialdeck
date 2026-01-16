import React from 'react';
import { Upload, FileSpreadsheet, Download, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface EmptyStateProps {
    onUpload: () => void;
    validationErrors?: string[];
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onUpload, validationErrors = [] }) => {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center p-4 relative z-10 overflow-auto">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="bg-slate-900/40 backdrop-blur-2xl border border-white/10 p-8 rounded-[1.5rem] shadow-2xl max-w-lg w-full transform scale-90 sm:scale-100 origin-center"
            >
                {/* Validation Errors Overlay */}
                {validationErrors.length > 0 ? (
                    <div className="mb-6 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-left">
                        <h4 className="flex items-center gap-2 text-red-400 font-bold mb-2">
                            <AlertTriangle size={18} />
                            Data Validation Failed
                        </h4>
                        <ul className="space-y-2">
                            {validationErrors.map((err, idx) => (
                                <li key={idx} className="flex items-start gap-2 text-xs text-red-200/80">
                                    <XCircle size={12} className="mt-0.5 flex-shrink-0" />
                                    <span>{err}</span>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-4 pt-4 border-t border-red-500/10 text-[10px] text-red-300/50">
                            Please correct these issues and try again.
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Normal Icon Cluster - Only show if no errors to reduce noise, or keep it? Let's keep it but simpler */}
                        <div className="relative w-16 h-16 mx-auto mb-4">
                            <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 rounded-full blur-xl animate-pulse"></div>
                            <div className="w-16 h-16 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl flex items-center justify-center shadow-inner border border-white/5 relative z-10">
                                <FileSpreadsheet className="text-cyan-400" size={32} strokeWidth={1.5} />
                            </div>
                            <div className="absolute -top-1 -right-1 bg-indigo-600 text-white p-1.5 rounded-full shadow-lg border border-indigo-400/50">
                                <Upload size={10} />
                            </div>
                        </div>

                        {/* Main Copy */}
                        <div className="space-y-2 mb-6">
                            <h3 className="text-xs font-semibold text-cyan-400 tracking-wider uppercase">Spatial Dashboard</h3>
                            <h1 className="text-2xl font-bold text-white tracking-tight">
                                Turn spreadsheets into <br />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 to-indigo-300">
                                    interactive dashboards
                                </span>
                            </h1>
                            <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
                                Upload your Excel file and instantly explore insights through spatial cards and AI analysis.
                            </p>
                        </div>
                    </>
                )}

                {/* Primary Action */}
                <div className="max-w-[200px] mx-auto mb-4">
                    <button
                        onClick={onUpload}
                        className="w-full py-3 bg-white hover:bg-slate-100 text-slate-900 text-sm font-bold rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg flex items-center justify-center gap-2 group"
                    >
                        <Upload size={18} className="text-indigo-600 group-hover:-translate-y-0.5 transition-transform" />
                        <span>{validationErrors.length > 0 ? "Try Again" : "Import Excel File"}</span>
                    </button>
                    <div className="mt-2 text-[9px] text-slate-500 font-medium tracking-wide uppercase">
                        Supports .xlsx, .xls, .csv
                    </div>
                </div>

                {/* Divider */}
                <div className="w-full h-px bg-white/5 my-4"></div>

                {/* Guidance Section */}
                <div className="text-left bg-white/5 rounded-xl p-4 border border-white/5">
                    <h4 className="text-xs font-semibold text-white mb-2 flex items-center gap-2">
                        <CheckCircle2 size={12} className="text-emerald-400" />
                        Recommended Excel Structure
                    </h4>
                    <ul className="space-y-2 text-xs text-slate-400">
                        <li className="flex items-start gap-2">
                            <span className="block w-1 h-1 mt-1 rounded-full bg-slate-600"></span>
                            First row must be headers
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="block w-1 h-1 mt-1 rounded-full bg-slate-600"></span>
                            One concept per column
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="block w-1 h-1 mt-1 rounded-full bg-slate-600"></span>
                            Dates should be real dates
                        </li>
                    </ul>
                    <p className="mt-2 text-[10px] text-slate-500 italic">
                        Don’t worry — we’ll guide you if something looks off.
                    </p>
                </div>

                {/* Example Link */}
                <div className="mt-4">
                    <a
                        href="/SpatialDeck_Mock_Data.xlsx"
                        download="SpatialDeck_Example_Data.xlsx"
                        className="inline-flex items-center gap-2 text-[10px] text-indigo-400 hover:text-indigo-300 transition-colors border-b border-transparent hover:border-indigo-400/50 pb-0.5"
                    >
                        <Download size={10} />
                        View example Excel
                    </a>
                </div>

            </motion.div>
        </div>
    );
};
