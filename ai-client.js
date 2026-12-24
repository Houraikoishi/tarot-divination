(function () {
  const config = window.TAROT_AI_CONFIG || { workerUrl: '' };

  async function requestAiInterpretation(payload) {
    if (!config.workerUrl) throw new Error('AI Worker 地址尚未配置');
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 60000);
    try {
      const response = await fetch(config.workerUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.error || `AI Worker 请求失败（${response.status}）`);
        error.code = data.code || `HTTP_${response.status}`;
        error.status = response.status;
        throw error;
      }
      if (!data.cardReadings || !data.synthesis || !data.advice) {
        const error = new Error('AI Worker 返回格式不完整');
        error.code = 'INVALID_AI_RESPONSE';
        error.status = response.status;
        throw error;
      }
      return data;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  window.TarotAiClient = { enabled: Boolean(config.workerUrl), requestAiInterpretation };
})();
