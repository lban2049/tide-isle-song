import type {
  FishSpecies,
  HabitatDefinition,
  HabitatId,
  LandAnimalDefinition,
  Vec2,
} from './types';

export const ISLAND_IMAGE_PATH = '/src/assets/images/island_diorama_main_1796975039861.jpg';

// Logical world coordinate aspect ratio matching the 16:9 generated diorama
export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 900;

export const HABITATS: HabitatDefinition[] = [
  {
    id: 'lake',
    name: '翠玉山湖',
    subtitle: '高地淡水静水区',
    waterType: '山间淡水湖',
    salinityLabel: '淡水 · 0‰',
    flowLabel: '缓流静水',
    description:
      '群松与苔石环抱的火山堰塞小湖，水温澄碧平静，睡莲浮叶为鱼群提供遮荫与产卵之所。',
    pinPos: { x: 0.335, y: 0.285 },
    focusCenter: { x: 0.345, y: 0.305 },
    focusZoom: 2.15,
    fishermanStandPos: { x: 0.382, y: 0.365 },
    fishermanCastTarget: { x: 0.345, y: 0.295 },
    fishermanFacing: -1,
    accentColor: '#1f8a70',
    waterPolygon: [
      { x: 0.252, y: 0.282 },
      { x: 0.305, y: 0.232 },
      { x: 0.372, y: 0.232 },
      { x: 0.415, y: 0.272 },
      { x: 0.402, y: 0.326 },
      { x: 0.352, y: 0.348 },
      { x: 0.288, y: 0.348 },
      { x: 0.252, y: 0.312 },
    ],
    quiz: {
      prompt: '翠玉山湖水流平缓、荷叶繁茂，为什么锦鲤和鳜鱼都偏爱在这类湖泊中栖息？',
      options: [
        '水体溶氧稳定、水草遮荫且饵料丰富',
        '湖底暗流湍急，方便鱼群快速冲刺',
      ],
      correctIndex: 0,
      explanation:
        '静水湖泊昼夜温差温和，荷叶与沉水植物既能遮挡烈日和猛禽视线，又能滋生浮游生物与小虾，是锦鲤与鳜鱼理想的栖息场所。',
      observationPrompt: '点一点湖面的绿蛙或游动的锦鲤，看看湖水泛起的涟漪有什么不同？',
    },
  },
  {
    id: 'stream',
    name: '清涧石溪',
    subtitle: '落差急流溪涧区',
    waterType: '山涧急流溪水',
    salinityLabel: '淡水 · 0‰',
    flowLabel: '高氧急流',
    description:
      '湖水越过苔石叠瀑倾泻而下，穿行木拱桥与砾石浅滩，湍急水花带入极高溶氧。',
    pinPos: { x: 0.425, y: 0.452 },
    focusCenter: { x: 0.46, y: 0.495 },
    focusZoom: 2.35,
    fishermanStandPos: { x: 0.525, y: 0.495 },
    fishermanCastTarget: { x: 0.456, y: 0.528 },
    fishermanFacing: -1,
    accentColor: '#2f82b8',
    waterPolygon: [
      { x: 0.432, y: 0.382 },
      { x: 0.515, y: 0.42 },
      { x: 0.506, y: 0.495 },
      { x: 0.465, y: 0.555 },
      { x: 0.392, y: 0.605 },
      { x: 0.375, y: 0.57 },
      { x: 0.435, y: 0.512 },
      { x: 0.462, y: 0.44 },
    ],
    quiz: {
      prompt: '观察木桥上下游的虹鳟与溪哥，它们为何总喜欢保持“顶流逆水”的姿态？',
      options: [
        '逆流更容易让富氧水流经鳃部，并拦截顺流漂下的昆虫',
        '为了顺着水流方向省力漂去外海',
      ],
      correctIndex: 0,
      explanation:
        '溪流鱼类进化出流线型纺锤体态，迎着水流悬停既能高效换气获取高溶氧，又能第一时间捕食从上游漂来的水生昆虫。',
      observationPrompt: '留意鱼儿游过木拱桥底下时的光影变化，是不是被桥身自然遮挡了？',
    },
  },
  {
    id: 'estuary',
    name: '入海滩涂',
    subtitle: '咸淡交汇芦苇湾',
    waterType: '河口咸淡水区',
    salinityLabel: '咸淡水 · 5–20‰',
    flowLabel: '潮汐涨落',
    description:
      '山溪汇入大海的缓冲港湾，金色芦苇与细泥滩涂交错，兼具淡水营养与海洋潮汐的丰饶。',
    pinPos: { x: 0.335, y: 0.72 },
    focusCenter: { x: 0.335, y: 0.72 },
    focusZoom: 2.2,
    fishermanStandPos: { x: 0.365, y: 0.798 },
    fishermanCastTarget: { x: 0.338, y: 0.725 },
    fishermanFacing: -1,
    accentColor: '#b98842',
    waterPolygon: [
      { x: 0.268, y: 0.675 },
      { x: 0.34, y: 0.648 },
      { x: 0.396, y: 0.682 },
      { x: 0.405, y: 0.738 },
      { x: 0.358, y: 0.772 },
      { x: 0.298, y: 0.785 },
      { x: 0.258, y: 0.73 },
    ],
    quiz: {
      prompt: '河口滩涂随潮汐每天都会露出泥滩，哪种鱼进化出了强壮胸鳍，能在泥滩上蹦跳觅食？',
      options: [
        '弹涂鱼：能用皮肤和鳃腔辅助呼吸，退潮时在滩涂爬行',
        '蓝鳍金枪鱼：擅长在泥滩晒太阳休息',
      ],
      correctIndex: 0,
      explanation:
        '弹涂鱼是典型的两栖滩涂鱼类，胸鳍演化如“小手臂”可在湿泥上支撑跳跃，而海鲈鱼则是广盐性鱼类，常趁涨潮进入河口捕食。',
      observationPrompt: '试着点击站在芦苇浅水里的白鹭，听听它在河口滩涂上的清脆鸣叫！',
    },
  },
  {
    id: 'coral',
    name: '珊瑚浅湾',
    subtitle: '澄澈热带礁盘区',
    waterType: '浅海珊瑚礁',
    salinityLabel: '海水 · 35‰',
    flowLabel: '阳光透彻',
    description:
      '海岛东岸阳光直射的碧绿浅湾，五彩珊瑚丛生，如海底花园般庇护着色彩斑斓的礁盘鱼类。',
    pinPos: { x: 0.805, y: 0.455 },
    focusCenter: { x: 0.795, y: 0.47 },
    focusZoom: 2.15,
    fishermanStandPos: { x: 0.752, y: 0.555 },
    fishermanCastTarget: { x: 0.818, y: 0.495 },
    fishermanFacing: 1,
    accentColor: '#e06d53',
    waterPolygon: [
      { x: 0.71, y: 0.33 },
      { x: 0.795, y: 0.305 },
      { x: 0.878, y: 0.395 },
      { x: 0.892, y: 0.52 },
      { x: 0.835, y: 0.61 },
      { x: 0.758, y: 0.575 },
      { x: 0.778, y: 0.48 },
      { x: 0.722, y: 0.405 },
    ],
    quiz: {
      prompt: '为什么珊瑚浅湾里的小丑鱼与蓝吊大多拥有鲜艳醒目的花纹与色彩？',
      options: [
        '在绚丽珊瑚背景中反而形成“保护色”，且便于同类识别领地',
        '颜色越鲜艳游泳速度越快',
      ],
      correctIndex: 0,
      explanation:
        '珊瑚礁本身色彩缤纷，条纹与高饱和色块能打散鱼身轮廓实现拟态隐蔽，同时在清澈浅水中利于伴侣与领地识别。',
      observationPrompt: '看看沙滩边挥舞大螯的招潮蟹，点它一下会飞快横跑哦！',
    },
  },
  {
    id: 'ocean',
    name: '深蓝外海',
    subtitle: '开阔大洋巡游区',
    waterType: '开阔外海海域',
    salinityLabel: '海水 · 35‰',
    flowLabel: '洋流开阔',
    description:
      '环抱全岛的深邃碧蓝海域，木栈码头探入海面，远处可见流线型大洋鱼群与滑翔的蝠鲼巡游。',
    pinPos: { x: 0.855, y: 0.785 },
    focusCenter: { x: 0.725, y: 0.74 },
    focusZoom: 1.85,
    fishermanStandPos: { x: 0.692, y: 0.704 },
    fishermanCastTarget: { x: 0.748, y: 0.768 },
    fishermanFacing: 1,
    accentColor: '#1a5f7a',
    waterPolygon: [
      { x: 0.62, y: 0.82 },
      { x: 0.76, y: 0.71 },
      { x: 0.94, y: 0.68 },
      { x: 0.95, y: 0.92 },
      { x: 0.64, y: 0.93 },
    ],
    quiz: {
      prompt: '深蓝外海的蓝鳍金枪鱼与蝠鲼，在体型结构上与山湖鱼类有什么核心区别？',
      options: [
        '拥有强健月牙尾鳍或宽大胸鳍，适合长距离高速巡航',
        '体型圆胖短小，主要依赖荷叶隐蔽',
      ],
      correctIndex: 0,
      explanation:
        '开阔大洋缺乏遮蔽物且食物分散，蓝鳍金枪鱼演化出流线纺锤体与月牙尾鳍以高速远游，蝠鲼则靠宽阔翼状胸鳍低能耗滑翔。',
      observationPrompt: '木栈码头上的渔翁正准备甩竿，点击渔翁或下方“在此抛竿”试试手气吧！',
    },
  },
];

export const FISH_SPECIES: FishSpecies[] = [
  {
    id: 'koi',
    name: '红白锦鲤',
    englishName: 'Nishikigoi',
    habitatId: 'lake',
    visualKind: 'koi',
    primaryColor: '#f5f2eb',
    secondaryColor: '#e24a33',
    accentColor: '#f5b041',
    lengthCmRange: [32, 68],
    speed: 0.022,
    size: 1.08,
    diet: '水草嫩芽 · 水生螺虾',
    habitatNote: '喜静水暖湖，常绕睡莲悠然巡游',
    fact: '锦鲤嗅觉灵敏且记性极好，若每天在同一湖岸投喂，几天后便会听见脚步声主动聚拢。',
  },
  {
    id: 'mandarin',
    name: '碧水鳜鱼',
    englishName: 'Mandarin Fish',
    habitatId: 'lake',
    visualKind: 'mandarin',
    primaryColor: '#c9b36b',
    secondaryColor: '#5c6b3c',
    accentColor: '#3a4626',
    lengthCmRange: [25, 48],
    speed: 0.018,
    size: 0.98,
    diet: '小鱼 · 湖虾',
    habitatNote: '潜伏于山湖苔石与水草阴影边缘',
    fact: '“桃花流水鳜鱼肥”中的主角，体侧迷彩暗纹让它能悄无声息伏击猎物，对水质清洁度要求很高。',
  },
  {
    id: 'trout',
    name: '虹鳟鱼',
    englishName: 'Rainbow Trout',
    habitatId: 'stream',
    visualKind: 'trout',
    primaryColor: '#7ea89c',
    secondaryColor: '#e07a84',
    accentColor: '#2d4745',
    lengthCmRange: [24, 52],
    speed: 0.036,
    size: 0.92,
    diet: '落水昆虫 · 溪虾',
    habitatNote: '只生活在冰凉清澈的高溶氧溪流',
    fact: '体侧有一道如彩虹般的绯红纵带，是冷水性溪流的天然“水质检测员”，缺氧水域难以存活。',
  },
  {
    id: 'dace',
    name: '樱花溪哥',
    englishName: 'Pale Chub',
    habitatId: 'stream',
    visualKind: 'dace',
    primaryColor: '#b7ced6',
    secondaryColor: '#e8958f',
    accentColor: '#4e798c',
    lengthCmRange: [10, 18],
    speed: 0.044,
    size: 0.72,
    diet: '藻类 · 微小水虫',
    habitatNote: '成群穿梭于石缝激流与木桥阴影下',
    fact: '繁殖季雄鱼身上会浮现绯红与青蓝婚姻色，游速敏捷，能轻松顶着急流跃过小跌水。',
  },
  {
    id: 'mudskipper',
    name: '花跳弹涂鱼',
    englishName: 'Mudskipper',
    habitatId: 'estuary',
    visualKind: 'mudskipper',
    primaryColor: '#7c785c',
    secondaryColor: '#b5a87e',
    accentColor: '#4fc3d9',
    lengthCmRange: [9, 16],
    speed: 0.017,
    size: 0.82,
    diet: '滩涂硅藻 · 小甲壳虫',
    habitatNote: '栖息在河口湿泥浅水边缘，能水陆两栖',
    fact: '头顶一对高高凸起的“潜望镜”眼睛，鳃腔能存水，退潮时靠发达胸鳍在滩涂一跳一跳地巡逻。',
  },
  {
    id: 'seabass',
    name: '银鳞海鲈',
    englishName: 'Japanese Sea Bass',
    habitatId: 'estuary',
    visualKind: 'seabass',
    primaryColor: '#c7d3d9',
    secondaryColor: '#5c7685',
    accentColor: '#2c3e4a',
    lengthCmRange: [35, 72],
    speed: 0.028,
    size: 1.06,
    diet: '河口小鱼 · 沙蚕',
    habitatNote: '广盐性巡游者，常趁涨潮游入咸淡水河口',
    fact: '海鲈肾脏能灵活调节体内渗透压，因此既能在纯海水中生活，也能顺潮汐游入淡水河口觅食。',
  },
  {
    id: 'clownfish',
    name: '海葵小丑鱼',
    englishName: 'Clown Anemonefish',
    habitatId: 'coral',
    visualKind: 'clownfish',
    primaryColor: '#ff7028',
    secondaryColor: '#ffffff',
    accentColor: '#231f20',
    lengthCmRange: [7, 12],
    speed: 0.025,
    size: 0.82,
    diet: '浮游生物 · 礁盘藻类',
    habitatNote: '围绕珊瑚与海葵小范围穿梭护巢',
    fact: '体表覆盖特殊粘液层，能免疫海葵触手的刺细胞毒液，两者构成海洋中最经典的互利共生关系。',
  },
  {
    id: 'bluetang',
    name: '拟刺尾鲷（蓝吊）',
    englishName: 'Regal Blue Tang',
    habitatId: 'coral',
    visualKind: 'bluetang',
    primaryColor: '#1f6fe5',
    secondaryColor: '#f7d13b',
    accentColor: '#131d33',
    lengthCmRange: [15, 28],
    speed: 0.031,
    size: 0.9,
    diet: '珊瑚礁藻类',
    habitatNote: '阳光充足的珊瑚浅湾常客，帮珊瑚清理藻类',
    fact: '尾柄处藏有一对锋利小棘刺用于自卫；它们每天啃食礁石海藻，是维持珊瑚健康呼吸的“园丁”。',
  },
  {
    id: 'tuna',
    name: '蓝鳍金枪鱼',
    englishName: 'Pacific Bluefin Tuna',
    habitatId: 'ocean',
    visualKind: 'tuna',
    primaryColor: '#29558a',
    secondaryColor: '#d7e6f0',
    accentColor: '#f2c14e',
    lengthCmRange: [90, 185],
    speed: 0.042,
    size: 1.38,
    diet: '远洋沙丁鱼 · 鱿鱼',
    habitatNote: '环岛深蓝外海高速巡游的流线健将',
    fact: '为了维持呼吸，金枪鱼一生几乎都在不停游动，肌肉发达且具备局部恒温能力，可横跨整个大洋。',
  },
  {
    id: 'manta',
    name: '双吻前口蝠鲼',
    englishName: 'Giant Manta Ray',
    habitatId: 'ocean',
    visualKind: 'manta',
    primaryColor: '#25394d',
    secondaryColor: '#90c2d8',
    accentColor: '#e4f1f7',
    lengthCmRange: [160, 320],
    speed: 0.024,
    size: 1.72,
    diet: '海洋浮游生物',
    habitatNote: '优雅扇动双翼在海岛外围洋流中滑翔',
    fact: '虽常被称为“魔鬼鱼”，性情却极其温顺，靠嘴前一对头鳍将浮游生物导入口中滤食，宛如海底飞鸟。',
  },
];

// Curated water-locked patrol loops measured directly on island_diorama_main_1796975039861.jpg
export interface FishSpawnSpec {
  instanceId: string;
  speciesId: string;
  waypoints: Vec2[];
}

export const FISH_SPAWNS: FishSpawnSpec[] = [
  // Highland Emerald Lake (2 Koi + 1 Mandarin Fish)
  {
    instanceId: 'fish_koi_1',
    speciesId: 'koi',
    waypoints: [
      { x: 0.305, y: 0.275 },
      { x: 0.352, y: 0.255 },
      { x: 0.392, y: 0.285 },
      { x: 0.365, y: 0.325 },
      { x: 0.322, y: 0.312 },
    ],
  },
  {
    instanceId: 'fish_koi_2',
    speciesId: 'koi',
    waypoints: [
      { x: 0.378, y: 0.312 },
      { x: 0.335, y: 0.332 },
      { x: 0.285, y: 0.295 },
      { x: 0.325, y: 0.262 },
    ],
  },
  {
    instanceId: 'fish_mandarin_1',
    speciesId: 'mandarin',
    waypoints: [
      { x: 0.272, y: 0.298 },
      { x: 0.315, y: 0.248 },
      { x: 0.368, y: 0.246 },
      { x: 0.342, y: 0.282 },
    ],
  },

  // Mountain Brook / Stream (Upper pool & Lower pool across wooden bridge)
  {
    instanceId: 'fish_trout_1',
    speciesId: 'trout',
    waypoints: [
      { x: 0.496, y: 0.448 },
      { x: 0.478, y: 0.422 },
      { x: 0.452, y: 0.398 },
      { x: 0.485, y: 0.418 },
      { x: 0.502, y: 0.442 },
    ],
  },
  {
    instanceId: 'fish_dace_1',
    speciesId: 'dace',
    waypoints: [
      { x: 0.402, y: 0.578 },
      { x: 0.432, y: 0.545 },
      { x: 0.464, y: 0.518 },
      { x: 0.442, y: 0.538 },
      { x: 0.415, y: 0.562 },
    ],
  },
  {
    instanceId: 'fish_trout_2',
    speciesId: 'trout',
    waypoints: [
      { x: 0.422, y: 0.558 },
      { x: 0.458, y: 0.525 },
      { x: 0.492, y: 0.462 },
      { x: 0.454, y: 0.518 },
    ],
  },

  // Estuary & Reed Marsh (Mudskipper near edge + Sea Bass patrolling)
  {
    instanceId: 'fish_mudskipper_1',
    speciesId: 'mudskipper',
    waypoints: [
      { x: 0.382, y: 0.728 },
      { x: 0.394, y: 0.712 },
      { x: 0.374, y: 0.742 },
      { x: 0.362, y: 0.735 },
    ],
  },
  {
    instanceId: 'fish_seabass_1',
    speciesId: 'seabass',
    waypoints: [
      { x: 0.288, y: 0.728 },
      { x: 0.335, y: 0.678 },
      { x: 0.376, y: 0.708 },
      { x: 0.348, y: 0.758 },
      { x: 0.295, y: 0.768 },
    ],
  },
  {
    instanceId: 'fish_seabass_2',
    speciesId: 'seabass',
    waypoints: [
      { x: 0.352, y: 0.748 },
      { x: 0.308, y: 0.738 },
      { x: 0.338, y: 0.692 },
      { x: 0.372, y: 0.718 },
    ],
  },

  // Coral Reef Lagoon (Clownfish pair + Blue Tang pair)
  {
    instanceId: 'fish_clown_1',
    speciesId: 'clownfish',
    waypoints: [
      { x: 0.755, y: 0.372 },
      { x: 0.798, y: 0.358 },
      { x: 0.822, y: 0.398 },
      { x: 0.778, y: 0.415 },
    ],
  },
  {
    instanceId: 'fish_clown_2',
    speciesId: 'clownfish',
    waypoints: [
      { x: 0.835, y: 0.515 },
      { x: 0.875, y: 0.495 },
      { x: 0.865, y: 0.555 },
      { x: 0.822, y: 0.562 },
    ],
  },
  {
    instanceId: 'fish_bluetang_1',
    speciesId: 'bluetang',
    waypoints: [
      { x: 0.742, y: 0.418 },
      { x: 0.808, y: 0.422 },
      { x: 0.858, y: 0.455 },
      { x: 0.818, y: 0.492 },
      { x: 0.778, y: 0.458 },
    ],
  },
  {
    instanceId: 'fish_bluetang_2',
    speciesId: 'bluetang',
    waypoints: [
      { x: 0.815, y: 0.345 },
      { x: 0.855, y: 0.415 },
      { x: 0.812, y: 0.448 },
      { x: 0.768, y: 0.382 },
    ],
  },

  // Open Deep Sea (Bluefin Tuna + Giant Manta Ray)
  {
    instanceId: 'fish_tuna_1',
    speciesId: 'tuna',
    waypoints: [
      { x: 0.665, y: 0.858 },
      { x: 0.795, y: 0.798 },
      { x: 0.892, y: 0.725 },
      { x: 0.922, y: 0.828 },
      { x: 0.785, y: 0.905 },
    ],
  },
  {
    instanceId: 'fish_tuna_2',
    speciesId: 'tuna',
    waypoints: [
      { x: 0.742, y: 0.145 },
      { x: 0.862, y: 0.175 },
      { x: 0.935, y: 0.275 },
      { x: 0.862, y: 0.245 },
      { x: 0.775, y: 0.198 },
    ],
  },
  {
    instanceId: 'fish_manta_1',
    speciesId: 'manta',
    waypoints: [
      { x: 0.085, y: 0.51 },
      { x: 0.068, y: 0.675 },
      { x: 0.142, y: 0.825 },
      { x: 0.215, y: 0.895 },
      { x: 0.118, y: 0.745 },
    ],
  },
  {
    instanceId: 'fish_manta_2',
    speciesId: 'manta',
    waypoints: [
      { x: 0.885, y: 0.675 },
      { x: 0.938, y: 0.765 },
      { x: 0.855, y: 0.868 },
      { x: 0.735, y: 0.848 },
      { x: 0.812, y: 0.745 },
    ],
  },
];

export const LAND_ANIMALS: LandAnimalDefinition[] = [
  {
    id: 'animal_egret',
    kind: 'egret',
    name: '浅滩白鹭',
    englishName: 'Little Egret',
    zoneLabel: '入海滩涂浅水',
    homePos: { x: 0.305, y: 0.688 },
    facing: 1,
    scale: 1.08,
    hitRadius: 0.028,
    reactionCall: '唳——！',
    behaviorNote: '单足立于滩涂浅水，敏锐凝视水面鱼影',
    fact: '白鹭拥有雪白羽翼与细长黑腿，捕鱼时会先静立不动，再如离弦之箭般伸出长颈啄取河口小鱼。',
    primaryColor: '#fafaf7',
    accentColor: '#e89c31',
  },
  {
    id: 'animal_cat',
    kind: 'cat',
    name: '渔舍橘猫',
    englishName: 'Island Ginger Cat',
    zoneLabel: '渔夫木屋门前',
    homePos: { x: 0.662, y: 0.635 },
    facing: -1,
    scale: 1.0,
    hitRadius: 0.026,
    reactionCall: '喵呜～小鱼干！',
    behaviorNote: '守在渔翁木屋旁，竖起尾巴等今天的新鲜渔获',
    fact: '小岛渔舍的常驻“监工”，最爱在栈桥旁晒太阳，一旦听见收竿铃响便会凑过来打呼噜。',
    primaryColor: '#e58a3c',
    accentColor: '#f7d5a8',
  },
  {
    id: 'animal_deer',
    kind: 'deer',
    name: '林间梅花鹿',
    englishName: 'Island Sika Deer',
    zoneLabel: '岛心阳光草甸',
    homePos: { x: 0.608, y: 0.495 },
    facing: -1,
    scale: 1.05,
    hitRadius: 0.03,
    reactionCall: '呦呦～',
    behaviorNote: '在木屋后方的开阔草甸悠闲啃草、轻抖双耳',
    fact: '梅花鹿性情温和，常在清晨与黄昏步入溪畔草甸饮用山涧淡水，背部点点白斑是林影间的绝佳伪装。',
    primaryColor: '#b97b49',
    accentColor: '#f5e6cc',
  },
  {
    id: 'animal_fox',
    kind: 'fox',
    name: '海崖赤狐',
    englishName: 'Coastal Red Fox',
    zoneLabel: '东北观海松坡',
    homePos: { x: 0.608, y: 0.238 },
    facing: 1,
    scale: 0.96,
    hitRadius: 0.026,
    reactionCall: '嘤嘤～风好舒服！',
    behaviorNote: '蹲在东北角观海高坡上迎着海风轻摇大尾巴',
    fact: '机灵的小岛原住民，听觉极其敏锐，能分辨落叶下的沙沙声，喜欢登高俯瞰整片珊瑚浅湾。',
    primaryColor: '#d9632c',
    accentColor: '#fbf5ea',
  },
  {
    id: 'animal_crab',
    kind: 'crab',
    name: '挥螯招潮蟹',
    englishName: 'Fiddler Crab',
    zoneLabel: '东岸金色沙滩',
    homePos: { x: 0.768, y: 0.525 },
    facing: 1,
    scale: 0.94,
    hitRadius: 0.024,
    reactionCall: '咔嗒咔嗒！',
    behaviorNote: '横行于珊瑚湾沙滩，高举大螯向潮水致意',
    fact: '雄性招潮蟹有一只与身体几乎等宽的大螯，涨潮前会反复挥舞大螯仿佛“招唤潮水”，因此得名。',
    primaryColor: '#d9483b',
    accentColor: '#f2a65a',
  },
  {
    id: 'animal_frog',
    kind: 'frog',
    name: '莲叶青蛙',
    englishName: 'Emerald Pond Frog',
    zoneLabel: '翠玉山湖睡莲叶',
    homePos: { x: 0.299, y: 0.332 },
    facing: 1,
    scale: 0.95,
    hitRadius: 0.024,
    reactionCall: '呱呱！',
    behaviorNote: '稳坐山湖荷叶中心，鼓起鸣囊与溪声应和',
    fact: '两栖类对水质极为敏感，山湖中清脆的蛙鸣正是这片淡水生态健康澄净的最好证明。',
  primaryColor: '#4fa850',
    accentColor: '#d7f08e',
  },
];

// Warm lantern & window glow anchors for Dusk/Night mode
export const DUSK_LANTERNS: { x: number; y: number; radius: number; intensity: number; waterReflection?: boolean }[] = [
  { x: 0.638, y: 0.618, radius: 72, intensity: 0.95 }, // Cottage window
  { x: 0.612, y: 0.615, radius: 56, intensity: 0.8 },  // Cottage side porch
  { x: 0.671, y: 0.612, radius: 52, intensity: 0.85 }, // Post lantern by cottage
  { x: 0.694, y: 0.712, radius: 78, intensity: 0.92, waterReflection: true }, // Pier lantern
  { x: 0.486, y: 0.478, radius: 64, intensity: 0.72, waterReflection: true }, // Wooden arch bridge lantern
];

export const FISHERMAN_TIPS: string[] = [
  '山湖静水多锦鲤，溪涧急流藏虹鳟，不同水脉各有精灵！',
  '点点水里的鱼儿或岸边小动物，都能记入你的海岛生态图鉴。',
  '试试点击下方五个水域标签，我便拎着竹竿过去为你抛竿！',
  '傍晚点灯时，湖畔和草甸会飘起萤火虫，别有一番意趣。',
];

export function getHabitatById(id: HabitatId): HabitatDefinition {
  return HABITATS.find((h) => h.id === id) ?? HABITATS[0];
}

export function getSpeciesById(id: string): FishSpecies | undefined {
  return FISH_SPECIES.find((s) => s.id === id);
}

export function getSpeciesByHabitat(habitatId: HabitatId): FishSpecies[] {
  return FISH_SPECIES.filter((s) => s.habitatId === habitatId);
}

export function getLandAnimalById(id: string): LandAnimalDefinition | undefined {
  return LAND_ANIMALS.find((a) => a.id === id);
}

export const TOTAL_DISCOVERABLE_COUNT = FISH_SPECIES.length + LAND_ANIMALS.length;
