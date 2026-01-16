import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../context/ChatContext';
import { generateResponse } from '../utils/geminiChat';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, X, Send, Key, Sparkles, Loader2, Trash2 } from 'lucide-react';

export const AIChatWindow: React.FC = () => {
    const {
        isOpen, setIsOpen,
        apiKey, setApiKey,
        messages, addMessage, clearMessages,
        contextData, rawData,
        schema, insights, registry // Added registry here
    } = useChat();

    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [tempKey, setTempKey] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || !apiKey) return;

        const userMsg = input;
        setInput('');
        addMessage('user', userMsg);
        setIsTyping(true);

        // Call Gemini
        const response = await generateResponse(apiKey, [...messages, { role: 'user', content: userMsg }], contextData, rawData, schema, insights, registry); // Passed registry here

        addMessage('assistant', response);
        setIsTyping(false);
    };

    const handleKeySubmit = () => {
        if (tempKey.trim().length > 10) {
            setApiKey(tempKey.trim());
            setTempKey('');
        }
    };

    return (
        <>
            {/* Floating Toggle Button */}
            {!isOpen && (
                <motion.button
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setIsOpen(true)}
                    className="fixed bottom-6 right-6 z-50 p-4 bg-gradient-to-r from-cyan-500 to-indigo-600 rounded-full shadow-2xl text-white flex items-center gap-2 group"
                >
                    <Sparkles size={24} className="animate-pulse" />
                    <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 font-medium whitespace-nowrap">
                        Ask AI
                    </span>
                </motion.button>
            )}

            {/* Chat Panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ x: "100%", opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: "100%", opacity: 0 }}
                        className="fixed right-0 top-0 h-screen w-full sm:w-[400px] bg-slate-900/95 backdrop-blur-xl border-l border-white/10 shadow-2xl z-50 flex flex-col font-sans"
                    >
                        {/* Header */}
                        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
                            <div className="flex items-center gap-2">
                                <Sparkles className="text-cyan-400" size={20} />
                                <h3 className="font-bold text-white">Spatial AI</h3>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {!apiKey ? (
                                // Key Input View
                                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-6">
                                    <div className="w-16 h-16 bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 rounded-2xl flex items-center justify-center mb-4">
                                        <Key className="text-cyan-400" size={32} />
                                    </div>
                                    <div>
                                        <h4 className="text-xl font-bold text-white mb-2">Connect Your AI</h4>
                                        <p className="text-sm text-gray-400">
                                            Enter your Gemini API key to chat with your data. <br />
                                            <span className="text-xs opacity-70">Your key is used for this session only and cleared on reload.</span>
                                        </p>
                                    </div>
                                    <input
                                        type="password"
                                        placeholder="Paste Gemini API Key"
                                        value={tempKey}
                                        onChange={(e) => setTempKey(e.target.value)}
                                        className="w-full bg-black/30 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-cyan-500 transition-colors"
                                    />
                                    <div className="w-full">
                                        <button
                                            onClick={handleKeySubmit}
                                            disabled={tempKey.length < 10}
                                            className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all mb-4"
                                        >
                                            Start Chatting
                                        </button>

                                        <div className="text-xs text-center space-y-3">
                                            <a
                                                href="https://aistudio.google.com/app/apikey"
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-indigo-400 hover:text-indigo-300 underline block"
                                            >
                                                Get a free key from Google AI Studio
                                            </a>

                                            <div className="bg-white/5 rounded-lg p-3 text-left border border-white/5">
                                                <p className="text-gray-400 font-medium mb-2">How to get a key:</p>
                                                <ol className="list-decimal list-inside space-y-1 text-gray-500">
                                                    <li>Go to <strong>Google AI Studio</strong> (link above)</li>
                                                    <li>Click <strong>Current Project</strong> (top left) &rarr; New Project</li>
                                                    <li>Click <strong>Get API Key</strong> button</li>
                                                    <li>Copy key and paste here</li>
                                                </ol>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                // Chat View
                                <>
                                    {messages.length === 0 && (
                                        <div className="text-center text-gray-500 mt-20">
                                            <MessageSquare size={48} className="mx-auto mb-4 opacity-20" />
                                            <p>Ask me anything about your current dashboard metrics.</p>
                                        </div>
                                    )}
                                    {messages.map((msg) => (
                                        <div
                                            key={msg.id}
                                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div
                                                className={`
                                                    max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed
                                                    ${msg.role === 'user'
                                                        ? 'bg-indigo-600 text-white rounded-br-none'
                                                        : 'bg-white/10 text-gray-200 rounded-bl-none'}
                                                `}
                                            >
                                                {msg.content}
                                            </div>
                                        </div>
                                    ))}
                                    {isTyping && (
                                        <div className="flex justify-start">
                                            <div className="bg-white/5 p-3 rounded-2xl rounded-bl-none flex gap-1">
                                                <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" />
                                                <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100" />
                                                <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200" />
                                            </div>
                                        </div>
                                    )}
                                    <div ref={messagesEndRef} />
                                </>
                            )}
                        </div>

                        {/* Footer / Input */}
                        {apiKey && (
                            <div className="p-4 border-t border-white/10 bg-black/20 space-y-2">
                                <div className="flex gap-2 relative">
                                    <input
                                        type="text"
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                        placeholder="Ask a question..."
                                        className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-white focus:outline-none focus:border-cyan-500/50 transition-colors"
                                    />
                                    <button
                                        onClick={handleSend}
                                        disabled={!input.trim() || isTyping}
                                        className="p-2.5 bg-cyan-600 hover:bg-cyan-500 rounded-full text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {isTyping ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                                    </button>
                                </div>
                                <div className="flex justify-between items-center px-1">
                                    <span className="text-[10px] text-gray-500">Gemini Flash • BYOK secure mode</span>
                                    <button onClick={() => setApiKey(null)} className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1">
                                        <Trash2 size={10} /> Clear Key
                                    </button>
                                </div>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};
