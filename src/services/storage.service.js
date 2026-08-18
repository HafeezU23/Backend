const {
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
} = require("@aws-sdk/client-s3");

const s3Client = require("../config/cloudfare");

// Initialize the S3 Client configured for Cloudflare R2

/**
 * Uploads an audio buffer to Cloudflare R2
 * @param {Buffer} audioBuffer - The audio file buffer from ElevenLabs
 * @param {string} fileName - Unique filename (e.g., audio-123456.mp3)
 * @returns {Promise<string>} - The public URL of the uploaded audio file
 */
const uploadAudioToR2 = async (audioBuffer, fileName) => {
  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: `audios/${fileName}`,
    Body: audioBuffer,
    ContentType: "audio/mpeg",
  });

  await s3Client.send(command);

  // Returns public URL (using your R2 public bucket domain or custom domain)
  return `https://${process.env.R2_PUBLIC_DOMAIN}/audios/${fileName}`;
};

/**
 * Retrieves a specific audio object's metadata and data from Cloudflare R2
 * @param {string} fileName - Unique filename to fetch (e.g., audio-123456.mp3)
 * @returns {Promise<Object>} - Object containing file metadata and the readable stream
 */
const getAudioFromR2 = async (fileName) => {
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: `audios/${fileName}`,
  });

  const response = await s3Client.send(command);

  return {
    contentType: response.ContentType,
    contentLength: response.ContentLength, // Size in bytes
    lastModified: response.LastModified,
    metadata: response.Metadata,
    // response.Body is a ReadableStream in Node.js, useful if you want to stream the file directly instead of using the public URL
    bodyStream: response.Body,
  };
};

/**
 * Lists all audio files and their basic metadata from the R2 bucket
 * @param {string} prefix - The folder prefix to search within (default: 'audios/')
 * @returns {Promise<Array>} - Array of objects containing file metadata
 */
const listAudiosFromR2 = async (prefix = "audios/") => {
  const command = new ListObjectsV2Command({
    Bucket: process.env.R2_BUCKET_NAME,
    Prefix: prefix,
  });

  const response = await s3Client.send(command);

  // If the bucket/prefix is empty, return an empty array
  if (!response.Contents) {
    return [];
  }

  // Map the response to clean metadata objects for your site
  return response.Contents.map((file) => ({
    key: file.Key,
    fileName: file.Key.replace(prefix, ""), // Removes 'audios/' to just show the name
    size: file.Size, // Size in bytes
    lastModified: file.LastModified,
    url: `https://${process.env.R2_PUBLIC_DOMAIN}/${file.Key}`, // Constructs the public URL
  }));
};

module.exports = {
  uploadAudioToR2,
  getAudioFromR2,
  listAudiosFromR2,
};
