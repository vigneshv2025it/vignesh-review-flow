import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface IncomingReview {
  id: string;
  customerName: string;
  product: string;
  rating: number;
  review: string;
}

interface AnalyzedReviewOutput {
  id: string;
  customerName: string;
  product: string;
  rating: number;
  review: string;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  priority: 'Low' | 'Medium' | 'High';
  reply: string;
  reasoning: string;
}

function interpolateTemplate(template: string, item: IncomingReview): string {
  return template
    .replace(/\{\{\s*\$json\.customerName\s*\}\}/g, item.customerName)
    .replace(/\{\{\s*\$json\.product\s*\}\}/g, item.product)
    .replace(/\{\{\s*\$json\.rating\s*\}\}/g, String(item.rating))
    .replace(/\{\{\s*\$json\.review\s*\}\}/g, item.review);
}

app.post('/api/analyze-reviews', async (req, res) => {
  try {
    const { reviews, systemPrompt, userPromptTemplate, thinkingLevel } = req.body as {
      reviews?: IncomingReview[];
      systemPrompt?: string;
      userPromptTemplate?: string;
      thinkingLevel?: 'minimal' | 'low' | 'medium';
    };

    if (!Array.isArray(reviews) || reviews.length === 0) {
      res.status(400).json({ error: 'Provide at least one customer review to analyze.' });
      return;
    }

    if (reviews.length > 25) {
      res.status(400).json({ error: 'Maximum 25 reviews can be processed per workflow run.' });
      return;
    }

    const sanitizedReviews: IncomingReview[] = reviews.map((r, idx) => ({
      id: typeof r?.id === 'string' && r.id.trim() ? r.id.trim() : `rev-${idx + 1}`,
      customerName: String(r?.customerName ?? 'Customer').trim().slice(0, 80),
      product: String(r?.product ?? 'Product').trim().slice(0, 120),
      rating: Math.max(1, Math.min(5, Number(r?.rating) || 3)),
      review: String(r?.review ?? '').trim().slice(0, 1000),
    }));

    const resolvedSystemPrompt =
      typeof systemPrompt === 'string' && systemPrompt.trim()
        ? systemPrompt.trim()
        : 'You are an e-commerce customer support AI Agent. Analyze each customer review for sentiment (Positive, Negative, or Neutral), assign support priority (Low, Medium, or High), write a concise, polite, professional customer reply tailored to the customer and product, and give a short 1-sentence reasoning.';

    const defaultTemplate = `Customer Name: {{ $json.customerName }}
Product: {{ $json.product }}
Rating: {{ $json.rating }}/5
Review: {{ $json.review }}`;

    const activeTemplate =
      typeof userPromptTemplate === 'string' && userPromptTemplate.trim()
        ? userPromptTemplate.trim()
        : defaultTemplate;

    const formattedBatch = sanitizedReviews
      .map((item, idx) => `--- Review #${idx + 1} (id: "${item.id}") ---\n${interpolateTemplate(activeTemplate, item)}`)
      .join('\n\n');

    const safeThinking =
      thinkingLevel === 'minimal' || thinkingLevel === 'low' || thinkingLevel === 'medium'
        ? thinkingLevel
        : 'low';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `${resolvedSystemPrompt}\n\nReturn a JSON array with one object per input review, preserving each review's exact "id". Sentiment must be exactly "Positive", "Negative", or "Neutral". Priority must be exactly "Low", "Medium", or "High".`,
      input: `Analyze the following ${sanitizedReviews.length} customer reviews and return structured JSON matching the schema:\n\n${formattedBatch}`,
      generation_config: {
        thinking_level: safeThinking,
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Exact id from the input review.' },
              sentiment: {
                type: 'string',
                enum: ['Positive', 'Negative', 'Neutral'],
                description: 'Detected sentiment of the review.',
              },
              priority: {
                type: 'string',
                enum: ['Low', 'Medium', 'High'],
                description: 'Assigned support triage priority.',
              },
              reply: {
                type: 'string',
                description: 'Concise, polite, professional reply addressed to the customer by name.',
              },
              reasoning: {
                type: 'string',
                description: 'Brief one-sentence explanation for the sentiment and priority.',
              },
            },
            required: ['id', 'sentiment', 'priority', 'reply', 'reasoning'],
          },
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '[]';
    let parsed: Array<{
      id: string;
      sentiment: string;
      priority: string;
      reply: string;
      reasoning: string;
    }>;

    try {
      parsed = JSON.parse(rawText);
    } catch {
      res.status(502).json({
        error: 'The AI model returned malformed JSON. Please re-run the workflow.',
      });
      return;
    }

    const byId = new Map(parsed.map((item) => [item.id, item]));

    const results: AnalyzedReviewOutput[] = sanitizedReviews.map((item, idx) => {
      const match = byId.get(item.id) ?? parsed[idx];
      const rawSentiment = match?.sentiment;
      const sentiment: 'Positive' | 'Negative' | 'Neutral' =
        rawSentiment === 'Positive' || rawSentiment === 'Negative' || rawSentiment === 'Neutral'
          ? rawSentiment
          : item.rating >= 4
            ? 'Positive'
            : item.rating <= 2
              ? 'Negative'
              : 'Neutral';

      const rawPriority = match?.priority;
      const priority: 'Low' | 'Medium' | 'High' =
        rawPriority === 'Low' || rawPriority === 'Medium' || rawPriority === 'High'
          ? rawPriority
          : sentiment === 'Negative'
            ? 'High'
            : sentiment === 'Neutral'
              ? 'Medium'
              : 'Low';

      return {
        ...item,
        sentiment,
        priority,
        reply: String(match?.reply ?? '').trim() || `Thank you for your feedback on the ${item.product}, ${item.customerName}.`,
        reasoning: String(match?.reasoning ?? '').trim() || 'Evaluated from rating and review text.',
      };
    });

    res.json({
      results,
      modelUsed: 'gemini-helium',
      processedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const err = error as { status?: number; message?: string };
    const status = err?.status === 429 ? 429 : err?.status === 403 ? 403 : 500;
    const message =
      status === 429
        ? 'AI rate limit reached. Please wait a moment and try again.'
        : status === 403
          ? 'API key permission denied. Please check your key in Settings > Secrets.'
          : err?.message || 'Failed to execute AI Agent node.';
    console.error('Error in /api/analyze-reviews:', err);
    res.status(status).json({ error: message });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReviewFlow Lab server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
