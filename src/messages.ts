import { MAX_ITEM_NAME_LENGTH, MAX_ITEMS_PER_MESSAGE } from "./constants";

export const MESSAGES = Object.freeze({
  health: "準備完了",
  internalError: "処理に失敗したニャ",
  emptyItems: "😿 リストは空だニャ",
  emptyItemPage:
    "😿 このページに品目はないニャ。「リスト」で一覧を更新してニャ",
  emptyReminderPage:
    "😿 このページに予定はないニャ。「リマインド」で一覧を更新してニャ",
  emptyReminders: "😿 未送信のリマインダーはないニャ",
  limitError: `🙀 1メッセージは${MAX_ITEMS_PER_MESSAGE}品目まで、品目名は${MAX_ITEM_NAME_LENGTH}文字までだニャ`,
  help: "🐱 使い方を案内するニャ\n+テスト品目: 追加\n-テスト品目: 削除\nリスト / りすと: 買い物一覧（削除ボタン付き）\n/テスト 明日15時: 単発リマインダー登録\nリマインド: 未送信一覧（取消は一覧のボタンから）\nヘルプ: 使い方",
  usage: Object.freeze({
    add: "🐱 こんなふうに送ってニャ: +テスト品目",
    remove: "🐱 こんなふうに送ってニャ: -テスト品目",
    reminder: "🐱 こんなふうに送ってニャ: /テスト 明日15時",
  }),
  reminderErrors: Object.freeze({
    PAST: "😿 過去の日時は登録できないニャ",
    UNPARSEABLE:
      "🙀 日時がわからなかったニャ。こんなふうに送ってニャ: /テスト 明日15時",
    NO_CONTENT: "🐱 何をリマインドするか教えてニャ",
    NO_DATETIME:
      "🐱 いつリマインドするか教えてニャ。こんなふうに送ってニャ: /テスト 明日15時",
    MULTIPLE: "🐱 日時は1つだけ教えてニャ",
    TOO_FAR: "😿 日時は今から1年以内でお願いニャ",
  }),
});

export const REPLY_TEXT = Object.freeze({
  pushPrefix: "⏰ リマインド: ",
  added: (names: readonly string[]) => `😽 追加したニャ: ${names.join("、")}`,
  registered: (names: readonly string[]) =>
    `😹 もう登録済みだニャ: ${names.join("、")}`,
  removed: (names: readonly string[]) => `😽 削除したニャ: ${names.join("、")}`,
  missingItems: (names: readonly string[]) =>
    `😿 見つからないニャ: ${names.join("、")}`,
  reserved: (words: readonly string[]) =>
    `🙀 その名前は使えないニャ: ${words.join("、")}`,
  registrationPrefix: "😽 登録したニャ: ",
  registrationSuffix: (time: string) =>
    ` → ${time}\n取消は「リマインド」の一覧からできるニャ`,
  reminderTimeSuffix: (time: string) => ` → ${time}`,
  cancelButton: "取消",
  removeButton: "削除",
  itemListTitle: "🐱 買い物リスト",
  alreadyRemoved: (name: string) => `😹 もう削除済みだニャ: ${name}`,
  missingItem: "😿 その品目は見つからないニャ",
  reminderListTitle: "🐱 未送信リマインダー一覧",
  listOverflow:
    "🙀 LINEの返信上限に達したので、残りは「次のページ」で表示するニャ",
  nextPage: "次のページ",
  alreadyCanceled: "😹 もう取消済みだニャ: ",
  alreadySent: "😹 もう送信済みだニャ: ",
  canceled: "😽 取り消したニャ: ",
  missingReminder: "😿 そのリマインダーは見つからないニャ",
  truncated: "…",
});
