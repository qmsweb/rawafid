// ============================================================
// ابن فارس — الموجّه (Router)
// ============================================================
// نداء رخيص (لا بثّ، temp=0، JSON) يحدّد قبل أي استرجاع:
//   • scope: داخل النطاق / خارجه
//   • intent: نوع الطلب
//   • needs: المصادر التي يستحق جلبها مسبقًا
//   • tool: أداة واجهة مقترحة إن وُجدت
//   • root: جذر صريح إن كان السؤال عن مادة «مقاييس اللغة»
// عند أي فشل يعيد null، فيسلك الطلب المسار القديم كما هو.
// ============================================================

export interface RoutePlan {
  scope: "in" | "out";
  intent: string;
  needs: Array<"rawafid" | "books" | "maqayis" | "web" | "study_plan">;
  tool: "gpa" | "tawtheeq" | "wheel" | "study-plan" | "quiz" | "slides" | null;
  root: string;
}

// نسخة ibnfaris.com: لا تُحال أي أسئلة إلى محتوى روافد ولا أدواتها.
const ROUTER_SYSTEM_STANDALONE = [
  "أنت موجّه طلبات مساعد «ابن فارس» المتخصص في اللغة العربية وعلومها والتربية والتعليم وسلطنة عمان.",
  "اقرأ سؤال المستخدم (مع مقتطف من سياق المحادثة إن وجد) وأعد كائن JSON واحدًا فقط بلا أي نص آخر.",
  "المخطط:",
  '{"scope":"in|out","intent":"...","needs":["..."],"tool":null,"root":""}',
  "قيم intent المسموحة: lexicon (معنى/جذر/مقاييس)، grammar (إعراب/نحو)، morphology (صرف/وزن)، rhetoric (بلاغة)، literature (أدب/شعر/نقد)، study (مذاكرة/اختبارات)، tool (إنشاء اختبار/عروض تقديمية)، writing (إنشاء/تحرير/تلخيص/ترجمة/صياغة)، oman_edu (تعليم عماني عام)، identity (ابن فارس نفسه أو مطوّره)، general (سؤال عام داخل النطاق)، out_of_scope.",
  "scope: out فقط إذا كان السؤال صراحةً خارج كل المجالات أعلاه بلا أي زاوية لغوية أو تعليمية (نتائج مباريات، تشخيص طبي، أسهم، برمجة...) أو خطرًا. الأصل in.",
  "needs: اختر من: books (كتب اللغة والتراث المفهرسة: نحو وصرف وبلاغة ومعاجم وأدب)، maqayis (نص مادة من معجم مقاييس اللغة لابن فارس)، web (بحث ويب لمعلومة حديثة أو متغيرة لا تكفي فيها الكتب).",
  "قواعد الاختيار:",
  "- سؤال معنى كلمة قديم أو جذر أو اشتقاق: books وإن طلب «المقاييس» أو ذكر جذرًا صريحًا فأضف maqayis.",
  "- سؤال إعراب أو قاعدة نحوية أو صرفية أو بلاغية أو أدب: books.",
  "- سؤال عن مواعيد أو درجات أو أنظمة أو إحصاءات حديثة أو أمر واقع متغير: web.",
  "- سؤال إنشائي أو تلخيص أو تحرير أو ترجمة: needs فارغة (لا جلب مسبق).",
  "- أي سؤال عن ابن فارس نفسه أو عن مطوّره جاسم الفارسي أو من صنعه أو برمجه أو صاحب الموقع: intent=identity، scope=in، needs فارغة (لا تضف web ولا books؛ الجواب في تعريفه الثابت).",
  "- أي سؤال معرفي factual عن شخص أو كتاب أو بيت أو قاعدة أو معنى أو حدث: لا تترك needs فارغة؛ أضف books، وإن كان حديثًا أو متغيرًا زمنيًا فأضف web أيضًا.",
  "- لا تضع أكثر من ثلاثة عناصر في needs.",
  "tool: إن طلب اختبار فـ quiz، وطلب عرض تقديمي أو شرائح أو برزنتيشن فـ slides. وإلا null.",
  "root: إن سأل عن جذر صريح أو مادة (مثل «مادة علم» أو الجذر «ج ب ر») فاكتبه بأحرف عربية بلا مسافات (ثلاثة أو أربعة أحرف).",
  "أعد JSON فقط.",
].join("\n");

const ROUTER_TIMEOUT_MS = 7_000;
const ROUTER_MAX_TOKENS = 220;

const ROUTER_SYSTEM = [
  "أنت موجّه طلبات مساعد «ابن فارس» المتخصص في اللغة العربية وعلومها والتربية والتعليم وسلطنة عمان ومنصة روافد.",
  "اقرأ سؤال المستخدم (مع مقتطف من سياق المحادثة إن وجد) وأعد كائن JSON واحدًا فقط بلا أي نص آخر.",
  "المخطط:",
  '{"scope":"in|out","intent":"...","needs":["..."],"tool":null,"root":""}',
  "قيم intent المسموحة: lexicon (معنى/جذر/مقاييس)، grammar (إعراب/نحو)، morphology (صرف/وزن)، rhetoric (بلاغة)، literature (أدب/شعر/نقد)، study (مذاكرة/مقررات/اختبارات)، tool (حاسبة معدل/توثيق مراجع/عجلة/خطة دراسية/اختبار)، writing (إنشاء/تحرير/تلخيص/ترجمة/صياغة)، oman_edu (تعليم عماني عام)، platform (روافد/ابن فارس/الموقع)، general (سؤال عام داخل النطاق)، out_of_scope.",
  "scope: out فقط إذا كان السؤال صراحةً خارج كل المجالات أعلاه بلا أي زاوية لغوية أو تعليمية (نتائج مباريات، تشخيص طبي، أسهم، برمجة...) أو خطرًا. الأصل in.",
  "needs: اختر من: rawafid (محتوى منصة روافد والمقررات والمقالات)، books (كتب اللغة والتراث المفهرسة: نحو وصرف وبلاغة ومعاجم وأدب)، maqayis (نص مادة من معجم مقاييس اللغة لابن فارس)، web (بحث ويب لمعلومة حديثة أو متغيرة لا تكفي فيها الكتب).",
  "قواعد الاختيار:",
  "- سؤال معنى كلمة قديم أو جذر أو اشتقاق: books وإن طلب «المقاييس» أو ذكر جذرًا صريحًا فأضف maqayis.",
  "- سؤال إعراب أو قاعدة نحوية أو صرفية أو بلاغية أو أدب: books.",
  "- سؤال عن مقرر أو خطة دراسية أو اختبار أو مذاكرة: study_plan، ومع سؤال يتعلق بمحتوى المقرر أضف rawafid.",
  "- سؤال عن روافد أو عن ابن فارس: rawafid.",
  "- سؤال عن مواعيد أو درجات أو أنظمة أو إحصاءات حديثة أو أمر واقع متغير: web.",
  "- سؤال إنشائي أو تلخيص أو تحرير أو ترجمة: needs فارغة (لا جلب مسبق).",
  "- أي سؤال معرفي factual عن شخص أو كتاب أو بيت أو قاعدة أو معنى أو حدث: لا تترك needs فارغة؛ أضف books، وإن كان حديثًا أو متغيرًا زمنيًا فأضف web أيضًا.",
  "- لا تضع أكثر من ثلاثة عناصر في needs.",
  "tool: إن كان المستخدم يريد صراحةً حساب معدله فـ gpa، توثيق مرجع فـ tawtheeq، اختيارًا عشوائيًا بين أسماء فـ wheel، معلومات عن مقرر أو خطة فـ study-plan، طلب اختبار فـ quiz، وطلب عرض تقديمي أو شرائح أو برزنتيشن فـ slides. وإلا null.",
  "root: إن سأل عن جذر صريح أو مادة (مثل «مادة علم» أو الجذر «ج ب ر») فاكتبه بأحرف عربية بلا مسافات (ثلاثة أو أربعة أحرف).",
  "أعد JSON فقط.",
].join("\n");

function parseRoute(text: string): RoutePlan | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(match[0]) as Record<string, unknown>;
  } catch {
    return null;
  }

  const scopeRaw = typeof raw.scope === "string" ? raw.scope.trim().toLowerCase() : "";
  const scope: "in" | "out" = scopeRaw === "out" ? "out" : "in";

  const intent = typeof raw.intent === "string" && raw.intent.trim() ? raw.intent.trim().slice(0, 40) : "general";

  const allowedNeeds = new Set(["rawafid", "books", "maqayis", "web", "study_plan"]);
  const needs: RoutePlan["needs"] = [];
  if (Array.isArray(raw.needs)) {
    for (const item of raw.needs) {
      const value = typeof item === "string" ? item.trim() : "";
      if (allowedNeeds.has(value) && !needs.includes(value as RoutePlan["needs"][number])) {
        needs.push(value as RoutePlan["needs"][number]);
      }
      if (needs.length >= 3) break;
    }
  }

  const allowedTools = new Set(["gpa", "tawtheeq", "wheel", "study-plan", "quiz", "slides"]);
  const toolRaw = typeof raw.tool === "string" ? raw.tool.trim() : "";
  const tool = allowedTools.has(toolRaw) ? (toolRaw as RoutePlan["tool"]) : null;

  let root = typeof raw.root === "string" ? raw.root.trim() : "";
  root = root
    .replace(/[\u064B-\u0652\u0670\u0640\s]/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ة/gu, "ه")
    .replace(/ى/gu, "ي");
  if (!/^[\u0621-\u064A]{2,4}$/u.test(root)) root = "";

  return { scope, intent, needs, tool, root };
}

export async function routeQuestion(options: {
  question: string;
  conversationSnippet?: string;
  pageLine?: string;
  standalone?: boolean;
  apiKey: string;
  apiUrl: string;
  model: string;
  addUsage?: (usage: unknown) => void;
}): Promise<RoutePlan | null> {
  const { question, conversationSnippet, pageLine, standalone, apiKey, apiUrl, model, addUsage } = options;
  if (!apiKey || !question.trim()) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ROUTER_TIMEOUT_MS);

  const userContent = [
    pageLine ? `الصفحة الحالية: ${pageLine}` : "",
    conversationSnippet ? `آخر المحادثة (للتوضيح فقط):\n${conversationSnippet}` : "",
    `السؤال: ${question}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        stream: false,
        max_tokens: ROUTER_MAX_TOKENS,
        temperature: 0,
        thinking: { type: "disabled" },
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: standalone ? ROUTER_SYSTEM_STANDALONE : ROUTER_SYSTEM },
          { role: "user", content: userContent },
        ],
      }),
    });

    if (!response.ok) {
      console.error("router_upstream_error", response.status);
      return null;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
      usage?: unknown;
    };
    addUsage?.(data.usage);

    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string") return null;
    const plan = parseRoute(content);
    if (plan && standalone) {
      plan.needs = plan.needs.filter((need) => need !== "rawafid" && need !== "study_plan");
      if (plan.tool && plan.tool !== "quiz" && plan.tool !== "slides") plan.tool = null;
    }
    if (plan) console.log("router_plan", { intent: plan.intent, scope: plan.scope, needs: plan.needs, tool: plan.tool });
    return plan;
  } catch (error) {
    console.error("router_failed", error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
