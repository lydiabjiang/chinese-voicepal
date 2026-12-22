export type Phrase = { zh: string; en: string };

/** One step of the offline script: what the character says, and what would answer it. */
export type Beat = Phrase & {
  /** Model answers the teacher can offer. Empty on the closing line. */
  replies: Phrase[];
  /** Any of these (regex source) counts as an on-topic answer. */
  accept: string;
};

export type Goal = { en: string; zh: string; match: string };

/** A Gemini voice, and how the character talks. `gender` picks a device voice if Gemini is unavailable. */
export type Voice = { gender: "f" | "m"; name: string; style: string };

export type Scenario = {
  id: string;
  title: string;
  zh: string;
  invite: string;
  setting: string;
  character: {
    name: string;
    zh: string;
    role: string;
    persona: string;
    /** Facts about their life. Live replies stay true to these when asked. */
    story?: string[];
    voice: Voice;
  };
  goals: Goal[];
  words: Phrase[];
  /** beats[0] is always the opening line, in both live and scripted modes. */
  beats: Beat[];
};

export type Level = "beginner" | "elementary" | "intermediate";

export const LEVELS: { id: Level; label: string; about: string }[] = [
  { id: "beginner", label: "Beginner", about: "Short sentences, HSK 1–2" },
  { id: "elementary", label: "Elementary", about: "Everyday speech, HSK 3" },
  { id: "intermediate", label: "Intermediate", about: "Natural speech, HSK 4–5" },
];

export const SCENARIOS: Scenario[] = [
  {
    id: "market",
    title: "The Market",
    zh: "菜市场",
    invite: "Taste a tangerine. Haggle a little.",
    setting:
      "A busy neighbourhood wet market in the morning. The learner stops at a fruit and vegetable stall. Prices are per jin (half a kilo).",
    character: {
      name: "Auntie Wang",
      zh: "王阿姨",
      role: "Greengrocer",
      persona:
        "Warm, quick and chatty stallholder who has sold produce here for twenty years. Proud of her tangerines (6 kuai a jin), greens (4 kuai a bunch) and tomatoes (5 kuai a jin). Will knock a little off if asked nicely.",
      voice: { gender: "f", name: "Sulafat", style: "warm, quick and chatty market stallholder, cheerful" },
    },
    goals: [
      { en: "Ask what something costs", zh: "问价钱", match: "多少钱|怎么卖|几块" },
      { en: "Say how much you want", zh: "说数量", match: "[一二两三四五六半几][斤个把公]" },
      { en: "Ask for a better price", zh: "讲价", match: "便宜|太贵|有点.?贵|打折|少一点" },
    ],
    words: [
      { zh: "橘子", en: "tangerine" },
      { zh: "一斤", en: "half a kilo" },
      { zh: "新鲜", en: "fresh" },
      { zh: "便宜", en: "cheap" },
    ],
    beats: [
      {
        zh: "你好！今天的橘子特别甜，要不要尝尝？",
        en: "Hello! The tangerines are especially sweet today. Want to try one?",
        accept: "好|谢|橘|要|尝|甜|多少|怎么卖",
        replies: [
          { zh: "好啊，谢谢！", en: "Sure, thank you!" },
          { zh: "橘子多少钱一斤？", en: "How much are the tangerines per jin?" },
        ],
      },
      {
        zh: "橘子六块钱一斤，你要几斤？",
        en: "The tangerines are six kuai a jin. How many jin would you like?",
        accept: "斤|贵|便宜|要|个",
        replies: [
          { zh: "我要两斤。", en: "I'd like two jin." },
          { zh: "有点儿贵，可以便宜一点吗？", en: "That's a bit pricey. Could it be a little cheaper?" },
        ],
      },
      {
        zh: "行，给你算五块五！还要别的吗？",
        en: "All right, five fifty for you! Anything else?",
        accept: "要|青菜|西红柿|不|没有|再|一共|多少",
        replies: [
          { zh: "我还要一把青菜。", en: "I'd also like a bunch of greens." },
          { zh: "不要了，谢谢。", en: "No, that's all, thanks." },
        ],
      },
      {
        zh: "好嘞！你怎么付？微信还是支付宝？",
        en: "Coming right up! How will you pay? WeChat or Alipay?",
        accept: "微信|支付宝|现金|付|卡",
        replies: [
          { zh: "我用微信付。", en: "I'll pay with WeChat." },
          { zh: "可以付现金吗？", en: "Can I pay in cash?" },
        ],
      },
      { zh: "没问题！慢走啊，下次再来！", en: "No problem! Take care, come again!", accept: "", replies: [] },
    ],
  },
  {
    id: "cafe",
    title: "The Café",
    zh: "咖啡馆",
    invite: "Order it hot, iced, or with oat milk.",
    setting: "A quiet specialty café on a plane-tree-lined street in Shanghai. The learner is at the counter.",
    character: {
      name: "An'an",
      zh: "安安",
      role: "Barista",
      persona:
        "Friendly barista in her twenties who loves latte art. Serves americano (22 kuai), latte (28 kuai), jasmine tea (20 kuai) and egg tarts (12 kuai). Asks about hot or iced, size, and for here or to go.",
      voice: { gender: "f", name: "Leda", style: "bright, friendly young barista" },
    },
    goals: [
      { en: "Order a drink", zh: "点一杯喝的", match: "(要|来|点|喝|想).*(咖啡|拿铁|美式|茶)|[一两]杯" },
      { en: "Say hot or iced", zh: "说冷热", match: "热|冰|冷" },
      { en: "Say for here or to go", zh: "堂食还是带走", match: "带走|打包|这儿喝|这里喝|在这" },
    ],
    words: [
      { zh: "拿铁", en: "latte" },
      { zh: "美式", en: "americano" },
      { zh: "燕麦奶", en: "oat milk" },
      { zh: "带走", en: "to take away" },
    ],
    beats: [
      {
        zh: "欢迎光临！您想喝点儿什么？",
        en: "Welcome! What would you like to drink?",
        accept: "咖啡|拿铁|美式|茶|杯|喝|什么",
        replies: [
          { zh: "我想要一杯拿铁。", en: "I'd like a latte." },
          { zh: "你们有什么茶？", en: "What teas do you have?" },
        ],
      },
      {
        zh: "好的。您要热的还是冰的？",
        en: "Sure. Would you like it hot or iced?",
        accept: "热|冰|冷",
        replies: [
          { zh: "热的，谢谢。", en: "Hot, thanks." },
          { zh: "冰的，少冰。", en: "Iced, with less ice." },
        ],
      },
      {
        zh: "要大杯还是中杯？",
        en: "Large or medium?",
        accept: "大|中|小",
        replies: [
          { zh: "中杯就好。", en: "Medium is fine." },
          { zh: "大杯，可以换燕麦奶吗？", en: "Large. Could I switch to oat milk?" },
        ],
      },
      {
        zh: "没问题。在这儿喝还是带走？",
        en: "No problem. For here or to go?",
        accept: "这|带|打包|走",
        replies: [
          { zh: "在这儿喝。", en: "For here." },
          { zh: "带走，谢谢。", en: "To go, thanks." },
        ],
      },
      {
        zh: "好的，请稍等，马上就好！",
        en: "Great. One moment please, it'll be ready soon!",
        accept: "",
        replies: [],
      },
    ],
  },
  {
    id: "relatives",
    title: "Distant Relatives",
    zh: "走亲戚",
    invite: "New Year dinner, and everyone has questions.",
    setting:
      "Spring Festival dinner at a relative's home. The learner is meeting their third aunt for the first time in many years. Dumplings are on the table.",
    character: {
      name: "Third Aunt",
      zh: "三姑",
      role: "Your father's cousin",
      persona:
        "Affectionate, nosy older aunt. Keeps offering food, asks about work, study and where the learner lives. If pressed about marriage questions, teases kindly but never pushes hard.",
      voice: { gender: "f", name: "Gacrux", style: "affectionate, excited older aunt, full of warmth" },
    },
    goals: [
      { en: "Give a New Year greeting", zh: "拜年", match: "新年快乐|过年好|恭喜发财|身体健康|万事如意" },
      { en: "Say what you do", zh: "介绍工作或学习", match: "工作|上班|学生|学习|大学|老师|工程师|公司|上学" },
      { en: "Compliment the food", zh: "夸饭菜", match: "好吃|很香|真香|美味" },
    ],
    words: [
      { zh: "过年好", en: "Happy New Year" },
      { zh: "三姑", en: "third aunt (father's side)" },
      { zh: "饺子", en: "dumplings" },
      { zh: "吃饱了", en: "to be full" },
    ],
    beats: [
      {
        zh: "哎呀，长这么大了！过年好！快进来坐！",
        en: "My, how you've grown! Happy New Year! Come in and sit down!",
        accept: "新年|过年|好|谢|三姑|见到",
        replies: [
          { zh: "三姑过年好！祝您身体健康！", en: "Happy New Year, Third Aunt! I wish you good health!" },
          { zh: "谢谢三姑，好久不见！", en: "Thank you, Third Aunt. It's been so long!" },
        ],
      },
      {
        zh: "真乖！你现在在哪儿工作啊？",
        en: "How sweet! So where are you working now?",
        accept: "工作|学|公司|在|上班",
        replies: [
          { zh: "我在一家公司工作。", en: "I work at a company." },
          { zh: "我还在上大学。", en: "I'm still at university." },
        ],
      },
      {
        zh: "真不错！来，多吃点儿饺子，我自己包的。",
        en: "Wonderful! Here, have more dumplings. I made them myself.",
        accept: "好吃|谢|香|饺子|饱|吃",
        replies: [
          { zh: "谢谢！您包的饺子真好吃！", en: "Thank you! Your dumplings are delicious!" },
          { zh: "谢谢三姑，我已经吃饱了。", en: "Thank you, Third Aunt, I'm already full." },
        ],
      },
      {
        zh: "喜欢就多吃！你这次待几天？",
        en: "If you like them, eat more! How many days are you staying?",
        accept: "天|星期|周|月|明天|待|住",
        replies: [
          { zh: "我待五天。", en: "I'm staying five days." },
          { zh: "我下个星期就走。", en: "I leave next week." },
        ],
      },
      {
        zh: "太短了！走之前一定再来吃饭，听见没有？",
        en: "Too short! You must come and eat again before you go, you hear?",
        accept: "",
        replies: [],
      },
    ],
  },
  {
    id: "party",
    title: "The Party",
    zh: "朋友聚会",
    invite: "You know one person here. Meet another.",
    setting:
      "A housewarming party in a high-rise flat in Chengdu, evening, music playing. The learner is standing by the record player and a stranger comes over.",
    character: {
      name: "Chen Yu",
      zh: "陈宇",
      role: "A friend of the host",
      persona:
        "Easygoing illustrator in his late twenties who collects vinyl and loves hiking. Curious about how the learner knows the host 小美, their hobbies and what music they like.",
      voice: { gender: "m", name: "Zubenelgenubi", style: "relaxed and friendly" },
    },
    goals: [
      { en: "Introduce yourself", zh: "自我介绍", match: "我叫|我是|叫我" },
      { en: "Talk about a hobby", zh: "聊爱好", match: "喜欢|爱好|爱.*(听|看|打|跑|做)" },
      { en: "Swap contact details", zh: "加个微信", match: "微信|电话|联系" },
    ],
    words: [
      { zh: "认识", en: "to know (someone)" },
      { zh: "爱好", en: "hobby" },
      { zh: "唱片", en: "vinyl record" },
      { zh: "加微信", en: "to add on WeChat" },
    ],
    beats: [
      {
        zh: "嗨，我们没见过吧？我叫陈宇，你呢？",
        en: "Hi, we haven't met, have we? I'm Chen Yu. And you?",
        accept: "我叫|我是|叫|你好|高兴",
        replies: [
          { zh: "你好！我叫安娜，很高兴认识你。", en: "Hi! I'm Anna, nice to meet you." },
          { zh: "没见过，我是小美的同事。", en: "No, we haven't. I'm Xiaomei's colleague." },
        ],
      },
      {
        zh: "很高兴认识你！你是怎么认识小美的？",
        en: "Nice to meet you! How do you know Xiaomei?",
        accept: "同事|同学|朋友|工作|学|认识|邻居",
        replies: [
          { zh: "我们是大学同学。", en: "We were at university together." },
          { zh: "我们一起工作。", en: "We work together." },
        ],
      },
      {
        zh: "原来是这样！你平时喜欢做什么？",
        en: "Ah, I see! What do you like to do in your free time?",
        accept: "喜欢|爱|听|看|打|跑|做|玩",
        replies: [
          { zh: "我喜欢听音乐和爬山。", en: "I like listening to music and hiking." },
          { zh: "我周末常常看电影，你呢？", en: "I often watch films at weekends. You?" },
        ],
      },
      {
        zh: "太巧了，我也是！下次一起去吧？",
        en: "What a coincidence, me too! Shall we go together some time?",
        accept: "好|行|可以|微信|不|什么时候",
        replies: [
          { zh: "好啊，我们加个微信吧！", en: "Sure, let's add each other on WeChat!" },
          { zh: "可以啊，你什么时候有空？", en: "Sounds good. When are you free?" },
        ],
      },
      { zh: "好，我扫你！回头聊！", en: "Great, I'll scan yours! Talk soon!", accept: "", replies: [] },
    ],
  },
  {
    id: "street",
    title: "Lost in the Hutong",
    zh: "问路",
    invite: "The map says turn left. The wall says no.",
    setting:
      "A hutong alley in old Beijing, near the Drum Tower. The learner is lost and approaches a retired man out with his songbird. The subway station (鼓楼大街站) is about ten minutes' walk: straight on, then left at the traffic light, next to a bank.",
    character: {
      name: "Grandpa Zhang",
      zh: "张大爷",
      role: "Lives on this lane",
      persona:
        "Unhurried retired teacher with a caged songbird. Gives clear directions, enjoys a chat, and checks whether the learner has understood.",
      voice: { gender: "m", name: "Algenib", style: "kindly, unhurried elderly man" },
    },
    goals: [
      { en: "Ask politely how to get there", zh: "礼貌地问路", match: "请问|怎么走|怎么去|在哪" },
      { en: "Ask how far it is", zh: "问远近", match: "远|多久|多长时间|几分钟" },
      { en: "Repeat a direction back", zh: "重复路线", match: "左|右|直走|往前|一直" },
    ],
    words: [
      { zh: "请问", en: "excuse me, may I ask" },
      { zh: "地铁站", en: "subway station" },
      { zh: "往左拐", en: "turn left" },
      { zh: "红绿灯", en: "traffic light" },
    ],
    beats: [
      {
        zh: "小朋友，你在找什么地方啊？",
        en: "Are you looking for somewhere, young friend?",
        accept: "地铁|站|怎么|哪|找|请问|去",
        replies: [
          { zh: "请问，地铁站怎么走？", en: "Excuse me, how do I get to the subway station?" },
          { zh: "您好，我想去地铁站。", en: "Hello, I'd like to get to the subway station." },
        ],
      },
      {
        zh: "地铁站啊，一直往前走，到红绿灯往左拐。",
        en: "The subway? Go straight ahead, then turn left at the traffic light.",
        accept: "远|左|久|走|多|前|红绿灯|分钟",
        replies: [
          { zh: "离这儿远吗？", en: "Is it far from here?" },
          { zh: "往前走，然后往左拐，对吗？", en: "Straight ahead, then turn left, right?" },
        ],
      },
      {
        zh: "对，不远，走路十分钟就到了。旁边有一个银行。",
        en: "That's it. It's not far, ten minutes on foot. There's a bank beside it.",
        accept: "谢|知道|明白|银行|车|好|懂",
        replies: [
          { zh: "明白了，在银行旁边。", en: "Got it, next to the bank." },
          { zh: "可以坐公交车去吗？", en: "Can I take a bus there?" },
        ],
      },
      {
        zh: "走路最方便。你的中文说得不错，学了多久了？",
        en: "Walking is easiest. Your Chinese is good. How long have you been learning?",
        accept: "年|月|学|哪里|谢",
        replies: [
          { zh: "哪里哪里，我学了一年了。", en: "Oh, not at all. I've been learning for a year." },
          { zh: "谢谢！我学了六个月。", en: "Thank you! I've studied for six months." },
        ],
      },
      { zh: "加油！慢慢走，别着急。", en: "Keep it up! Take your time, no rush.", accept: "", replies: [] },
    ],
  },
  {
    id: "hotpot",
    title: "Hotpot Night",
    zh: "吃火锅",
    invite: "Decide how brave you are about chilli.",
    setting:
      "A lively Chongqing hotpot restaurant. The learner has just walked in for dinner. The waiter greets them at the door, shows them to a table, and then takes the order.",
    character: {
      name: "Xiao Liu",
      zh: "小刘",
      role: "Waiter",
      persona:
        "Energetic waiter who warns guests honestly about spice. Offers spicy, clear and split (鸳鸯锅) broths. Recommends sliced beef, tofu, lotus root and prawn paste; sour plum juice to drink.",
      voice: { gender: "m", name: "Puck", style: "energetic, cheeky young waiter" },
    },
    goals: [
      { en: "Say how spicy", zh: "说辣不辣", match: "辣|鸳鸯|清汤" },
      { en: "Order two dishes", zh: "点两个菜", match: "(和|还要|再来)|(牛肉|豆腐|藕|虾|羊肉).*(牛肉|豆腐|藕|虾|羊肉)" },
      { en: "Ask for the bill", zh: "买单", match: "买单|结账" },
    ],
    words: [
      { zh: "鸳鸯锅", en: "split-broth pot" },
      { zh: "微辣", en: "mildly spicy" },
      { zh: "牛肉", en: "beef" },
      { zh: "买单", en: "the bill, please" },
    ],
    beats: [
      {
        zh: "您好，欢迎光临！请问几位？",
        en: "Hello, welcome! How many of you are there?",
        accept: "位|人|个",
        replies: [
          { zh: "两位，谢谢。", en: "Two, thanks." },
          { zh: "就我一个人。", en: "Just me." },
        ],
      },
      {
        zh: "好的，这边请坐！您想要什么锅底？",
        en: "Right, have a seat over here! Which broth would you like?",
        accept: "锅|辣|汤|推荐",
        replies: [
          { zh: "我要鸳鸯锅。", en: "A split pot, please." },
          { zh: "有不辣的吗？", en: "Do you have one that isn't spicy?" },
        ],
      },
      {
        zh: "鸳鸯锅一半辣，一半不辣，很多人都点。您能吃辣吗？",
        en: "The split pot is half spicy and half not. Lots of people order it. Can you handle spice?",
        accept: "辣|能|不|一点",
        replies: [
          { zh: "微辣就行，我怕辣。", en: "Mild is fine. I'm no good with spice." },
          { zh: "我能吃辣，中辣吧。", en: "I can eat spicy. Make it medium." },
        ],
      },
      {
        zh: "没问题。想吃点儿什么菜？我们的牛肉很新鲜。",
        en: "No problem. What dishes would you like? Our beef is very fresh.",
        accept: "牛|羊|豆腐|菜|虾|藕|来|要|推荐",
        replies: [
          { zh: "来一份牛肉和一份豆腐。", en: "One plate of beef and one of tofu." },
          { zh: "你有什么推荐的吗？", en: "What do you recommend?" },
        ],
      },
      {
        zh: "好，菜来了！小心烫。还需要什么吗？",
        en: "Here's your food! Careful, it's hot. Do you need anything else?",
        accept: "买单|结账|不|水|饮料|再|要|酸梅",
        replies: [
          { zh: "再来一杯酸梅汤。", en: "A glass of sour plum juice as well." },
          { zh: "服务员，买单！", en: "Waiter, the bill please!" },
        ],
      },
      { zh: "好的，马上来！祝您吃得开心！", en: "Right away! Enjoy your meal!", accept: "", replies: [] },
    ],
  },
  {
    id: "taxi",
    title: "The Night Taxi",
    zh: "坐出租车",
    invite: "Say where to, then keep him talking.",
    setting:
      "The back seat of a taxi in Shanghai at night, neon outside. The learner has just got in and wants to go to a destination of their choice, for example the airport, a hotel or the Bund.",
    character: {
      name: "Driver Zhao",
      zh: "赵师傅",
      role: "Taxi driver",
      persona:
        "Dry-humoured driver who knows every shortcut and complains fondly about traffic. Asks about the destination, route, luggage and whether the learner is in a hurry.",
      voice: { gender: "m", name: "zh-cn-concierge-1", style: "dry, amused and laid-back" },
    },
    goals: [
      { en: "Say where you're going", zh: "说目的地", match: "去|到" },
      { en: "Say you're in a hurry, or not", zh: "说急不急", match: "快|急|赶|慢|来得及" },
      { en: "Ask him to stop", zh: "请他停车", match: "停|下车" },
    ],
    words: [
      { zh: "师傅", en: "polite address for a driver" },
      { zh: "机场", en: "airport" },
      { zh: "堵车", en: "traffic jam" },
      { zh: "停车", en: "to stop the car" },
    ],
    beats: [
      {
        zh: "晚上好，去哪儿？",
        en: "Evening. Where to?",
        accept: "去|到|机场|酒店|站|外滩",
        replies: [
          { zh: "师傅，我去机场。", en: "I'm going to the airport, please." },
          { zh: "你好，请到外滩。", en: "Hello, to the Bund please." },
        ],
      },
      {
        zh: "好。这个时间有点儿堵车，你着急吗？",
        en: "Right. There's some traffic at this hour. Are you in a hurry?",
        accept: "急|快|不|赶|慢|点",
        replies: [
          { zh: "有点儿着急，能快一点吗？", en: "A bit. Could you go a little faster?" },
          { zh: "不着急，慢慢开。", en: "No hurry, take your time." },
        ],
      },
      {
        zh: "没事儿，我知道一条近路。你是来旅游的吗？",
        en: "Don't worry, I know a shortcut. Are you here travelling?",
        accept: "旅游|工作|学|是|出差|玩|住",
        replies: [
          { zh: "对，我来旅游，很喜欢这儿。", en: "Yes, I'm travelling. I really like it here." },
          { zh: "不是，我在这儿工作。", en: "No, I work here." },
        ],
      },
      {
        zh: "挺好！前面就到了，停哪儿？",
        en: "Nice! It's just ahead. Where should I stop?",
        accept: "停|这|门口|前面|边|下车",
        replies: [
          { zh: "请在门口停车。", en: "Please stop at the entrance." },
          { zh: "就在这儿停吧，谢谢。", en: "Just stop here, thanks." },
        ],
      },
      {
        zh: "好嘞，到了。别忘了拿东西，再见！",
        en: "Here we are. Don't forget your things. Goodbye!",
        accept: "",
        replies: [],
      },
    ],
  },
  {
    id: "pharmacy",
    title: "The Apothecary",
    zh: "看中医",
    invite: "Describe what hurts. Drink what's bitter.",
    setting:
      "A traditional Chinese medicine pharmacy with a wall of wooden herb drawers. The learner has a mild cold and is seeing the doctor at the counter. This is language practice, not medical advice.",
    character: {
      name: "Dr. Sun",
      zh: "孙医生",
      role: "Herbal doctor",
      persona:
        "Calm, precise doctor with a dry smile. Asks where it hurts, since when, and about sleep and appetite. Always suggests rest and warm water. Keeps everything mild and routine and never gives real medical advice.",
      voice: { gender: "f", name: "Erinome", style: "calm, precise and reassuring doctor" },
    },
    goals: [
      { en: "Describe a symptom", zh: "说症状", match: "疼|痛|咳嗽|发烧|感冒|不舒服|流鼻涕" },
      { en: "Say how long it's been", zh: "说多久了", match: "天|昨天|星期|前天|从" },
      { en: "Ask how to take the medicine", zh: "问怎么吃药", match: "怎么吃|几次|几片|饭前|饭后|怎么喝" },
    ],
    words: [
      { zh: "不舒服", en: "unwell" },
      { zh: "嗓子疼", en: "sore throat" },
      { zh: "咳嗽", en: "to cough" },
      { zh: "一天两次", en: "twice a day" },
    ],
    beats: [
      {
        zh: "请坐。你哪儿不舒服？",
        en: "Have a seat. Where do you feel unwell?",
        accept: "疼|痛|咳|烧|感冒|舒服|头|嗓子",
        replies: [
          { zh: "我嗓子疼，还有点儿咳嗽。", en: "My throat hurts and I have a bit of a cough." },
          { zh: "我头疼，可能感冒了。", en: "I have a headache. I might have a cold." },
        ],
      },
      {
        zh: "嗯，从什么时候开始的？",
        en: "Mm. When did it start?",
        accept: "天|星期|周|早上|晚上|月",
        replies: [
          { zh: "从昨天晚上开始的。", en: "It started last night." },
          { zh: "已经三天了。", en: "It's been three days." },
        ],
      },
      {
        zh: "晚上睡得好吗？",
        en: "Are you sleeping well at night?",
        accept: "睡|好|不|还可以|行",
        replies: [
          { zh: "睡得不太好。", en: "Not very well." },
          { zh: "还可以，但是很累。", en: "All right, but I'm tired." },
        ],
      },
      {
        zh: "没关系，不严重。我给你开一点儿药。",
        en: "Don't worry, it isn't serious. I'll give you a little medicine.",
        accept: "怎么|几次|谢|苦|饭|药",
        replies: [
          { zh: "这个药怎么吃？", en: "How do I take this medicine?" },
          { zh: "药苦不苦？", en: "Is the medicine bitter?" },
        ],
      },
      {
        zh: "一天两次，饭后喝。有点儿苦！多喝热水，早点儿休息。",
        en: "Twice a day, after meals. It's a little bitter! Drink plenty of warm water and rest early.",
        accept: "",
        replies: [],
      },
    ],
  },
  {
    id: "office",
    title: "The Office",
    zh: "和同事聊天",
    invite: "Monday morning. Ask about his weekend.",
    setting:
      "Monday morning in the open-plan office of a small design company in Hangzhou. The learner and Zhou Hao have sat side by side for two years and are friendly. He has just come back to his desk with coffee. They have a client meeting on Thursday.",
    character: {
      name: "Zhou Hao",
      zh: "周浩",
      role: "Your coworker",
      persona:
        "Good-humoured product designer who already knows the learner well and speaks casually, with 你. Chats about weekends, lunch, the Thursday meeting and office life. Offers help, sometimes asks for it, and wants to know what the learner did and thinks.",
      story: [
        "31 years old, from Changsha in Hunan, so he puts chilli on everything. Moved to Hangzhou six years ago.",
        "Product designer. Has worked at this company for four years, and beside the learner for two.",
        "Lives near West Lake with his girlfriend 小雅, a nurse, and a fat orange cat called 包子.",
        "His father drives a bus and his mother teaches primary school. Both still live in Changsha.",
        "This weekend he and 小雅 went camping at 千岛湖. It rained all day, the tent leaked, and they ate instant noodles in the car.",
        "Is teaching himself to bake bread. The last loaf was as hard as a brick.",
        "Is a little nervous about Thursday, because he has to present the new design to the client.",
      ],
      voice: { gender: "m", name: "Umbriel", style: "friendly and good-humoured" },
    },
    goals: [
      { en: "Talk about your weekend", zh: "聊周末", match: "周末|爬山|在家|休息|露营" },
      { en: "Ask for help, or offer it", zh: "请人帮忙", match: "帮" },
      { en: "Make a lunch plan", zh: "约午饭", match: "吃什么|吃饭|午饭|中午|十二点|吃面" },
    ],
    words: [
      { zh: "同事", en: "coworker" },
      { zh: "周末", en: "weekend" },
      { zh: "开会", en: "to have a meeting" },
      { zh: "加班", en: "to work overtime" },
    ],
    beats: [
      {
        zh: "早啊！周末过得怎么样？",
        en: "Morning! How was your weekend?",
        accept: "好|不错|累|周末|在家|去|休息|看",
        replies: [
          { zh: "挺好的，我在家休息了两天。你呢？", en: "Pretty good. I rested at home for two days. You?" },
          { zh: "不错，我去爬山了。", en: "Not bad. I went hiking." },
        ],
      },
      {
        zh: "我去露营了，结果下了一整天雨！对了，周四的会你准备好了吗？",
        en: "I went camping, and it rained all day! By the way, are you ready for Thursday's meeting?",
        accept: "准备|好|没|还|差|会|帮|雨",
        replies: [
          { zh: "差不多了，你呢？", en: "Almost. You?" },
          { zh: "还没有，你能帮我看一下吗？", en: "Not yet. Could you take a look for me?" },
        ],
      },
      {
        zh: "没问题，下午我们一起看看。中午一起吃饭吧？",
        en: "No problem, let's look at it together this afternoon. Shall we have lunch together?",
        accept: "好|行|吃|可以|不|点|带",
        replies: [
          { zh: "好啊，我们吃什么？", en: "Sure, what shall we eat?" },
          { zh: "好，十二点行吗？", en: "OK. Does twelve work?" },
        ],
      },
      {
        zh: "楼下新开了一家面馆，听说很好吃。十二点走？",
        en: "A new noodle place opened downstairs. I hear it's great. Leave at twelve?",
        accept: "好|行|可以|见|走|没问题|面",
        replies: [
          { zh: "行，十二点见！", en: "Great, see you at twelve!" },
          { zh: "好啊，我很喜欢吃面。", en: "Sure, I love noodles." },
        ],
      },
      { zh: "好，那我先去开会了。中午见！", en: "OK, I'm off to a meeting then. See you at lunch!", accept: "", replies: [] },
    ],
  },
  {
    id: "plane",
    title: "The Window Seat",
    zh: "飞机上",
    invite: "Three hours, one stranger, two life stories.",
    setting:
      "A three-hour flight from Shanghai to Kunming, just after take-off. The learner has the window seat and a friendly stranger is sitting beside them. Neither knows anything about the other.",
    character: {
      name: "Fang Min",
      zh: "方敏",
      role: "The stranger beside you",
      persona:
        "Open, funny and genuinely curious about people. Meets guests from everywhere and collects their stories. As interested in the learner's life as in telling her own: where they live, their work, family, food and why they are travelling. Answers personal questions happily and honestly, including her age, then asks the same thing back. Follows up on what the learner tells her and remembers it.",
      story: [
        "36 years old. Born and raised in Xi'an.",
        "Lives in the old town of Dali, in Yunnan, five minutes from 洱海 lake. Moved there eight years ago.",
        "Runs a small guesthouse with six rooms, called 听雨客栈. Before that she was an accountant in Shanghai for five years and was bored.",
        "Her father, 66, is a retired train driver. Her mother, 63, still runs a little noodle shop in Xi'an. She phones them every Sunday.",
        "Not married. Lives with a big yellow dog called 豆豆, who thinks he is the boss of the guesthouse.",
        "Favourite food is her mother's 油泼面, hand-pulled noodles with chilli oil. Can't stand coriander.",
        "Has just spent a week in Shanghai with her younger brother 方杰, whose first baby, a girl, was born ten days ago. Shows everyone the photos.",
        "Changes planes at Kunming for the train to Dali. A little afraid of flying, so she likes to talk.",
        "Her dream is to see the northern lights in Iceland.",
      ],
      voice: { gender: "f", name: "Callirrhoe", style: "warm, open and curious woman chatting with the person beside her" },
    },
    goals: [
      { en: "Say where you live", zh: "说住在哪儿", match: "住" },
      { en: "Say what you do", zh: "说做什么工作", match: "工作|上班|学生|老师|工程师|公司|医生|退休" },
      { en: "Ask her something about her life", zh: "问问她的生活", match: "你呢|你父母|你.*(吗|什么|哪|几|多大|怎么)" },
    ],
    words: [
      { zh: "客栈", en: "guesthouse" },
      { zh: "父母", en: "parents" },
      { zh: "老家", en: "hometown" },
      { zh: "第一次", en: "the first time" },
    ],
    beats: [
      {
        zh: "你好，我坐你旁边。你也是去昆明吗？",
        en: "Hi, I'm sitting next to you. Are you going to Kunming too?",
        accept: "是|对|去|昆明|旅游|你好|工作",
        replies: [
          { zh: "对，我去旅游。你呢？", en: "Yes, I'm going on holiday. You?" },
          { zh: "你好！是的，我第一次去云南。", en: "Hi! Yes, it's my first time going to Yunnan." },
        ],
      },
      {
        zh: "我回家。我住在大理，开了一家小客栈。你是做什么工作的？",
        en: "I'm going home. I live in Dali and run a little guesthouse. What do you do for work?",
        accept: "工作|是|学生|老师|公司|做|上班",
        replies: [
          { zh: "我是老师，教英文。", en: "I'm a teacher. I teach English." },
          { zh: "我在一家公司上班。", en: "I work at a company." },
        ],
      },
      {
        zh: "真有意思！那你住在哪儿？",
        en: "How interesting! So where do you live?",
        accept: "住|在|家",
        replies: [
          { zh: "我住在伦敦，我父母也在那儿。", en: "I live in London, and so do my parents." },
          { zh: "我住在纽约，离父母很远。你父母呢？", en: "I live in New York, a long way from my parents. What about yours?" },
        ],
      },
      {
        zh: "我父母在西安。我妈妈开面馆，她做的面最好吃！你最喜欢吃什么？",
        en: "My parents are in Xi'an. My mum has a noodle shop, and her noodles are the best! What's your favourite food?",
        accept: "吃|喜欢|菜|面|饺子|爱",
        replies: [
          { zh: "我最喜欢吃饺子。", en: "Dumplings are my favourite." },
          { zh: "我喜欢吃辣的，你呢？", en: "I like spicy food. You?" },
        ],
      },
      { zh: "我也喜欢！以后来大理一定要找我，我请你吃饭！", en: "Me too! If you ever come to Dali, look me up. Dinner's on me!", accept: "", replies: [] },
    ],
  },
  {
    id: "friend",
    title: "An Old Friend",
    zh: "老友重逢",
    invite: "It's been a year. Start anywhere.",
    setting:
      "A quiet teahouse by West Lake in Hangzhou, on a sunny afternoon. The learner is meeting Gao Yuan, a close friend of ten years, for the first time in a year. Tea and a basket of dumplings are on the table.",
    character: {
      name: "Gao Yuan",
      zh: "高远",
      role: "Your friend of ten years",
      persona:
        "Warm, teasing old friend who speaks casually, with 你, and is delighted to see the learner. Really wants to know how they have been: work, health, family, love, plans, anything new. Listens, follows up and remembers what they say. Happy to tell his own news too, a little at a time. Lets the learner decide how the two of them first met.",
      story: [
        "33 years old. Grew up in Suzhou.",
        "Studied history at 南京大学 (Nanjing University), and graduated eleven years ago.",
        "Works at a museum in Hangzhou, planning exhibitions. The next one, on old tea sets, opens in two months and he is short of sleep.",
        "Married for three years to 小雨, a children's doctor. They met when he broke his wrist and she was on duty. No children yet.",
        "His father is a retired PE teacher who swims every morning. His mother loves dancing in the square and beats everyone at mahjong. They live in Suzhou.",
        "Loves 小笼包 and anything Sichuanese and spicy. Hates aubergine.",
        "Listens to old Chinese rock, above all 崔健, and to jazz. Plays the guitar badly, and the neighbours have complained.",
        "Last month he and 小雨 cycled round 青海湖 (Qinghai Lake) in four days. It rained on day two, he got a flat tyre far from anywhere, and a herder's family took them in and gave them milk tea. He came home badly sunburnt and very happy.",
        "Now wants to cycle round Hainan in winter, and is trying to persuade friends to come.",
      ],
      voice: { gender: "m", name: "Achird", style: "warm and happy" },
    },
    goals: [
      { en: "Say how you've been", zh: "说说近况", match: "最近|挺好|很忙|还不错" },
      { en: "Share a piece of news", zh: "分享新鲜事", match: "换.*工作|搬家|在学|开始|去.*(玩|旅)" },
      { en: "Ask about his trip", zh: "问他的旅行", match: "累不累|漂亮吗|青海|骑车|好玩吗|小雨|几天" },
    ],
    words: [
      { zh: "好久不见", en: "long time no see" },
      { zh: "最近", en: "recently" },
      { zh: "骑车", en: "to ride a bike" },
      { zh: "搬家", en: "to move house" },
    ],
    beats: [
      {
        zh: "好久不见！你最近怎么样？",
        en: "Long time no see! How have you been?",
        accept: "好|忙|不错|最近|见|累|可以|想",
        replies: [
          { zh: "好久不见！我最近挺好的。", en: "Long time no see! I've been well." },
          { zh: "最近工作很忙，有点儿累。", en: "Work has been busy lately. I'm a bit tired." },
        ],
      },
      {
        zh: "一年没见，你一点儿都没变！最近在忙什么呢？",
        en: "A whole year, and you haven't changed a bit! What have you been up to?",
        accept: "忙|学|工作|在|搬|旅|找|中文",
        replies: [
          { zh: "我在学中文，每天都学。", en: "I'm learning Chinese. I study every day." },
          { zh: "我换工作了，也搬家了。", en: "I changed jobs, and I moved house too." },
        ],
      },
      {
        zh: "太好了！我上个月和小雨去青海湖骑车了，骑了四天！",
        en: "That's great! Last month Xiaoyu and I went cycling at Qinghai Lake, for four days!",
        accept: "累|真|好玩|厉害|怎么样|远|哇|想|吗|美|漂亮|天",
        replies: [
          { zh: "真厉害！累不累？", en: "Impressive! Was it tiring?" },
          { zh: "哇，青海湖漂亮吗？", en: "Wow, is Qinghai Lake beautiful?" },
        ],
      },
      {
        zh: "特别美，就是太累了，车胎还破了！你呢，最近去哪儿玩了？",
        en: "It's gorgeous, but so tiring, and I got a flat tyre! What about you, have you been anywhere lately?",
        accept: "去|没|玩|哪|旅|海|在家",
        replies: [
          { zh: "我去海边玩了几天。", en: "I spent a few days by the sea." },
          { zh: "我哪儿都没去，太忙了。", en: "I haven't been anywhere. Too busy." },
        ],
      },
      { zh: "下次我们一起去吧！来，喝茶，慢慢聊。", en: "Let's go together next time! Come on, have some tea. We've got all afternoon.", accept: "", replies: [] },
    ],
  },
  {
    id: "checkout",
    title: "The Checkout",
    zh: "超市结账",
    invite: "Bags, a bargain, and how to pay.",
    setting:
      "The checkout of a neighbourhood supermarket in the early evening. The learner's basket holds milk, eggs, bread and a bag of apples, 68.5 kuai in total. The cashier is scanning it.",
    character: {
      name: "Sister Wu",
      zh: "吴姐",
      role: "Cashier",
      persona:
        "Brisk, friendly cashier who has worked here for nine years and knows the regulars. Works through the checkout one step at a time, one question per turn: whether they need a bag (large 5 mao, small 3 mao), today's deal (yoghurt, buy one get one free, 8 kuai for two), whether they have a membership card (free to join, and saves 5% today), the total, and how they'd like to pay (WeChat, Alipay, card or cash). Adds anything extra to the 68.5 kuai correctly. Hands over the receipt and says goodbye at the end.",
      story: [
        "44 years old, and lives round the corner.",
        "Has a son in his last year of school, who eats most of the yoghurt.",
        "Knows which day everything is discounted, and tells people because she hates to see them overpay.",
      ],
      voice: { gender: "f", name: "Laomedeia", style: "brisk, friendly supermarket cashier" },
    },
    goals: [
      { en: "Say whether you need a bag", zh: "说要不要袋子", match: "袋|大的|小的|自己带" },
      { en: "Answer her offer", zh: "回应优惠", match: "酸奶|两盒|不用了|买一送一|划算" },
      { en: "Say how you'll pay", zh: "说怎么付", match: "微信|支付宝|现金|刷卡" },
    ],
    words: [
      { zh: "袋子", en: "bag" },
      { zh: "买一送一", en: "buy one, get one free" },
      { zh: "会员卡", en: "membership card" },
      { zh: "小票", en: "receipt" },
    ],
    beats: [
      {
        zh: "您好！需要袋子吗？大的五毛，小的三毛。",
        en: "Hello! Do you need a bag? Large ones are five mao, small ones three.",
        accept: "要|不|袋|大|小|带",
        replies: [
          { zh: "要一个大的，谢谢。", en: "A large one, thanks." },
          { zh: "不需要，我自己带了。", en: "No need, I brought my own." },
        ],
      },
      {
        zh: "好的。今天酸奶买一送一，两盒八块，要吗？",
        en: "OK. Yoghurt is buy one get one free today, eight kuai for two. Would you like some?",
        accept: "要|好|不|行|酸奶|拿",
        replies: [
          { zh: "好，我要两盒。", en: "Yes, I'll take two." },
          { zh: "不用了，谢谢。", en: "No, thank you." },
        ],
      },
      {
        zh: "没问题。您有会员卡吗？",
        en: "No problem. Do you have a membership card?",
        accept: "有|没|会员|卡|办",
        replies: [
          { zh: "没有，办卡要钱吗？", en: "No. Does it cost anything to get one?" },
          { zh: "有，这是我的会员卡。", en: "Yes, here's my membership card." },
        ],
      },
      {
        zh: "好的，都扫完了。您怎么付？",
        en: "All right, that's everything scanned. How would you like to pay?",
        accept: "微信|支付宝|现金|卡|付",
        replies: [
          { zh: "我用支付宝付。", en: "I'll pay with Alipay." },
          { zh: "可以刷卡吗？", en: "Can I pay by card?" },
        ],
      },
      { zh: "可以，付好了！这是您的小票，慢走！", en: "Sure, that's gone through! Here's your receipt. Take care!", accept: "", replies: [] },
    ],
  },
];

export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id);
