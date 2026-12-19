import type { Item } from "./api";

// Editorial captions for the sample inventory in the showcase.
const notes: Record<string, string> = {
  cassette: "B 面留给你录",
  keyboard: "敲完毕设，退役啦",
  radio: "周五晚七点是我的节目",
  racket: "第一场双打，输了两分",
  clock: "比室友早醒了四年",
  mug: "抽奖那天手气真好",
  console: "还差最后一关",
  cap: "看球那天，风很大",
  notebook: "第一页，等你的字",
  speaker: "晚饭总配一集播客",
  skate: "板尾那道疤是第一次转弯",
  mouse: "陪我改到第七版",
  instant: "最后一张拍了全班",
  tote: "装得下整期校刊",
  pencils: "画到春天，只剩六支",
  binoculars: "看见过一只戴胜",
  film: "留给下一个晴天",
  lens: "手动对焦，慢慢来",
  cup: "抽到的，等第一杯茶",
  vinyl: "最喜欢第二首的前奏",
  ball: "最后一球，压哨进了",
  lamp: "照着我写完了论文",
  books: "第一个接口终于跑通了",
  bag: "背去上课，也背去远行",
  camera: "第一卷拍的是迎新",
  phones: "靠它熬过了四个期末",
};
export const filmNote = (item: Item) => notes[item.image] ?? item.name;
