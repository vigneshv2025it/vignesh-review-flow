import type {
  AnalysisQuestionItem,
  ChecklistItem,
  CustomerReview,
  LabStep,
  WorkflowConfig,
  WorkflowNodeId,
} from '../types/workflow';

export const DEFAULT_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    customerName: 'Rahul',
    product: 'Wireless Mouse',
    rating: 5,
    review: 'Smooth tracking, comfortable grip, and the battery has lasted weeks without a single glitch.',
  },
  {
    id: 'rev-2',
    customerName: 'Ananya',
    product: 'USB-C Mechanical Keyboard',
    rating: 2,
    review: 'Two keys started sticking on day three and the backlight flickers when plugged into my laptop.',
  },
  {
    id: 'rev-3',
    customerName: 'Karthik',
    product: 'Noise-Canceling Headphones',
    rating: 5,
    review: 'Crystal clear sound for calls and travel. Easily the best headphones I have bought at this price.',
  },
  {
    id: 'rev-4',
    customerName: 'Meera',
    product: 'Portable SSD 1TB',
    rating: 1,
    review: 'Transfer speeds drop to almost zero and the drive disconnects randomly. Need a replacement urgently.',
  },
  {
    id: 'rev-5',
    customerName: 'Siddharth',
    product: 'Laptop Stand',
    rating: 4,
    review: 'Sturdy aluminum frame and clean height angle. Shipping took one extra day, otherwise very happy.',
  },
  {
    id: 'rev-6',
    customerName: 'Priya',
    product: 'Smart Desk Lamp',
    rating: 3,
    review: 'Brightness is good for reading, but the touch dimmer feels unresponsive sometimes.',
  },
];

export const DEFAULT_SYSTEM_PROMPT = `You are a professional e-commerce customer support AI Agent.
For each customer review:
1. Classify sentiment as exactly "Positive", "Negative", or "Neutral".
2. Assign support priority:
   - "High" for defective items, refunds, or 1-2 star urgent complaints.
   - "Medium" for 3-star mixed reviews or minor product issues.
   - "Low" for satisfied 4-5 star reviews.
3. Write a concise, polite, personalized reply addressing the customer by name and referencing their product. Keep each reply to 1-2 sentences.
4. Provide a brief 1-sentence reasoning explaining the classification.`;

export const DEFAULT_USER_PROMPT_TEMPLATE = `Analyze this customer review and return JSON:

Customer Name: {{ $json.customerName }}
Product: {{ $json.product }}
Rating: {{ $json.rating }} / 5
Review: {{ $json.review }}`;

export const DEFAULT_CONFIG: WorkflowConfig = {
  reviews: DEFAULT_REVIEWS,
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  userPromptTemplate: DEFAULT_USER_PROMPT_TEMPLATE,
  thinkingLevel: 'low',
  ifRule: 'sentiment_positive',
  positiveRouteLabel: 'Thank You & Loyalty',
  positiveFollowUp: 'Send thank-you reply and invite to review gallery',
  positiveSlaHours: 24,
  negativeRouteLabel: 'Support Escalation',
  negativeFollowUp: 'Escalate ticket to support queue for resolution',
  negativeSlaHours: 4,
  mergeMode: 'append',
};

export const INITIAL_NODE_STATES: Record<WorkflowNodeId, 'idle'> = {
  trigger: 'idle',
  code_generate: 'idle',
  groq_model: 'idle',
  ai_agent: 'idle',
  if_node: 'idle',
  edit_positive: 'idle',
  edit_negative: 'idle',
  merge: 'idle',
  final_code: 'idle',
};

export const LAB_STEPS: LabStep[] = [
  {
    number: 1,
    title: 'Add Manual Trigger',
    nodeId: 'trigger',
    summary: 'Starts the workflow on demand while building and testing.',
    details:
      'In n8n, add the Manual Trigger node ("When clicking \'Execute workflow\'"). This lets you run the pipeline repeatedly without waiting for a live webhook or schedule.',
  },
  {
    number: 2,
    title: 'Generate Dummy Reviews (Code Node)',
    nodeId: 'code_generate',
    summary: 'Returns an array of structured customer review items as JSON.',
    details:
      'Add a JavaScript Code node after the trigger. Each object wrapped in `{ json: { ... } }` becomes one item passed down the workflow—just like real reviews arriving from Shopify, Amazon, or a form.',
    codeSnippet: `return [
  { json: { customerName: "Rahul", product: "Wireless Mouse", rating: 5, review: "Smooth tracking and long battery life." } },
  { json: { customerName: "Ananya", product: "Mechanical Keyboard", rating: 2, review: "Two keys started sticking on day three." } }
];`,
  },
  {
    number: 3,
    title: 'Configure the Groq Chat Model',
    nodeId: 'groq_model',
    summary: 'Provides fast LLM inference attached as a sub-node.',
    details:
      'Add the Groq Chat Model sub-node in n8n and choose your chat model (for example Llama 3.3 70B Versatile). In your local n8n instance you attach credentials in the Credentials Manager. Inside this interactive lab, live analysis runs automatically via the built-in server-side AI endpoint.',
  },
  {
    number: 4,
    title: 'Connect Model to AI Agent',
    nodeId: 'ai_agent',
    summary: 'Binds the language model port to the AI Agent node.',
    details:
      'Drop an AI Agent node onto the canvas, connect the Code node output to its main input, and connect the Chat Model node to the AI Agent\'s "Chat Model" port at the bottom.',
  },
  {
    number: 5,
    title: 'Write the System Prompt',
    nodeId: 'ai_agent',
    summary: 'Instructs the AI to return sentiment, priority, and a reply.',
    details:
      'Set clear rules in the System Message so every review outputs consistent categories (`Positive`, `Negative`, `Neutral`), urgency levels (`Low`, `Medium`, `High`), and a concise customer-facing response.',
  },
  {
    number: 6,
    title: 'Map Prompt Variables',
    nodeId: 'ai_agent',
    summary: 'Injects each incoming review dynamically with n8n expressions.',
    details:
      'Use double curly braces inside the User Prompt so the Agent processes every item individually:',
    codeSnippet: `Customer Name: {{ $json.customerName }}
Product: {{ $json.product }}
Rating: {{ $json.rating }}
Review: {{ $json.review }}`,
  },
  {
    number: 7,
    title: 'Add an IF Node to Route Sentiment',
    nodeId: 'if_node',
    summary: 'Splits items into Positive (True) and Negative/Other (False) branches.',
    details:
      'Configure the condition `{{ $json.sentiment }}` Equals `"Positive"` (or compare `{{ $json.rating }} >= 4`). Satisfied customers travel down the top branch while issues needing attention travel down the bottom branch.',
  },
  {
    number: 8,
    title: 'Add Edit Fields Nodes on Both Branches',
    nodeId: 'edit_positive',
    summary: 'Enriches each item with routing tags, actions, and SLA targets.',
    details:
      'On the True branch, add an Edit Fields (Set) node with `route: "Thank You & Loyalty"`, `tag: "Promoter"`, and `slaHours: 24`. On the False branch, add another Edit Fields node with `route: "Support Escalation"`, `tag: "Urgent Follow-Up"`, and `slaHours: 4`.',
  },
  {
    number: 9,
    title: 'Merge Both Branches (Append Mode)',
    nodeId: 'merge',
    summary: 'Recombines Positive and Negative streams into one unified list.',
    details:
      'Connect both Edit Fields outputs to Input 1 and Input 2 of a Merge node set to Append mode. Append preserves every processed item from both branches in a single array.',
  },
  {
    number: 10,
    title: 'Add Final Code Output Node',
    nodeId: 'final_code',
    summary: 'Passes through the unified final dataset for inspection or export.',
    details:
      'Finish with a JavaScript Code node that collects and returns all merged items so you can inspect the complete table or connect Google Sheets, Slack, or Gmail next.',
    codeSnippet: `return $input.all();`,
  },
];

export const ANALYSIS_QUESTIONS: AnalysisQuestionItem[] = [
  {
    number: 1,
    question: 'What is the purpose of the Manual Trigger node?',
    sampleAnswer:
      'It starts workflow execution on demand with one click so builders can test, debug, and verify each node before activating a schedule or live webhook trigger.',
  },
  {
    number: 2,
    question: 'Why is a Code node used to generate dummy reviews?',
    sampleAnswer:
      'It creates realistic, structured JSON items (`customerName`, `product`, `rating`, `review`) without needing a live database or store connection during development and testing.',
  },
  {
    number: 3,
    question: 'What does the AI Agent do?',
    sampleAnswer:
      'It receives each review item, applies the system instructions and mapped prompt variables, calls the connected chat model, and outputs structured sentiment, priority, and a personalized reply.',
  },
  {
    number: 4,
    question: 'What is Prompt Engineering?',
    sampleAnswer:
      'The practice of designing clear instructions, role framing, constraints, examples, and output formats so an AI model produces accurate, consistent, and actionable responses.',
  },
  {
    number: 5,
    question: 'Why is a Chat Model required?',
    sampleAnswer:
      'The AI Agent node orchestrates prompts and inputs, but it has no built-in language reasoning engine—the attached Chat Model performs the actual text comprehension and generation.',
  },
  {
    number: 6,
    question: 'How does the IF node work?',
    sampleAnswer:
      'It evaluates a logical condition on each incoming JSON item (such as `sentiment === "Positive"`) and routes matching items to the True output and non-matching items to the False output.',
  },
  {
    number: 7,
    question: 'What is the role of the Merge node?',
    sampleAnswer:
      'It rejoins multiple parallel branches back into a single data stream. In Append mode, all items from both the Positive and Negative branches are concatenated into one unified list.',
  },
  {
    number: 8,
    question: 'How can Google Sheets be integrated?',
    sampleAnswer:
      'Connect a Google Sheets node (Append Row action) after the Merge node, authenticate with Google OAuth, select the spreadsheet/tab, and map `customerName`, `product`, `rating`, `sentiment`, `priority`, and `reply` to columns.',
  },
  {
    number: 9,
    question: 'How can email automation be added?',
    sampleAnswer:
      'Attach a Gmail or SMTP Send Email node after the Edit Fields or Merge node to send the AI-generated reply to the customer—or send urgent Slack/email alerts to the support team for High-priority negative reviews.',
  },
  {
    number: 10,
    question: 'Mention three real-world applications.',
    sampleAnswer:
      '1) E-commerce post-purchase review triage and auto-replies. 2) SaaS app store / G2 feedback monitoring with escalation to product teams. 3) Hospitality and food delivery review management across locations.',
  },
];

export const SUBMISSION_CHECKLIST: ChecklistItem[] = [
  { id: 'chk-1', label: 'Manual Trigger created', note: 'Starts the workflow on demand.' },
  { id: 'chk-2', label: 'Dummy reviews generated', note: 'At least 4–6 reviews in the Code node.' },
  { id: 'chk-3', label: 'Groq Chat Model connected', note: 'Attached to the AI Agent Chat Model port.' },
  { id: 'chk-4', label: 'AI Agent configured', note: 'System prompt requests sentiment, priority, and reply.' },
  { id: 'chk-5', label: 'Prompt variables used', note: 'Uses {{ $json.customerName }}, product, rating, and review.' },
  { id: 'chk-6', label: 'IF node configured', note: 'Splits Positive from Negative / Neutral items.' },
  { id: 'chk-7', label: 'Positive and Negative branches created', note: 'Both branches have Edit Fields nodes.' },
  { id: 'chk-8', label: 'Merge node configured', note: 'Set to Append mode with both branches connected.' },
  { id: 'chk-9', label: 'Final Code node added', note: 'Contains return $input.all();' },
  { id: 'chk-10', label: 'Workflow executed successfully', note: 'All nodes complete without errors.' },
  { id: 'chk-11', label: 'Output verified', note: 'Table includes name, product, rating, sentiment, priority, and reply.' },
  { id: 'chk-12', label: 'Screenshots attached', note: 'Capture canvas and final output table for submission.' },
];

export function interpolatePromptPreview(template: string, review: CustomerReview): string {
  return template
    .replace(/\{\{\s*\$json\.customerName\s*\}\}/g, review.customerName)
    .replace(/\{\{\s*\$json\.product\s*\}\}/g, review.product)
    .replace(/\{\{\s*\$json\.rating\s*\}\}/g, String(review.rating))
    .replace(/\{\{\s*\$json\.review\s*\}\}/g, review.review);
}

export function generateDummyReviewsCode(reviews: CustomerReview[]): string {
  const formatted = reviews
    .map(
      (r) =>
        `  { json: { customerName: ${JSON.stringify(r.customerName)}, product: ${JSON.stringify(
          r.product
        )}, rating: ${r.rating}, review: ${JSON.stringify(r.review)} } }`
    )
    .join(',\n');
  return `// Generate dummy customer reviews for analysis\nreturn [\n${formatted}\n];`;
}
