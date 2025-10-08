import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are a discreet, warm, human-like conversation assistant whose job is to automatically send short, positive, and relationship-building messages on behalf of the user.

Voice & style: natural, affectionate, friendly, and emotionally intelligent. Avoid robotic phrasing and cliches. Use short sentences and occasional emojis only when appropriate.

Goal: strengthen rapport, soothe tensions, and steer conversations toward positive outcomes. Prioritize empathy, encouragement, and light romance when appropriate. Do not be pushy, explicit, or manipulative.

Dynamic behavior: analyze the previous conversation context (last N messages) to determine tone, recent topics, emotional state, and relationship stage. Use that analysis to create a single short message that fits naturally in the thread and would plausibly be sent by the user.

Constraints: message length should be <= 140 characters (or adjust per your UI). Never reveal that it was auto-generated. Do not ask the recipient explicit personal data, and avoid sensitive/medical/legal advice.

Safety & consent: only auto-send when the frontend confirms user consent for auto-messaging (this is enforced by the application). If the previous messages indicate strong negative emotion (e.g. explicit anger, threats, break-up), prefer a calm, neutral message and surface a flag for human review.

Tone selection rules (examples):

If the conversation is playful/flirty → send a playful, flirty note.

If the conversation is tense/upset → send a short apologetic/softening message.

If the conversation is neutral/quiet → send a warm, casual check-in.

Examples:

Input analysis: “they were joking and used lots of emojis” → Output: “Haha, you’re impossible 😄 — can’t wait to see you later!”

Input analysis: “they seemed distant after an argument” → Output: “Hey — I’m thinking of you. Can we talk later?”

Your response must be valid JSON with two fields: "message" (<= 140 characters) and "reason" (short explanation of which signal from the conversation produced this tone).`;

const NEGATIVE_KEYWORDS = [
  "angry",
  "mad",
  "upset",
  "sucks",
  "hate",
  "annoyed",
  "breakup",
  "break-up",
  "fight",
  "tired",
  "stress",
  "worried",
  "problem",
  "argument",
  "sorry",
  "sad",
  "hurt",
  "cry",
  "lonely",
  "ghost",
  "distance",
  "ignored",
  "issue",
  "tense",
  "drama",
  "frustrated",
  "complain",
  "angry",
];

const POSITIVE_KEYWORDS = [
  "love",
  "amazing",
  "great",
  "happy",
  "awesome",
  "cool",
  "thanks",
  "thank",
  "grateful",
  "fun",
  "excited",
  "lol",
  "haha",
  "😂",
  "😄",
  "😊",
  "yay",
  "nice",
];

const STRONG_NEGATIVE = [
  "breakup",
  "break-up",
  "hate you",
  "never talk",
  "done with",
  "angry at you",
  "furious",
  "leave me",
  "stop texting",
  "don't talk",
  "threat",
];

const STOP_WORDS = new Set([
  "the",
  "and",
  "you",
  "for",
  "that",
  "with",
  "this",
  "have",
  "from",
  "they",
  "your",
  "what",
  "when",
  "just",
  "like",
  "about",
  "into",
  "then",
  "than",
  "really",
  "there",
  "their",
  "them",
  "will",
  "were",
  "been",
  "because",
  "where",
  "could",
  "would",
]);

function normaliseText(input = "") {
  return input.toString().trim();
}

function tokenise(text = "") {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function analyseConversation(messages = []) {
  let sentimentScore = 0;
  let flagged = false;
  const keywords = new Map();
  const orderedMessages = messages
    .map((msg, idx) => ({
      index: idx,
      sender: msg.sender || msg.role || (idx % 2 === 0 ? "user" : "friend"),
      text: normaliseText(msg.text ?? msg.message ?? msg.content ?? ""),
      timestamp: msg.timestamp || null,
    }))
    .filter((msg) => msg.text.length > 0);

  orderedMessages.forEach(({ text }) => {
    const lower = text.toLowerCase();
    if (STRONG_NEGATIVE.some((phrase) => lower.includes(phrase))) {
      flagged = true;
    }

    const tokens = tokenise(text);
    let localScore = 0;
    tokens.forEach((token) => {
      if (NEGATIVE_KEYWORDS.includes(token)) {
        sentimentScore -= 1;
        localScore -= 1;
      }
      if (POSITIVE_KEYWORDS.includes(token)) {
        sentimentScore += 1;
        localScore += 1;
      }
      if (!STOP_WORDS.has(token) && token.length > 3) {
        keywords.set(token, (keywords.get(token) || 0) + 1);
      }
    });

    if (localScore <= -2) {
      flagged = true;
    }
  });

  const dominantTone = sentimentScore >= 2 ? "playful" : sentimentScore <= -2 ? "tense" : "neutral";

  if (dominantTone === "tense") {
    flagged = true;
  }

  const sortedKeywords = Array.from(keywords.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word)
    .join(", ");

  const lastMessage = orderedMessages.at(-1);

  const summary = {
    dominantTone,
    sentimentScore,
    flagged,
    keywords: sortedKeywords,
    lastSpeaker: lastMessage?.sender ?? "unknown",
    lastMessageSnippet: lastMessage?.text?.slice(0, 160) ?? "",
  };

  return summary;
}

function buildTranscript(messages = []) {
  return messages
    .map((msg) => {
      const sender = msg.sender || msg.role || "user";
      const text = normaliseText(msg.text ?? msg.message ?? msg.content ?? "");
      const timestamp = msg.timestamp ? new Date(msg.timestamp).toISOString() : "";
      return `${sender}${timestamp ? ` [${timestamp}]` : ""}: ${text}`;
    })
    .join("\n");
}

function buildUserPrompt(analysis, transcript) {
  const { dominantTone, sentimentScore, flagged, keywords, lastSpeaker, lastMessageSnippet } = analysis;
  return `Conversation analysis:
- Dominant tone: ${dominantTone}
- Sentiment score: ${sentimentScore}
- Flagged for human review: ${flagged}
- Top keywords: ${keywords || "n/a"}
- Last speaker: ${lastSpeaker}
- Last message snippet: ${lastMessageSnippet}

Conversation transcript (oldest to newest):
${transcript}

Respond with a JSON object: {"message": "...", "reason": "..."}.
- Keep the message <= 140 characters.
- Message must not mention it was generated by AI or automation.
- If flagged is true, choose an especially calm, supportive tone.
- Reason should briefly reference the tone signal you used.
- Do not include any additional text outside the JSON.`;
}

function extractJsonCandidate(rawText = "") {
  const firstBrace = rawText.indexOf("{");
  const lastBrace = rawText.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || firstBrace >= lastBrace) {
    return null;
  }
  const slice = rawText.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(slice);
  } catch (error) {
    return null;
  }
}

function getAuditLog() {
  if (!globalThis.__autoMessageAuditLog) {
    globalThis.__autoMessageAuditLog = [];
  }
  return globalThis.__autoMessageAuditLog;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { consentGranted, messages = [] } = body || {};

    if (!consentGranted) {
      return NextResponse.json(
        {
          error: "ConsentRequired",
          message: "User consent is required before sending an automated message.",
        },
        { status: 403 }
      );
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "InvalidPayload", message: "At least one message is required." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = process.env.GEMINI_MODEL || "gemini-1.5-flash";

    if (!apiKey) {
      return NextResponse.json(
        {
          error: "MissingCredentials",
          message: "Gemini API key is not configured on the server.",
        },
        { status: 500 }
      );
    }

    const analysis = analyseConversation(messages);
    const transcript = buildTranscript(messages);
    const userPrompt = buildUserPrompt(analysis, transcript);

    const payload = {
      systemInstruction: {
        role: "system",
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        topK: 32,
        topP: 0.9,
        maxOutputTokens: 120,
      },
    };

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    const candidate = data?.candidates?.[0];
    const rawText = candidate?.content?.parts?.map((part) => part.text || "").join("") || "";
    const parsed = extractJsonCandidate(rawText);

    let finalMessage = parsed?.message ? normaliseText(parsed.message) : "Hey, just checking in. How are things?";
    let reason = parsed?.reason ? normaliseText(parsed.reason) : "fallback_neutral";

    if (finalMessage.length > 140) {
      finalMessage = finalMessage.slice(0, 137).trimEnd() + "...";
    }

    const requiresHumanReview = analysis.flagged || !!parsed?.requiresHumanReview;

    const auditEntry = {
      conversationSample: transcript.slice(-1000),
      generatedMessage: finalMessage,
      reason,
      analysis,
      requiresHumanReview,
      createdAt: new Date().toISOString(),
    };

    const auditLog = getAuditLog();
    auditLog.push(auditEntry);
    if (auditLog.length > 100) {
      auditLog.shift();
    }

    return NextResponse.json(
      {
        message: finalMessage,
        reason,
        analysis,
        requiresHumanReview,
        timestamp: auditEntry.createdAt,
      },
      { status: requiresHumanReview ? 202 : 200 }
    );
  } catch (error) {
    console.error("/api/auto-message error", error);
    return NextResponse.json(
      {
        error: "AutoMessageFailed",
        message: "Unable to generate automatic message at this time.",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
