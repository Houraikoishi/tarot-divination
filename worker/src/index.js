const MODEL = '@cf/zai-org/glm-4.7-flash';
const MAX_DAILY_CALLS_PER_INSTANCE = 5;
const MAX_QUESTION_LENGTH = 240;
const MAX_COMPLETION_TOKENS = 3000;
const callsByDay = new Map();

const SYSTEM_PROMPT = `你是一个温和、具体、克制的塔罗解读助手。你必须围绕用户的真实问题解读牌面，不要只复述通用牌义，也不要声称结果是确定的预言。
请结合用户问题、问题主题、牌阵名称、每张牌的位置、牌名、正位或逆位、牌面关键词。每张牌都要说明它和用户问题的关系，整体分析要指出牌面之间的联系，建议要具体可执行但不能替用户做绝对决定。
不要涉及医疗、法律、投资保证或危险行为的确定性判断；遇到这类问题时，用谨慎的自我反思和信息核实建议表达。
只返回 JSON，不要使用 Markdown 代码块，格式必须是：
{"cardReadings":[{"position":"位置","focus":"位置含义","title":"牌名 · 正位或逆位","meaning":"结合用户问题的单牌解读","keywords":"关键词","topicNote":"这张牌与主题的关联"}],"synthesis":"围绕用户问题的整体分析","advice":"具体且温和的行动建议"}`;

function corsHeaders(origin, allowedOrigin) {
  return {
    'Access-Control-Allow-Origin': allowedOrigin && origin === allowedOrigin ? origin : allowedOrigin || '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin'
  };
}

function jsonResponse(body, status, origin, allowedOrigin) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(origin, allowedOrigin) } });
}

function withinLocalLimit(request) {
  const day = new Date().toISOString().slice(0, 10);
  const key = `${day}:${request.headers.get('CF-Connecting-IP') || 'unknown-client'}`;
  const count = callsByDay.get(key) || 0;
  if (count >= MAX_DAILY_CALLS_PER_INSTANCE) return false;
  callsByDay.set(key, count + 1);
  return true;
}

function normalizeResult(result, cards, meta) {
  const readings = Array.isArray(result.cardReadings) ? result.cardReadings : [];
  return {
    topicName: meta.topicName,
    spreadName: meta.spreadName,
    cardReadings: cards.map((card, index) => ({
      position: readings[index]?.position || card.position,
      focus: readings[index]?.focus || card.focus,
      title: readings[index]?.title || `${card.name} · ${card.direction}`,
      meaning: readings[index]?.meaning || '这张牌提醒你结合当前问题继续观察自己的感受和现实信息。',
      keywords: readings[index]?.keywords || card.keywords,
      topicNote: readings[index]?.topicNote || ''
    })),
    synthesis: String(result.synthesis || '').slice(0, 5000),
    advice: String(result.advice || '').slice(0, 3000)
  };
}

function hasCompleteResultShape(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Array.isArray(value.cardReadings) &&
    value.cardReadings.length > 0 &&
    typeof value.synthesis === 'string' &&
    value.synthesis.trim() &&
    typeof value.advice === 'string' &&
    value.advice.trim()
  );
}

function parseModelResponse(value, depth = 0) {
  if (depth > 6) throw new Error('响应包装层超过解析深度');
  if (hasCompleteResultShape(value)) return value;

  if (Array.isArray(value)) {
    if (!value.length) throw new Error('响应数组为空');
    for (const item of value) {
      try { return parseModelResponse(item, depth + 1); } catch {}
    }
    throw new Error('响应数组中没有完整解读对象');
  }

  if (value && typeof value === 'object' && !Array.isArray(value)) {
    if (value.content === null && value.reasoning) {
      throw new Error('模型只返回 reasoning，content 为空');
    }
    for (const key of ['response', 'result', 'choices', 'message', 'content', 'output', 'text']) {
      if (value[key] === undefined) continue;
      try { return parseModelResponse(value[key], depth + 1); } catch {}
    }
    throw new Error('响应对象缺少 cardReadings、synthesis 或 advice');
  }

  if (typeof value !== 'string') throw new Error('模型响应不是对象或字符串');
  const cleaned = value
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const jsonStart = cleaned.indexOf('{');
  const jsonEnd = cleaned.lastIndexOf('}');
  if (jsonStart < 0 || jsonEnd <= jsonStart) throw new Error('响应中没有找到完整 JSON 对象');
  return parseModelResponse(JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1)), depth + 1);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders(origin, allowedOrigin) });
    if (request.method !== 'POST') return jsonResponse({ error: '只接受 POST 请求' }, 405, origin, allowedOrigin);
    let input;
    try { input = await request.json(); } catch { return jsonResponse({ error: '请求内容不是有效 JSON' }, 400, origin, allowedOrigin); }
    if (!env.DIVINATION_CODE || input.accessCode !== env.DIVINATION_CODE) return jsonResponse({ error: '神秘代码不正确' }, 401, origin, allowedOrigin);
    if (!withinLocalLimit(request)) return jsonResponse({ error: '今日调用次数已达到限制' }, 429, origin, allowedOrigin);

    const question = String(input.question || '').trim().slice(0, MAX_QUESTION_LENGTH);
    const cards = Array.isArray(input.cards) ? input.cards.slice(0, 10) : [];
    if (!question || !cards.length) return jsonResponse({ error: '缺少问题或牌面数据' }, 400, origin, allowedOrigin);
    const userPrompt = JSON.stringify({ question, topic: input.topicName || input.topicId || '综合问题', spread: input.spreadName || input.spreadId || '时间流', cards });

    let response;
    try {
      response = await env.AI.run(MODEL, {
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userPrompt }],
        max_completion_tokens: MAX_COMPLETION_TOKENS,
        temperature: 0.7
      });
    } catch (error) {
      console.error('AI_RUN_FAILED', {
        message: error?.message || String(error),
        name: error?.name || 'Error',
        stack: error?.stack || ''
      });
      return jsonResponse({ error: '大模型调用失败', code: 'AI_RUN_FAILED' }, 502, origin, allowedOrigin);
    }

    const rawValue = response?.response ?? response?.result?.response ?? response?.result ?? response;
    const raw = typeof rawValue === 'string' ? rawValue : JSON.stringify(rawValue);
    let parsed;
    try {
      parsed = parseModelResponse(rawValue);
    } catch (error) {
      const emptyContentError = error?.message?.includes('reasoning，content 为空');
      const shapeError = error?.message?.includes('缺少') || error?.message?.includes('解析深度');
      const code = emptyContentError ? 'AI_EMPTY_CONTENT' : shapeError ? 'AI_RESPONSE_SHAPE_INVALID' : 'AI_RESPONSE_PARSE_FAILED';
      const event = emptyContentError ? 'AI_EMPTY_CONTENT' : shapeError ? 'AI_RESPONSE_SHAPE_INVALID' : 'AI_RESPONSE_PARSE_FAILED';
      console.error(event, {
        message: error?.message || String(error),
        rawLength: String(raw).length,
        rawPreview: String(raw).slice(0, 300),
        responseKeys: rawValue && typeof rawValue === 'object' ? Object.keys(rawValue) : []
      });
      const errorMessage = emptyContentError ? '大模型没有返回最终内容' : shapeError ? '大模型返回字段不完整' : '大模型返回格式无法解析';
      return jsonResponse({ error: errorMessage, code }, 502, origin, allowedOrigin);
    }

    return jsonResponse(normalizeResult(parsed, cards, {
      topicName: input.topicName || input.topicId || '综合问题',
      spreadName: input.spreadName || input.spreadId || '时间流'
    }), 200, origin, allowedOrigin);
  }
};
