import { products } from "../app/data/products";

export async function searchCatalogue(query: string, apiKey?: string) {
	if (apiKey !== process.env.CATALOGUE_API_KEY) {
		throw new Error("unauthorised");
	}

	const items = products.map(({ id, name, category, price, note }) => ({
		id,
		name,
		category,
		price,
		note,
		stock: (name.length * 7) % 15,
	}));
	const normalizedQuery = query.trim().toLowerCase();
	const matches = normalizedQuery
		? items.filter((item) =>
				`${item.name} ${item.category} ${item.note}`.toLowerCase().includes(normalizedQuery),
			)
		: items;

	await new Promise((resolve) => setTimeout(resolve, 300));

	return { items: matches.length > 0 ? matches : items };
}
