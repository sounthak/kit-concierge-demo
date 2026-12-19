import { searchCatalogue } from "../../../../lib/aws-catalogue";

/* GET handler standing in for the retailer's catalogue API in AWS. */
export async function GET(request: Request) {
	const query = new URL(request.url).searchParams.get("q") ?? "";

	try {
		const result = await searchCatalogue(query, request.headers.get("x-api-key") ?? "");
		return Response.json(result);
	} catch (error) {
		if (error instanceof Error && error.message === "unauthorised") {
			return Response.json({ error: "Unauthorized" }, { status: 401 });
		}
		throw error;
	}
}