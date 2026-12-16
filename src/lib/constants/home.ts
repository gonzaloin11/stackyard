import { Code, File, Folder, Search, Sparkles, Terminal, type LucideIcon } from "lucide-react";
import { SYSTEM_TYPE_SLUGS, type SystemTypeSlug } from "@/lib/constants/item-types";

// Content of the marketing homepage (src/app/page.tsx). The components map over these lists.

// Which drawn mark a chaos tile shows (TOOL_MARKS in src/components/home/ToolMarks.tsx)
export type ChaosToolMark = "notion" | "github" | "slack" | "vscode" | "tabs" | "terminal" | "textFile" | "bookmarks";

export interface ChaosTool {
  label: string;
  mark: ChaosToolMark;
  // Where the tile starts, as literal Tailwind classes, so it is scattered before the animation runs
  positionClass: string;
}

export const CHAOS_TOOLS: readonly ChaosTool[] = [
  { label: "Notion", mark: "notion", positionClass: "left-[3%] top-[6%]" },
  { label: "GitHub Gists", mark: "github", positionClass: "left-[27%] top-[22%]" },
  { label: "Slack", mark: "slack", positionClass: "left-[51%] top-[4%]" },
  { label: "VS Code", mark: "vscode", positionClass: "left-[75%] top-[18%]" },
  { label: "47 tabs", mark: "tabs", positionClass: "left-[5%] top-[52%]" },
  { label: ".bash_history", mark: "terminal", positionClass: "left-[29%] top-[64%]" },
  { label: "notes_final2.txt", mark: "textFile", positionClass: "left-[53%] top-[50%]" },
  { label: "Bookmarks", mark: "bookmarks", positionClass: "left-[76%] top-[60%]" },
];

// Facts under the hero's calls to action. Only claims that are true today: no user counts, quotes or logos.
export const HERO_PROOF_POINTS = [
  "Free to start, no card needed",
  `${SYSTEM_TYPE_SLUGS.length} item types`,
  "Files & images on Pro",
  "Search with ⌘K",
] as const;

export interface PreviewCard {
  title: string;
  tag: string;
  type: SystemTypeSlug;
}

export const PREVIEW_CARDS: readonly PreviewCard[] = [
  { title: "useDebounce hook", tag: "typescript", type: "snippet" },
  { title: "Code review prompt", tag: "prompt", type: "prompt" },
  { title: "git reset --soft HEAD~1", tag: "bash", type: "command" },
  { title: "Postgres index notes", tag: "note", type: "note" },
  { title: "lucide.dev/icons", tag: "link", type: "link" },
  { title: "Auth flow diagram", tag: "image", type: "image" },
];

export interface Feature {
  title: string;
  description: string;
  icon: LucideIcon;
  // The item type whose color the card uses
  type: SystemTypeSlug;
}

export const FEATURES: readonly Feature[] = [
  {
    title: "Code Snippets",
    description: "Save the hook, the regex, the Dockerfile. Syntax highlighting for every language, copy in one click.",
    icon: Code,
    type: "snippet",
  },
  {
    title: "AI Prompts",
    description: "Keep the prompts that worked, with Markdown preview, instead of scrolling back through old chats.",
    icon: Sparkles,
    type: "prompt",
  },
  {
    title: "Instant Search",
    description: "Press ⌘K from any page. Titles, tags, types and content, best match first, typos forgiven.",
    icon: Search,
    type: "link",
  },
  {
    title: "Commands",
    description: "The flags you never remember. Pin the ones you run every week so they sit at the top.",
    icon: Terminal,
    type: "command",
  },
  {
    title: "Files & Docs",
    description: "Upload PDFs, configs, CSVs and screenshots. Preview them in place, download them under their own name.",
    icon: File,
    type: "image",
  },
  {
    title: "Collections",
    description: "Group anything by project or topic. One item can live in several collections at once.",
    icon: Folder,
    type: "note",
  },
];

export const AI_CAPABILITIES = [
  "Tag suggestions from the title and content",
  "One-line summaries for long notes and files",
  "Plain-English explanations of any snippet",
  "Prompt optimizer that shows what it changed",
] as const;

export const AI_DEMO_TAGS = ["react", "hooks", "debounce", "typescript", "performance"] as const;

// Free-tier limits. Move to src/lib/constants/limits.ts (FREE_LIMITS) when limits are enforced.
const FREE_ITEMS = 50;
const FREE_COLLECTIONS = 3;

const PRO_MONTHLY = 8;
const PRO_YEARLY = 72;
const PRO_YEARLY_SAVINGS = PRO_MONTHLY * 12 - PRO_YEARLY;

export type BillingPeriod = "monthly" | "yearly";

export interface PriceLabel {
  amount: string;
  per: string;
  note: string;
}

export const FREE_PRICE: PriceLabel = { amount: "$0", per: "forever", note: "For a personal stash of the essentials." };

export const PRO_PRICES: Record<BillingPeriod, PriceLabel> = {
  monthly: { amount: `$${PRO_MONTHLY}`, per: "/ month", note: "Billed monthly. Cancel anytime." },
  yearly: {
    amount: `$${PRO_YEARLY}`,
    per: "/ year",
    note: `$${PRO_YEARLY / 12} a month, billed yearly. You save $${PRO_YEARLY_SAVINGS}.`,
  },
};

export const YEARLY_DISCOUNT_PERCENT = Math.round((PRO_YEARLY_SAVINGS / (PRO_MONTHLY * 12)) * 100);

export const FREE_PLAN_FEATURES = [
  `${FREE_ITEMS} items`,
  `${FREE_COLLECTIONS} collections`,
  "Snippets, prompts, commands, notes and links",
  "Search with ⌘K",
  "JSON export",
] as const;

export const PRO_PLAN_FEATURES = [
  "Unlimited items and collections",
  "File and image uploads",
  "AI tags, summaries, code explanations and prompt optimizer",
  "ZIP export with your files",
  "Priority support",
] as const;

export const SIGN_IN_HREF = "/sign-in";
export const REGISTER_HREF = "/register";
export const DASHBOARD_HREF = "/dashboard";

export interface FooterLink {
  label: string;
  href: string;
}

export const FOOTER_COLUMNS: readonly { title: string; links: readonly FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Pricing", href: "#pricing" },
      { label: "Get started", href: REGISTER_HREF },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: SIGN_IN_HREF },
      { label: "Create account", href: REGISTER_HREF },
      { label: "Reset password", href: "/forgot-password" },
    ],
  },
];
