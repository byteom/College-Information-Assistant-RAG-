import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import clientPromise from '@/lib/mongodb';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// POST - Search files using File Search
export async function POST(request) {
  try {
    const { query, model = 'gemini-2.5-flash', category = 'all' } = await request.json();

    if (!query) {
      return NextResponse.json(
        { error: 'Query is required' },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured' },
        { status: 500 }
      );
    }

    // Get store from MongoDB
    const db = (await clientPromise).db();
    const store = await db.collection('stores').findOne({ name: 'college-store' });

    if (!store) {
      return NextResponse.json(
        { error: 'No information available. Please contact admin.' },
        { status: 404 }
      );
    }

    // Get category filter information
    let categoryFilter = '';
    let categoryLabel = '';
    if (category !== 'all') {
      const categoryMap = {
        'general': 'General Information',
        'admission': 'Admission',
        'faculty': 'Faculty',
        'academics': 'Academics',
        'fees': 'Fees',
        'leaves': 'Leaves & Attendance',
        'exams': 'Examinations',
        'events': 'Events',
        'placement': 'Placement',
      };
      categoryLabel = categoryMap[category] || category;
      
      // Get documents from this category to verify they exist
      const categoryFiles = await db.collection('files').find({ category: category }).toArray();
      if (categoryFiles.length === 0) {
        return NextResponse.json({
          success: true,
          response: `I don't have any documents in the "${categoryLabel}" category. Please try selecting "All Categories" or contact the college administration.`,
          groundingMetadata: null,
          hasFileSearchResults: false,
          category: category,
          categoryLabel: categoryLabel,
        });
      }
      
      categoryFilter = `\n\nIMPORTANT: Focus your search on documents related to "${categoryLabel}" category. Prioritize information from ${categoryLabel} documents.`;
    }

    // Generate content with File Search tool
    // Use apiName if available (for existing stores), otherwise fall back to name
    const storeName = store.apiName || store.name;
    
    // Create a system instruction to restrict answers to uploaded documents only
    const systemInstruction = `You are a college information assistant. You MUST ONLY answer questions based on the documents and information provided in the file search results.${categoryFilter}

IMPORTANT RULES:
1. ONLY use information from the uploaded documents provided via file search
2. If the information is NOT found in the uploaded documents, respond with: "I don't have that information in the available documents. Please contact the college administration for this information."
3. DO NOT use general knowledge or information outside the provided documents
4. DO NOT make assumptions or provide answers based on common knowledge
5. If asked about something not related to college information, politely redirect: "I can only answer questions about college information based on the available documents."
6. Always cite which document(s) your answer comes from when possible

User question: ${query}`;
    
    let response;
    try {
      response = await ai.models.generateContent({
        model: model,
        contents: [
          {
            parts: [
              {
                text: systemInstruction,
              },
            ],
          },
        ],
        config: {
          systemInstruction: {
            parts: [
              {
                text: 'You are a college information assistant. You MUST ONLY answer questions based on the documents provided via file search. If information is not in the documents, say "I don\'t have that information in the available documents. Please contact the college administration." DO NOT use general knowledge.',
              },
            ],
          },
          tools: [
            {
              fileSearch: {
                fileSearchStoreNames: [storeName],
              },
            },
          ],
        },
      });
    } catch (error) {
      console.log('First format failed, trying alternative format:', error.message);
      try {
        // Alternative format without systemInstruction in config
        response = await ai.models.generateContent({
          model: model,
          contents: [
            {
              parts: [
                {
                  text: systemInstruction,
                },
              ],
            },
          ],
          config: {
            tools: [
              {
                fileSearch: {
                  fileSearchStoreNames: [storeName],
                },
              },
            ],
          },
        });
      } catch (secondError) {
        console.log('Alternative format also failed, trying simple format:', secondError.message);
        // Fallback to simple format
        response = await ai.models.generateContent({
          model: model,
          contents: systemInstruction,
          config: {
            tools: [
              {
                fileSearch: {
                  fileSearchStoreNames: [storeName],
                },
              },
            ],
          },
        });
      }
    }

    // Extract response text and grounding metadata
    const text = response.text || '';
    const groundingMetadata = response.candidates?.[0]?.groundingMetadata || null;
    
    // Check if response has grounding metadata (meaning it used file search results)
    const hasFileSearchResults = groundingMetadata?.groundingChunks && 
                                 groundingMetadata.groundingChunks.length > 0 &&
                                 groundingMetadata.groundingChunks.some(chunk => chunk.fileSearch);
    
    // If no file search results were used, modify the response to indicate this
    let finalResponse = text;
    if (!hasFileSearchResults && text && !text.toLowerCase().includes("don't have that information")) {
      // The AI might have answered without using file search - add a warning
      finalResponse = text + '\n\n⚠️ Note: This answer may not be based on uploaded documents. Please verify with college administration.';
    }

    return NextResponse.json({
      success: true,
      response: finalResponse,
      groundingMetadata: groundingMetadata,
      hasFileSearchResults: hasFileSearchResults,
      category: category,
      categoryLabel: category !== 'all' ? categoryLabel : null,
    });
  } catch (error) {
    console.error('Error searching files:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to search files' },
      { status: 500 }
    );
  }
}
