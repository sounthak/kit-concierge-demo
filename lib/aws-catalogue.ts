// Decision: Keep the AWS stand-in in-process instead of adding an HTTP self-call.
import { products } from "../app/data/products";

const seasons = ["spring", "summer", "autumn", "winter"] as const;
const seasonMonths: Record<(typeof seasons)[number], string[]> = {
	spring: ["march", "mar", "april", "apr", "may"],
	summer: ["june", "jun", "july", "jul", "august", "aug"],
	autumn: ["september", "sep", "sept", "october", "oct", "november", "nov"],
	winter: ["december", "dec", "january", "jan", "february", "feb"],
};
const seasonAliases: Record<(typeof seasons)[number], string[]> = {
	spring: ["spring"],
	summer: ["summer"],
	autumn: ["autumn", "fall"],
	winter: ["winter"],
};

const activities = ["hiking", "camping"] as const;
const activityTerms: Record<(typeof activities)[number], string[]> = {
	hiking: ["hike", "hiking", "walk", "walking", "trek", "trekking"],
	camping: ["camp", "camping", "overnight", "wild camping"],
};

const ignoredQueryTerms = new Set([
	"and",
	"beginner",
	"budget",
	"for",
	"in",
	"kit",
	"lake",
	"my",
	"of",
	"the",
	"to",
	"with",
	// Filler from full questions. "you" matched the pack ("carrying what you need"),
	// so "do you sell kayaks?" returned a backpack.
	"any", "are", "buy", "can", "does", "from", "got", "have", "need", "our", "sell",
	"some", "stock", "that", "there", "want", "what", "you", "your",
]);

const synonyms: Record<string, string> = {
	coat: "jacket",
	rucksack: "backpack",
	headlamp: "headtorch",
	bottle: "flask",
};

function stemWord(word: string) {
	if (word.length <= 3) return word;
	if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
	if (["ses", "xes", "ches", "shes"].some((suffix) => word.endsWith(suffix))) {
		return word.slice(0, -2);
	}
	if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
	return word;
}

// Decision: Normalize query and product words identically so plurals and synonyms can recall the same items.
const normalize = (value: string) =>
	value.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim()
		.split(/\s+/)
		.filter(Boolean)
		.map((word) => {
			const stemmedWord = stemWord(word);
			return synonyms[stemmedWord] ?? stemmedWord;
		})
		.join(" ");

function includesPhrase(query: string, phrase: string) {
	return ` ${query} `.includes(` ${normalize(phrase)} `);
}

function getSeason(query: string): (typeof seasons)[number] | undefined {
	for (const season of seasons) {
		if (seasonAliases[season].some((alias) => includesPhrase(query, alias))) {
			return season;
		}
	}
	for (const season of seasons) {
		if (seasonMonths[season].some((month) => includesPhrase(query, month))) return season;
	}
	return undefined;
}

function getActivities(query: string): (typeof activities)[number][] {
	return activities.filter((activity) =>
		activityTerms[activity].some((term) => includesPhrase(query, term)),
	);
}

function getBudget(query: string) {
	const amount = String.raw`([\d,]+(?:\.\d{1,2})?)`;
	const contextualMatch = query.match(
		new RegExp(String.raw`(?:budget|spend|spending|up to|under|less than)[^\d£]{0,16}£?\s*${amount}`, "i"),
	);
	const currencyMatch = query.match(new RegExp(String.raw`£\s*${amount}`, "i"));
	const value = contextualMatch?.[1] ?? currencyMatch?.[1];
	return value === undefined ? undefined : Number(value.replace(/,/g, ""));
}

function priceInPounds(price: string) {
	return Number(price.replace(/[^\d.]/g, ""));
}

function catalogueItem(product: (typeof products)[number]) {
	return {
		id: product.id,
		name: product.name,
		category: product.category,
		price: product.price,
		note: product.note,
		description: product.description,
		stock: (product.name.length * 7) % 15,
	};
}

export type CatalogueItem = ReturnType<typeof catalogueItem>;

// Decision: choose the kit and add it up in code. The model used to do this in its
// second call, where most of a kit reply's time goes, and it could get it wrong.
// Greedy in rank order: cheap, predictable, and easy to explain. It is not an
// optimal knapsack.
export function buildKit(ranked: CatalogueItem[], budget: number) {
	const items: CatalogueItem[] = [];
	let total = 0;
	for (const item of ranked) {
		const price = priceInPounds(item.price);
		if (item.stock === 0 || total + price > budget) continue;
		items.push(item);
		total += price;
		if (items.length === 5) break;
	}
	return { itemIds: items.map(({ id }) => id), total: `£${total}`, remaining: `£${budget - total}` };
}

export async function searchCatalogue(query: string, apiKey?: string) {
	// Decision: Fail closed so missing or incorrect credentials cannot access the stub.
	if (!process.env.CATALOGUE_API_KEY || apiKey !== process.env.CATALOGUE_API_KEY) {
		throw new Error("unauthorised");
	}

	const normalizedQuery = normalize(query);
	const requestedActivities = getActivities(normalizedQuery);
	const requestedSeason = getSeason(normalizedQuery);
	const budget = getBudget(query);
	const queryWords = normalizedQuery
		.split(/\s+/)
		.filter((word) => word.length > 2 && !ignoredQueryTerms.has(word) && !/^\d+$/.test(word));

	const rankedCandidates = normalizedQuery
		? products.flatMap((product) => {
			const matchedActivities = requestedActivities.filter((activity) =>
				product.search.activities.some((productActivity) => productActivity === activity),
			);
			if (requestedActivities.length && !matchedActivities.length) return [];
			const availableYearRound = product.search.seasons.some((season) => season === "year-round");
			const availableThisSeason = product.search.seasons.some((season) => season === requestedSeason);
			if (requestedSeason && !availableYearRound && !availableThisSeason) {
				return [];
			}

			const searchableText = normalize([
				product.name,
				product.category,
				product.note,
				product.description,
				...product.search.terms,
			].join(" "));
			const matchedTerms = product.search.terms.filter((term) =>
				includesPhrase(normalizedQuery, term),
			).length;
			const matchedWords = queryWords.filter((word) =>
				` ${searchableText} `.includes(` ${word} `),
			).length;
			if (!requestedActivities.length && !matchedTerms && !matchedWords) return [];

			const price = priceInPounds(product.price);
			const seasonScore = requestedSeason && availableThisSeason ? 4 : 0;
			const budgetScore = budget ? Math.floor((price / budget) * 3) : 0;
			return [{
				product,
				score: matchedActivities.length * 6 + matchedTerms * 3 + matchedWords + seasonScore + budgetScore,
				price,
			}];
		})
			.sort((first, second) => second.score - first.score || first.price - second.price)
		: products.map((product) => ({
			product,
			score: 0,
			price: priceInPounds(product.price),
		}));
	const budgetLimited = budget !== undefined &&
		rankedCandidates.some((candidate) => candidate.price > budget);
	const budgetCandidates = budget === undefined
		? rankedCandidates
		: rankedCandidates.filter((candidate) => candidate.price <= budget);
	const candidates = budgetCandidates.map(({ product }) => catalogueItem(product));
	const suggestedKit = budget !== undefined && requestedActivities.length
		? buildKit(candidates, budget)
		: undefined;
	// Kit items go first so the eight-item cap can never cut one of them.
	const inKit = (item: CatalogueItem) => suggestedKit?.itemIds.includes(item.id) ?? false;
	const ordered = [...candidates.filter(inKit), ...candidates.filter((item) => !inKit(item))];
	const matches = normalizedQuery ? ordered.slice(0, 8) : ordered;

	// Decision: Simulate the latency of a network hop to the AWS service.
	await new Promise((resolve) => setTimeout(resolve, 300));

	return {
		items: matches,
		...(budget !== undefined ? { budget, budgetLimited } : {}),
		...(requestedSeason ? { season: requestedSeason } : {}),
		...(suggestedKit ? { suggestedKit } : {}),
	};
}
