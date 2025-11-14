import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';

/**
 * Compress file based on its type
 * @param {Buffer} fileBuffer - Original file buffer
 * @param {string} mimeType - File MIME type
 * @param {string} fileName - Original file name
 * @returns {Promise<{buffer: Buffer, compressed: boolean, originalSize: number, compressedSize: number}>}
 */
export async function compressFile(fileBuffer, mimeType, fileName) {
  const originalSize = fileBuffer.length;
  
  try {
    // Compress images
    if (mimeType.startsWith('image/')) {
      return await compressImage(fileBuffer, mimeType, originalSize);
    }
    
    // Compress PDFs
    if (mimeType === 'application/pdf') {
      return await compressPDF(fileBuffer, originalSize);
    }
    
    // For other file types, return as-is
    return {
      buffer: fileBuffer,
      compressed: false,
      originalSize,
      compressedSize: originalSize,
    };
  } catch (error) {
    console.error('Compression error:', error);
    // If compression fails, return original file
    return {
      buffer: fileBuffer,
      compressed: false,
      originalSize,
      compressedSize: originalSize,
    };
  }
}

/**
 * Compress image files using Sharp
 */
async function compressImage(fileBuffer, mimeType, originalSize) {
  try {
    let sharpInstance = sharp(fileBuffer);
    
    // Get image metadata
    const metadata = await sharpInstance.metadata();
    
    // Determine compression quality based on image type
    let compressedBuffer;
    
    if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
      compressedBuffer = await sharpInstance
        .jpeg({ 
          quality: 85, // Good balance between quality and size
          progressive: true,
          mozjpeg: true // Better compression
        })
        .toBuffer();
    } else if (mimeType === 'image/png') {
      compressedBuffer = await sharpInstance
        .png({ 
          quality: 85,
          compressionLevel: 9,
          adaptiveFiltering: true
        })
        .toBuffer();
    } else if (mimeType === 'image/webp') {
      compressedBuffer = await sharpInstance
        .webp({ quality: 85 })
        .toBuffer();
    } else {
      // For other image types, try to convert to JPEG
      compressedBuffer = await sharpInstance
        .jpeg({ quality: 85, progressive: true })
        .toBuffer();
    }
    
    const compressedSize = compressedBuffer.length;
    const compressionRatio = ((originalSize - compressedSize) / originalSize * 100).toFixed(2);
    
    console.log(`Image compressed: ${originalSize} → ${compressedSize} bytes (${compressionRatio}% reduction)`);
    
    return {
      buffer: compressedBuffer,
      compressed: compressedSize < originalSize,
      originalSize,
      compressedSize,
    };
  } catch (error) {
    console.error('Image compression error:', error);
    return {
      buffer: fileBuffer,
      compressed: false,
      originalSize,
      compressedSize: originalSize,
    };
  }
}

/**
 * Compress PDF files using pdf-lib
 * Note: pdf-lib doesn't directly compress, but we can optimize the PDF structure
 * For better compression, consider using a dedicated PDF compression service
 */
async function compressPDF(fileBuffer, originalSize) {
  try {
    // Load the PDF
    const pdfDoc = await PDFDocument.load(fileBuffer, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
    
    // Optimize PDF by removing unused objects and compressing streams
    // pdf-lib doesn't have built-in compression, but we can:
    // 1. Remove unused pages/objects
    // 2. Optimize the structure
    
    // Save the PDF (pdf-lib will optimize structure)
    const compressedBuffer = await pdfDoc.save({
      useObjectStreams: true, // Enable object streams for better compression
      addDefaultPage: false,
    });
    
    const compressedSize = compressedBuffer.length;
    
    // If compression didn't help much or made it larger, return original
    if (compressedSize >= originalSize * 0.95) {
      console.log(`PDF optimization didn't reduce size significantly, keeping original`);
      return {
        buffer: fileBuffer,
        compressed: false,
        originalSize,
        compressedSize: originalSize,
      };
    }
    
    const compressionRatio = ((originalSize - compressedSize) / originalSize * 100).toFixed(2);
    console.log(`PDF optimized: ${originalSize} → ${compressedSize} bytes (${compressionRatio}% reduction)`);
    
    return {
      buffer: compressedBuffer,
      compressed: true,
      originalSize,
      compressedSize,
    };
  } catch (error) {
    console.error('PDF compression error:', error);
    // If compression fails, return original
    return {
      buffer: fileBuffer,
      compressed: false,
      originalSize,
      compressedSize: originalSize,
    };
  }
}

/**
 * Get compression statistics
 */
export function getCompressionStats(originalSize, compressedSize) {
  const saved = originalSize - compressedSize;
  const ratio = ((saved / originalSize) * 100).toFixed(2);
  return {
    originalSize,
    compressedSize,
    saved,
    ratio: `${ratio}%`,
  };
}

