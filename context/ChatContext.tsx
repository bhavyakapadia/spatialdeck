import React, { createContext, useContext, useState, useEffect } from 'react';
import { CardData } from '../types';

// --- Types ---
export interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
}

interface ChatContextType {
    apiKey: string | null;
    setApiKey: (key: string | null) => void;
    messages: Message[];
    addMessage: (role: 'user' | 'assistant', content: string) => void;
    clearMessages: () => void;
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    contextData: CardData[]; // The dashboard data to be used as context
    setContextData: (data: CardData[]) => void;
    rawData: any[]; // Full raw dataset
    setRawData: (data: any[]) => void;
    schema: any; // DatasetSchema
    setSchema: (schema: any) => void;
    insights: any[]; // ComputedInsight[]
    setInsights: (insights: any[]) => void;
    registry: any[];
    setRegistry: (data: any[]) => void;
}

// --- Context ---
const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [apiKey, setApiKeyState] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [contextData, setContextData] = useState<CardData[]>([]);
    const [rawData, setRawData] = useState<any[]>([]);
    const [schema, setSchema] = useState<any>(null);
    const [insights, setInsights] = useState<any[]>([]);
    const [registry, setRegistry] = useState<any[]>([]);

    const setApiKey = (key: string | null) => {
        setApiKeyState(key);
    };

    const addMessage = (role: 'user' | 'assistant', content: string) => {
        const newMessage: Message = {
            id: Date.now().toString(),
            role,
            content,
            timestamp: Date.now()
        };
        setMessages(prev => [...prev, newMessage]);
    };

    const clearMessages = () => setMessages([]);

    return (
        <ChatContext.Provider value={{
            apiKey,
            setApiKey,
            messages,
            addMessage,
            clearMessages,
            isOpen,
            setIsOpen,
            contextData,
            setContextData,
            rawData,
            setRawData,
            schema,
            setSchema,
            insights,
            setInsights,
            registry,
            setRegistry
        }}>
            {children}
        </ChatContext.Provider>
    );
};

export const useChat = () => {
    const context = useContext(ChatContext);
    if (!context) throw new Error('useChat must be used within a ChatProvider');
    return context;
};
