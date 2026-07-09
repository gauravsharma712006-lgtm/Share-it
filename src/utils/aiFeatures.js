/**
 * src/utils/aiFeatures.js
 *
 * Three AI capabilities used across the app:
 *   1. moderateMessage  — blocks toxic/harmful messages before they're saved
 *   2. getSmartReplies  — suggests 3 contextual reply options for a conversation
 *   3. summarizeChat    — produces a short TL;DR of recent messages
 *
 * Uses Groq API (llama-3.1-8b-instant) — free tier.
 */

const GROQ_BASE = 'https://api.groq.com/openai/v1/chat/completions';

function getHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper: call Groq and return the first message content string
// ─────────────────────────────────────────────────────────────────────────────
async function callGroq(systemPrompt, userPrompt, maxTokens = 256) {
    const res = await fetch(GROQ_BASE, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
            model: 'llama-3.1-8b-instant',
            max_tokens: maxTokens,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user',   content: userPrompt }
            ]
        })
    });

    if (!res.ok) {
        const err = await res.text();
        throw new Error(`Groq API error ${res.status}: ${err}`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() ?? '';
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. CONTENT MODERATION
// ─────────────────────────────────────────────────────────────────────────────
async function moderateMessage(message) {
    if (!message || message.trim().length === 0) return { blocked: false };

    const SYSTEM = `You are a content moderator for a private chat app between friends.
Flag ONLY messages that are clearly: hate speech, violent threats, self-harm encouragement, or explicit sexual content directed at a non-consenting party.
Respond ONLY with valid JSON in one of these two shapes:
  {"blocked": false}
  {"blocked": true, "reason": "<short reason>", "suggestion": "<friendly rewrite hint>"}
No other text.`;

    try {
        const raw  = await callGroq(SYSTEM, message, 120);
        const json = JSON.parse(raw.replace(/```json|```/g, '').trim());
        return json;
    } catch (err) {
        // Fail open — never block a message due to an AI/network error
        console.warn('[moderation] failed, passing message through:', err.message);
        return { blocked: false };
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. SMART REPLY SUGGESTIONS
// ─────────────────────────────────────────────────────────────────────────────
async function getSmartReplies(messages, currentUser) {
    if (!messages || messages.length === 0) return [];

    const SYSTEM = `You are a smart reply assistant for a casual chat app.
Given recent chat messages, suggest exactly 3 short, natural, varied replies the user ("${currentUser}") could send next.
Keep each reply under 12 words. Vary tone: one casual, one expressive, one question or action.
Respond ONLY with a JSON array of 3 strings. No other text. Example:
["Sounds great!", "I totally agree with that 🙌", "When are you free to meet?"]`;

    const recent = messages.slice(-10);
    const transcript = recent
        .map(m => `${m.sender}: ${m.message || '[file]'}`)
        .join('\n');

    try {
        const raw     = await callGroq(SYSTEM, transcript, 200);
        const replies = JSON.parse(raw.replace(/```json|```/g, '').trim());
        if (Array.isArray(replies)) return replies.slice(0, 3);
        return [];
    } catch (err) {
        console.warn('[smart-reply] failed:', err.message);
        return [];
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. CHAT SUMMARIZATION
// ─────────────────────────────────────────────────────────────────────────────
async function summarizeChat(messages) {
    if (!messages || messages.length < 5) {
        return 'Not enough messages to summarize yet.';
    }

    const SYSTEM = `You are a helpful assistant that summarizes chat conversations.
Write a concise 2-3 sentence summary of what was discussed.
Be neutral and factual. Do not invent details. Plain text only, no markdown.`;

    const recent = messages.slice(-40);
    const transcript = recent
        .filter(m => !m.deleted && m.message)
        .map(m => `${m.sender}: ${m.message}`)
        .join('\n');

    try {
        return await callGroq(SYSTEM, transcript, 256);
    } catch (err) {
        console.warn('[summarize] failed:', err.message);
        return 'Summary unavailable right now.';
    }
}

module.exports = { moderateMessage, getSmartReplies, summarizeChat };