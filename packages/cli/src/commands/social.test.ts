import { afterEach, expect, it, vi } from "vitest"
import { createProgram } from "../cli.js"

const exitCode = process.exitCode

afterEach(() => {
	process.exitCode = exitCode
	vi.unstubAllEnvs()
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
})

it("passes search flags through and prints the complete page as JSON", async () => {
	const page = {
		data: [
			{
				id: "1979000000000000201",
				text: "A truncated post",
				note_post: { text: "A full post" },
				author_id: "100",
				created_at: "2026-01-01T00:00:00.000Z"
			},
			{ id: "1979000000000000200", text: "Another post" }
		],
		includes: {
			users: [
				{
					id: "100",
					username: "author",
					public_metrics: { followers_count: 42 }
				}
			]
		},
		meta: { result_count: 2, next_token: "next" }
	}
	const fetchX = vi.fn<typeof fetch>().mockResolvedValue(Response.json(page))
	vi.stubGlobal("fetch", fetchX)
	vi.stubEnv("X_BEARER_TOKEN", "local-test-token")
	const output = vi.spyOn(console, "log").mockImplementation(() => {})

	await createProgram().parseAsync(
		[
			"social",
			"search",
			"workspaces",
			"--since",
			"199",
			"--cursor",
			"prior",
			"--limit",
			"10"
		],
		{ from: "user" }
	)

	expect(fetchX).toHaveBeenCalledTimes(1)
	const [request, options] = fetchX.mock.calls[0]
	const url = new URL(String(request))
	expect(url.origin + url.pathname).toBe(
		"https://api.x.com/2/tweets/search/recent"
	)
	expect(Object.fromEntries(url.searchParams)).toEqual({
		query: "workspaces",
		since_id: "199",
		next_token: "prior",
		max_results: "10",
		expansions: "author_id",
		"post.fields": "created_at,note_post",
		"user.fields": "username,public_metrics"
	})
	expect(options).toMatchObject({
		headers: { Authorization: "Bearer local-test-token" },
		redirect: "error"
	})
	expect(JSON.parse(String(output.mock.calls[0]?.[0]))).toEqual({
		data: {
			posts: [
				{
					id: "1979000000000000201",
					text: "A full post",
					authorUsername: "author",
					followers: 42,
					created_at: "2026-01-01T00:00:00.000Z",
					url: "https://x.com/i/web/status/1979000000000000201"
				},
				{
					id: "1979000000000000200",
					text: "Another post",
					url: "https://x.com/i/web/status/1979000000000000200"
				}
			],
			newestId: "1979000000000000201",
			nextCursor: "next"
		},
		source: "live"
	})
})

it("requires a local token without making a search request", async () => {
	vi.stubEnv("X_BEARER_TOKEN", undefined)
	const fetchX = vi.fn()
	vi.stubGlobal("fetch", fetchX)
	const error = vi.spyOn(console, "error").mockImplementation(() => {})

	await createProgram().parseAsync(["social", "search", "workspaces"], {
		from: "user"
	})

	expect(fetchX).not.toHaveBeenCalled()
	expect(error).toHaveBeenCalledWith(
		"Set X_BEARER_TOKEN to an app-only bearer token with X Recent Search access."
	)
	expect(process.exitCode).toBe(1)
})

it("reports a rejected X request without printing the response body", async () => {
	vi.stubEnv("X_BEARER_TOKEN", "local-test-token")
	vi.stubGlobal(
		"fetch",
		vi
			.fn()
			.mockResolvedValue(
				new Response("provider-private details", { status: 401 })
			)
	)
	const error = vi.spyOn(console, "error").mockImplementation(() => {})

	await createProgram().parseAsync(["social", "search", "workspaces"], {
		from: "user"
	})

	expect(error).toHaveBeenCalledExactlyOnceWith("X Recent Search failed (401)")
	expect(process.exitCode).toBe(1)
})
