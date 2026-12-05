import {
  LINE_MAX_BUBBLE_BYTES,
  LINE_MAX_CAROUSEL_BUBBLES,
  LINE_MAX_CAROUSEL_BYTES,
  LINE_MAX_REPLY_MESSAGES,
  LIST_ROWS_PER_BUBBLE,
  MAX_ITEM_NAME_LENGTH,
  REMINDER_CONTENT_MAX_LINES,
  REMINDER_PREVIEW_LENGTH,
} from "../constants";
import { itemActionData } from "../domain/item-action";
import { reminderActionData } from "../domain/reminder-action";
import type { ItemListReply, ReminderListReply, Reply } from "../domain/reply";
import { REPLY_TEXT } from "../messages";

type ListReply = Exclude<Reply, string>;
type ListRow = ReturnType<typeof reminderRows | typeof itemRows>[number];
type Bubble = ReturnType<typeof listBubble> & {
  footer?: ReturnType<typeof continuationFooter>;
};
type BubbleChunk = { bubble: Bubble; bytes: number; rowCount: number };
const encoder = new TextEncoder();

function postbackButton(label: string, data: string) {
  return {
    type: "button",
    height: "sm",
    action: { type: "postback", label, data },
  };
}

// 公式「ボックス」「ボタン」: 水平配置で左のテキストが伸び、右のボタン幅を確保する。
function actionRow(text: string, label: string, data: string) {
  return {
    type: "box",
    layout: "horizontal",
    alignItems: "center",
    spacing: "sm",
    contents: [
      { type: "text", text, wrap: true, flex: 1 },
      { ...postbackButton(label, data), flex: 0 },
    ],
  };
}

function validateList(reply: ListReply) {
  const rows = reply.type === "reminder_list" ? reply.reminders : reply.items;
  if (
    !rows.length ||
    rows.some((row) => !Number.isSafeInteger(row.id) || row.id <= 0) ||
    !Number.isSafeInteger(reply.offset) ||
    reply.offset < 0 ||
    !Number.isSafeInteger(reply.offset + rows.length)
  )
    throw new Error("LINE_REPLY_INVALID");
}

function reminderRows(reply: ReminderListReply) {
  return reply.reminders.map((row) => {
    if (
      !row.content ||
      row.content.length > REMINDER_PREVIEW_LENGTH ||
      !row.time ||
      row.time.length > REMINDER_PREVIEW_LENGTH
    )
      throw new Error("LINE_REPLY_INVALID");
    return {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: [
        {
          type: "text",
          text: row.content,
          wrap: true,
          maxLines: REMINDER_CONTENT_MAX_LINES,
        },
        actionRow(
          row.time,
          REPLY_TEXT.cancelButton,
          reminderActionData({ type: "cancel", id: row.id }),
        ),
      ],
    };
  });
}

function itemRows(reply: ItemListReply) {
  return reply.items.map((row) => {
    if (!row.name || [...row.name].length > MAX_ITEM_NAME_LENGTH)
      throw new Error("LINE_REPLY_INVALID");
    return actionRow(
      row.name,
      REPLY_TEXT.removeButton,
      itemActionData({ type: "remove_item", id: row.id }),
    );
  });
}

function listBubble(rows: ListRow[], title?: string) {
  return {
    type: "bubble",
    ...(title && {
      header: {
        type: "box",
        layout: "vertical",
        contents: [{ type: "text", text: title }],
      },
    }),
    body: {
      type: "box",
      layout: "vertical",
      spacing: "md",
      contents: rows,
    },
  };
}

function continuationFooter(reply: ListReply, offset: number) {
  const data =
    reply.type === "reminder_list"
      ? reminderActionData({ type: "page", offset })
      : itemActionData({ type: "item_page", offset });
  return {
    type: "box",
    layout: "vertical",
    contents: [
      { type: "text", text: REPLY_TEXT.listOverflow, wrap: true },
      postbackButton(REPLY_TEXT.nextPage, data),
    ],
  };
}

function carousel(contents: Bubble[]) {
  return { type: "carousel", contents };
}

function jsonBytes(value: unknown) {
  return encoder.encode(JSON.stringify(value)).byteLength;
}

const emptyCarouselBytes = jsonBytes(carousel([]));

// 公式「バブル」「カルーセル」: JSONのUTF-8実バイト数で詰める。
function renderBubbles(rows: ListRow[], title: string): BubbleChunk[] {
  const chunks: BubbleChunk[] = [];
  for (let start = 0; start < rows.length; start += LIST_ROWS_PER_BUBBLE) {
    const chunk = rows.slice(start, start + LIST_ROWS_PER_BUBBLE);
    const bubble = listBubble(chunk, start === 0 ? title : undefined);
    const bytes = jsonBytes(bubble);
    if (bytes > LINE_MAX_BUBBLE_BYTES) throw new Error("LINE_REPLY_INVALID");
    chunks.push({ bubble, bytes, rowCount: chunk.length });
  }
  return chunks;
}

function takeCarousel(chunks: BubbleChunk[], start: number, reserve = 0) {
  const bubbles: Bubble[] = [];
  let bytes = emptyCarouselBytes + reserve;
  let rowCount = 0;
  for (const chunk of chunks.slice(start, start + LINE_MAX_CAROUSEL_BUBBLES)) {
    const size = chunk.bytes + (bubbles.length ? 1 : 0);
    if (bytes + size > LINE_MAX_CAROUSEL_BYTES) break;
    bubbles.push(chunk.bubble);
    bytes += size;
    rowCount += chunk.rowCount;
  }
  return { bubbles, rowCount };
}

function takeWithContinuation(
  reply: ListReply,
  chunks: BubbleChunk[],
  start: number,
  offset: number,
) {
  // 最大のoffsetで、最後のバブルに続きの案内を付ける余地を確保する。
  const footer = continuationFooter(reply, Number.MAX_SAFE_INTEGER);
  const group = takeCarousel(chunks, start, jsonBytes({ footer }) - 1);
  const lastBubble = group.bubbles.at(-1);
  if (!lastBubble) throw new Error("LINE_REPLY_INVALID");
  lastBubble.footer = continuationFooter(reply, offset + group.rowCount);
  if (jsonBytes(lastBubble) > LINE_MAX_BUBBLE_BYTES)
    throw new Error("LINE_REPLY_INVALID");
  return group;
}

function packBubbles(reply: ListReply, chunks: BubbleChunk[]) {
  const groups: Bubble[][] = [];
  let start = 0;
  let offset = reply.offset;
  while (start < chunks.length) {
    const group = takeCarousel(chunks, start);
    if (
      groups.length === LINE_MAX_REPLY_MESSAGES - 1 &&
      start + group.bubbles.length < chunks.length
    ) {
      groups.push(takeWithContinuation(reply, chunks, start, offset).bubbles);
      break;
    }
    groups.push(group.bubbles);
    start += group.bubbles.length;
    offset += group.rowCount;
  }
  return groups;
}

// 公式「Flex Message」「テキスト（wrap/maxLines）」「ポストバックアクション」。
export function listMessages(reply: ListReply) {
  validateList(reply);
  const [title, rows] =
    reply.type === "reminder_list"
      ? [REPLY_TEXT.reminderListTitle, reminderRows(reply)]
      : [REPLY_TEXT.itemListTitle, itemRows(reply)];
  return packBubbles(reply, renderBubbles(rows, title)).map((bubbles) => ({
    type: "flex",
    altText: title,
    contents: bubbles.length === 1 ? bubbles[0] : carousel(bubbles),
  }));
}
