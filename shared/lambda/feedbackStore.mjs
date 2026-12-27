// Feedback in a DynamoDB table with the string keys "date" and "id", and
// "expires" as its time to live. Each network's daily count sits beside the
// answers, under the date "limit#YYYY-MM-DD".

import {
  DeleteItemCommand,
  PutItemCommand,
  QueryCommand,
  UpdateItemCommand,
} from "@aws-sdk/client-dynamodb";
import { readDifficulty } from "../web/feedback.mjs";

const toItem = (date, id, answer) => {
  const item = {
    date: { S: date },
    id: { S: id },
    updatedAt: { S: answer.updatedAt },
  };
  const { difficulty, liked, comment, hints, seconds } = answer;
  if (difficulty !== null) item.difficulty = { N: String(difficulty) };
  if (liked !== null) item.liked = { BOOL: liked };
  if (comment !== "") item.comment = { S: comment };
  if (typeof hints === "boolean") item.hints = { BOOL: hints };
  if (typeof hints === "number") item.hints = { N: String(hints) };
  if (seconds !== null) item.seconds = { N: String(seconds) };
  return item;
};

const numberOrNull = (value) => (value?.N === undefined ? null : +value.N);

const fromItem = (item) => ({
  id: item.id.S,
  difficulty: readDifficulty(
    item.difficulty?.S ?? numberOrNull(item.difficulty),
  ),
  liked: item.liked?.BOOL ?? null,
  comment: item.comment?.S ?? "",
  hints: item.hints?.BOOL ?? numberOrNull(item.hints),
  seconds: numberOrNull(item.seconds),
  updatedAt: item.updatedAt.S,
});

// Whether the command's condition held.
async function sendIf(db, command) {
  try {
    await db.send(command);
    return true;
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") return false;
    throw err;
  }
}

/** @returns {import("./feedback.d.mts").FeedbackStore} */
export const createFeedbackStore = (db, TableName) => ({
  replace: (date, id, answer) =>
    sendIf(
      db,
      new PutItemCommand({
        TableName,
        Item: toItem(date, id, answer),
        ConditionExpression: "attribute_exists(id)",
      }),
    ),
  async create(date, id, answer) {
    await db.send(
      new PutItemCommand({ TableName, Item: toItem(date, id, answer) }),
    );
  },
  countNew: (day, network, max, expiresMs) =>
    sendIf(
      db,
      new UpdateItemCommand({
        TableName,
        Key: { date: { S: `limit#${day}` }, id: { S: network } },
        UpdateExpression: "SET #expires = :expires ADD #count :one",
        ConditionExpression: "attribute_not_exists(#count) OR #count < :max",
        ExpressionAttributeNames: { "#count": "count", "#expires": "expires" },
        ExpressionAttributeValues: {
          ":one": { N: "1" },
          ":max": { N: String(max) },
          ":expires": { N: String(Math.ceil(expiresMs / 1000)) },
        },
      }),
    ),
  async list(date) {
    const answers = [];
    let ExclusiveStartKey;
    do {
      const page = await db.send(
        new QueryCommand({
          TableName,
          KeyConditionExpression: "#date = :date",
          ExpressionAttributeNames: { "#date": "date" },
          ExpressionAttributeValues: { ":date": { S: date } },
          ExclusiveStartKey,
        }),
      );
      answers.push(...(page.Items ?? []).map(fromItem));
      ExclusiveStartKey = page.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    return answers;
  },
  async remove(date, id) {
    await db.send(
      new DeleteItemCommand({
        TableName,
        Key: { date: { S: date }, id: { S: id } },
      }),
    );
  },
});
