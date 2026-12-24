(function () {
  const spreads = {
    daily: {
      name: '每日一牌',
      description: '今日主题 · 今日提醒',
      positions: [
        { name: '今日提醒', focus: '今天最值得留意的能量与方向' }
      ]
    },
    'time-flow': {
      name: '时间流',
      description: '过去 · 现在 · 未来',
      positions: [
        { name: '过去', focus: '已经发生的影响与经验' },
        { name: '现在', focus: '当前的状态与核心课题' },
        { name: '未来', focus: '如果保持当前方向，可能出现的趋势' }
      ]
    },
    advice: {
      name: '行动建议',
      description: '现状 · 阻碍 · 建议',
      positions: [
        { name: '现状', focus: '此刻最需要看清的局面' },
        { name: '阻碍', focus: '正在消耗你或限制你的因素' },
        { name: '建议', focus: '可以尝试采取的方向' }
      ]
    },
    choice: {
      name: '二选一',
      description: '选项 A · 选项 B · 隐藏影响 · 内心倾向 · 综合建议',
      positions: [
        { name: '选项 A', focus: '选择 A 的发展倾向与代价' },
        { name: '选项 B', focus: '选择 B 的发展倾向与代价' },
        { name: '隐藏影响', focus: '容易被忽略的外部因素' },
        { name: '内心倾向', focus: '你内在真实的偏好与顾虑' },
        { name: '综合建议', focus: '结合前面信息后的选择提醒' }
      ]
    },
    love: {
      name: '感情关系',
      description: '我的状态 · 对方状态 · 关系现状 · 阻碍 · 发展趋势',
      positions: [
        { name: '我的状态', focus: '你在这段关系中的感受与需求' },
        { name: '对方状态', focus: '对方可能呈现的态度与互动方式' },
        { name: '关系现状', focus: '你们之间目前的连接与张力' },
        { name: '主要阻碍', focus: '影响关系发展的因素' },
        { name: '发展趋势', focus: '在保持当前方向下关系的可能走向' }
      ]
    },
    work: {
      name: '工作 / 求职',
      description: '当前状态 · 优势 · 阻碍 · 机会 · 行动建议',
      positions: [
        { name: '当前状态', focus: '你目前的工作或求职处境' },
        { name: '个人优势', focus: '你可以依靠的能力与资源' },
        { name: '主要阻碍', focus: '影响推进的现实或心理因素' },
        { name: '外部机会', focus: '环境中可以争取的机会与信号' },
        { name: '行动建议', focus: '下一步最适合采取的行动' }
      ]
    },
    monthly: {
      name: '月度趋势',
      description: '月度主题 · 机会 · 阻碍 · 重点 · 建议',
      positions: [
        { name: '月度主题', focus: '这个月的总体能量与主线' },
        { name: '可把握的机会', focus: '这个月值得主动争取的方向' },
        { name: '需要留意的阻碍', focus: '可能消耗你或拖慢进度的因素' },
        { name: '本月重点', focus: '最值得投入注意力的一件事' },
        { name: '月度建议', focus: '帮助你度过这个月的行动提醒' }
      ]
    },
    horseshoe: {
      name: '马蹄牌阵',
      description: '过去 · 现在 · 未来 · 内在影响 · 外部影响 · 建议 · 结果',
      positions: [
        { name: '过去', focus: '已经形成的影响与背景' },
        { name: '现在', focus: '眼前的真实状态' },
        { name: '未来', focus: '当前方向可能带来的趋势' },
        { name: '内在影响', focus: '你的情绪、信念或潜意识影响' },
        { name: '外部影响', focus: '环境和他人带来的影响' },
        { name: '建议', focus: '可以主动采取的方向' },
        { name: '可能结果', focus: '综合当前信息的阶段性结果' }
      ]
    },
    celtic: {
      name: '凯尔特十字',
      description: '核心 · 阻碍 · 基础 · 过去 · 目标 · 近期 · 自己 · 环境 · 希望 · 结果',
      positions: [
        { name: '核心', focus: '问题的核心状态' },
        { name: '阻碍', focus: '正在交叉影响核心的阻力' },
        { name: '基础', focus: '事情赖以形成的基础' },
        { name: '过去', focus: '刚刚过去且仍在影响你的因素' },
        { name: '目标', focus: '你有意识追求的方向' },
        { name: '近期', focus: '接下来较近的趋势' },
        { name: '自己', focus: '你对自己的看法与应对方式' },
        { name: '环境', focus: '外界环境和他人态度' },
        { name: '希望与担忧', focus: '你内心的期待与恐惧' },
        { name: '结果', focus: '综合牌面后的阶段性走向' }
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

    const advice = `${topic.advice}${cards.length > 3 ? '牌面信息较多，不必试图一次解决所有细节，先抓住最核心的提醒。' : '保持主动，但不要为了立刻得到答案而忽略自己的节奏。'}`;

    return { spreadName: spread.name, topicName: topic.name, cardReadings, synthesis, advice };
  }

  // 这是后续接入大模型时保持不变的解读服务契约。
  // 替换 interpret 的内部实现即可，页面仍然传入同样的 input 并展示同样的结果字段。
  // 后续接入大模型时可以替换 classifyTopic，页面仍使用相同的返回结构。
  window.TarotInterpreter = { mode: 'local-prototype', spreads, topics, classifyTopic, interpret };
})();
