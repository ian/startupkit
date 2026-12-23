import { z } from "zod"

const postId = z.string().regex(/^\d{1,19}$/)

export const searchInput = z.object({
	query: z.string().trim().min(1).max(512),
	sinceId: postId.optional(),
	cursor: z.string().min(1).optional(),
	limit: z.number().int().min(10).max(100).optional()
})

const searchPage = z.object({
	data: z
		.array(
			z.object({
				id: postId,
				text: z.string(),
				note_post: z.object({ text: z.string() }).optional(),
				author_id: postId.optional(),
				created_at: z.string().optional()
			})
		)
		.optional(),
	includes: z
		.object({
			users: z
				.array(
					z.object({
						id: postId,
						username: z.string(),
						public_metrics: z
							.object({ followers_count: z.number().int().nonnegative() })
							.optional()
					})
				)
				.optional()
		})
		.optional(),
	meta: z.object({
		result_count: z.number().int().nonnegative(),
		newest_id: postId.optional(),
		next_token: z.string().min(1).optional()
	})
})

export async function searchX(
	token: string,
	input: z.infer<typeof searchInput>
) {
	const url = new URL("https://api.x.com/2/tweets/search/recent")
	url.search = new URLSearchParams({
		query: input.query,
		max_results: String(input.limit ?? 25),
		expansions: "author_id",
		"post.fields": "created_at,note_post",
		"user.fields": "username,public_metrics"
	}).toString()
	if (input.sinceId) url.searchParams.set("since_id", input.sinceId)
	if (input.cursor) url.searchParams.set("next_token", input.cursor)

	const response = await fetch(url, {
		headers: { Authorization: `Bearer ${token}` },
		redirect: "error",
		signal: AbortSignal.timeout(30_000)
	}).catch(() => {
		throw new Error("Could not reach X Recent Search")
	})
	if (!response.ok)
		throw new Error(`X Recent Search failed (${response.status})`)

	const page = searchPage.safeParse(
		await response.json().catch(() => undefined)
	)
	if (!page.success || (!page.data.data && page.data.meta.result_count !== 0)) {
		throw new Error("Invalid X Recent Search response")
	}
	const authors = new Map(
		page.data.includes?.users?.map((user) => [user.id, user])
	)
	const posts = (page.data.data ?? []).map((post) => {
		const author = post.author_id ? authors.get(post.author_id) : undefined
		return {
			id: post.id,
			text: post.note_post?.text || post.text,
			authorUsername: author?.username,
			followers: author?.public_metrics?.followers_count,
			created_at: post.created_at,
			url: `https://x.com/i/web/status/${post.id}`
		}
	})
	const newestId =
		page.data.meta.newest_id ??
		posts.reduce<string | undefined>(
			(max, { id }) =>
				max === undefined || BigInt(id) > BigInt(max) ? id : max,
			undefined
		)
	return { posts, newestId, nextCursor: page.data.meta.next_token }
}
