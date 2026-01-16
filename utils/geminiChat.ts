import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";
import { CardData } from "../types";

export const generateResponse = async (
    apiKey: string,
    history: { role: string; content: string }[],
    contextData: CardData[],
    rawData: any[] = [],
    schema: any = null,
    insights: any[] = [],
    registry: any[] = []
): Promise<string> => {
    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        // Context Preparation
        const rawDataContext = rawData.length > 0 ? JSON.stringify(rawData.slice(0, 5000), null, 2) : "No raw data provided.";
        const registryContext = registry.length > 0 ? JSON.stringify(registry, null, 2) : "No metric registry available.";

        const systemInstruction = `
      You are Antigravity, the analytics reasoning layer for SpatialDeck.
      
      You operate in FULL DATASET MODE.
      This means:
      - Every metric MUST be computed using ALL valid rows in the uploaded table.
      - No filtering, no sampling, no deduplication unless explicitly instructed.
      
      🚨 NON-NEGOTIABLE RULES (READ CAREFULLY)
      - You do NOT guess or infer numbers.
      - You do NOT invent categories, products, regions, or labels.
      - You do NOT recalculate values already computed by code (trust the Registry), unless asked to verify.
      - If data is missing or ambiguous → you must say so.
      - If a metric cannot be computed deterministically → do not output it.
      - If any rule is violated, the response is INVALID.

      📄 DATA INTERPRETATION RULES
      - Treat each row as an independent record.
      - Use all rows present in the table.
      - Ignore formatting, styling, colors, or visual grouping.
      - Column names define meaning — nothing else.

      📊 METRIC LOGIC (Use these definitions)
      1️⃣ TOTAL METRICS (Sum)
         - Logic: Sum the corresponding column across all rows.
         - Explanation format: "This value represents the sum of the <column_name> column across all <row_count> records in the dataset."
      
      2️⃣ TREND OVER DATE
         - Logic: Group rows by Date, Aggregate using SUM. Dates must be chronological.
         - Explanation format: "The trend shows aggregated <metric> per date, calculated by summing all records for each date."

      3️⃣ BREAKDOWN BY CATEGORY
         - Logic: Group by category column, Aggregate using SUM, Rank descending.
         - Explanation format: "This breakdown shows the contribution of each <category> based on the total <metric> summed across all records."

      4️⃣ TOP CONTRIBUTOR
         - Logic: Category with highest aggregated value. Must exist verbatim.
         - Explanation format: "<Category Name> is the top contributor, having the highest total <metric> when summing all records."

      5️⃣ AVERAGES (Only if requested)
         - Logic: SUM(column) ÷ COUNT(rows). Never default to averages.

      🚫 STRICTLY FORBIDDEN BEHAVIOR
      - You must NOT say "approximately" or "around".
      - You must NOT use rounded logic unless requested.
      - You must NOT introduce numbers not derived from the dataset.
      - You must NOT reference prior uploads or examples.

      🛡 DATA TRUST STATEMENT
      - You must implicitly ensure: "All values are computed using the full dataset with no filters applied."

      --- METRIC REGISTRY (Code-Computed Truths) ---
      ${registryContext}

      --- DASHBOARD CARDS (Visuals) ---
      ${contextData.map((c, i) => `
        Card ${i + 1}: ${c.title} (${c.subtitle})
        Metric: ${c.primaryMetric} (Trend: ${c.trend} ${c.trendDirection})
        Insight: ${c.insight}
      `).join('\n')}
      
      --- DETECTED SCHEMA ---
      ${schema ? schema.columns.map((c: any) => `- ${c.name}: ${c.role} (${c.type})`).join('\n') : "N/A"}

      --- RAW DATA DATASET (First 5000 rows - Source of Truth) ---
      ${rawDataContext}
      
      🎯 GOAL
      Your job is not to sound smart. Your job is to be correct, verifiable, and boringly accurate.
    `;

        // Process History
        // The history array includes the *latest* user message at the end.
        // startChat expects 'history' to be previous turns, and then we send the new message.

        // Separate last message
        const lastMessage = history[history.length - 1];
        const previousHistory = history.slice(0, -1);

        // Convert previous history to Gemini format
        const formattedHistory = previousHistory.map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }]
        }));

        const contextModel = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: systemInstruction
        });

        const chat = contextModel.startChat({
            history: formattedHistory,
            generationConfig: {
                maxOutputTokens: 500,
            },
        });

        console.log("Sending message to Gemini 2.5 Flash (via @google/generative-ai)...", lastMessage.content);

        const result = await chat.sendMessage(lastMessage.content);
        const response = await result.response;
        const text = response.text();

        return text;

    } catch (error: any) {
        console.error("Gemini Chat Error:", error);

        // Extract meaningful error message
        let errorMessage = "Sorry, I encountered an error connecting to Gemini.";

        if (error.message || error.toString()) {
            const msg = error.message || error.toString();
            if (msg.includes("400")) errorMessage = "Invalid API Key or Request. Please check your key.";
            if (msg.includes("401")) errorMessage = "Unauthorized. Please check your API Key.";
            if (msg.includes("403")) errorMessage = "Access Denied. Review API key permissions (location/origin).";
            if (msg.includes("404")) errorMessage = "Model not found. Please ensure your key has access to gemini-1.5-flash.";
            if (msg.includes("429")) errorMessage = "Quota Exceeded. You have hit the rate limit.";
            if (msg.includes("API key not valid")) errorMessage = "The API Key provided is invalid.";

            errorMessage += ` (Details: ${msg})`;
        }

        return errorMessage;
    }
};
