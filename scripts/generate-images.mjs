import { mkdir, writeFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generateImage, gateway } from "ai";
import sharp from "sharp";
import { products } from "../app/data/products.ts";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const outputDirectory = resolve(projectRoot, "public/images");
const brandingConstraint = "no logo, no text, no brand marks.";

process.loadEnvFile(resolve(projectRoot, ".env.local"));
if (!process.env.AI_GATEWAY_API_KEY) {
  throw new Error("AI_GATEWAY_API_KEY is missing from .env.local.");
}

const productVisuals = {
  "ridgeway-38l-pack": "a single forest-green hiking backpack, three-quarter front view, with a clean technical silhouette and visible shoulder straps",
  "alltitude-shell": "a single rust-red waterproof hiking shell jacket, front three-quarter view, naturally arranged on an invisible mannequin",
  "fellside-mid-gtx": "a pair of rugged chestnut-brown mid-height hiking boots, three-quarter view, with detailed lacing and substantial dark soles",
  "stillwater-flask": "a single forest-green reusable stainless-steel flask with a simple screw cap, upright three-quarter view",
  "bothy-2p-tent": "a compact two-person hiking tent, fully pitched and shown from a three-quarter angle, with its complete silhouette visible",
  "contour-trek-poles": "a pair of adjustable trekking poles, slate-gray shafts and dark neutral handles, arranged diagonally as a coordinated set",
};

const jobs = products.map((product) => {
  const visual = productVisuals[product.id];
  if (!visual) {
    throw new Error(`Missing image prompt for product ${product.id}.`);
  }

  return {
    fileName: `${product.id}.jpg`,
    aspectRatio: "1:1",
    prompt: `Premium minimalist studio product photograph of ${visual}. Show the complete product, centered against a seamless soft light-stone background, with refined softbox lighting, natural contact shadows, restrained color, crisp material detail, and a quiet high-end outdoor editorial feel. ${brandingConstraint}`,
  };
});

jobs.push({
  fileName: "misty-fells-hero.jpg",
  aspectRatio: "16:9",
  prompt: `Wide cinematic landscape photograph across the quiet fells of northern England at first light, layered rounded green ridges fading into soft silver mist, delicate low cloud, subtle natural texture, understated muted greens and cool gray sky, premium minimalist outdoor editorial photography. Keep the left side gently atmospheric and uncluttered for website headline placement; no people. ${brandingConstraint}`,
});

const selectedJobs = process.argv.includes("--hero-only") ? jobs.slice(-1) : jobs;
await mkdir(outputDirectory, { recursive: true });
const model = gateway.imageModel("bfl/flux-2-pro");

for (const job of selectedJobs) {
  console.log(`Generating ${job.fileName}...`);
  const { image } = await generateImage({
    model,
    prompt: job.prompt,
    aspectRatio: job.aspectRatio,
  });

  if (image.mediaType !== "image/jpeg") {
    throw new Error(`Expected JPEG output for ${job.fileName}, received ${image.mediaType}.`);
  }

  const outputPath = resolve(outputDirectory, job.fileName);
  const imageBytes = job.aspectRatio === "16:9"
    ? await sharp(image.uint8Array)
      .resize({ width: 1024, height: 576, fit: "cover" })
      .jpeg({ quality: 90 })
      .toBuffer()
    : image.uint8Array;
  await writeFile(outputPath, imageBytes);
  console.log(`Saved ${relative(projectRoot, outputPath)}`);
}

console.log(`Generated ${selectedJobs.length} images.`);
