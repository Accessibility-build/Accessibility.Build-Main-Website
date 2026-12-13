import imageUrlBuilder from '@sanity/image-url'
import type { SanityImageSource } from '@sanity/image-url/lib/types/types'

// Image URLs for Sanity assets. Kept apart from lib/sanity.ts so that building an image URL never
// pulls the Sanity client into a bundle: the builder only needs the public project id and dataset,
// and produces the same cdn.sanity.io URLs it did when it was handed the client.
const builder = imageUrlBuilder({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
})

export function urlFor(source: SanityImageSource) {
  return builder.image(source)
}
