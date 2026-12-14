import type { SongDef } from '../types';

/**
 * 4-Stage Progressive Song Curriculum.
 * All selections are verified public-domain traditional works or original instructional etudes.
 */
export const SONGS: SongDef[] = [
  // ========== 第一阶段：单音旋律练习 ==========
  {
    id: 'twinkle-melody',
    title: '小星星（单音旋律版）',
    subtitle: '第一首单音旋律：熟悉 3、2、1 弦低把位音阶',
    stage: 1,
    stageLabel: '第一阶段 · 单音旋律',
    difficulty: 1,
    originNote: '传统公版法国民谣（1761）',
    bpm: 84,
    timeSignature: '4/4',
    keyName: 'C 大调',
    requiredChords: ['C', 'F', 'G'],
    strumArrows: '单音逐音拨奏（食指/中指交替或拨片）',
    rhythmName: '均匀四分音符单音',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '·', active: false },
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '·', active: false },
    ],
    isSingleNote: true,
    tips: '全曲只用 3 弦空弦(G)、2 弦 1品(C)/3品(D)、1 弦空弦(E)/1品(F) 等几个音！先以 70% 速度慢弹，听清每个音的颗粒感。',
    sections: [
      {
        id: 'sec-a',
        name: 'A段（主题）',
        lines: [
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'C', beatOffset: 4 },
            ],
            lyric: '一 闪 一 闪 亮 晶 晶（C C G G | A A G -）',
            melody: [
              { stringNum: 5, fret: 3, midi: 48, lyricChar: '一', beats: 1 },
              { stringNum: 5, fret: 3, midi: 48, lyricChar: '闪', beats: 1 },
              { stringNum: 3, fret: 0, midi: 55, lyricChar: '一', beats: 1 },
              { stringNum: 3, fret: 0, midi: 55, lyricChar: '闪', beats: 1 },
              { stringNum: 3, fret: 2, midi: 57, lyricChar: '亮', beats: 1 },
              { stringNum: 3, fret: 2, midi: 57, lyricChar: '晶', beats: 1 },
              { stringNum: 3, fret: 0, midi: 55, lyricChar: '晶', beats: 2 },
            ],
          },
          {
            chords: [
              { chordId: 'F', beatOffset: 0 },
              { chordId: 'C', beatOffset: 2 },
              { chordId: 'G', beatOffset: 4 },
              { chordId: 'C', beatOffset: 6 },
            ],
            lyric: '满 天 都 是 小 星 星（F F E E | D D C -）',
            melody: [
              { stringNum: 4, fret: 3, midi: 53, lyricChar: '满', beats: 1 },
              { stringNum: 4, fret: 3, midi: 53, lyricChar: '天', beats: 1 },
              { stringNum: 4, fret: 2, midi: 52, lyricChar: '都', beats: 1 },
              { stringNum: 4, fret: 2, midi: 52, lyricChar: '是', beats: 1 },
              { stringNum: 4, fret: 0, midi: 50, lyricChar: '小', beats: 1 },
              { stringNum: 4, fret: 0, midi: 50, lyricChar: '星', beats: 1 },
              { stringNum: 5, fret: 3, midi: 48, lyricChar: '星', beats: 2 },
            ],
          },
        ],
      },
      {
        id: 'sec-b',
        name: 'B段（中段）',
        lines: [
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'F', beatOffset: 2 },
              { chordId: 'C', beatOffset: 4 },
              { chordId: 'G', beatOffset: 6 },
            ],
            lyric: '挂 在 天 空 放 光 明（G G F F | E E D -）',
            melody: [
              { stringNum: 3, fret: 0, midi: 55, lyricChar: '挂', beats: 1 },
              { stringNum: 3, fret: 0, midi: 55, lyricChar: '在', beats: 1 },
              { stringNum: 4, fret: 3, midi: 53, lyricChar: '天', beats: 1 },
              { stringNum: 4, fret: 3, midi: 53, lyricChar: '空', beats: 1 },
              { stringNum: 4, fret: 2, midi: 52, lyricChar: '放', beats: 1 },
              { stringNum: 4, fret: 2, midi: 52, lyricChar: '光', beats: 1 },
              { stringNum: 4, fret: 0, midi: 50, lyricChar: '明', beats: 2 },
            ],
          },
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'G', beatOffset: 4 },
            ],
            lyric: '好 像 许 多 小 眼 睛（G G F F | E E D -）',
            melody: [
              { stringNum: 3, fret: 0, midi: 55, lyricChar: '好', beats: 1 },
              { stringNum: 3, fret: 0, midi: 55, lyricChar: '像', beats: 1 },
              { stringNum: 4, fret: 3, midi: 53, lyricChar: '许', beats: 1 },
              { stringNum: 4, fret: 3, midi: 53, lyricChar: '多', beats: 1 },
              { stringNum: 4, fret: 2, midi: 52, lyricChar: '小', beats: 1 },
              { stringNum: 4, fret: 2, midi: 52, lyricChar: '眼', beats: 1 },
              { stringNum: 4, fret: 0, midi: 50, lyricChar: '睛', beats: 2 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'ode-to-joy',
    title: '欢乐颂（贝多芬第九交响曲主题）',
    subtitle: '高音 1、2 弦流畅级进单音练习',
    stage: 1,
    stageLabel: '第一阶段 · 单音旋律',
    difficulty: 1,
    originNote: '贝多芬（1824，公有领域）',
    bpm: 92,
    timeSignature: '4/4',
    keyName: 'C 大调',
    requiredChords: ['C', 'G'],
    strumArrows: '1、2 弦单音拨奏（左手指尖贴品丝）',
    rhythmName: '行进四分单音',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '·', active: false },
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '·', active: false },
    ],
    isSingleNote: true,
    tips: '整段旋律仅在 1 弦（0/1/3品）与 2 弦（1/3品）之间平稳流动，正好训练左手食指按1品、无名指按3品的“一指一品”分工。',
    sections: [
      {
        id: 'ode-a',
        name: '第一乐句',
        lines: [
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'G', beatOffset: 4 },
            ],
            lyric: 'E  E  F  G  |  G  F  E  D',
            melody: [
              { stringNum: 1, fret: 0, midi: 64, lyricChar: '3', beats: 1 },
              { stringNum: 1, fret: 0, midi: 64, lyricChar: '3', beats: 1 },
              { stringNum: 1, fret: 1, midi: 65, lyricChar: '4', beats: 1 },
              { stringNum: 1, fret: 3, midi: 67, lyricChar: '5', beats: 1 },
              { stringNum: 1, fret: 3, midi: 67, lyricChar: '5', beats: 1 },
              { stringNum: 1, fret: 1, midi: 65, lyricChar: '4', beats: 1 },
              { stringNum: 1, fret: 0, midi: 64, lyricChar: '3', beats: 1 },
              { stringNum: 2, fret: 3, midi: 62, lyricChar: '2', beats: 1 },
            ],
          },
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'G', beatOffset: 4 },
            ],
            lyric: 'C  C  D  E  |  E · D  D -',
            melody: [
              { stringNum: 2, fret: 1, midi: 60, lyricChar: '1', beats: 1 },
              { stringNum: 2, fret: 1, midi: 60, lyricChar: '1', beats: 1 },
              { stringNum: 2, fret: 3, midi: 62, lyricChar: '2', beats: 1 },
              { stringNum: 1, fret: 0, midi: 64, lyricChar: '3', beats: 1 },
              { stringNum: 1, fret: 0, midi: 64, lyricChar: '3', beats: 1.5 },
              { stringNum: 2, fret: 3, midi: 62, lyricChar: '2', beats: 0.5 },
              { stringNum: 2, fret: 3, midi: 62, lyricChar: '2', beats: 2 },
            ],
          },
        ],
      },
      {
        id: 'ode-b',
        name: '第二乐句（收尾）',
        lines: [
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'G', beatOffset: 4 },
              { chordId: 'C', beatOffset: 6 },
            ],
            lyric: 'C  C  D  E  |  D · C  C -',
            melody: [
              { stringNum: 2, fret: 1, midi: 60, lyricChar: '1', beats: 1 },
              { stringNum: 2, fret: 1, midi: 60, lyricChar: '1', beats: 1 },
              { stringNum: 2, fret: 3, midi: 62, lyricChar: '2', beats: 1 },
              { stringNum: 1, fret: 0, midi: 64, lyricChar: '3', beats: 1 },
              { stringNum: 2, fret: 3, midi: 62, lyricChar: '2', beats: 1.5 },
              { stringNum: 2, fret: 1, midi: 60, lyricChar: '1', beats: 0.5 },
              { stringNum: 2, fret: 1, midi: 60, lyricChar: '1', beats: 2 },
            ],
          },
        ],
      },
    ],
  },

  // ========== 第二阶段：3-4 个开放和弦简单弹唱 ==========
  {
    id: 'farewell-song',
    title: '送别（长亭外 古道边）',
    subtitle: '只需 C、F、G、Am 四个基础和弦，零基础第一首完整弹唱',
    stage: 2,
    stageLabel: '第二阶段 · 开放和弦弹唱',
    difficulty: 2,
    originNote: 'John P. Ordway 曲 / 李叔同 词（公有领域）',
    bpm: 72,
    timeSignature: '4/4',
    keyName: 'C 大调',
    requiredChords: ['C', 'F', 'G', 'Am'],
    strumArrows: '↓ · ↓ · ↓ · ↓ ·（每拍轻柔下扫）',
    rhythmName: '平稳四拍抒情扫弦',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '·', active: false },
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '·', active: false },
    ],
    tips: '速度舒缓，每两拍或四拍才换一次和弦！F 和弦用新手四弦小横按版即可，重点听和声与歌词字头的对齐。',
    sections: [
      {
        id: 'fw-1',
        name: 'A段（主歌）',
        lines: [
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'F', beatOffset: 2 },
              { chordId: 'C', beatOffset: 4 },
            ],
            lyric: '[C]长亭外，[F]古道边，[C]芳草碧连天。',
          },
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'Am', beatOffset: 2 },
              { chordId: 'G', beatOffset: 4 },
            ],
            lyric: '[C]晚风拂柳[Am]笛声残，[G]夕阳山外山。',
          },
        ],
      },
      {
        id: 'fw-2',
        name: 'B段（副歌）',
        lines: [
          {
            chords: [
              { chordId: 'F', beatOffset: 0 },
              { chordId: 'C', beatOffset: 2 },
              { chordId: 'F', beatOffset: 4 },
              { chordId: 'C', beatOffset: 6 },
            ],
            lyric: '[F]天之涯，[C]地之角，[F]知交半零[C]落。',
          },
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'F', beatOffset: 2 },
              { chordId: 'G', beatOffset: 4 },
              { chordId: 'C', beatOffset: 6 },
            ],
            lyric: '[C]一瓢浊酒[F]尽余欢，[G]今宵别梦[C]寒。',
          },
        ],
      },
    ],
  },
  {
    id: 'auld-lang-syne',
    title: '友谊地久天长',
    subtitle: 'G、D、Em、C 四和弦流畅转换实战',
    stage: 2,
    stageLabel: '第二阶段 · 开放和弦弹唱',
    difficulty: 2,
    originNote: '苏格兰传统公版民谣',
    bpm: 78,
    timeSignature: '4/4',
    keyName: 'G 大调',
    requiredChords: ['G', 'D', 'Em', 'C'],
    strumArrows: '↓ · ↓ ↑ ↓ · ↓ ↑',
    rhythmName: '舒缓民谣双下上扫弦',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
    ],
    tips: '完全不需要横按和弦！G、D、Em、C 都是最清脆响亮的开放和弦，非常适合练熟后给朋友弹唱。',
    sections: [
      {
        id: 'als-1',
        name: '主歌',
        lines: [
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'D', beatOffset: 4 },
            ],
            lyric: '怎能[G]忘记旧日朋友，心中[D]能不欢笑。',
          },
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'C', beatOffset: 4 },
            ],
            lyric: '旧日[G]朋友岂能相忘，友谊[C]地久天长。',
          },
        ],
      },
      {
        id: 'als-2',
        name: '副歌',
        lines: [
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'Em', beatOffset: 2 },
              { chordId: 'D', beatOffset: 4 },
            ],
            lyric: '友谊[G]万岁，[Em]朋友，友谊[D]万岁。',
          },
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'C', beatOffset: 2 },
              { chordId: 'D', beatOffset: 4 },
              { chordId: 'G', beatOffset: 6 },
            ],
            lyric: '举杯[G]同饮，[C]同声歌颂，[D]友谊地久天[G]长。',
          },
        ],
      },
    ],
  },
  {
    id: 'happy-birthday-34',
    title: '祝你生日快乐（3/4 拍三和弦）',
    subtitle: '仅需 G、D7、C 三个和弦，聚会随时派上用场',
    stage: 2,
    stageLabel: '第二阶段 · 开放和弦弹唱',
    difficulty: 1,
    originNote: '传统公版歌曲',
    bpm: 96,
    timeSignature: '3/4',
    keyName: 'G 大调',
    requiredChords: ['G', 'D7', 'C'],
    strumArrows: '↓ · ↓ ↑ ↓ ↑（强-弱-弱三拍）',
    rhythmName: '3/4 华尔兹扫弦',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
    ],
    tips: '只有 3 个极易按响的和弦，体会属七和弦 D7 解决回 G 的温暖落定感。',
    sections: [
      {
        id: 'hb-1',
        name: '全曲一段',
        lines: [
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'D7', beatOffset: 3 },
            ],
            lyric: '祝你[G]生日快[D7]乐，',
          },
          {
            chords: [
              { chordId: 'D7', beatOffset: 0 },
              { chordId: 'G', beatOffset: 3 },
            ],
            lyric: '祝你[D7]生日快[G]乐，',
          },
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'C', beatOffset: 3 },
            ],
            lyric: '祝你[G]生日快[C]乐，',
          },
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'D7', beatOffset: 2 },
              { chordId: 'G', beatOffset: 4 },
            ],
            lyric: '祝你[G]生日[D7]快[G]乐。',
          },
        ],
      },
    ],
  },

  // ========== 第三阶段：扫弦与分解和弦伴奏 ==========
  {
    id: 'scarborough-fair',
    title: '斯卡布罗集市（分解和弦版）',
    subtitle: '英格兰古调：Am-G-C-D 三拍分解意境训练',
    stage: 3,
    stageLabel: '第三阶段 · 扫弦与分解',
    difficulty: 3,
    originNote: '英格兰传统公版民谣',
    bpm: 88,
    timeSignature: '3/4',
    keyName: 'A 多利亚调式 / Am',
    requiredChords: ['Am', 'G', 'C', 'D'],
    strumArrows: '分解：根音 - 3弦 - 2弦 - 1弦 - 2弦 - 3弦',
    rhythmName: '3/4 抒情六连分解',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↑', active: true },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
      { symbol: '·', active: false },
    ],
    tips: '注意其中的大三和弦 D 带来的明亮复古色彩（Dorian 调式特征音 F#），右手分解要保持如流水般的柔和颗粒感。',
    sections: [
      {
        id: 'sf-1',
        name: 'A段',
        lines: [
          {
            chords: [
              { chordId: 'Am', beatOffset: 0 },
              { chordId: 'G', beatOffset: 3 },
              { chordId: 'Am', beatOffset: 6 },
            ],
            lyric: '[Am]Are you going to [G]Scarborough [Am]Fair,',
          },
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'Am', beatOffset: 3 },
              { chordId: 'C', beatOffset: 6 },
              { chordId: 'D', beatOffset: 9 },
              { chordId: 'Am', beatOffset: 12 },
            ],
            lyric: '[C]Parsley, [Am]sage, rose[C]mary [D]and [Am]thyme.',
          },
        ],
      },
      {
        id: 'sf-2',
        name: 'B段',
        lines: [
          {
            chords: [
              { chordId: 'Am', beatOffset: 0 },
              { chordId: 'C', beatOffset: 3 },
              { chordId: 'G', beatOffset: 6 },
            ],
            lyric: 'Re[Am]member me to [C]one who lives [G]there,',
          },
          {
            chords: [
              { chordId: 'Am', beatOffset: 0 },
              { chordId: 'G', beatOffset: 3 },
              { chordId: 'Am', beatOffset: 6 },
            ],
            lyric: '[Am]She once was a [G]true love of [Am]mine.',
          },
        ],
      },
    ],
  },
  {
    id: 'canon-folk-etude',
    title: '卡农进行民谣综合练习曲',
    subtitle: 'C-G-Am-Em-F-C-F-G：分解过渡到万能扫弦',
    stage: 3,
    stageLabel: '第三阶段 · 扫弦与分解',
    difficulty: 3,
    originNote: '基于帕赫贝尔卡农和声（1680，公版）原创编配',
    bpm: 82,
    timeSignature: '4/4',
    keyName: 'C 大调',
    requiredChords: ['C', 'G', 'Am', 'Em', 'F'],
    strumArrows: '↓ · ↓ ↑ · ↑ ↓ ↑（万能切分扫弦）',
    rhythmName: 'A段分解 / B段民谣扫弦',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
      { symbol: '·', active: false },
      { symbol: '↑', accent: true, active: true },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
    ],
    tips: '卡农进行拥有优美下行的贝斯线（C→B→A→G→F→E→F→G）。A段用 53231323 轻柔分解，B段切入万能民谣扫弦推高情绪！',
    sections: [
      {
        id: 'cn-1',
        name: 'A段（分解铺垫）',
        lines: [
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'G', beatOffset: 4 },
              { chordId: 'Am', beatOffset: 8 },
              { chordId: 'Em', beatOffset: 12 },
            ],
            lyric: '| [C] 5323 1323 | [G] 6323 1323 | [Am] 5323 1323 | [Em] 6323 1323 |',
          },
          {
            chords: [
              { chordId: 'F', beatOffset: 0 },
              { chordId: 'C', beatOffset: 4 },
              { chordId: 'F', beatOffset: 8 },
              { chordId: 'G', beatOffset: 12 },
            ],
            lyric: '| [F] 4323 1323 | [C] 5323 1323 | [F] 4323 1323 | [G] 6323 1323 |',
          },
        ],
      },
      {
        id: 'cn-2',
        name: 'B段（民谣切分扫弦）',
        lines: [
          {
            chords: [
              { chordId: 'C', beatOffset: 0 },
              { chordId: 'G', beatOffset: 4 },
              { chordId: 'Am', beatOffset: 8 },
              { chordId: 'Em', beatOffset: 12 },
            ],
            lyric: '| [C] ↓·↓↑ ·↑↓↑ | [G] ↓·↓↑ ·↑↓↑ | [Am] ↓·↓↑ ·↑↓↑ | [Em] ↓·↓↑ ·↑↓↑ |',
          },
          {
            chords: [
              { chordId: 'F', beatOffset: 0 },
              { chordId: 'C', beatOffset: 4 },
              { chordId: 'F', beatOffset: 8 },
              { chordId: 'G', beatOffset: 12 },
            ],
            lyric: '| [F] ↓·↓↑ ·↑↓↑ | [C] ↓·↓↑ ·↑↓↑ | [F] ↓·↓↑ ·↑↓↑ | [G] ↓·↓↑ ·↑↓↑ |',
          },
        ],
      },
    ],
  },
  {
    id: 'amazing-grace',
    title: '奇异恩典（Amazing Grace）',
    subtitle: '3/4 拍饱满扫弦与七和弦润色',
    stage: 3,
    stageLabel: '第三阶段 · 扫弦与分解',
    difficulty: 2,
    originNote: '传统公版圣诗（1779）',
    bpm: 84,
    timeSignature: '3/4',
    keyName: 'G 大调',
    requiredChords: ['G', 'G7', 'C', 'Em', 'D7'],
    strumArrows: '↓ · ↓ ↑ ↓ ↑',
    rhythmName: '3/4 抒情摇曳扫弦',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
    ],
    tips: '体会 G → G7 → C 的过渡张力：G7 的 F 音自然向下牵引到 C 和弦的 E 音，让伴奏充满故事感。',
    sections: [
      {
        id: 'ag-1',
        name: '全段',
        lines: [
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'G7', beatOffset: 3 },
              { chordId: 'C', beatOffset: 6 },
              { chordId: 'G', beatOffset: 9 },
            ],
            lyric: 'A[G]mazing [G7]grace, how [C]sweet the [G]sound,',
          },
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'Em', beatOffset: 3 },
              { chordId: 'D7', beatOffset: 6 },
            ],
            lyric: 'That [G]saved a [Em]wretch like [D7]me.',
          },
          {
            chords: [
              { chordId: 'G', beatOffset: 0 },
              { chordId: 'G7', beatOffset: 3 },
              { chordId: 'C', beatOffset: 6 },
              { chordId: 'G', beatOffset: 9 },
            ],
            lyric: 'I [G]once was [G7]lost, but [C]now am [G]found,',
          },
          {
            chords: [
              { chordId: 'Em', beatOffset: 0 },
              { chordId: 'D7', beatOffset: 3 },
              { chordId: 'G', beatOffset: 6 },
            ],
            lyric: 'Was [Em]blind, but [D7]now I [G]see.',
          },
        ],
      },
    ],
  },

  // ========== 第四阶段：横按和弦与进阶技巧 ==========
  {
    id: 'barre-progression-etude',
    title: '横按突破实战：D 调抒情进阶进行',
    subtitle: '攻克 Bm 与 F 大横按，解锁完整流行编配能力',
    stage: 4,
    stageLabel: '第四阶段 · 横按与进阶',
    difficulty: 4,
    originNote: '原创横按实战分级练习曲',
    bpm: 74,
    timeSignature: '4/4',
    keyName: 'D 大调 / 离调',
    requiredChords: ['D', 'Bm', 'G', 'A', 'F-barre'],
    strumArrows: '↓ · ↓ ↑ · ↑ ↓ ↑（配合切音与制音）',
    rhythmName: '进阶民谣扫弦 + 横按松弛控音',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
      { symbol: '×', accent: true, active: true },
      { symbol: '↑', active: true },
      { symbol: '↓', active: true },
      { symbol: '↑', active: true },
    ],
    tips: '在 D → Bm 切换时，先把食指横按在 2 品找准锚点，其余三指同步落位；在 B 段挑战 F 大横按到 G 的平移推把位！',
    sections: [
      {
        id: 'bp-1',
        name: 'A段（D 调 Bm 横按循环）',
        lines: [
          {
            chords: [
              { chordId: 'D', beatOffset: 0 },
              { chordId: 'Bm', beatOffset: 4 },
              { chordId: 'G', beatOffset: 8 },
              { chordId: 'A', beatOffset: 12 },
            ],
            lyric: '| [D] 明亮起步 | [Bm] 2品大横按 | [G] 舒展释放 | [A] 属音推进 |',
          },
        ],
      },
      {
        id: 'bp-2',
        name: 'B段（F 大横按离调桥段）',
        lines: [
          {
            chords: [
              { chordId: 'F-barre', beatOffset: 0 },
              { chordId: 'G', beatOffset: 4 },
              { chordId: 'D', beatOffset: 8 },
              { chordId: 'A', beatOffset: 12 },
            ],
            lyric: '| [F-barre] 1品全横按 | [G] 开放明亮 | [D] 回归主和弦 | [A] 蓄力循环 |',
          },
        ],
      },
    ],
  },
  {
    id: 'blues-12-bar',
    title: 'A 调十二小节布鲁斯律动',
    subtitle: '属七和弦 A7 / D7 / E7 与右手闷音切分',
    stage: 4,
    stageLabel: '第四阶段 · 横按与进阶',
    difficulty: 4,
    originNote: '原创 12 小节经典布鲁斯练习',
    bpm: 94,
    timeSignature: '4/4',
    keyName: 'A 布鲁斯',
    requiredChords: ['A7', 'D7', 'E7'],
    strumArrows: '↓ · × ↑ ↓ · × ↑（带摇摆重音）',
    rhythmName: '布鲁斯切音摇摆律动',
    rhythmSteps: [
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '×', active: true },
      { symbol: '↑', active: true },
      { symbol: '↓', accent: true, active: true },
      { symbol: '·', active: false },
      { symbol: '×', active: true },
      { symbol: '↑', active: true },
    ],
    tips: '切换到“电吉他模式”听辨这段布鲁斯进行特别带感！注意 2、4 拍干脆的切音制音，让律动产生“一顿一扬”的摇摆感。',
    sections: [
      {
        id: 'bl-1',
        name: '1-4 小节（主和弦铺陈）',
        lines: [
          {
            chords: [
              { chordId: 'A7', beatOffset: 0 },
              { chordId: 'A7', beatOffset: 4 },
              { chordId: 'A7', beatOffset: 8 },
              { chordId: 'A7', beatOffset: 12 },
            ],
            lyric: '| [A7] 1小节 | [A7] 2小节 | [A7] 3小节 | [A7] 4小节（准备进IV级）|',
          },
        ],
      },
      {
        id: 'bl-2',
        name: '5-8 小节（下属转换）',
        lines: [
          {
            chords: [
              { chordId: 'D7', beatOffset: 0 },
              { chordId: 'D7', beatOffset: 4 },
              { chordId: 'A7', beatOffset: 8 },
              { chordId: 'A7', beatOffset: 12 },
            ],
            lyric: '| [D7] 5小节 | [D7] 6小节 | [A7] 7小节 | [A7] 8小节 |',
          },
        ],
      },
      {
        id: 'bl-3',
        name: '9-12 小节（经典 Turnaround 收尾）',
        lines: [
          {
            chords: [
              { chordId: 'E7', beatOffset: 0 },
              { chordId: 'D7', beatOffset: 4 },
              { chordId: 'A7', beatOffset: 8 },
              { chordId: 'E7', beatOffset: 12 },
            ],
            lyric: '| [E7] 9小节 | [D7] 10小节 | [A7] 11小节 | [E7] 12小节（回A7循环）|',
          },
        ],
      },
    ],
  },
];
