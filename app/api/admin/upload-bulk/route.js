import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { uploadToS3 } from '../../../../lib/s3';
import clientPromise from '../../../../lib/mongodb';
import { compressFile } from '../../../../lib/compression';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Check admin session
function checkAdmin(request) {
  const session = request.cookies.get('admin_session');
  return session?.value === 'true';
}

// Helper function to upload a single file
async function uploadSingleFile(file, displayName, category, store) {
  const db = (await clientPromise).db();
  
  // Get file buffer
  const bytes = await file.arrayBuffer();
  let buffer = Buffer.from(bytes);
  const mimeType = file.type || 'application/octet-stream';
  
  // Compress file before upload
  console.log(`Compressing file: ${file.name} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
  const compressionResult = await compressFile(buffer, mimeType, file.name);
  buffer = compressionResult.buffer;
  
  if (compressionResult.compressed) {
    const savedMB = ((compressionResult.originalSize - compressionResult.compressedSize) / 1024 / 1024).toFixed(2);
    console.log(`File compressed: Saved ${savedMB} MB`);
  }
  
  // Upload compressed file to S3
  const s3Result = await uploadToS3(buffer, file.name, mimeType);
  
  // Upload to Gemini File Search store
  // Try uploading with buffer first, if that fails, save to temp file and use path
  let operation;
  let tempFilePath = null;
  const fs = await import('fs/promises');
  const path = await import('path');
  
  try {
    // First try with buffer
    operation = await ai.fileSearchStores.uploadToFileSearchStore({
      file: buffer,
      fileSearchStoreName: store.apiName || store.name,
      config: {
        displayName: displayName || file.name,
        mimeType: mimeType,
      },
    });
  } catch (bufferError) {
    // Check if it's a JSON parsing error (empty response)
    if (bufferError.message && bufferError.message.includes('JSON')) {
      console.log(`JSON parsing error for ${file.name}, trying file path approach`);
    } else {
      console.log(`Buffer upload failed for ${file.name}:`, bufferError.message);
    }
    
    // If buffer fails, save to temp file and use file path
    tempFilePath = path.join(process.cwd(), 'data', 'temp', `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
    
    // Ensure temp directory exists
    await fs.mkdir(path.dirname(tempFilePath), { recursive: true });
    await fs.writeFile(tempFilePath, buffer);
    
    try {
      // Try with file path
      operation = await ai.fileSearchStores.uploadToFileSearchStore({
        file: tempFilePath,
        fileSearchStoreName: store.apiName || store.name,
        config: {
          displayName: displayName || file.name,
          mimeType: mimeType,
        },
      });
    } catch (pathError) {
      // Clean up temp file before throwing
      try {
        await fs.unlink(tempFilePath);
      } catch {}
      throw new Error(`Both buffer and file path upload failed: ${pathError.message}`);
    }
  }
  
  // Clean up temp file if created
  if (tempFilePath) {
    try {
      const fs = await import('fs/promises');
      await fs.unlink(tempFilePath);
    } catch (cleanupError) {
      console.error('Error cleaning up temp file:', cleanupError);
    }
  }
  
  // Wait for operation to complete
  let attempts = 0;
  const maxAttempts = 60;
  while (!operation.done && attempts < maxAttempts) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    try {
      operation = await ai.operations.get({ operation });
    } catch (operationError) {
      console.error(`Error checking operation status for ${file.name}:`, operationError);
      // Continue trying
    }
    attempts++;
  }
  
  if (!operation.done) {
    throw new Error('Upload timeout - operation is still processing');
  }
  
  // Log operation response structure for debugging
  console.log(`Operation completed for ${file.name}. Response structure:`, JSON.stringify({
    hasResponse: !!operation.response,
    responseKeys: operation.response ? Object.keys(operation.response) : [],
    responseName: operation.response?.name,
    operationName: operation.name,
    fullResponse: operation.response,
  }, null, 2).substring(0, 500));
  
  // Try to extract file ID from various possible locations
  let fileId = null;
  if (operation.response?.documentName) {
    // Gemini API returns documentName in format: "fileSearchStores/.../documents/..."
    fileId = operation.response.documentName;
  } else if (operation.response?.name) {
    fileId = operation.response.name;
  } else if (operation.response?.file?.name) {
    fileId = operation.response.file.name;
  } else if (operation.name) {
    fileId = operation.name;
  } else if (operation.response) {
    // Try to find any name field in the response
    const responseStr = JSON.stringify(operation.response);
    const nameMatch = responseStr.match(/"name"\s*:\s*"([^"]+)"/);
    if (nameMatch) {
      fileId = nameMatch[1];
    }
  }
  
  // If still no file ID, generate one but log a warning
  if (!fileId) {
    fileId = `file-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    console.warn(`No file ID found in operation response for ${file.name}, using generated ID: ${fileId}`);
    console.log('Full operation object:', JSON.stringify(operation, null, 2).substring(0, 1000));
  }
  
  // Save file metadata to MongoDB
  const fileMetadata = {
    id: fileId,
    storeName: store.name,
    displayName: displayName || file.name,
    originalName: file.name,
    s3Key: s3Result.key,
    s3Url: s3Result.url,
    size: compressionResult.compressedSize,
    originalSize: compressionResult.originalSize,
    type: file.type,
    category: category,
    compressed: compressionResult.compressed,
    compressionRatio: compressionResult.compressed 
      ? `${((compressionResult.originalSize - compressionResult.compressedSize) / compressionResult.originalSize * 100).toFixed(1)}%`
      : null,
    uploadedAt: new Date(),
    uploadedBy: 'admin',
  };
  
  await db.collection('files').insertOne(fileMetadata);
  
  return fileMetadata;
}

// POST - Bulk upload files (Admin only)
export async function POST(request) {
  try {
    // Check admin authentication
    if (!checkAdmin(request)) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const files = formData.getAll('files');
    const category = formData.get('category') || 'general';

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured' },
        { status: 500 }
      );
    }

    // Get or create File Search store
    const db = (await clientPromise).db();
    let store = await db.collection('stores').findOne({ name: 'college-store' });

    if (!store) {
      // Check if there's an old format store (where name was the API name)
      const oldStore = await db.collection('stores').findOne({ 
        $or: [
          { name: { $regex: /^fileSearchStores/ } },
          { apiName: { $exists: false } }
        ]
      });
      
      if (oldStore && oldStore.name.startsWith('fileSearchStores')) {
        // Migrate old store format
        await db.collection('stores').updateOne(
          { _id: oldStore._id },
          { 
            $set: { 
              name: 'college-store',
              apiName: oldStore.name 
            } 
          }
        );
        store = await db.collection('stores').findOne({ name: 'college-store' });
      } else {
        // Create File Search store via Gemini API
        const fileSearchStore = await ai.fileSearchStores.create({
          config: { displayName: 'College Information Store' },
        });

        store = {
          name: 'college-store', // Consistent identifier
          apiName: fileSearchStore.name, // Actual Gemini API store name
          displayName: 'College Information Store',
          createdAt: new Date(),
        };

        await db.collection('stores').insertOne(store);
      }
    }
    
    // Ensure apiName exists for backward compatibility
    if (!store.apiName && store.name.startsWith('fileSearchStores')) {
      store.apiName = store.name;
      await db.collection('stores').updateOne(
        { _id: store._id },
        { $set: { apiName: store.name, name: 'college-store' } }
      );
    }

    // Process files sequentially to avoid overwhelming the system
    const results = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const fileMetadata = await uploadSingleFile(file, file.name, category, store);
        results.push({
          fileName: file.name,
          success: true,
          file: fileMetadata,
        });
      } catch (error) {
        console.error(`Error uploading ${file.name}:`, error);
        results.push({
          fileName: file.name,
          success: false,
          error: error.message || 'Upload failed',
        });
      }
    }

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    return NextResponse.json({
      success: true,
      message: `Uploaded ${successful} file(s) successfully${failed > 0 ? `, ${failed} failed` : ''}`,
      results: results,
      summary: {
        total: files.length,
        successful,
        failed,
      },
    });
  } catch (error) {
    console.error('Error in bulk upload:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload files' },
      { status: 500 }
    );
  }
}

