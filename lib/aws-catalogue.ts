// Decision: Keep the AWS stand-in in-process instead of adding an HTTP self-call.
import { products } from "../app/data/products";

export async function searchCatalogue(query: string, apiKey?: string) {
	// Decision: Fail closed so missing or incorrect credentials cannot access the stub.
	if (!process.env.CATALOGUE_API_KEY || apiKey !== process.env.CATALOGUE_API_KEY) {
		throw new Error("unauthorised");
	}

	// Decision: Generate stock with the catalogue response so it remains service-owned.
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

	// Decision: Simulate the latency of a network hop to the AWS service.
	await new Promise((resolve) => setTimeout(resolve, 300));

	return { items: matches.length > 0 ? matches : items };
}
