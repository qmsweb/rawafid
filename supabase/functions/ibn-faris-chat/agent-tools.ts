// ============================================================
// ابن فارس — مخططات الأدوات الأصلية (Function Calling)
// ============================================================
// أدوات الخادم التي يستطيع النموذج استدعاءها أثناء توليد الإجابة،
// بدل الاعتماد على الاسترجاع المسبق وحده. تنفيذها في index.ts لأنها
// تحتاج دوال الاسترجاع الحالية، وهنا المخططات فقط.
// ============================================================

export type AgentToolName =
  | "search_maqayis"
  | "search_books"
  | "search_rawafid"
  | "web_search";

export interface AgentToolCall {
  id: string;
  name: string;
  argumentsJson: string;
}

export const AGENT_TOOLS = [
  {
    type: "function",
    function: {
      name: "search_maqayis",
      description:
        "يعيد نص مادة الجذر من معجم «مقاييس اللغة» لابن فارس. استخدمه عند السؤال عن معنى كلمة أو جذر أو اشتقاق أو أصل لغوي.",
      parameters: {
        type: "object",
        properties: {
          root: {
            type: "string",
            description: "جذر الكلمة بأحرف عربية دون مسافات، مثل: علم",
          },
        },
        required: ["root"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_books",
      description:
        "يبحث في كتب اللغة والتراث المفهرسة (نحو، صرف، بلاغة، معاجم، أدب) ويعيد أقرب المقاطع مع أسماء الكتب. استخدمه للقواعد والشواهد والأحكام النحوية والصرفية.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "عبارة بحث عربية موجزة (مصطلح أو قاعدة أو شاهد)",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_rawafid",
      description:
        "يبحث في محتوى منصة روافد التعليمية (المقررات والمقالات والعناصر) ويعيد المقاطع المطابقة. استخدمه لأسئلة المقررات والمنهج.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "عبارة بحث عربية موجزة" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "web_search",
      description:
        "بحث في الويب عن معلومات حديثة أو متغيرة لا تكفي فيها الكتب (مواعيد، أنظمة، درجات، إحصاءات، أخبار تعليمية).",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "عبارة بحث" },
        },
        required: ["query"],
      },
    },
  },
] as const;

export function parseToolArguments(json: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(json || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function cleanArg(value: unknown, max = 200): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
