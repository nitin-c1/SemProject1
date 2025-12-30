export const areDescriptionsSimilar = (desc1 = "", desc2 = "") => {
  if (!desc1 || !desc2) return false;
  desc1 = desc1.toLowerCase().replace(/[^\w\s]/g, "");
  desc2 = desc2.toLowerCase().replace(/[^\w\s]/g, "");

  const a = desc1.split(/\s+/).filter(Boolean);
  const b = new Set(desc2.split(/\s+/).filter(Boolean));

  if (a.length === 0) return false;
  const common = a.filter(w => b.has(w));
  const score = common.length / a.length;
  return score >= 0.4; // 40% words common -> considered similar
};
