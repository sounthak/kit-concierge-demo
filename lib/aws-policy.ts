import { faqs, policies } from "../app/data/policies";

const policyAliases: Record<string, string[]> = {
  returns: ["return", "returns"],
  delivery: ["delivery", "shipping", "postage"],
  warranty: ["warranty", "guarantee"],
  refunds: ["refund", "refunds", "money back"],
};

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export async function lookupPolicy({ topic }: { topic: string }) {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const normalizedTopic = normalize(topic);
  const exactFaq = faqs.find((faq) => normalize(faq.question) === normalizedTopic);

  if (exactFaq) {
    return { found: true, title: exactFaq.question, text: exactFaq.answer };
  }

  const matchedPolicy = policies.find((policy) => {
    const title = normalize(policy.title);
    const aliases = policyAliases[title] ?? [title];
    return aliases.some((alias) => normalizedTopic.includes(alias));
  });

  if (matchedPolicy) {
    return { found: true, title: matchedPolicy.title, text: matchedPolicy.content };
  }

  const matchedFaq = faqs.find((faq) => {
    const question = normalize(faq.question);
    return question.includes(normalizedTopic) || normalizedTopic.includes(question);
  });

  if (matchedFaq) {
    return { found: true, title: matchedFaq.question, text: matchedFaq.answer };
  }

  return { found: false, topic, text: null };
}