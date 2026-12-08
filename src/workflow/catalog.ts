import type { NodeCategory } from "./types";

type Entry = { label: string; category: NodeCategory };

/** Known n8n node types, keyed by the part after the last dot. */
const KNOWN: Record<string, Entry> = {
  // Triggers
  manualTrigger: { label: "Manual start", category: "trigger" },
  scheduleTrigger: { label: "Schedule", category: "trigger" },
  cron: { label: "Schedule", category: "trigger" },
  interval: { label: "Interval", category: "trigger" },
  webhook: { label: "Webhook", category: "trigger" },
  formTrigger: { label: "Form", category: "trigger" },
  chatTrigger: { label: "Chat", category: "trigger" },
  executeWorkflowTrigger: { label: "Called by workflow", category: "trigger" },
  errorTrigger: { label: "Error trigger", category: "trigger" },
  // API
  httpRequest: { label: "HTTP Request", category: "api" },
  respondToWebhook: { label: "Respond to webhook", category: "api" },
  graphql: { label: "GraphQL", category: "api" },
  // Code
  code: { label: "Code", category: "code" },
  function: { label: "Function", category: "code" },
  functionItem: { label: "Function", category: "code" },
  executeCommand: { label: "Command", category: "code" },
  // Logic
  if: { label: "If", category: "logic" },
  switch: { label: "Switch", category: "logic" },
  filter: { label: "Filter", category: "logic" },
  merge: { label: "Merge", category: "logic" },
  splitInBatches: { label: "Loop", category: "logic" },
  executeWorkflow: { label: "Sub-workflow", category: "logic" },
  noOp: { label: "No-op", category: "logic" },
  stopAndError: { label: "Stop & error", category: "logic" },
  // Data
  set: { label: "Edit fields", category: "data" },
  splitOut: { label: "Split out", category: "data" },
  aggregate: { label: "Aggregate", category: "data" },
  itemLists: { label: "Item lists", category: "data" },
  sort: { label: "Sort", category: "data" },
  limit: { label: "Limit", category: "data" },
  removeDuplicates: { label: "Remove duplicates", category: "data" },
  dateTime: { label: "Date & time", category: "data" },
  html: { label: "HTML", category: "data" },
  xml: { label: "XML", category: "data" },
  markdown: { label: "Markdown", category: "data" },
  crypto: { label: "Crypto", category: "data" },
  extractFromFile: { label: "Extract from file", category: "data" },
  convertToFile: { label: "Convert to file", category: "data" },
  spreadsheetFile: { label: "Spreadsheet file", category: "data" },
  readPDF: { label: "Read PDF", category: "data" },
  // Wait
  wait: { label: "Wait", category: "wait" },
  // Messaging
  whatsApp: { label: "WhatsApp", category: "notify" },
  twilio: { label: "Twilio", category: "notify" },
  slack: { label: "Slack", category: "notify" },
  telegram: { label: "Telegram", category: "notify" },
  discord: { label: "Discord", category: "notify" },
  gmail: { label: "Gmail", category: "notify" },
  emailSend: { label: "Send email", category: "notify" },
  microsoftOutlook: { label: "Outlook", category: "notify" },
  microsoftTeams: { label: "Microsoft Teams", category: "notify" },
  // Apps
  zohoCrm: { label: "Zoho CRM", category: "app" },
  highLevel: { label: "HighLevel", category: "app" },
  hubspot: { label: "HubSpot", category: "app" },
  pipedrive: { label: "Pipedrive", category: "app" },
  salesforce: { label: "Salesforce", category: "app" },
  googleSheets: { label: "Google Sheets", category: "app" },
  googleDrive: { label: "Google Drive", category: "app" },
  googleDocs: { label: "Google Docs", category: "app" },
  googleCalendar: { label: "Google Calendar", category: "app" },
  microsoftExcel: { label: "Excel 365", category: "app" },
  airtable: { label: "Airtable", category: "app" },
  notion: { label: "Notion", category: "app" },
  supabase: { label: "Supabase", category: "app" },
  postgres: { label: "Postgres", category: "app" },
  mySql: { label: "MySQL", category: "app" },
  mongoDb: { label: "MongoDB", category: "app" },
  stripe: { label: "Stripe", category: "app" },
  shopify: { label: "Shopify", category: "app" },
  calendly: { label: "Calendly", category: "app" },
  typeform: { label: "Typeform", category: "app" },
  clickUp: { label: "ClickUp", category: "app" },
  trello: { label: "Trello", category: "app" },
  asana: { label: "Asana", category: "app" },
  github: { label: "GitHub", category: "app" },
  dropbox: { label: "Dropbox", category: "app" },
  awsS3: { label: "AWS S3", category: "app" },
  // AI (n8n LangChain nodes and the OpenAI node)
  agent: { label: "AI Agent", category: "ai" },
  chainLlm: { label: "LLM chain", category: "ai" },
  openAi: { label: "OpenAI", category: "ai" },
  lmChatOpenAi: { label: "OpenAI model", category: "ai" },
  lmChatAnthropic: { label: "Anthropic model", category: "ai" },
  lmChatGoogleGemini: { label: "Gemini model", category: "ai" },
  memoryBufferWindow: { label: "Memory", category: "ai" },
  outputParserStructured: { label: "Output parser", category: "ai" },
  textClassifier: { label: "Text classifier", category: "ai" },
  informationExtractor: { label: "Information extractor", category: "ai" },
  sentimentAnalysis: { label: "Sentiment analysis", category: "ai" },
};

export function deCamel(s: string) {
  const words = s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function shortType(type: string) {
  return type.slice(type.lastIndexOf(".") + 1);
}

export function describeType(type: string): Entry {
  const short = shortType(type);
  const known = KNOWN[short];
  if (known) return known;
  if (type.includes("langchain")) return { label: deCamel(short), category: "ai" };
  if (short.endsWith("Trigger")) {
    const app = KNOWN[short.slice(0, -"Trigger".length)];
    return { label: `${app?.label ?? deCamel(short.slice(0, -7))} trigger`, category: "trigger" };
  }
  if (short.endsWith("Tool")) {
    const app = KNOWN[short.slice(0, -"Tool".length)];
    return { label: `${app?.label ?? deCamel(short.slice(0, -4))} tool`, category: "ai" };
  }
  return { label: deCamel(short), category: "app" };
}

export const CATEGORY_LABEL: Record<NodeCategory, string> = {
  trigger: "Trigger",
  api: "API call",
  code: "Code",
  logic: "Logic",
  data: "Data",
  app: "App",
  notify: "Message",
  ai: "AI",
  wait: "Wait",
};
