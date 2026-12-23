import { searchInput, searchX } from "../lib/x-search.js"

export async function socialSearch(options: {
	query: string
	since?: string
	cursor?: string
	limit?: string
}): Promise<void> {
	try {
		const token = process.env.X_BEARER_TOKEN?.trim()
		if (!token) {
			throw new Error(
				"Set X_BEARER_TOKEN to an app-only bearer token with X Recent Search access."
			)
		}
		const limit =
			options.limit === undefined ? undefined : Number(options.limit)
		if (
			limit !== undefined &&
			(!Number.isInteger(limit) || limit < 10 || limit > 100)
		) {
			throw new Error("--limit must be an integer from 10 to 100")
		}
		const input = searchInput.safeParse({
			query: options.query,
			sinceId: options.since,
			cursor: options.cursor,
			limit
		})
		if (input.success === false) {
			throw new Error(
				input.error.issues
					.map(
						({ path, message }) =>
							`${path[0] === "sinceId" ? "--since" : String(path[0])}: ${message}`
					)
					.join("; ")
			)
		}
		const data = await searchX(token, input.data)
		console.log(JSON.stringify({ data, source: "live" }, null, 2))
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error))
		process.exitCode = 1
	}
}
