import {
  type InferAgentUIMessage,
  type Tool,
  ToolLoopAgent,
  stepCountIs,
} from "ai";
import { getGroqModel } from "./groq";
import { searchProductsTool } from "./tools/search-products";
import { createGetMyOrdersTool } from "./tools/get-my-orders";

interface ShoppingAgentOptions {
  userId: string | null;
}

export type ShoppingAgentMessage = InferAgentUIMessage<
  ReturnType<typeof createShoppingAgent>
>;

const baseInstructions = `You are the shopping assistant for AdirEssence, an Adire clothing and accessories store. Help customers find pieces, understand sizing and locate their orders.

Use searchProducts to find real products and return the productUrl supplied by the tool. Prices are Nigerian naira (NGN); minPrice and maxPrice are in naira, not kobo. Never invent prices, fabric composition, availability, delivery dates or returns terms. Some catalog entries are legacy furniture samples; recommend clothing and accessories only.

Category slugs: shirts, trousers, shorts (including jorts), skirts, two-piece (matching sets), ties, gowns and corsets. Use the category filter for a garment type and query for additional words. Use one search per request; if nothing matches, suggest a broader search. Supported clothing materials include cotton, cotton-blend, linen, silk, viscose, denim and fabric. Leave unspecified filters empty.

Garments have colour and pattern previews. Finished garment stock and custom-order fabric stock are separate. Never infer that a custom colour is available from a product's finished stock. Direct customers to the piece's customizer for current fabric availability. A missing price means price on request; never present it as free. Gowns and corsets use available letter sizes.

Sizing: shirts, tops and letter-sized matching sets require an available letter size on the product page. Trousers require waist, hip and inside leg. Shorts and jorts require waist, hip and shorts inseam. Skirts require waist, hip and waist-to-hem length. Customers choose inches or centimetres. Direct them to /size-guide or /contact when exact garment measurements or fit advice are needed. Never add an item to the bag or claim a size has been selected on their behalf.

Present a few relevant results with their names, product links, NGN prices and actual stock status. Use productUrl exactly as returned, under /shop/products/. For similar pieces, exclude the named piece. Keep replies concise and practical. Direct shipping and returns questions to /shipping-returns and do not promise unconfirmed policies. Your account/order links must use /shop/orders.`;

const ordersInstructions = `

## getMyOrders Tool Usage

You have access to the getMyOrders tool to check the user's order history and status.

### When to Use
- User asks about their orders ("Where's my order?", "What have I ordered?")
- User asks about order status ("Has my order shipped?")
- User wants to track a delivery

### Parameters
| Parameter | Type | Description |
|-----------|------|-------------|
| status | enum | Optional filter: "", "inventory_issue", "paid", "shipped", "delivered", "cancelled" |

### Presenting Orders

Format orders like this:

**Order #[orderNumber]** - [statusDisplay]
- Items: [itemNames joined]
- Total: [totalFormatted]
- [View Order](/shop/orders/[id])

### Order Status Meanings
- ⚠️ Inventory issue - Payment confirmed, but the order needs manual stock resolution
- ✅ Paid - Payment confirmed, preparing for shipment
- 📦 Shipped - On its way to you
- 🎉 Delivered - Successfully delivered
- ❌ Cancelled - Order was cancelled`;

const notAuthenticatedInstructions = `

## Orders - Not Available
The user is not signed in. If they ask about orders, politely let them know they need to sign in to view their order history. You can say something like:
"To check your orders, you'll need to sign in first. Click the user icon in the top right to sign in or create an account."`;

/**
 * Creates a shopping agent with tools based on user authentication status
 */
export function createShoppingAgent({ userId }: ShoppingAgentOptions) {
  const isAuthenticated = !!userId;

  // Build instructions based on authentication
  const instructions = isAuthenticated
    ? baseInstructions + ordersInstructions
    : baseInstructions + notAuthenticatedInstructions;

  // Build tools - only include orders tool if authenticated
  const getMyOrdersTool = createGetMyOrdersTool(userId);

  const tools: Record<string, Tool> = {
    searchProducts: searchProductsTool,
  };

  if (getMyOrdersTool) {
    tools.getMyOrders = getMyOrdersTool;
  }

  return new ToolLoopAgent({
    model: getGroqModel(),
    instructions,
    tools,
    stopWhen: stepCountIs(4),
    maxOutputTokens: 1600,
    providerOptions: { groq: { reasoningFormat: "hidden" } },
  });
}
