const Anthropic = require('@anthropic-ai/sdk');
const logger = require('../utils/logger');
const settingsService = require('./settingsService');
require('dotenv').config();

const MODEL = 'claude-haiku-4-5';
const MAX_TOKENS = 200;

let cachedClient = null;
let cachedApiKey = null;

/**
 * Get an Anthropic client built from the configured API key (DB setting, falling
 * back to ANTHROPIC_API_KEY env var). The client is cached and only rebuilt when
 * the key changes.
 * @returns {Promise<Anthropic|null>}
 */
async function getClient() {
  const apiKey = await settingsService.getSetting('ANTHROPIC_API_KEY');

  if (!apiKey) {
    return null;
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new Anthropic({ apiKey });
    cachedApiKey = apiKey;
  }

  return cachedClient;
}

const CLASSIFY_SYSTEM_PROMPT = `You are a social media comment classifier. Analyze the comment and return ONLY a valid JSON object with no markdown, no explanation, no extra text. JSON format: { type: string (positive|negative|question|spam), sentiment_score: float 0.0-1.0, language: string (punjabi|hindi|english|mixed), is_abusive: boolean, key_issue: string or null }. Rules: positive = appreciation/thanks/love/praise. negative = complaint/problem/bad experience/dissatisfied. question = asking for info/price/details. spam = irrelevant/promotional/gibberish/repeated characters. is_abusive = true if contains hate speech or offensive language. key_issue = brief 3-5 word description of problem if negative, else null.`;

const FALLBACK_CLASSIFICATION = {
  type: 'positive',
  sentiment_score: 0.5,
  language: 'unknown',
  is_abusive: false,
  key_issue: null,
};

/**
 * Classify a comment using Claude.
 * @param {string} commentText
 * @param {boolean} hasMedia
 * @returns {Promise<object>}
 */
async function classifyComment(commentText, hasMedia) {
  if (hasMedia && (!commentText || commentText.trim() === '')) {
    return {
      type: 'image_gif',
      sentiment_score: 0.5,
      language: 'unknown',
      is_abusive: false,
      key_issue: null,
    };
  }

  try {
    const anthropic = await getClient();
    if (!anthropic) {
      throw new Error('ANTHROPIC_API_KEY is not configured');
    }

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: CLASSIFY_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Classify this comment: ${commentText}`,
        },
      ],
    });

    const rawText = response.content?.[0]?.text?.trim() || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : rawText;

    const parsed = JSON.parse(jsonString);

    return {
      type: parsed.type,
      sentiment_score: parsed.sentiment_score,
      language: parsed.language,
      is_abusive: parsed.is_abusive,
      key_issue: parsed.key_issue ?? null,
    };
  } catch (error) {
    logger.error(`claudeService.classifyComment error: ${error.message}`);
    return { ...FALLBACK_CLASSIFICATION };
  }
}

/**
 * Generate a reply for a classified comment.
 * @param {{ text: string, type: string, sentiment_score: number, language: string, key_issue: string|null }} commentData
 * @param {{ language: string, tone: string, custom_positive_reply: string|null, custom_negative_reply: string|null }} replyConfig
 * @returns {Promise<string|null>}
 */
async function generateReply(commentData, replyConfig) {
  if (commentData.type === 'spam') {
    return null;
  }

  let systemPrompt = `You are a social media reply generator. Generate a single short reply comment. Return ONLY the reply text, no quotes, no explanation, max 150 characters.

Tone: ${replyConfig.tone}
- professional: formal and polished
- friendly: warm and casual
- casual: relaxed, can use common phrases

Language rules:
- If language config is 'auto': reply in same language as the original comment
- If 'punjabi': reply in Punjabi script mixed with some English
- If 'hindi': reply in Hindi or Hinglish
- If 'english': reply in English only

Reply type rules:
- positive comment: warm thank you with appreciation, make them feel valued
- negative comment: empathetic apology, acknowledge their issue briefly, invite to DM for resolution
- question comment: helpful short answer or invite them to DM for details
- image_gif comment: friendly fun reaction`;

  if (replyConfig.custom_positive_reply && commentData.type === 'positive') {
    systemPrompt += `\n\nUse this exact custom reply template: ${replyConfig.custom_positive_reply}`;
  }

  if (replyConfig.custom_negative_reply && commentData.type === 'negative') {
    systemPrompt += `\n\nUse this exact custom reply template: ${replyConfig.custom_negative_reply}`;
  }

  systemPrompt += `\n\nNo hashtags. No emojis unless tone is friendly or casual.`;

  try {
    const anthropic = await getClient();
    if (!anthropic) {
      throw new Error('ANTHROPIC_API_KEY is not configured');
    }

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: `Generate reply for this ${commentData.type} comment: ${commentData.text}`,
        },
      ],
    });

    const replyText = response.content?.[0]?.text?.trim() || '';
    return replyText || null;
  } catch (error) {
    logger.error(`claudeService.generateReply error: ${error.message}`);
    return null;
  }
}

module.exports = { classifyComment, generateReply };
