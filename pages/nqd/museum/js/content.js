/* ============================================================
   تحميل المحتوى النصي وأدوات مساعدة
   المصدر الوحيد: ./data/content.json (يُجلب وقت التشغيل)
   ============================================================ */

const CONTENT_URL = "./data/content.json";

export async function loadContent(url = CONTENT_URL) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`تعذّر تحميل محتوى المعرض (${response.status})`);
  }
  const data = await response.json();
  return data;
}

export function stationById(content, id) {
  return (content?.stations || []).find((station) => station.id === id) || null;
}

export function stationHead(content, id) {
  return stationById(content, id)?.head || null;
}

/* يحوّل تفاصيل محطة إلى فقرات نصية بسيطة (للّوحة الجانبية) */
export function paragraphTexts(content, id) {
  const station = stationById(content, id);
  if (!station) return [];
  const out = [];
  for (const item of station.details || []) {
    if (item.type === "p" || item.type === "h3" || item.type === "h4") {
      if (item.text) out.push(item.text);
    } else if (item.type === "quote") {
      if (item.text) out.push(item.text);
    } else if (item.type === "article") {
      if (item.paragraphs?.length) out.push(...item.paragraphs);
    }
  }
  return out;
}

/* معرّف القاعة من معرّف المحطة (متطابقان في M1) */
export function hallIdForStation(stationId) {
  return stationId;
}
