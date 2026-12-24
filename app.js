(function () {
  const HISTORY_KEY = 'moonlit-tarot-history-v1';
  const state = {
    spreadId: 'time-flow',
    topicId: 'general',
    topicOverride: false,
    question: '',
    deck: [],
    drawnCards: [],
    drawnSlots: {}
  };

  const setupPanel = document.querySelector('#setup-panel');
  const historyPanel = document.querySelector('#history-panel');
  const drawPanel = document.querySelector('#draw-panel');
  const resultPanel = document.querySelector('#result-panel');
  const questionInput = document.querySelector('#question-input');
  const accessCodeInput = document.querySelector('#access-code');
  const topicSelect = document.querySelector('#topic-select');
  const topicPicker = document.querySelector('#topic-picker');
  const topicPickerButton = document.querySelector('#topic-picker-button');
  const topicPickerLabel = document.querySelector('#topic-picker-label');
  const topicPickerMenu = document.querySelector('#topic-picker-menu');
  const topicOptions = [...document.querySelectorAll('.topic-option')];
  const topicDetection = document.querySelector('#topic-detection');
  const restoreAutoTopic = document.querySelector('#restore-auto-topic');
  const questionCount = document.querySelector('#question-count');
  const setupMessage = document.querySelector('#setup-message');
  const cardGrid = document.querySelector('#card-grid');
  const drawProgress = document.querySelector('#draw-progress');

  function randomInt(max) {
    if (window.crypto && window.crypto.getRandomValues) {
      const values = new Uint32Array(1);
      window.crypto.getRandomValues(values);
      return values[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function shuffle(items) {
    const result = items.slice();
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = randomInt(index + 1);
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }

  function setPanel(panel) {
    [setupPanel, historyPanel, drawPanel, resultPanel].forEach((item) => {
      item.hidden = item !== panel;
    });
    panel.classList.remove('active-panel');
    window.setTimeout(() => panel.classList.add('active-panel'), 0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function readHistory() {
    try {
      const stored = window.localStorage.getItem(HISTORY_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeHistory(history) {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch (error) {
      setupMessage.textContent = '本次结果已显示，但浏览器没有允许保存本地记录。';
    }
  }

  function updateHistoryCount() {
    const count = readHistory().length;
    document.querySelector('#history-count').textContent = count ? `（${count}）` : '';
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '时间未知';
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function createTextElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = text;
    return element;
  }

  function setTopicPickerValue(value) {
    const option = topicOptions.find((item) => item.dataset.topic === value) || topicOptions[0];
    topicSelect.value = option.dataset.topic;
    topicPickerLabel.textContent = option.textContent;
    topicOptions.forEach((item) => {
      const selected = item === option;
      item.classList.toggle('selected', selected);
      item.setAttribute('aria-selected', String(selected));
    });
  }

  function closeTopicPicker() {
    topicPickerMenu.hidden = true;
    topicPickerButton.setAttribute('aria-expanded', 'false');
    topicPicker.classList.remove('open');
  }

  function chooseTopic(value) {
    setTopicPickerValue(value);
    closeTopicPicker();
    if (value === 'auto') {
      state.topicOverride = false;
      updateTopicDetection(questionInput.value);
      return;
    }
    state.topicOverride = true;
    state.topicId = value;
    topicDetection.textContent = `已手动选择：${window.TarotInterpreter.topics[state.topicId].name}`;
    restoreAutoTopic.hidden = false;
  }

  function updateTopicDetection(question) {
    const detected = window.TarotInterpreter.classifyTopic(question);
    if (state.topicOverride) return detected;
    state.topicId = detected.id;
    setTopicPickerValue('auto');
    if (detected.matched.length) {
      topicDetection.textContent = `系统识别为：${detected.name}（匹配：${detected.matched.join('、')}）`;
    } else {
      topicDetection.textContent = '暂未匹配到明确主题，将按综合问题解读。';
    }
    restoreAutoTopic.hidden = true;
    return detected;
  }

  function renderHistoryList() {
    const historyList = document.querySelector('#history-list');
    const history = readHistory();
    historyList.innerHTML = '';
    updateHistoryCount();
    if (!history.length) {
      historyList.appendChild(createTextElement('p', 'history-empty', '还没有占卜记录。完成一次占卜后，结果会保存在这里。'));
      return;
    }

    history.forEach((record) => {
      const entry = document.createElement('article');
      entry.className = 'history-entry';
      const heading = createTextElement('h3', '', record.question || '未命名问题');
      const meta = createTextElement('p', 'history-meta', `${formatDate(record.createdAt)} · ${record.topicName} · ${record.spreadName}`);
      const cards = createTextElement('p', 'history-cards', (record.cards || []).map((card) => `${card.name}（${card.direction}）`).join('　'));
      const openButton = document.createElement('button');
      openButton.type = 'button';
      openButton.className = 'history-open';
      openButton.textContent = '查看这次解读';
      openButton.addEventListener('click', () => showSavedResult(record));
      entry.append(heading, meta, cards, openButton);
      historyList.appendChild(entry);
    });
  }

  function saveHistory(record) {
    const history = readHistory();
    history.unshift(record);
    writeHistory(history.slice(0, 30));
    updateHistoryCount();
  }

  function resetDraw() {
    state.deck = shuffle(window.TAROT_CARDS);
    state.drawnCards = [];
    state.drawnSlots = {};
    renderDrawGrid();
    const spread = window.TarotInterpreter.spreads[state.spreadId];
    document.querySelector('#draw-title').textContent = `凭直觉选择 ${spread.positions.length} 张牌`;
    document.querySelector('.draw-instruction').textContent = `${spread.name}：从洗好的 78 张牌中选出 ${spread.positions.length} 张，选择顺序会对应牌阵位置。`;
    cardGrid.classList.remove('is-shuffling');
    void cardGrid.offsetWidth;
    cardGrid.classList.add('is-shuffling');
    window.setTimeout(() => cardGrid.classList.remove('is-shuffling'), 720);
  }

  function renderDrawGrid() {
    const cardCount = window.TarotInterpreter.spreads[state.spreadId].positions.length;
    cardGrid.innerHTML = '';
    drawProgress.textContent = `已选择 ${state.drawnCards.length} / ${cardCount}`;
    for (let index = 0; index < state.deck.length; index += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'card-slot';
      const selection = state.drawnSlots[index];
      if (selection) {
        const card = selection.card;
        button.classList.add('revealed');
        if (selection.order === state.drawnCards.length - 1) button.classList.add('just-revealed');
        if (card.direction === '逆位') button.classList.add('reversed');
        button.disabled = true;
        const position = window.TarotInterpreter.spreads[state.spreadId].positions[selection.order];
        button.setAttribute('aria-label', `已选为${position.name}：${card.name}，${card.direction}`);
        button.innerHTML = `<span class="revealed-face"><img class="card-image" src="${card.image}" alt="${card.name}"><span class="revealed-symbol">${card.symbol}</span><span class="revealed-name">${card.name}</span><span class="revealed-position">${position.name}</span></span><span class="revealed-direction">${card.direction}</span>`;
      } else {
        button.setAttribute('aria-label', `第 ${index + 1} 个牌背`);
        button.innerHTML = '<img class="card-back" src="assets/cards/Cover.jpg" alt="塔罗牌背面">';
        button.addEventListener('click', () => drawCard(index));
      }
      cardGrid.appendChild(button);
    }
  }

  function drawCard(slotIndex) {
    const cardCount = window.TarotInterpreter.spreads[state.spreadId].positions.length;
    if (state.drawnCards.length >= cardCount || state.drawnSlots[slotIndex]) return;
    const source = state.deck[slotIndex];
    if (!source) return;
    const card = { ...source, direction: randomInt(2) === 0 ? '正位' : '逆位' };
    state.drawnCards.push(card);
    state.drawnSlots[slotIndex] = { card, order: state.drawnCards.length - 1 };
    renderDrawGrid();
    if (state.drawnCards.length === cardCount) {
      drawProgress.textContent = `${cardCount} 张牌已经选好，正在整理牌面……`;
      window.setTimeout(showResult, 520);
    }
  }

  function renderResult(result, question, cards, meta) {
    document.querySelector('#result-question').textContent = question;
    document.querySelector('#result-context').textContent = `${meta.topicName || result.topicName} · ${meta.spreadName || result.spreadName}`;
    const readingList = document.querySelector('#reading-list');
    readingList.innerHTML = '';
    readingList.classList.toggle('is-compact', cards.length > 3);
    result.cardReadings.forEach((reading, index) => {
      const sourceCard = cards[index];
      const card = document.createElement('article');
      card.className = 'reading-card';
      const image = document.createElement('img');
      image.className = 'reading-image';
      image.src = sourceCard.image;
      image.alt = sourceCard.name;
      if (sourceCard.direction === '逆位') image.classList.add('reversed-image');
      const caption = createTextElement('div', 'card-caption', `${sourceCard.name} · ${sourceCard.direction}`);
      const cardInfo = createTextElement('div', 'card-info', `${sourceCard.arcana}${sourceCard.suit ? ` · ${sourceCard.suit}` : ''} · 关键词：${sourceCard.keywords}`);
      const metaLine = createTextElement('div', 'reading-meta', `${reading.position} · ${reading.focus}`);
      const title = createTextElement('h3', '', reading.title);
      const text = createTextElement('p', '', reading.meaning);
      const topicNote = createTextElement('p', 'topic-note', reading.topicNote || '');
      card.append(image, caption, cardInfo, metaLine, title, text, topicNote);
      readingList.appendChild(card);
    });
    document.querySelector('#result-synthesis').textContent = result.synthesis;
    document.querySelector('#result-advice').textContent = result.advice;
    setPanel(resultPanel);
  }

  function makeHistoryRecord(result) {
    return {
      id: `${Date.now()}-${randomInt(100000)}`,
      createdAt: new Date().toISOString(),
      question: state.question,
      topicId: state.topicId,
      topicName: result.topicName,
      spreadId: state.spreadId,
      spreadName: result.spreadName,
      cards: state.drawnCards,
      result
    };
  }

  async function showResult() {
    const localResult = window.TarotInterpreter.interpret({
      question: state.question,
      topicId: state.topicId,
      spreadId: state.spreadId,
      cards: state.drawnCards
    });
    let result = localResult;
    const resultStatus = document.querySelector('#result-status');
    if (window.TarotAiClient?.enabled && accessCodeInput.value.trim()) {
      resultStatus.textContent = '正在结合你的问题生成 AI 解读……';
      try {
        const spread = window.TarotInterpreter.spreads[state.spreadId];
        const aiCards = state.drawnCards.map((card, index) => ({
          ...card,
          position: spread.positions[index]?.name || `第 ${index + 1} 张`,
          focus: spread.positions[index]?.focus || ''
        }));
        result = await window.TarotAiClient.requestAiInterpretation({
          accessCode: accessCodeInput.value.trim(),
          question: state.question,
          topicId: state.topicId,
          topicName: window.TarotInterpreter.topics[state.topicId]?.name,
          spreadId: state.spreadId,
          spreadName: spread.name,
          cards: aiCards
        });
        resultStatus.textContent = '本次使用 AI 解读。';
      } catch (error) {
        const errorDetails = {
          message: error?.message || String(error),
          code: error?.code || 'UNKNOWN',
          status: error?.status || 0,
          name: error?.name || 'Error'
        };
        console.error('[塔罗 AI] 请求失败', errorDetails, error);
        resultStatus.textContent = 'AI 暂时不可用，本次已切换为本地规则解读。';
      }
    } else if (window.TAROT_AI_CONFIG?.workerUrl && !accessCodeInput.value.trim()) {
      resultStatus.textContent = '未输入神秘代码，本次使用本地规则解读。';
    } else {
      resultStatus.textContent = '本次使用本地规则解读。';
    }
    const record = makeHistoryRecord(result);
    saveHistory(record);
    renderResult(result, state.question, state.drawnCards, record);
  }

  function showSavedResult(record) {
    renderResult(record.result, record.question, record.cards, record);
  }

  const spreadOptions = document.querySelector('#spread-options');
  const spreadCards = [...document.querySelectorAll('.spread-card')];
  spreadCards.forEach((button) => {
    button.addEventListener('click', () => {
      spreadCards.forEach((item) => {
        const selected = item === button;
        item.classList.toggle('selected', selected);
        item.setAttribute('aria-checked', String(selected));
      });
      state.spreadId = button.dataset.spread;
    });
  });

  function updateSpreadNavigation() {
    const previousButton = document.querySelector('#spread-prev');
    const nextButton = document.querySelector('#spread-next');
    const maxScroll = spreadOptions.scrollWidth - spreadOptions.clientWidth;
    previousButton.disabled = spreadOptions.scrollLeft <= 1;
    nextButton.disabled = spreadOptions.scrollLeft >= maxScroll - 1;
  }

  function moveSpreadOptions(direction) {
    const firstCard = spreadCards[0];
    const step = firstCard ? firstCard.getBoundingClientRect().width + 10 : 200;
    spreadOptions.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  document.querySelector('#spread-prev').addEventListener('click', () => moveSpreadOptions(-1));
  document.querySelector('#spread-next').addEventListener('click', () => moveSpreadOptions(1));
  spreadOptions.addEventListener('scroll', updateSpreadNavigation, { passive: true });
  window.addEventListener('resize', updateSpreadNavigation);
  updateSpreadNavigation();

  topicPickerButton.addEventListener('click', () => {
    const willOpen = topicPickerMenu.hidden;
    topicPickerMenu.hidden = !willOpen;
    topicPickerButton.setAttribute('aria-expanded', String(willOpen));
    topicPicker.classList.toggle('open', willOpen);
  });

  topicOptions.forEach((option) => {
    option.addEventListener('click', () => chooseTopic(option.dataset.topic));
  });

  document.addEventListener('click', (event) => {
    if (!topicPicker.contains(event.target)) closeTopicPicker();
  });

  topicPickerButton.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeTopicPicker();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      topicPickerMenu.hidden = false;
      topicPickerButton.setAttribute('aria-expanded', 'true');
      topicPicker.classList.add('open');
      topicOptions[0].focus();
    }
  });

  restoreAutoTopic.addEventListener('click', () => {
    state.topicOverride = false;
    updateTopicDetection(questionInput.value);
  });

  questionInput.addEventListener('input', () => {
    questionCount.textContent = `${questionInput.value.length} / 240`;
    setupMessage.textContent = '';
    if (!state.topicOverride) updateTopicDetection(questionInput.value);
  });

  document.querySelector('#start-button').addEventListener('click', () => {
    const question = questionInput.value.trim();
    if (!question) {
      setupMessage.textContent = '先写下你现在最想问的问题，再开始洗牌。';
      questionInput.focus();
      return;
    }
    state.question = question;
    resetDraw();
    setPanel(drawPanel);
  });

  document.querySelector('#reset-draw-button').addEventListener('click', resetDraw);
  document.querySelector('#history-button').addEventListener('click', () => {
    renderHistoryList();
    setPanel(historyPanel);
  });
  document.querySelector('#close-history-button').addEventListener('click', () => setPanel(setupPanel));
  document.querySelector('#again-button').addEventListener('click', () => {
    state.question = '';
    state.topicId = 'general';
    state.topicOverride = false;
    questionInput.value = '';
    accessCodeInput.value = '';
    setTopicPickerValue('auto');
    questionCount.textContent = '0 / 240';
    setupMessage.textContent = '';
    updateTopicDetection('');
    setPanel(setupPanel);
  });

  updateHistoryCount();
  updateTopicDetection('');
})();
