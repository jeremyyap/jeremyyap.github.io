import type { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import type { FeedbackStore } from "./feedback.mjs";

export function createFeedbackStore(
  db: DynamoDBClient,
  tableName: string,
): FeedbackStore;
