// Local Playwright CLI test. Only the browser sees these colour and size fixtures.
// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- The CLI evaluates the expression.
async (page) => {
  const origin = new URL(page.url()).origin
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) throw Error("Local test only")
  page.setDefaultTimeout(20000)
  page.setDefaultNavigationTimeout(85000)
  const check = (ok, msg) => { if (!ok) throw Error(msg) }
  const go = path => page.goto(origin + path, {waitUntil: "domcontentloaded"})
  const root = "/shop/products/adire-shirt"
  const child = "/shop/products/vintage-adire-shirt"
  const photo = async () => (await page.locator(".sf-gallery-image").first().getAttribute("src")).split("?")[0]
  const sizes = page.locator(".sf-size-choice")
  const palette = page.getByRole("region", {name:"Shirt colours"})
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  await go("/shop")
  await page.getByRole("link", {name:"View every piece"}).waitFor()
  const categories=await page.locator('.sf-shop-grid a[href*="?category="]').evaluateAll(list=>list.map(a=>a.href))
  check(categories.length>1 && new Set(categories).size===categories.length,"Duplicate categories")
  check(await page.locator(".sf-shop-grid article").count()===categories.length,"Wrong number of cards")
  await page.locator('.sf-shop-grid a[href*="category=shirts"]').first().click()
  await page.waitForURL("**/shop?category=shirts")
  await page.locator(".sf-shop-grid article").nth(1).waitFor()
  await go(root)
  const main=await photo()
  await go(child)
  const extra=await photo()
  check(main!==extra,"Expected two real gallery URLs")
  const original={_id:"original",slug:"adire-shirt",imageUrl:main,color:"multicolour",availableSizes:["L"],sizeStock:{sizeL:2},stock:2,price:19000,hasPhoto:true,sampleSize:"L"}
  const red={_id:"red",shirtOriginalId:"original",slug:"vintage-adire-shirt",imageUrl:extra,color:"red",availableSizes:["S","M"],sizeStock:{sizeS:1,sizeM:0},stock:1,price:23000,hasPhoto:true,sampleSize:"S"}
  const sold={...red,_id:"blue",slug:"blue",color:"blue",stock:0,sizeStock:{sizeS:0,sizeM:0}}
  const handler = route => {
    const isRed=page.url().includes(child)
    const product={...(isRed?red:original),shirtColours:[isRed?original:red,sold]}
    return route.fulfill({json:{product,materials:[]}})
  }
  await page.route("**/api/fabrics?*",handler)
  try {
    for(const width of [360,1280]){
      await page.setViewportSize({width,height:900})
      await go(root)
      await palette.getByRole("link",{name:/Red/}).waitFor()
      check((await sizes.allTextContents()).join()==="L","Original should only have L")
      check(await palette.getByText("Blue",{exact:true}).locator("xpath=../..").getAttribute("aria-disabled")==="true","Blue sold through")
      // A sale in a different colour must be reflected without reloading this page.
      red.stock = red.sizeStock.sizeS = 0
      await page.evaluate(()=>window.dispatchEvent(new Event("focus")))
      await palette.getByRole("link",{name:/Red/}).waitFor({state:"detached", timeout:26000})
      check(await palette.getByText("Red",{exact:true}).locator("xpath=../..").getAttribute("aria-disabled")==="true","Stale colour was selectable")
      red.stock = red.sizeStock.sizeS = 1
      await page.evaluate(()=>window.dispatchEvent(new Event("focus")))
      await palette.getByRole("link",{name:/Red/}).waitFor({timeout:26000})
      await sizes.first().click()
      await palette.getByRole("link",{name:/Red/}).click()
      await page.waitForURL("**"+child+"#piece-gallery")
      await palette.getByRole("link",{name:/Original/}).waitFor()
      check(await photo()===extra,"Wrong photo after colour change")
      check((await sizes.allTextContents()).join()==="S","Red should only have S")
      check(await sizes.first().getAttribute("aria-pressed")==="false","Stale size selected")
      await sizes.first().click()
      await page.getByText(/Last one in Red/).waitFor()
      check(await page.locator(".sf-size-form input").count()===0,"Height shown")
      check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Horizontal overflow")
      await palette.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}))
      await page.waitForTimeout(500)
      await page.screenshot({path:"output/playwright/shirt-palette-"+width+".png"})
      await palette.getByRole("link",{name:/Original/}).click()
      await page.waitForURL("**"+root+"#piece-gallery")
      await palette.getByRole("link",{name:/Red/}).waitFor()
      check(await photo()===main,"Original photo not restored")
    }
    check(!errors.length,errors.join(", "))
    return {categories:categories.length,widths:[360,1280],verified:"Photo, colour, stock, size reset, low quantity and navigation"}
  } finally { await page.unroute("**/api/fabrics?*",handler) }
}
