// Mock data for the dashboard UI. Single source of truth until the database exists.
// Shapes mirror the Prisma models in context/project-overview.md, trimmed to what the UI shows.

export type ContentType = "TEXT" | "URL" | "FILE";

export interface MockUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isPro: boolean;
}

export interface MockItemType {
  id: string;
  name: string;
  icon: string;
  color: string;
  contentType: ContentType;
  isSystem: boolean;
}

export interface MockCollection {
  id: string;
  name: string;
  description: string;
  isFavorite: boolean;
  defaultTypeId: string | null;
  updatedAt: string;
}

export interface MockItem {
  id: string;
  title: string;
  description: string;
  content: string | null;
  url: string | null;
  fileName: string | null;
  language: string | null;
  itemTypeId: string;
  collectionIds: string[];
  tags: string[];
  isFavorite: boolean;
  isPinned: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const currentUser: MockUser = {
  id: "user_1",
  name: "John Smith",
  email: "demo@devstash.io",
  image: null,
  isPro: true,
};

export const itemTypes: MockItemType[] = [
  { id: "sys_snippet", name: "snippet", icon: "Code", color: "#3b82f6", contentType: "TEXT", isSystem: true },
  { id: "sys_prompt", name: "prompt", icon: "Sparkles", color: "#8b5cf6", contentType: "TEXT", isSystem: true },
  { id: "sys_command", name: "command", icon: "Terminal", color: "#f97316", contentType: "TEXT", isSystem: true },
  { id: "sys_note", name: "note", icon: "StickyNote", color: "#fde047", contentType: "TEXT", isSystem: true },
  { id: "sys_link", name: "link", icon: "Link", color: "#10b981", contentType: "URL", isSystem: true },
  { id: "sys_file", name: "file", icon: "File", color: "#6b7280", contentType: "FILE", isSystem: true },
  { id: "sys_image", name: "image", icon: "Image", color: "#ec4899", contentType: "FILE", isSystem: true },
];

export const collections: MockCollection[] = [
  {
    id: "col_react",
    name: "React patterns",
    description: "Hooks, components, and frontend building blocks.",
    isFavorite: true,
    defaultTypeId: "sys_snippet",
    updatedAt: "2026-11-23T10:00:00.000Z",
  },
  {
    id: "col_ai",
    name: "AI workflows",
    description: "Prompts and practical patterns for working with AI.",
    isFavorite: true,
    defaultTypeId: "sys_prompt",
    updatedAt: "2026-11-22T15:00:00.000Z",
  },
  {
    id: "col_cli",
    name: "CLI essentials",
    description: "Tiny commands that make the everyday a little faster.",
    isFavorite: false,
    defaultTypeId: "sys_command",
    updatedAt: "2026-11-20T09:00:00.000Z",
  },
  {
    id: "col_design",
    name: "Design system",
    description: "A shared source for tokens, links, and visual decisions.",
    isFavorite: false,
    defaultTypeId: null,
    updatedAt: "2026-11-16T12:00:00.000Z",
  },
];

export const items: MockItem[] = [
  {
    id: "item_use_auth",
    title: "Session-aware useAuth hook",
    description: "A lightweight auth hook that keeps loading and signed-in states close at hand.",
    content: `export function useAuth() {
  const { data: session, status } = useSession()

  return {
    user: session?.user ?? null,
    isLoading: status === "loading",
    isSignedIn: status === "authenticated",
  }
}`,
    url: null,
    fileName: null,
    language: "typescript",
    itemTypeId: "sys_snippet",
    collectionIds: ["col_react"],
    tags: ["react", "auth"],
    isFavorite: true,
    isPinned: true,
    lastUsedAt: "2026-11-23T11:48:00.000Z",
    createdAt: "2026-11-10T09:00:00.000Z",
    updatedAt: "2026-11-23T10:00:00.000Z",
  },
  {
    id: "item_code_review",
    title: "Thoughtful code review",
    description: "A focused review prompt that favors useful signal over nitpicks.",
    content:
      "Review this diff as a senior engineer. Flag bugs, security issues and missing tests first. Skip style nitpicks unless they hide a real problem.",
    url: null,
    fileName: null,
    language: null,
    itemTypeId: "sys_prompt",
    collectionIds: ["col_ai"],
    tags: ["engineering", "review"],
    isFavorite: true,
    isPinned: true,
    lastUsedAt: "2026-11-23T11:00:00.000Z",
    createdAt: "2026-11-12T14:00:00.000Z",
    updatedAt: "2026-11-22T15:00:00.000Z",
  },
  {
    id: "item_clean_branches",
    title: "Clean merged branches",
    description: "Prune remote refs and remove local branches already merged into main.",
    content: `git fetch --prune && git branch --merged main |
  grep -vE '^\\*|main$|master$' |
  xargs -r git branch -d`,
    url: null,
    fileName: null,
    language: "bash",
    itemTypeId: "sys_command",
    collectionIds: ["col_cli"],
    tags: ["git", "cleanup"],
    isFavorite: false,
    isPinned: true,
    lastUsedAt: "2026-11-23T09:00:00.000Z",
    createdAt: "2026-11-05T08:00:00.000Z",
    updatedAt: "2026-11-21T16:00:00.000Z",
  },
  {
    id: "item_debounce",
    title: "useDebounce hook",
    description: "Delay a fast-changing value, handy for search inputs.",
    content: `export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])

  return debounced
}`,
    url: null,
    fileName: null,
    language: "typescript",
    itemTypeId: "sys_snippet",
    collectionIds: ["col_react"],
    tags: ["react", "hooks"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: "2026-11-22T18:00:00.000Z",
    createdAt: "2026-11-18T10:00:00.000Z",
    updatedAt: "2026-11-18T10:00:00.000Z",
  },
  {
    id: "item_server_component_note",
    title: "When to reach for 'use client'",
    description: "Rules of thumb for the server/client component boundary.",
    content:
      "Default to server components. Add 'use client' only for state, effects, event handlers or browser APIs. Push the boundary as far down the tree as possible.",
    url: null,
    fileName: null,
    language: null,
    itemTypeId: "sys_note",
    collectionIds: ["col_react"],
    tags: ["nextjs", "react"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: null,
    createdAt: "2026-11-19T13:00:00.000Z",
    updatedAt: "2026-11-19T13:00:00.000Z",
  },
  {
    id: "item_explain_code",
    title: "Explain this code",
    description: "Turn an unfamiliar snippet into a short, plain-language walkthrough.",
    content:
      "Explain what this code does step by step, in plain language. Call out anything surprising, and end with one sentence on when you would use it.",
    url: null,
    fileName: null,
    language: null,
    itemTypeId: "sys_prompt",
    collectionIds: ["col_ai"],
    tags: ["learning"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: "2026-11-21T10:00:00.000Z",
    createdAt: "2026-11-21T09:00:00.000Z",
    updatedAt: "2026-11-21T09:00:00.000Z",
  },
  {
    id: "item_ai_context_note",
    title: "Project context checklist",
    description: "What to give an AI assistant before asking it to write code.",
    content:
      "- Stack and versions\n- Coding standards\n- The current feature spec\n- Files it should not touch",
    url: null,
    fileName: null,
    language: null,
    itemTypeId: "sys_note",
    collectionIds: ["col_ai"],
    tags: ["ai", "workflow"],
    isFavorite: true,
    isPinned: false,
    lastUsedAt: "2026-11-20T17:00:00.000Z",
    createdAt: "2026-11-20T16:00:00.000Z",
    updatedAt: "2026-11-20T16:00:00.000Z",
  },
  {
    id: "item_kill_port",
    title: "Kill process on port 3000",
    description: "Free a port held by a stuck dev server.",
    content: "npx kill-port 3000",
    url: null,
    fileName: null,
    language: "bash",
    itemTypeId: "sys_command",
    collectionIds: ["col_cli"],
    tags: ["node", "dev-server"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: "2026-11-22T08:00:00.000Z",
    createdAt: "2026-11-14T11:00:00.000Z",
    updatedAt: "2026-11-14T11:00:00.000Z",
  },
  {
    id: "item_disk_usage",
    title: "Find the biggest folders",
    description: "List the ten largest directories under the current path.",
    content: "du -sh * | sort -rh | head -10",
    url: null,
    fileName: null,
    language: "bash",
    itemTypeId: "sys_command",
    collectionIds: ["col_cli"],
    tags: ["shell"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: null,
    createdAt: "2026-11-08T15:00:00.000Z",
    updatedAt: "2026-11-08T15:00:00.000Z",
  },
  {
    id: "item_tailwind_theme",
    title: "Tailwind v4 theme variables",
    description: "Reference for @theme tokens and the utilities they generate.",
    content: null,
    url: "https://tailwindcss.com/docs/theme",
    fileName: null,
    language: null,
    itemTypeId: "sys_link",
    collectionIds: ["col_design"],
    tags: ["tailwind", "tokens"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: "2026-11-17T12:00:00.000Z",
    createdAt: "2026-11-16T12:00:00.000Z",
    updatedAt: "2026-11-16T12:00:00.000Z",
  },
  {
    id: "item_lucide",
    title: "Lucide icon search",
    description: "Find the icon name before wiring it into a component.",
    content: null,
    url: "https://lucide.dev/icons",
    fileName: null,
    language: null,
    itemTypeId: "sys_link",
    collectionIds: ["col_design", "col_react"],
    tags: ["icons"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: null,
    createdAt: "2026-11-15T09:00:00.000Z",
    updatedAt: "2026-11-15T09:00:00.000Z",
  },
  {
    id: "item_brand_guide",
    title: "Brand guidelines",
    description: "Logo usage, color palette and type scale in one PDF.",
    content: null,
    url: null,
    fileName: "brand-guidelines.pdf",
    language: null,
    itemTypeId: "sys_file",
    collectionIds: ["col_design"],
    tags: ["brand"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: null,
    createdAt: "2026-11-11T10:00:00.000Z",
    updatedAt: "2026-11-11T10:00:00.000Z",
  },
  {
    id: "item_dashboard_mock",
    title: "Dashboard mockup",
    description: "Reference screenshot for the dashboard layout.",
    content: null,
    url: null,
    fileName: "dashboard-ui-main.png",
    language: null,
    itemTypeId: "sys_image",
    collectionIds: ["col_design"],
    tags: ["ui", "reference"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: "2026-11-19T14:00:00.000Z",
    createdAt: "2026-11-09T14:00:00.000Z",
    updatedAt: "2026-11-09T14:00:00.000Z",
  },
];
