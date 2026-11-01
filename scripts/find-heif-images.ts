/**
 * Script to find all HEIF images in Sanity
 * Run with: npx ts-node scripts/find-heif-images.ts
 */

import { client } from '../sanity/lib/client'

interface SanityImageAssetDoc {
  _id: string
  url: string
  originalFilename: string
  extension: string
  size: number
  usedIn: unknown
}

async function findHEIFImages() {
  const query = `
    *[_type == "sanity.imageAsset" && extension == "heif"] {
      _id,
      url,
      originalFilename,
      extension,
      size,
      "usedIn": *[references(^._id)]{_type, title, name}
    }
  `

  try {
    const heifImages = await client.fetch<SanityImageAssetDoc[]>(query)
    
    console.log('\n====== HEIF IMAGES FOUND ======')
    console.log(`Total HEIF images: ${heifImages.length}\n`)
    
    heifImages.forEach((image: SanityImageAssetDoc, index: number) => {
      console.log(`${index + 1}. ${image.originalFilename}`)
      console.log(`   ID: ${image._id}`)
      console.log(`   URL: ${image.url}`)
      console.log(`   Size: ${(image.size / 1024).toFixed(2)} KB`)
      console.log(`   Used in:`, image.usedIn)
      console.log('')
    })
    
    console.log('\n====== RECOMMENDATION ======')
    console.log('HEIF format is not well supported in browsers.')
    console.log('Please:')
    console.log('1. Convert these images to JPEG or PNG format')
    console.log('2. Re-upload them in Sanity Studio')
    console.log('3. Replace the references in your content')
    console.log('===============================\n')
    
  } catch (error) {
    console.error('Error finding HEIF images:', error)
  }
}

findHEIFImages()
