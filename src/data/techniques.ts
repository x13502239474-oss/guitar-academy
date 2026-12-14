import type { TechniqueLesson } from '../types';

export const TECHNIQUE_LESSONS: TechniqueLesson[] = [
  // ========== 第一部分：基础拨弦 ==========
  {
    id: 'tech-single-pick',
    category: 'picking',
    categoryLabel: '基础拨弦',
    title: '单音拨弦与右手分工',
    subtitle: '建立 p-i-m-a 四指清晰定位，告别看一眼拨一下',
    difficulty: 1,
    principle:
      '手指拨弦的核心在于“低音归拇指，高音归三指”的固定映射：拇指(p)向下拨动 6、5、4 弦，食指(i)管 3 弦，中指(m)管 2 弦，无名指(a)管 1 弦。固定分工后，右手无需低头就能精准找弦。',
    fingerGuide: 'p(大拇指)→6/5/4弦 ｜ i(食指)→3弦 ｜ m(中指)→2弦 ｜ a(无名指)→1弦',
    steps: [
      '将右手轻轻搭在琴箱上方，手腕微拱，手指自然弯曲放松。',
      '先将 p 轻放 6 弦，i/m/a 分别轻搭在 3、2、1 弦上找准触觉锚点。',
      '以稳定 60 BPM 依次拨响 6 → 3 → 2 → 1 弦，注意手指是朝掌心微卷拨弦，不要向上猛提。',
      '换把低音弦依次练习 5 → 3 → 2 → 1 与 4 → 3 → 2 → 1。',
    ],
    visualNotation: {
      type: 'arpeggio',
      label: '空弦分工练习顺序',
      pattern: ['6(p)', '3(i)', '2(m)', '1(a)', '5(p)', '3(i)', '2(m)', '1(a)'],
      highlightIndices: [0, 4],
    },
    demoType: 'single-pick',
    practicePrompt: '用空弦连续弹奏 8 小节，要求每根弦音量均匀、不碰响邻弦。',
  },
  {
    id: 'tech-thumb-pick',
    category: 'picking',
    categoryLabel: '基础拨弦',
    title: '拇指拨弦与低音根音控制',
    subtitle: '稳固的根音是整首伴奏的地基',
    difficulty: 1,
    principle:
      '大拇指(p)拨动较粗的缠绕低音弦（6、5、4 弦）时，应使用大拇指左侧边缘顺着琴弦斜向下发力，拨完后自然停在下一根弦上方空隙处，切忌拇指藏进掌心与食指打架。',
    fingerGuide: '大拇指位于食指左侧前方（呈十字交叉视角），仅由根部关节带动小幅摆动。',
    steps: [
      '右手 i/m/a 轻搭在 3/2/1 弦稳定手型。',
      '拇指依次在 6 弦 → 5 弦 → 4 弦 → 5 弦上以均匀四分音符拨奏。',
      '体会不同低音弦的共鸣厚度，保持拍点稳定如节拍器。',
    ],
    visualNotation: {
      type: 'tab',
      label: '低音弦稳定度训练',
      pattern: ['6弦 E2', '5弦 A2', '4弦 D3', '5弦 A2'],
      highlightIndices: [0],
    },
    demoType: 'thumb-pick',
    practicePrompt: '配合节拍器 70 BPM，仅用大拇指弹奏低音行走，眼睛不看右手。',
  },
  {
    id: 'tech-alt-pick',
    category: 'picking',
    categoryLabel: '基础拨弦',
    title: '拨片握法与交替拨弦',
    subtitle: '下拨(∏)与上拨(V)交替，突破单音速度上限',
    difficulty: 1,
    principle:
      '只用向下拨弦弹快速旋律会让手腕极其僵硬且速度受限。交替拨弦要求每弹一个音严格交替“下-上-下-上”，使手腕像钟摆一样保持恒定律动。',
    fingerGuide: '食指微弯做托盘，拇指垂直压住拨片，露出尖端 4~5mm，拨片与琴弦呈约 15° 轻斜角减少阻力。',
    steps: [
      '先在 1 弦空弦上练习“下-上-下-上”连续拨奏，听辩下拨和上拨的音量尽量一致。',
      '左手加入 1-2-3-4 品爬格子：1品下拨、2品上拨、3品下拨、4品上拨。',
      '手腕小幅转动发力，小臂保持放松不僵硬。',
    ],
    visualNotation: {
      type: 'tab',
      label: '1弦爬格子交替拨弦',
      pattern: ['1品 ↓', '2品 ↑', '3品 ↓', '4品 ↑', '4品 ↓', '3品 ↑', '2品 ↓', '1品 ↑'],
      highlightIndices: [0, 4],
    },
    demoType: 'alt-pick',
    practicePrompt: '打开节拍器 65 BPM，每拍弹两个音（一下一上），确保音头利落不卡弦。',
  },

  // ========== 第二部分：扫弦 ==========
  {
    id: 'tech-strum-basic',
    category: 'strumming',
    categoryLabel: '扫弦技巧',
    title: '向下扫弦、向上扫弦与角度力度',
    subtitle: '告别生硬劈柴声，扫出清脆统一的弹性层次',
    difficulty: 1,
    principle:
      '好听的扫弦靠的是“前臂轻微旋转 + 手腕放松甩动”，而不是整个小臂僵硬地上下直劈。下扫（↓）通常从根音弦扫向 1 弦，提供浑厚重拍；上扫（↑）只需轻掠高音 3~4 根弦，提供轻盈回弹感。',
    fingerGuide: '徒手扫弦：食指指甲背面下扫、拇指或食指指腹上扫；拨片扫弦：下扫尖端略朝上倾斜，上扫略朝下倾斜。',
    steps: [
      '按住 Em 和弦，先做纯下扫：每拍 1 次，感受 6 根弦在瞬间连贯发声而非分散慢刮。',
      '加入空挥机制：手腕始终像钟摆一样“下-上-下-上”不停摆动，需要发声时触弦，休止时凌空划过。',
      '控制动态力度：重拍加大摆幅且扫全弦，弱拍减小力度仅轻扫高音弦。',
    ],
    visualNotation: {
      type: 'strum',
      label: '基础八分律动扫弦',
      pattern: ['↓(重)', '↑(轻)', '↓(中)', '↑(轻)', '↓(重)', '↑(轻)', '↓(中)', '↑(轻)'],
      highlightIndices: [0, 4],
    },
    demoType: 'strum-down',
    practicePrompt: '按住 G 和弦以 75 BPM 练习连续均匀的 ↓ ↑ 摆动，保持手腕松弛。',
  },
  {
    id: 'tech-strum-folk',
    category: 'strumming',
    categoryLabel: '扫弦技巧',
    title: '万能民谣扫弦节奏型（↓ · ↓ ↑ · ↑ ↓ ↑）',
    subtitle: '学会这一条节奏型，解锁半数以上流行民谣弹唱',
    difficulty: 2,
    principle:
      '这是一条标准的 4/4 拍切分扫弦：第 3 拍正拍故意“空挥不触弦”（延音切分），让后面的上扫产生强烈的摇摆推进感。切记空挥时手腕仍然要向下划过，不能停在空中！',
    fingerGuide: '口诀念拍：“下— 下上 —上下上”（1 2 & (3) & 4 &）',
    steps: [
      '先不碰吉他，用嘴匀速念出“下、空、下、上、空、上、下、上”，同时右手跟着节奏空挥。',
      '左手轻捂六根弦（制音）只听沙沙节奏声，确认第 3 拍正拍空挥不停顿。',
      '按住 C → G → Am → F 循环加入真实和弦扫奏。',
    ],
    visualNotation: {
      type: 'strum',
      label: '4/4 经典民谣切分扫弦',
      pattern: ['↓', '·', '↓', '↑', '·', '↑', '↓', '↑'],
      highlightIndices: [0, 2, 5],
    },
    demoType: 'strum-pattern',
    practicePrompt: '用 C → Am → F → G 循环演奏该节奏型，每小节换一次和弦。',
  },

  // ========== 第三部分：分解和弦 ==========
  {
    id: 'tech-arp-53231323',
    category: 'arpeggio',
    categoryLabel: '分解和弦',
    title: '经典四拍分解：53231323',
    subtitle: '抒情民谣最核心的伴奏织体',
    difficulty: 1,
    principle:
      '将和弦中的音按固定先后顺序逐个弹响，称为“分解和弦”。53231323 的精髓在于首音弹当前和弦的根音（C/Am 用 5 弦，G/Em 用 6 弦，D/Dm 用 4 弦），其余高音织体保持流畅连贯。',
    fingerGuide: '根音(p) → 3弦(i) → 2弦(m) → 3弦(i) → 1弦(a) → 3弦(i) → 2弦(m) → 3弦(i)',
    steps: [
      '左手按稳 C 和弦不动，右手按照 5-3-2-3-1-3-2-3 慢速拨奏，每个音保持延音不断裂。',
      '切换到 Em 和弦时，将首拍低音改为 6 弦（6-3-2-3-1-3-2-3）。',
      '尝试轻重层次：第 1 拍根音与第 3 拍 1 弦稍突出，中间的 3 弦伴奏音放轻柔。',
    ],
    visualNotation: {
      type: 'arpeggio',
      label: '4/4 抒情标准分解',
      pattern: ['5(p)', '3(i)', '2(m)', '3(i)', '1(a)', '3(i)', '2(m)', '3(i)'],
      highlightIndices: [0, 4],
    },
    demoType: 'arpeggio-53231323',
    practicePrompt: '用 C → Am → F → G 弹完一整遍 53231323（G 用 6 弦、F 小横按用 4 弦作根音）。',
  },
  {
    id: 'tech-arp-waltz',
    category: 'arpeggio',
    categoryLabel: '分解和弦',
    title: '三拍子圆舞曲分解（根-3-2-1-2-3）',
    subtitle: '优雅流畅的 3/4 拍伴奏模式',
    difficulty: 2,
    principle:
      '3/4 拍强调“强-弱-弱”的摇曳感（砰-恰-恰）。既可以用 6 个八分音符分解（根-3-2-1-2-3），也可以用柱式伴奏（根音 + 321齐拨 + 321齐拨）。',
    fingerGuide: '第 1 拍重音在根音，第 2、3 拍轻柔流畅衔接，切忌把三拍弹成生硬的机械音。',
    steps: [
      '心中默数“1 - 2 - 3 ｜ 1 - 2 - 3”，按住 G 和弦弹奏 6-3-2-1-2-3。',
      '再尝试柱式三拍：1拍拇指拨根音，2拍 i/m/a 三指同时轻抓 3/2/1 弦，3拍重复轻抓。',
    ],
    visualNotation: {
      type: 'arpeggio',
      label: '3/4 拍六连分解织体',
      pattern: ['根(p)', '3(i)', '2(m)', '1(a)', '2(m)', '3(i)'],
      highlightIndices: [0],
    },
    demoType: 'arpeggio-6321',
    practicePrompt: '结合歌曲库《奇异恩典》或《祝你生日快乐》体验 3/4 拍律动。',
  },

  // ========== 第四部分：进阶技巧 ==========
  {
    id: 'tech-barre',
    category: 'advanced',
    categoryLabel: '进阶技巧',
    title: '大横按（Barre）省力突破法',
    subtitle: '巧用杠杆与指侧骨边，而不是蛮力捏扁手指',
    difficulty: 3,
    principle:
      '大横按失败 90% 不是因为手劲不够，而是发力方向错了。不要只靠拇指和食指“夹核桃”，而是让右臂轻稳压住琴箱、左臂自然微微向身体后侧轻拉，用杠杆力量把食指侧边压紧在品丝旁。',
    fingerGuide: '食指略微逆时针侧转 15°，用靠近大拇指一侧较硬的直边缘紧贴品丝，中指/无名指/小指立起按其余音。',
    steps: [
      '先在张力更小的 5 品练习（A 大横按），比 1 品 F 和弦轻松一倍！',
      '逐根拨响 6→1 弦，听哪一根弦发闷，微调食指上下挪动 2mm 避开关节缝隙。',
      '5 品清晰后再依次往 4 品、3 品、2 品（Bm）、1 品（F）推进。',
    ],
    visualNotation: {
      type: 'tab',
      label: 'F 大横按逐弦检验',
      pattern: ['6弦1品', '5弦3品', '4弦3品', '3弦2品', '2弦1品', '1弦1品'],
      highlightIndices: [0, 4, 5],
    },
    demoType: 'barre',
    practicePrompt: '每天在 5 品与 1 品各做 10 次“按响→松手放松 3 秒→再按响”训练，避免连续硬撑拉伤手肌。',
  },
  {
    id: 'tech-hammer-pull',
    category: 'advanced',
    categoryLabel: '进阶技巧',
    title: '击弦（Hammer-on）与勾弦（Pull-off）',
    subtitle: '右手拨一次、左手连出两个顺滑连音',
    difficulty: 2,
    principle:
      '击弦（H）是先拨响低音，左手另一根手指像小锤子一样垂直有力砸向高品，借原弦余振发声；勾弦（P）则相反，高品手指按响后斜向下轻勾拨弦再抬起，让低音接续发声。',
    fingerGuide: '击弦靠加速度“快砸”；勾弦不是垂直抬指，而是带一点点向下“抠弦”的微动作。',
    steps: [
      '击弦练习：拨响 3 弦空弦 G3，随即左手中指果断砸向 3 弦 2 品（A3），记作 0h2。',
      '勾弦练习：先同时按好 1 弦 3 品（无名指）与 1 品（食指），拨响 3 品后无名指斜向下微勾释放，清晰响出 1 品（3p1）。',
    ],
    visualNotation: {
      type: 'tab',
      label: '经典连音装饰句',
      pattern: ['3弦 0', 'H→ 2品', '1弦 3品', 'P→ 1品'],
      highlightIndices: [1, 3],
    },
    demoType: 'hammer-on',
    practicePrompt: '在虚拟吉他或真琴上听辨击弦的圆滑过渡，体会与连续拨弦的语气区别。',
  },
  {
    id: 'tech-slide-bend',
    category: 'advanced',
    categoryLabel: '进阶技巧',
    title: '滑弦（Slide）与推弦（Bend）',
    subtitle: '赋予吉他如同人声歌唱般的线条张力',
    difficulty: 3,
    principle:
      '滑弦（S）是拨响起始品后保持稳定按压力度不松手，迅速滑至目标品；推弦（B）则是拨响后用 2~3 根手指合力将琴弦沿垂直指板方向向上推紧，使音高平滑上升半音或全音。',
    fingerGuide: '推弦切忌单指孤军奋战：无名指推弦时，食指与中指紧跟在后方品格共同助力，手腕旋转发力。',
    steps: [
      '滑弦：按住 3 弦 2 品拨响，眼睛提前盯住 4 品位置，保持按压丝滑移到 4 品刹停（2s4）。',
      '推弦：先听 3 弦 7 品推全音后的目标音（等于 9 品音高），再推至完全音准一致。',
    ],
    visualNotation: {
      type: 'tab',
      label: '滑弦与全音推弦',
      pattern: ['3弦 2品', 'Slide →', '4品', '3弦 7品', 'Bend ↑', '+全音'],
      highlightIndices: [1, 4],
    },
    demoType: 'slide',
    practicePrompt: '先听清目标音高，再练习滑弦停准与推弦音准，避免滑过头或推不到位。',
  },
  {
    id: 'tech-palm-mute-harmonic',
    category: 'advanced',
    categoryLabel: '进阶技巧',
    title: '右手闷音（Palm Mute）与自然泛音',
    subtitle: '一收一放：颗粒感律动与水晶钟声泛音',
    difficulty: 2,
    principle:
      '闷音（PM）是用右手掌外侧小鱼际轻轻贴在下弦枕正前方琴弦上拨弦，压制多余泛音，产生紧实有力的“咚咚”节奏感；自然泛音（Harm）则是左手手指轻触 12 品品丝正上方（不要按下去！），拨弦瞬间立刻抬起，激发出清脆如八音盒的高八度泛音。',
    fingerGuide: '闷音关键是位置精准贴近下弦枕；泛音关键是“触弦不按实、正对品丝上方、拨完即离”。',
    steps: [
      '闷音：右手小鱼际贴住下弦枕边缘，在 6 弦和 5 弦上用拨片做连续八分下拨，感受收紧的摇滚低音。',
      '自然泛音：左手无名指虚轻碰触 1 弦第 12 品金属品丝正上方，右手稍靠琴桥拨弦后左手同步轻离。',
    ],
    visualNotation: {
      type: 'tab',
      label: '闷音律动 + 12品泛音',
      pattern: ['PM 6弦', 'PM 6弦', 'PM 6弦', '开放重音', '12品◇', '7品◇'],
      highlightIndices: [4, 5],
    },
    demoType: 'harmonic',
    practicePrompt: '依次在 12 品与 7 品品丝正上方尝试激发出清亮的水晶般泛音。',
  },
];
