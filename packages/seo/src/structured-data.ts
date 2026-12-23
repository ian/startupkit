import type {
	AggregateRating,
	Article,
	BreadcrumbList,
	FAQPage,
	HowTo,
	HowToStep,
	ItemAvailability,
	Organization,
	Product,
	QAPage,
	Question,
	Review,
	SoftwareApplication,
	WebPage,
	WebSite,
	WithContext
} from "schema-dts"

/** The schema.org `@type` we can attach a review/rating to. */
export type RateableType =
	| "Product"
	| "SoftwareApplication"
	| "Organization"
	| "Service"
	| "CreativeWork"

export function generateOrganizationSchema({
	name,
	url,
	logo,
	description,
	sameAs = []
}: {
	name: string
	url: string
	logo?: string
	description?: string
	sameAs?: string[]
}): WithContext<Organization> {
	return {
		"@context": "https://schema.org",
		"@type": "Organization",
		name,
		url,
		logo,
		description,
		sameAs
	}
}

export function generateWebsiteSchema({
	name,
	url,
	description
}: {
	name: string
	url: string
	description: string
}): WithContext<WebSite> {
	return {
		"@context": "https://schema.org",
		"@type": "WebSite",
		name,
		url,
		description
	}
}

export function generateBreadcrumbSchema(
	items: { name: string; url: string }[]
): WithContext<BreadcrumbList> {
	return {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: items.map((item, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name: item.name,
			item: item.url
		}))
	}
}

export function generateSoftwareApplicationSchema({
	name,
	url,
	description,
	applicationCategory,
	featureList,
	offers
}: {
	name: string
	url: string
	description: string
	applicationCategory?: string
	featureList?: string
	offers?: { price: string; priceCurrency: string }[]
}): WithContext<SoftwareApplication> {
	return {
		"@context": "https://schema.org",
		"@type": "SoftwareApplication",
		name,
		url,
		description,
		applicationCategory,
		operatingSystem: "Any",
		featureList,
		offers: offers?.map((offer) => ({
			"@type": "Offer",
			price: offer.price,
			priceCurrency: offer.priceCurrency
		}))
	}
}

export function generateFAQSchema(
	items: { question: string; answer: string }[]
): WithContext<FAQPage> {
	return {
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: items.map((item) => ({
			"@type": "Question",
			name: item.question,
			acceptedAnswer: { "@type": "Answer", text: item.answer }
		}))
	}
}

export function generateArticleSchema({
	headline,
	description,
	datePublished,
	dateModified,
	authorName,
	imageUrl
}: {
	headline: string
	description: string
	datePublished: string
	dateModified?: string
	authorName: string
	imageUrl: string
}): WithContext<Article> {
	return {
		"@context": "https://schema.org",
		"@type": "Article",
		headline,
		description,
		image: imageUrl,
		datePublished,
		dateModified: dateModified || datePublished,
		author: {
			"@type": "Person",
			name: authorName
		}
	}
}

// ---- AEO-critical schemas (STARTUP-263) ----
//
// Answer engines lean on a specific set of structured-data types: HowTo for
// process content, QAPage for a direct question, Product/Review for buying
// decisions, and Speakable to mark the sections worth reading aloud. FAQPage
// and SoftwareApplication already live above.

/** HowTo — step-by-step content that answer engines like to extract. */
export function generateHowToSchema({
	name,
	description,
	steps,
	totalTime,
	estimatedCost,
	supply = [],
	tool = []
}: {
	name: string
	description?: string
	steps: { name: string; text: string; url?: string }[]
	totalTime?: string
	estimatedCost?: string
	supply?: string[]
	tool?: string[]
}): WithContext<HowTo> {
	const schemaSteps: HowToStep[] = steps.map((step) => ({
		"@type": "HowToStep",
		name: step.name,
		text: step.text,
		...(step.url ? { url: step.url } : {})
	}))

	return {
		"@context": "https://schema.org",
		"@type": "HowTo",
		name,
		description,
		step: schemaSteps,
		...(totalTime ? { totalTime } : {}),
		...(estimatedCost ? { estimatedCost } : {}),
		...(supply.length ? { supply } : {}),
		...(tool.length ? { tool } : {})
	}
}

/** Product — price, availability, and social proof for AI shopping answers. */
export function generateProductSchema({
	name,
	description,
	url,
	image,
	brand,
	sku,
	offers,
	aggregateRating,
	reviews
}: {
	name: string
	description?: string
	url?: string
	image?: string | string[]
	brand?: string
	sku?: string
	offers?: {
		price: string
		priceCurrency: string
		availability?: string
		url?: string
	}[]
	aggregateRating?: {
		ratingValue: number | string
		reviewCount: number
		bestRating?: number | string
		worstRating?: number | string
	}
	reviews?: {
		reviewBody: string
		authorName: string
		ratingValue: number | string
		datePublished?: string
	}[]
}): WithContext<Product> {
	return {
		"@context": "https://schema.org",
		"@type": "Product",
		name,
		description,
		...(url ? { url } : {}),
		...(image ? { image } : {}),
		...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
		...(sku ? { sku } : {}),
		...(offers
			? {
					offers: offers.map((offer) => ({
						"@type": "Offer" as const,
						price: offer.price,
						priceCurrency: offer.priceCurrency,
						...(offer.availability
							? { availability: offer.availability as ItemAvailability }
							: {}),
						...(offer.url ? { url: offer.url } : {})
					}))
				}
			: {}),
		...(aggregateRating
			? {
					aggregateRating: {
						"@type": "AggregateRating",
						ratingValue: aggregateRating.ratingValue,
						reviewCount: aggregateRating.reviewCount,
						bestRating: aggregateRating.bestRating ?? 5,
						worstRating: aggregateRating.worstRating ?? 1
					}
				}
			: {}),
		...(reviews
			? {
					review: reviews.map((review) => ({
						"@type": "Review" as const,
						reviewBody: review.reviewBody,
						author: { "@type": "Person", name: review.authorName },
						reviewRating: {
							"@type": "Rating",
							ratingValue: review.ratingValue,
							bestRating: 5,
							worstRating: 1
						},
						...(review.datePublished
							? { datePublished: review.datePublished }
							: {})
					}))
				}
			: {})
	}
}

/** QAPage — a single question with its accepted answer, mapping to conversational queries. */
export function generateQAPageSchema({
	question,
	answer,
	authorName,
	dateCreated,
	upvoteCount
}: {
	question: string
	answer: string
	authorName?: string
	dateCreated?: string
	upvoteCount?: number
}): WithContext<QAPage> {
	const mainEntity: Question = {
		"@type": "Question",
		name: question,
		acceptedAnswer: {
			"@type": "Answer",
			text: answer,
			...(authorName ? { author: { "@type": "Person", name: authorName } } : {})
		},
		...(authorName ? { author: { "@type": "Person", name: authorName } } : {}),
		...(dateCreated ? { dateCreated } : {}),
		...(upvoteCount !== undefined ? { upvoteCount } : {})
	}

	return {
		"@context": "https://schema.org",
		"@type": "QAPage",
		mainEntity
	}
}

/** Speakable — marks the page sections an assistant should read aloud. */
export function generateSpeakableSchema({
	url,
	cssSelector,
	xpath
}: {
	url?: string
	cssSelector?: string[]
	xpath?: string[]
}): WithContext<WebPage> {
	return {
		"@context": "https://schema.org",
		"@type": "WebPage",
		...(url ? { url } : {}),
		speakable: {
			"@type": "SpeakableSpecification",
			...(cssSelector?.length ? { cssSelector } : {}),
			...(xpath?.length ? { xpath } : {})
		}
	}
}

/** Review — a single review with its rating, attachable to any rateable item. */
export function generateReviewSchema({
	itemName,
	itemType = "Product",
	reviewBody,
	authorName,
	ratingValue,
	bestRating = 5,
	worstRating = 1,
	datePublished
}: {
	itemName: string
	itemType?: RateableType
	reviewBody: string
	authorName: string
	ratingValue: number | string
	bestRating?: number | string
	worstRating?: number | string
	datePublished?: string
}): WithContext<Review> {
	return {
		"@context": "https://schema.org",
		"@type": "Review",
		itemReviewed: { "@type": itemType, name: itemName },
		reviewBody,
		author: { "@type": "Person", name: authorName },
		reviewRating: {
			"@type": "Rating",
			ratingValue,
			bestRating,
			worstRating
		},
		...(datePublished ? { datePublished } : {})
	}
}

/** AggregateRating — the average score and count that AI answers surface as social proof. */
export function generateAggregateRatingSchema({
	itemName,
	itemType = "Product",
	ratingValue,
	reviewCount,
	bestRating = 5,
	worstRating = 1
}: {
	itemName: string
	itemType?: RateableType
	ratingValue: number | string
	reviewCount: number
	bestRating?: number | string
	worstRating?: number | string
}): WithContext<AggregateRating> {
	return {
		"@context": "https://schema.org",
		"@type": "AggregateRating",
		itemReviewed: { "@type": itemType, name: itemName },
		ratingValue,
		reviewCount,
		bestRating,
		worstRating
	}
}
