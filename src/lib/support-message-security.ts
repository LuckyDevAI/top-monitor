export interface SupportHistoryRow {
  role: string;
  content: string;
  server_generated: boolean;
}

export function buildSupportModelInput(rows: SupportHistoryRow[]) {
  return rows.map((row) => ({
    role: (row.role === "assistant" && row.server_generated ? "assistant" : "user") as
      | "user"
      | "assistant",
    content: row.content,
  }));
}
