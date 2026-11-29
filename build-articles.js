
const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const marked = require("marked");

const ARTICLES_DIR = path.join(__dirname, "articles");
const TEMPLATE_FILE = path.join(__dirname, "article-template.html");
const OUTPUT_DIR = path.join(__dirname, "dist");
const IMAGE_DIR = path.join(__dirname, "Image");

// Testing repository base URL
const SITE_BASE_URL =
  process.env.SITE_BASE_URL ||
  "https://sstockss.github.io/OptionXpert/";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");
}

function buildArticle(file) {
  const filePath = path.join(ARTICLES_DIR, file);
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);

  const template = fs.readFileSync(TEMPLATE_FILE, "utf8");
  const articleHTML = marked.parse(content);

  const slug = data.slug || slugify(data.title || file);

  if (!slug || slug.includes("/") || slug.includes("\\") || slug.includes("..")) {
    throw new Error(`Invalid article slug: ${slug}`);
  }

  const outputFile = path.join(OUTPUT_DIR, `${slug}.html`);

  const baseURL = (data.site_url || SITE_BASE_URL).replace(/\/+$/, "");
  const canonicalURL = `${baseURL}/${slug}.html`;

  const replacements = {
    "{{SEO_TITLE}}": data.seo_title || data.title || "",
    "{{SEO_DESCRIPTION}}": data.seo_description || data.description || "",
    "{{ARTICLE_TITLE}}": data.title || "",
    "{{ARTICLE_DESCRIPTION}}": data.description || "",
    "{{FEATURED_IMAGE}}": data.featured_image || "",
    "{{FEATURED_IMAGE_ALT}}": data.featured_image_alt || "",
    "{{AUTHOR}}": data.author || "",
    "{{PUBLISHED_DATE}}": data.published || "",
    "{{UPDATED_DATE}}": data.updated || "",
    "{{ARTICLE_CONTENT}}": articleHTML,
    "{{CANONICAL_URL}}": canonicalURL
  };

    let html = template;

  for (const [key, value] of Object.entries(replacements)) {
    html = html.replaceAll(key, value);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(outputFile, html, "utf8");

  console.log(`Built: ${outputFile}`);
}

function main() {
  if (!fs.existsSync(ARTICLES_DIR)) {
    console.error("Articles folder not found.");
    process.exit(1);
  }

  if (!fs.existsSync(TEMPLATE_FILE)) {
    console.error("article-template.html not found.");
    process.exit(1);
  }

  // Clean previous build
  if (fs.existsSync(OUTPUT_DIR)) {
    fs.rmSync(OUTPUT_DIR, { recursive: true, force: true });
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // Copy Image folder to dist if available
  if (fs.existsSync(IMAGE_DIR)) {
    fs.cpSync(IMAGE_DIR, path.join(OUTPUT_DIR, "Image"), {
      recursive: true
    });

    console.log("Image folder copied to dist.");
  }

  const files = fs.readdirSync(ARTICLES_DIR)
    .filter(file => file.endsWith(".md"));

  if (files.length === 0) {
    console.log("No Markdown articles found.");
    return;
  }

  for (const file of files) {
    buildArticle(file);
  }

  console.log("Article build completed successfully.");
}

main();
