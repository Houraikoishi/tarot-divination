(function () {
  const spreads = {
    'time-flow': {
      name: '时间流',
      positions: [
        { name: '过去', focus: '已经发生的影响与经验' },
        { name: '现在', focus: '当前的状态与核心课题' },
        { name: '未来', focus: '如果保持当前方向，可能出现的趋势' }
      ]
    },
    advice: {
      name: '行动建议',
      positions: [
        { name: '现状', focus: '此刻最需要看清的局面' },
        { name: '阻碍', focus: '正在消耗你或限制你的因素' },
        { name: '建议', focus: '可以尝试采取的方向' }
      ]
    }
  };

  const topics = {
    general: {
      name: '综合问题',
      lens: '事情整体的走向、你的状态和可以掌握的行动',
      advice: '把问题拆成一个今天就能完成的小动作，再给自己留出复盘的时间。'
    },
    love: {
      name: '感情关系',
      lens: '沟通、边界、真实需求和关系中的互动',
      advice: '先确认自己的真实感受，再用清楚而不指责的方式表达需求。'
    },
    work: {
      name: '工作 / 求职',
      lens: '能力、机会、现实条件和行动节奏',
      advice: '把目标拆成一项可执行的准备工作，例如整理信息、投递或练习表达。'
    },
    money: {
      name: '金钱与资源',
      lens: '收入、支出、资源分配和现实安全感',
      advice: '先核对手上的事实和预算，再决定下一步，避免只凭焦虑做选择。'
    },
    study: {
      name: '学习与成长',
      lens: '投入方式、能力积累、反馈和长期节奏',
      advice: '选择一个最重要的知识点或练习，保持连续的小投入，不必一次完成全部目标。'
    },
    choice: {
      name: '选择与决定',
      lens: '不同选项的代价、收获和你真正重视的东西',
      advice: '把每个选项的现实成本写下来，再区分“我想要什么”和“我害怕什么”。'
    }
  };

  const topicKeywords = {
    love: ['感情', '恋爱', '爱情', '喜欢', '暗恋', '表白', '复合', '分手', '对象', '伴侣', '关系', '联系', '对方', '前任', '暧昧', '他会', '她会'],
    work: ['工作', '求职', '找工作', '面试', '岗位', '职业', '公司', '同事', '老板', '辞职', '跳槽', '升职', '收入'],
    money: ['钱', '金钱', '财务', '收入', '支出', '存款', '投资', '理财', '买房', '买车', '债务', '消费'],
    study: ['学习', '考试', '成绩', '学校', '课程', '考研', '论文', '技能', '进步', '成长', '培训'],
    choice: ['要不要', '还是', '选择', '决定', '该不该', '是否继续', '两个选项', '哪一个', '怎么办']
  };

  function classifyTopic(question) {
    const text = String(question || '').trim().toLowerCase();
    if (!text) return { id: 'general', name: topics.general.name, matched: [] };
    const priority = ['love', 'work', 'money', 'study', 'choice'];
    const scored = priority.map((id) => {
      const matched = topicKeywords[id].filter((keyword) => text.includes(keyword.toLowerCase()));
      return { id, matched, score: matched.length };
    });
    scored.sort((left, right) => right.score - left.score || priority.indexOf(left.id) - priority.indexOf(right.id));
    const best = scored[0];
    if (!best || best.score === 0) return { id: 'general', name: topics.general.name, matched: [] };
    return { id: best.id, name: topics[best.id].name, matched: best.matched };
  }

  function interpret(input) {
    const spread = spreads[input.spreadId] || spreads['time-flow'];
    const topic = topics[input.topicId] || topics.general;
    const cards = input.cards || [];
    const question = input.question || '我现在最需要留意什么？';
    const cardReadings = cards.map((card, index) => {
      const position = spread.positions[index] || { name: `第 ${index + 1} 张`, focus: '这张牌带来的提醒' };
      const isReversed = card.direction === '逆位';
      const meaning = isReversed ? card.reversed : card.upright;
      return {
        position: position.name,
        focus: position.focus,
        title: `${card.name} · ${card.direction}`,
        meaning,
        keywords: card.keywords,
        topicNote: `放在${topic.name}里，可以重点观察${topic.lens}。`
      };
    });

    const names = cards.map((card) => card.name).join('、');
    const reversedCount = cards.filter((card) => card.direction === '逆位').length;
    let synthesis = `围绕“${question}”，这次以${topic.name}为主题，${spread.name}里的${names || '牌面'}呈现出一条从感受走向行动的线索。`;
    if (reversedCount === 0) {
      synthesis += '牌面整体比较顺行，说明你已经拥有一部分可以使用的能量，关键在于把想法落到具体步骤上。';
    } else if (reversedCount === cards.length) {
      synthesis += '三张牌都以逆位出现，提醒你先整理内在状态和现实信息，再给自己一个明确结论。';
    } else {
      synthesis += '正逆位交错，说明外部机会与内在顾虑同时存在，先处理最影响判断的那个顾虑会更有帮助。';
    }

    const advice = `${topic.advice}${spread === spreads.advice ? '你不需要一次解决全部问题，先完成最小的一步即可。' : '保持主动，但不要为了立刻得到答案而忽略自己的节奏。'}`;

    return { spreadName: spread.name, topicName: topic.name, cardReadings, synthesis, advice };
  }

  // 这是后续接入大模型时保持不变的解读服务契约。
  // 替换 interpret 的内部实现即可，页面仍然传入同样的 input 并展示同样的结果字段。
  // 后续接入大模型时可以替换 classifyTopic，页面仍使用相同的返回结构。
  window.TarotInterpreter = { mode: 'local-prototype', spreads, topics, classifyTopic, interpret };
})();
