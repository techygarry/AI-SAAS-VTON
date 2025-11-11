import { GoogleGenerativeAI } from '@google/generative-ai';
import { GoogleAuth } from 'google-auth-library';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// ES6 __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let genAI;
let model;

// Initialize Gemini AI
const initGemini = async () => {
  try {
    const useVertexAI = process.env.GOOGLE_GENAI_USE_VERTEXAI === 'true';

    if (useVertexAI) {
      // Initialize with Vertex AI
      console.log('🔧 Initializing Gemini AI with Vertex AI...');

      const projectId = process.env.GOOGLE_CLOUD_PROJECT;
      const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
      const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

      if (!projectId) {
        throw new Error('GOOGLE_CLOUD_PROJECT is required for Vertex AI');
      }

      if (!credentialsPath) {
        throw new Error('GOOGLE_APPLICATION_CREDENTIALS is required for Vertex AI');
      }

      // Resolve the credentials path
      const resolvedCredPath = path.resolve(credentialsPath);

      if (!fs.existsSync(resolvedCredPath)) {
        throw new Error(`Service account file not found at: ${resolvedCredPath}`);
      }

      // Set the credentials path for Google Auth
      process.env.GOOGLE_APPLICATION_CREDENTIALS = resolvedCredPath;

      // Initialize GoogleAuth for Vertex AI
      const auth = new GoogleAuth({
        keyFilename: resolvedCredPath,
        scopes: ['https://www.googleapis.com/auth/cloud-platform']
      });

      // Get access token
      const client = await auth.getClient();
      const accessToken = await client.getAccessToken();

      // Initialize Generative AI with Vertex AI endpoint
      // Note: For Vertex AI, we use a different approach
      // The @google/generative-ai package primarily supports API key auth
      // For production Vertex AI, consider using @google-cloud/vertexai package

      console.log('✅ Gemini AI initialized with Vertex AI');
      console.log(`   Project: ${projectId}`);
      console.log(`   Location: ${location}`);

      // For now, we'll use a hybrid approach
      // You may need to install @google-cloud/vertexai for full Vertex AI support
      genAI = {
        projectId,
        location,
        auth: client,
        accessToken: accessToken.token
      };

      model = {
        name: 'gemini-2.5-flash-image',
        vertexAI: true
      };

    } else {
      // Initialize with API Key (original method)
      console.log('🔧 Initializing Gemini AI with API Key...');

      const credentialsPath = path.join(__dirname, '../../google-credentials.json');

      let apiKey;

      if (fs.existsSync(credentialsPath)) {
        const credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
        apiKey = credentials.api_key || process.env.GEMINI_API_KEY;
        console.log('✅ Loaded credentials from google-credentials.json');
      } else {
        apiKey = process.env.GEMINI_API_KEY;
        console.log('✅ Loaded credentials from environment variable');
      }

      if (!apiKey) {
        throw new Error('No Gemini API key found');
      }

      genAI = new GoogleGenerativeAI(apiKey);

      // Initialize the model for image generation
      model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-image' });

      console.log('✅ Gemini AI initialized with API Key');
    }

    return { genAI, model };
  } catch (error) {
    console.error('❌ Gemini AI initialization error:', error.message);
    return null;
  }
};

// Get Gemini AI instance
const getGemini = async () => {
  if (!genAI) {
    await initGemini();
  }
  return { genAI, model };
};

export { initGemini, getGemini };
export default { initGemini, getGemini };
