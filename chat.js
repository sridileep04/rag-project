import Groq from "groq-sdk";
import { vectorStore } from "./prepare.js";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function chat(message) {
    try {
        const question = message;

        //Retrival from Pinecone
        const relaventChunks = await vectorStore.similaritySearch(question, 3);
        const context = relaventChunks.map((chunk => chunk.pageContent)).join("\n");

        const SYSTEM_PROMPT = `You are a helpful assistant for question-answering tasks.
        Use the following retrieved context to answer the question. If you don't know the answer, say you don't know.`
        const userQuery = `Question :${question}
        Relavent context:${context}
        Answer: `;
        const completion = await groq.chat.completions.create({
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: userQuery }
            ],
            model: "llama-3.3-70b-versatile", // Use a valid model name
        });
        return completion.choices[0].message.content.trim();

    } catch (error) {
        console.error("An error occurred in chat function", error.message);
    }
}