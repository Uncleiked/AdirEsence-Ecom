# How sizes, cut and height work

## Customer selection

The product’s category determines the purchase form. The shop offers **S, M, L, XL, 2XL, 3XL, 4XL and 5XL** where the style and stock allow them. Use the child category for the garment itself. A two-piece containing a shirt and trousers belongs in `two-piece`.

| Category | Size and body guide | Height |
| --- | --- | --- |
| Shirts, T-shirts, round necks and other ready tops | Only listed sizes can be bought. The reference guide covers chest and waist. A photograph in L alone does not enable L. | Hidden |
| Corsets | Bust and natural waist. Confirm underbust and torso length with the tailor for a close fit. | Required |
| Accessories, including ties, hats and caps | No letter sizes | Hidden |
| Trousers, pants, jeans, joggers | Waist and hip | Required |
| Gowns and dresses | Bust or chest, waist and hip | Required |
| Jumpsuits | Bust or chest, waist and hip. Confirm shoulder-to-waist and inside-leg concerns with the shop. | Required |
| Two-piece sets | Top uses chest or bust. Bottoms use waist and hip. One size covers both parts. Compare both rows and choose the larger recommended size. | Required |
| Skirts, shorts and jorts | Waist and hip | Optional for ready stock and required for tailoring |

Open **Size guide** or use the chart below the purchase controls. Switching between cm and inches changes the display. Selecting an enabled row selects that size. A disabled row still explains the measurement range. The sewn garment can have additional ease, shaping or elastic. Record any specific hem, stretch or fit differences under **Size & Fit Notes**.

Measure with a level tape at the fullest chest or bust, natural waist and fullest hip. Check both waist and hip for a fixed waistband. Check the seat even for elastic trousers. At a shared size boundary, prefer the larger size if the smaller one will be tight. For a particular hem, measure from shoulder to hem on a gown, from waist to hem on a skirt and from crotch to desired hem on trousers.

## Reference bands in centimetres

These are the body ranges used by the store. The women’s chart uses the curved cut. The men’s and unisex charts use the straight cut. Choose the intended **Size chart cut** for each listing in Admin or Studio. For unconfigured products the curved chart is used for gowns, jumpsuits, corsets and skirts. The other categories start with the straight chart.

| Size | Curved bust | Waist | Hip | Straight chest | Waist | Hip |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| S | 83–90 | 66–73 | 90–98 | 88–96 | 75–81 | 86–92 |
| M | 90–97 | 73–80 | 98–104 | 96–104 | 81–89 | 92–100 |
| L | 97–105 | 80–88 | 104–112 | 104–112 | 89–97 | 100–108 |
| XL | 105–115 | 88–98 | 112–120 | 112–122 | 97–107 | 108–117 |
| 2XL | 115–125 | 98–108 | 120–127 | 122–134 | 107–120 | 117–126 |
| 3XL | 125–135 | 108–116 | 127–137 | 134–146 | 120–133 | 126–136 |
| 4XL | 135–145 | 116–125 | 137–146 | 146–158 | 133–146 | 136–146 |
| 5XL | 145–155 | 125–134 | 146–155 | 158–170 | 146–159 | 146–156 |

Treat these as provisional brand bands, especially the 5XL extension. Have the tailor compare each range against the actual pattern blocks and try samples before publishing fit promises. Brand charts vary. Examples for comparison include the [Nike chest and waist guide](https://www.nike.com/sk/size-fit/mens-tops-alpha/) and [ASOS dress measurements](https://www.asos.com/discover/size-charts/women/dresses/). The underlying numbers are maintained in `components/storefront/SizeGuide.tsx`. Admin selects the cut for a listing. Editing the numerical ranges requires a code change.

Customers enter barefoot height independently as a whole number from 90 to 250 cm. The length reference bands are petite 90–159, regular 160–174, tall 175–189 and extra tall 190–250. These are reference bands for the workshop. Height does not change a price, pick a letter size or guarantee an inseam.

## From the bag to the workroom

- `lib/commerce/garment-policy.ts` classifies categories and fixed designs. `purchaseSizing` in `lib/sizing/garment-sizing.ts` keeps legacy measurement formats readable for past orders. New apparel purchases use letter sizing.
- `lib/customization/purchase.ts` checks finished sizes and priced fabric cuts against bag quantities. `lib/commerce/collection.ts` uses the same choices for shop filtering. Delivery and checkout read product, price and roll data again on the server.
- The paid order records size, fulfilment and applicable height and fabric consumption. An accessory can consume fabric and still be a ready line. `/tailors` displays only custom work. The [inventory instructions](colour-and-pattern-customization.md) cover yardage, overrides and changing balances.
- Test a shirt in two photographed colours with different size counts, a corset, a fixed multicolour gown, another available dye, an unavailable dye, a short roll, a tie and a two-piece. Try a missing or invalid height. Verify the selected values in the bag, the signed-in order and the workshop. Use a staging dataset and test payments for this rehearsal.
