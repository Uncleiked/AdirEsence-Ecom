import { OrderRefresh } from "@/components/app/OrderRefresh";
import { currentStep, labels, estimate } from "@/lib/commerce/tracking";
import { quoteActive } from "@/lib/commerce/delivery-payment";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { ArrowLeft, ArrowRight, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getCustomerOrders } from "@/lib/orders/customer-orders";
import { getOrderStatus } from "@/lib/constants/orderStatus";
import { formatPrice, formatDate, formatOrderNumber } from "@/lib/utils";
import { StackedProductImages } from "@/components/app/StackedProductImages";

export const metadata = {
  title: "Your orders",
  robots: { index: false, follow: false },
  description: "View your order history",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function OrdersPage() {
  const { userId } = await auth();
  const orders = await getCustomerOrders(userId ?? "");

  if (orders.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <Link
          href="/shop"
          className="inline-flex items-center text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Shop
        </Link>
        <div className="mt-8">
          <OrderRefresh seconds={25} />
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="When you place an order, it will appear here."
            action={{ label: "Start Shopping", href: "/shop" }}
            size="lg"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Link
          href="/shop"
          className="inline-flex items-center text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Shop
        </Link>
        <h1 className="mt-4 text-3xl font-bold text-zinc-900 dark:text-zinc-100">
          Your Orders
        </h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">
          Track and manage your orders
        </p>
      </div>

      <div className="space-y-4">
        <OrderRefresh seconds={25} />
        {orders.map((order) => {
          const status = getOrderStatus(order.status);
          const StatusIcon = status.icon;
          const packed =
            order.deliveryAtDispatch &&
            order.status === "paid" &&
            order.packageStage === "packed";
          const showDeliveryStatus = packed && !order.deliveryBill?.paidAt;
          const images = (order.itemImages ?? []).filter(
            (url): url is string => url !== null,
          );

          return (
            <Link
              key={order._id}
              href={`/shop/orders/${order._id}`}
              className="group block rounded-xl border border-zinc-200 bg-white transition-all hover:border-zinc-300 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700"
            >
              {showDeliveryStatus && (
                <p className="rounded-t-xl bg-emerald-950 px-5 py-3 text-sm font-medium text-white">
                  {order.paymentStarted
                    ? "Delivery payment started · Check payment"
                    : order.deliveryChoice === "rider"
                      ? order.riderAssigned
                        ? "Rider assigned · View collection code"
                        : order.pickupPosted
                          ? "Pickup details ready · Add your rider"
                          : "Pickup details requested"
                      : order.deliveryBill
                        ? quoteActive(order.deliveryBill.expiresAt)
                          ? "Delivery quote ready · Review options"
                          : "Quote expired · Check your order"
                        : order.deliveryChoice === "store"
                          ? "Delivery quote requested"
                          : "Order ready · Choose delivery"}
                </p>
              )}
              <div className="flex flex-wrap gap-5 p-5">
                {/* Left: Product Images Stack */}
                <StackedProductImages
                  images={images}
                  totalCount={order.itemCount ?? 0}
                  size="lg"
                />

                {/* Right: Order Details */}
                <div className="flex min-w-0 flex-1 basis-60 flex-col justify-between">
                  {/* Top: Order Info + Status */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                        Order #{formatOrderNumber(order.orderNumber)}
                        {!showDeliveryStatus && (
                          <span className="block pt-1 text-xs font-normal">
                            {!packed &&
                              ["shipped", "paid"].includes(
                                order.status || "",
                              ) &&
                              (order.deliveryAtDispatch && !order.estimatedDate
                                ? order.status === "paid"
                                  ? "Estimated preparation · "
                                  : ""
                                : "Estimated delivery · ")}
                            {estimate(order)}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <Badge
                      className={`${status.color} shrink-0 flex items-center gap-1`}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {labels[currentStep(order)]}
                    </Badge>
                  </div>

                  {/* Bottom: Items + Total */}
                  <div className="mt-2 flex items-end justify-between">
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {order.itemCount}{" "}
                      {order.itemCount === 1 ? "item" : "items"}
                    </p>
                    <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                      {formatPrice(order.total)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer: View Details */}
              <div className="flex items-center justify-between border-t border-zinc-100 px-5 py-3 dark:border-zinc-800">
                <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">
                  {order.itemNames?.slice(0, 2).filter(Boolean).join(", ")}
                  {(order.itemNames?.length ?? 0) > 2 && "..."}
                </p>
                <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-zinc-500 transition-colors group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-zinc-100">
                  View order
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
