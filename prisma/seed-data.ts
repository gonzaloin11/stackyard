// Sample data for `npx prisma db seed`. See context/features/seed-spec.md.

export type SeedTypeName = "snippet" | "prompt" | "command" | "note" | "link" | "file" | "image";

export interface SeedItem {
  title: string;
  description: string;
  type: SeedTypeName;
  content?: string;
  url?: string;
  language?: string;
  // Sample usage so the dashboard's Pinned, Recently used and stats show data
  tags?: string[];
  isPinned?: boolean;
  isFavorite?: boolean;
  lastUsedHoursAgo?: number;
}

export interface SeedCollection {
  name: string;
  description: string;
  items: SeedItem[];
}

// Development only: the demo password is public.
export const DEMO_USER = {
  email: "demo@devstash.io",
  name: "Demo User",
  password: "12345678",
  // Pro, so the demo shows the whole product under gating (it holds more than 3 collections)
  isPro: true,
} as const;

export const BCRYPT_ROUNDS = 12;

const reactPatterns: SeedCollection = {
  name: "React Patterns",
  description: "Reusable React patterns and hooks",
  items: [
    {
      title: "useDebounce and useLocalStorage hooks",
      description: "Debounce a fast-changing value and persist state to localStorage.",
      type: "snippet",
      tags: ["react", "hooks"], isPinned: true, isFavorite: true, lastUsedHoursAgo: 2,
      language: "typescript",
      content: `import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key);
      return stored === null ? initialValue : (JSON.parse(stored) as T);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked: keep the in-memory value.
    }
  }, [key, value]);

  return [value, setValue] as const;
}`,
    },
    {
      title: "Context provider and compound components",
      description: "A typed context with a guard hook, used to build a compound Tabs component.",
      type: "snippet",
      tags: ["react", "patterns"], lastUsedHoursAgo: 30,
      language: "typescript",
      content: `import { createContext, useContext, useState, type ReactNode } from "react";

interface TabsContextValue {
  active: string;
  setActive: (id: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs() {
  const context = useContext(TabsContext);
  if (!context) throw new Error("Tabs.* must be used inside <Tabs>");
  return context;
}

export function Tabs({ defaultTab, children }: { defaultTab: string; children: ReactNode }) {
  const [active, setActive] = useState(defaultTab);
  return <TabsContext.Provider value={{ active, setActive }}>{children}</TabsContext.Provider>;
}

Tabs.Trigger = function TabsTrigger({ id, children }: { id: string; children: ReactNode }) {
  const { active, setActive } = useTabs();
  return (
    <button aria-selected={active === id} onClick={() => setActive(id)}>
      {children}
    </button>
  );
};

Tabs.Panel = function TabsPanel({ id, children }: { id: string; children: ReactNode }) {
  const { active } = useTabs();
  return active === id ? <div role="tabpanel">{children}</div> : null;
};`,
    },
    {
      title: "Utility functions: cn, sleep, groupBy",
      description: "Small helpers that show up in most React projects.",
      type: "snippet",
      language: "typescript",
      content: `import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function groupBy<T, K extends PropertyKey>(items: T[], getKey: (item: T) => K) {
  return items.reduce(
    (groups, item) => {
      const key = getKey(item);
      return { ...groups, [key]: [...(groups[key] ?? []), item] };
    },
    {} as Record<K, T[]>,
  );
}`,
    },
  ],
};

const aiWorkflows: SeedCollection = {
  name: "AI Workflows",
  description: "AI prompts and workflow automations",
  items: [
    {
      title: "Code review prompt",
      description: "Ask for a focused review that ranks findings by severity.",
      type: "prompt",
      tags: ["ai", "review"], isPinned: true, isFavorite: true, lastUsedHoursAgo: 5,
      content: `You are a senior engineer reviewing a pull request.

Review the diff below for:
1. Bugs and logic errors, including edge cases
2. Security issues (input validation, auth checks, secrets)
3. Performance problems (N+1 queries, unnecessary re-renders)
4. Readability and naming

For each finding, give the file and line, the severity (critical, high, medium, low), the problem, and a concrete fix. List the most severe findings first. If the diff looks good, say so in one line.

Diff:
{{diff}}`,
    },
    {
      title: "Documentation generator",
      description: "Turn a module into a README section with usage examples.",
      type: "prompt",
      tags: ["ai", "docs"], lastUsedHoursAgo: 72,
      content: `Write documentation for the code below, for developers who will use it but have not read it.

Include:
- A one-paragraph summary of what it does and when to use it
- Each exported function or component: its purpose, parameters, return value and errors it can throw
- Two short usage examples, one basic and one advanced
- Known limitations

Use Markdown. Keep examples runnable and match the code's language.

Code:
{{code}}`,
    },
    {
      title: "Refactoring assistant",
      description: "Refactor for clarity in small steps without changing behavior.",
      type: "prompt",
      tags: ["ai"], isFavorite: true,
      content: `Refactor the code below to make it easier to read and maintain. Keep its behavior exactly the same.

Work in small steps. For each step:
1. Name the change (extract function, rename, remove duplication, simplify condition, ...)
2. Explain in one sentence why it helps
3. Show the updated code

Finish with the complete refactored code and a list of anything you noticed but left alone because it would change behavior.

Code:
{{code}}`,
    },
  ],
};

const devOps: SeedCollection = {
  name: "DevOps",
  description: "Infrastructure and deployment resources",
  items: [
    {
      title: "Next.js multi-stage Dockerfile",
      description: "Small production image using Next.js standalone output.",
      type: "snippet",
      tags: ["docker", "nextjs"], lastUsedHoursAgo: 48,
      language: "dockerfile",
      content: `FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]`,
    },
    {
      title: "Deploy with migrations",
      description: "Apply pending Prisma migrations, then deploy to Vercel production.",
      type: "command",
      tags: ["ci", "prisma"], lastUsedHoursAgo: 120,
      language: "bash",
      content: "npx prisma migrate deploy && npx vercel deploy --prod",
    },
    {
      title: "Docker documentation",
      description: "Official Docker docs: Dockerfile reference, Compose and build guides.",
      type: "link",
      url: "https://docs.docker.com/",
    },
    {
      title: "GitHub Actions documentation",
      description: "Workflow syntax, runners and deployment guides for CI/CD.",
      type: "link",
      url: "https://docs.github.com/en/actions",
    },
  ],
};

const terminalCommands: SeedCollection = {
  name: "Terminal Commands",
  description: "Useful shell commands for everyday development",
  items: [
    {
      title: "Undo last commit, keep changes",
      description: "Move HEAD back one commit and leave the changes staged.",
      type: "command",
      tags: ["git"], isPinned: true, lastUsedHoursAgo: 1,
      language: "bash",
      content: "git reset --soft HEAD~1",
    },
    {
      title: "Remove stopped containers and unused images",
      description: "Free disk space taken by Docker.",
      type: "command",
      language: "bash",
      content: "docker system prune -a",
    },
    {
      title: "Find and kill the process on a port",
      description: "Free port 3000 when a dev server did not shut down.",
      type: "command",
      tags: ["shell"], isFavorite: true, lastUsedHoursAgo: 26,
      language: "bash",
      content: "lsof -ti :3000 | xargs kill -9",
    },
    {
      title: "List outdated npm packages",
      description: "Show current, wanted and latest versions for each dependency.",
      type: "command",
      language: "bash",
      content: "npm outdated",
    },
  ],
};

const designResources: SeedCollection = {
  name: "Design Resources",
  description: "UI/UX resources and references",
  items: [
    {
      title: "Tailwind CSS documentation",
      description: "Utility classes, theme variables and v4 configuration.",
      type: "link",
      tags: ["css", "docs"], lastUsedHoursAgo: 96,
      url: "https://tailwindcss.com/docs",
    },
    {
      title: "shadcn/ui",
      description: "Accessible components you copy into your project.",
      type: "link",
      url: "https://ui.shadcn.com/",
    },
    {
      title: "Material Design 3",
      description: "Google's design system: foundations, styles and components.",
      type: "link",
      url: "https://m3.material.io/",
    },
    {
      title: "Lucide icons",
      description: "Open-source icon library used by shadcn/ui.",
      type: "link",
      url: "https://lucide.dev/icons/",
    },
  ],
};

export const COLLECTIONS: SeedCollection[] = [
  reactPatterns,
  aiWorkflows,
  devOps,
  terminalCommands,
  designResources,
];
