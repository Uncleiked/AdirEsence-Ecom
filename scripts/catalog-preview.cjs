const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { patterns, additions } = require("./catalog-manifest.cjs");
const assets = [...additions, ...patterns];
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>AdirEssence asset review</title><style>body{font:15px Arial;margin:24px;background:#fafaf6;color:#174d39}h1{font-size:26px}main{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}figure{margin:0}figure div{height:290px;border:1px solid #c7cdc9;background:repeating-conic-gradient(#e5e9e5 0% 25%,#fff 0% 50%) 0/18px 18px;padding:10px}img{width:100%;height:100%;object-fit:contain}figcaption{padding:8px;font-weight:bold}</style><h1>AdirEssence · garment cutouts and shared patterns</h1><main>${assets.map((asset) => `<figure><div><img src="${pathToFileURL(path.resolve(asset.file)).href}" alt="${asset.name}"></div><figcaption>${asset.name}</figcaption></figure>`).join("")}</main></html>`;
fs.mkdirSync("output/catalog", { recursive: true });
fs.writeFileSync("output/catalog/review.html", html);
const browserHtml=html.replaceAll(pathToFileURL(path.resolve('public')).href+'/', 'http://localhost:3100/');
fs.writeFileSync('output/catalog/inspect-assets.js',`async (page) => {
  await page.setViewportSize({width:1500,height:1100});
  await page.route('**/__asset_review__', route=>route.fulfill({status:200,contentType:'text/html',body:${JSON.stringify(browserHtml)}}));
  await page.goto('http://localhost:3100/__asset_review__');
  await page.waitForFunction(()=>Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0),null,{timeout:30000});
  await page.screenshot({path:'output/playwright/catalog-assets.png',fullPage:true});
  await page.unroute('**/__asset_review__');
  return {assets:await page.locator('img').count()};
}`);
console.log("Saved output/catalog/review.html");
