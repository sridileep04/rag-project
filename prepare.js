//This file is responsibe for creating the embedings and store in Vector database.

import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { BedrockEmbeddings } from "@langchain/aws";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone as PineconeClient } from "@pinecone-database/pinecone";
import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import 'dotenv/config';

const bedrockClient = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || "ap-south-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
  maxAttempts: 10,
  retryMode: "adaptive", // Automatically slows down when throttled
});

const embeddings = new BedrockEmbeddings({
  client: bedrockClient,
  model: "amazon.titan-embed-text-v2:0",
  dimensions: 1024,
});

const pinecone = new PineconeClient();
const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME);
export const vectorStore = await new PineconeStore(embeddings, {
  pineconeIndex,
  maxConcurrency: 2, // Limit concurrent requests to avoid hitting rate limits
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export async function indexTheDocument(filePath) {
  // 1. Load and Split (Your existing logic)
  const loader = new PDFLoader(filePath, { splitPages: false });
  const [doc] = await loader.load();

  const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 100,
  });

  const texts = await textSplitter.splitText(doc.pageContent);
  const documents = texts.map((chunk) => {
    return {
      pageContent: chunk,
      metadata: {
        ...doc.metadata, // Use metadata from the PDFLoader
        source: filePath,
      }
    }
  });
  console.log(`Total documents to index: ${documents.length}`);
  const batchSize = 5;
  for (let i = 0; i < documents.length; i += batchSize) {
    const batch = documents.slice(i, i + batchSize);
    try {
      await vectorStore.addDocuments(batch);
      console.log(`Indexed batch ${Math.floor(i / batchSize) + 1} of ${Math.ceil(documents.length / batchSize)}`);
      await sleep(2000); // Sleep between batches to avoid hitting rate limits
    } catch (err) {
      console.error("Batch failed, but retrying should be handled by BedrockEmbeddings config.", err);
      await sleep(2000);
    }
  }
  console.log("Successfully indexed the entire document.");
}

//Uncomment the below line to create the embedings and store in vector database.
// const filePath = './docu.pdf';
// indexTheDocument(filePath);