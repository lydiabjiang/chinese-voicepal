/** Menus the learner can read and order from. Prices are typical ones in yuan. Real ones vary by city and change often. */
export type Dish = {
  zh: string;
  en: string;
  price: number;
  /** Price with fries and a drink. */
  set?: number;
  /** 1 to 3 chillies. */
  spicy?: number;
  about?: string;
  /** How to ask for one. Starts with a number and a measure word. */
  order: string;
};
export type Menu = { zh: string; en: string; note: string; sections: { zh: string; en: string; dishes: Dish[] }[] };

type Extra = Partial<Pick<Dish, "set" | "spicy" | "about">>;
/** `unit` is the measure word: 份 for a portion, 碗 for a bowl and so on. */
const d = (zh: string, en: string, price: number, unit: string, extra: Extra = {}): Dish => ({ zh, en, price, order: `一${unit}${zh}`, ...extra });

export const SICHUAN: Menu = {
  zh: "菜单",
  en: "Home-style Sichuan",
  note: "Dishes are shared, so two people usually order two or three and a bowl of rice each.",
  sections: [
    { zh: "凉菜", en: "Cold dishes", dishes: [
      d("拍黄瓜", "Smashed cucumber with garlic", 16, "份"),
      d("凉拌木耳", "Wood ear mushrooms in vinegar", 18, "份"),
      d("口水鸡", "Poached chicken in chilli oil", 32, "份", { spicy: 2 }),
      d("夫妻肺片", "Sliced beef and offal in chilli oil", 36, "份", { spicy: 2 }),
    ] },
    { zh: "热菜", en: "Hot dishes", dishes: [
      d("宫保鸡丁", "Kung pao chicken with peanuts", 38, "份", { spicy: 1 }),
      d("鱼香肉丝", "Shredded pork in garlic sauce", 36, "份", { spicy: 1, about: "“Fish-fragrant”, but there's no fish in it" }),
      d("回锅肉", "Twice-cooked pork belly", 42, "份", { spicy: 1 }),
      d("水煮牛肉", "Beef in fiery chilli broth", 68, "份", { spicy: 3 }),
      d("糖醋里脊", "Sweet and sour pork", 46, "份"),
      d("清蒸鲈鱼", "Steamed sea bass with ginger", 78, "条"),
    ] },
    { zh: "素菜", en: "Vegetables, eggs and tofu", dishes: [
      d("麻婆豆腐", "Mapo tofu", 26, "份", { spicy: 2, about: "Usually made with a little minced meat" }),
      d("干煸四季豆", "Dry-fried green beans", 28, "份", { spicy: 1 }),
      d("番茄炒蛋", "Scrambled eggs with tomato", 24, "份"),
      d("蒜蓉西兰花", "Broccoli with garlic", 26, "份"),
      d("酸辣土豆丝", "Hot and sour shredded potato", 18, "份", { spicy: 1 }),
    ] },
    { zh: "汤和主食", en: "Soups and staples", dishes: [
      d("酸辣汤", "Hot and sour soup", 22, "份", { spicy: 1 }),
      d("番茄蛋花汤", "Tomato and egg drop soup", 20, "份"),
      d("米饭", "Steamed rice", 3, "碗"),
      d("蛋炒饭", "Egg fried rice", 18, "份"),
      d("担担面", "Dandan noodles", 14, "碗", { spicy: 2 }),
      d("红糖糍粑", "Sticky rice cakes with brown sugar", 22, "份"),
    ] },
    { zh: "酒水", en: "Drinks", dishes: [
      d("茉莉花茶", "Jasmine tea, by the pot", 28, "壶"),
      d("酸梅汤", "Sour plum juice", 12, "杯"),
      d("豆奶", "Soy milk, good after chilli", 8, "瓶"),
      d("青岛啤酒", "Tsingtao beer", 10, "瓶"),
    ] },
  ],
};

export const MCDONALDS: Menu = {
  zh: "麦当劳菜单",
  en: "McDonald's in China",
  note: "The set price adds medium fries and a cola. Prices are approximate and differ from city to city.",
  sections: [
    { zh: "汉堡", en: "Burgers", dishes: [
      d("巨无霸", "Big Mac", 26, "个", { set: 39 }),
      d("麦辣鸡腿堡", "Spicy crispy chicken thigh burger", 23.5, "个", { set: 37, spicy: 1, about: "The favourite in China" }),
      d("板烧鸡腿堡", "Grilled chicken thigh burger", 24.5, "个", { set: 38 }),
      d("双层吉士汉堡", "Double cheeseburger", 22, "个", { set: 35 }),
      d("麦香鱼", "Filet-O-Fish", 17, "个", { set: 31 }),
      { zh: "随心配", en: "“1+1” deal", price: 13.9, about: "One item from each of two short lists, such as a small burger and a cola", order: "一份随心配" },
    ] },
    { zh: "小食", en: "Snacks and sides", dishes: [
      { zh: "麦乐鸡", en: "Chicken McNuggets", price: 14, about: "Five pieces", order: "一份五块的麦乐鸡" },
      { zh: "麦辣鸡翅", en: "Spicy chicken wings", price: 13.5, spicy: 1, about: "Two pieces", order: "一份麦辣鸡翅" },
      { zh: "薯条", en: "Fries", price: 14, about: "Medium", order: "一份中薯条" },
      d("玉米杯", "Cup of sweetcorn", 10.5, "份"),
    ] },
    { zh: "甜品", en: "Desserts", dishes: [
      d("香芋派", "Taro pie", 9, "个"),
      d("麦旋风", "Oreo McFlurry", 15, "杯"),
      d("圆筒冰淇淋", "Soft-serve cone", 5, "个"),
    ] },
    { zh: "饮料", en: "Drinks", dishes: [
      d("可乐", "Cola", 10.5, "杯", { about: "Medium" }),
      d("雪碧", "Sprite", 10.5, "杯", { about: "Medium" }),
      d("热红茶", "Hot black tea", 9.5, "杯"),
      d("咖啡", "Freshly brewed coffee", 12, "杯"),
    ] },
  ],
};
