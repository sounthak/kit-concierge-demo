import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { basename, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generateImage, gateway } from "ai";
import sharp from "sharp";
import { products } from "../app/data/products.ts";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const outputDirectory = resolve(projectRoot, "public/images");
const brandingConstraint = "no logo, no text, no brand marks.";

process.loadEnvFile(resolve(projectRoot, ".env.local"));

const productVisuals = {
  "ridgeway-38l-pack": "a single forest-green hiking backpack, three-quarter front view, with a clean technical silhouette and visible shoulder straps",
  "alltitude-shell": "a single rust-red waterproof hiking shell jacket, front three-quarter view, naturally arranged on an invisible mannequin",
  "windmere-merino-base-layer": "a single muted-olive merino wool base layer top with long sleeves and a clean, comfortable fit, front three-quarter view",
  "bracken-fleece-midlayer": "a single soft olive grid-fleece midlayer with a neat half zip and stand collar, front three-quarter view",
  "northfell-waterproof-overtrousers": "a pair of charcoal waterproof walking over-trousers, shown full length with a practical relaxed fit and subtle ankle zips",
  "fellside-mid-gtx": "a pair of rugged chestnut-brown mid-height hiking boots, three-quarter view, with detailed lacing and substantial dark soles",
  "fellpath-walking-socks-2-pack": "two pairs of cushioned walking socks arranged neatly as a coordinated set, in muted moss and stone colours, with the knit texture visible",
  "moorlight-gloves-and-hat-set": "a matching knit walking hat and pair of fleece-lined outdoor gloves arranged as a set, in understated forest and charcoal tones",
  "stillwater-flask": "a single forest-green reusable stainless-steel flask with a simple screw cap, upright three-quarter view",
  "bothy-2p-tent": "a compact two-person hiking tent, fully pitched and shown from a three-quarter angle, with its complete silhouette visible",
  "contour-trek-poles": "a pair of adjustable trekking poles, slate-gray shafts and dark neutral handles, arranged diagonally as a coordinated set",
  "dawnline-rechargeable-headtorch": "a single compact charcoal rechargeable headtorch with a dark-olive adjustable strap and a clear front lens, arranged in a three-quarter view",
};

const jobs = products.map((product) => {
  const visual = productVisuals[product.id];
  if (!visual) {
    throw new Error(`Missing image prompt for product ${product.id}.`);
  }

  return {
    fileName: basename(product.image),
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
const jobsToGenerate = selectedJobs.filter((job) => {
  const outputPath = resolve(outputDirectory, job.fileName);
  if (existsSync(outputPath)) {
    console.log(`Skipping existing ${relative(projectRoot, outputPath)}`);
    return false;
  }
  return true;
});

await mkdir(outputDirectory, { recursive: true });
if (jobsToGenerate.length > 0 && !process.env.AI_GATEWAY_API_KEY) {
  throw new Error("AI_GATEWAY_API_KEY is missing from .env.local.");
}

const model = gateway.imageModel("bfl/flux-2-pro");
for (const job of jobsToGenerate) {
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
  const imageBytes = job.fileName.endsWith(".webp")
    ? await sharp(image.uint8Array)
      .webp({ quality: 90 })
      .toBuffer()
    : job.aspectRatio === "16:9"
      ? await sharp(image.uint8Array)
      .resize({ width: 1024, height: 576, fit: "cover" })
      .jpeg({ quality: 90 })
      .toBuffer()
      : image.uint8Array;
  await writeFile(outputPath, imageBytes);
  console.log(`Saved ${relative(projectRoot, outputPath)}`);
}

console.log(`Generated ${jobsToGenerate.length} images.`);
