"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import Image from "@/components/storefront/SanityImage";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShoppingBag,
  Loader2,
  CreditCard,
  CheckCircle,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { formatPrice } from "@/lib/utils";
import { useCartItems, useTotalPrice } from "@/lib/store/cart-store-provider";
import { StockNotice } from "@/components/app/StockNotice";
import { useCartStock } from "@/lib/hooks/useCartStock";
import { createCheckoutSession } from "@/lib/actions/checkout";
import { ProductSizingDetails } from "@/components/app/ProductSizingDetails";
import { deliveryQuote } from "@/lib/actions/delivery";
import { CourierCitySelect } from "@/components/app/CourierCitySelect";
import { states, countries, type Quote } from "@/lib/commerce/delivery";
export function CheckoutClient({
  testMode,
  areas,
  routes,
  courier = false,
  deferred = false,
}: {
  testMode: boolean;
  areas: string[];
  routes: boolean;
  courier?: boolean;
  deferred?: boolean;
}) {
  const router = useRouter();
  const items = useCartItems();
  const subtotal = useTotalPrice();
  const stock = useCartStock(items);
  const { isLoading: isStockLoading, hasStockIssues } = stock;
  const [isPending, startTransition] = useTransition();

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postcode: "",
    country: "NG",
  });

  const [pin, setPin] = useState<{ lat: number; lng: number }>();
  const [gps, locate] = useState("");
  const attempt = useRef(0);
  const lagos = formData.country === "NG" && formData.state === "Lagos";
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [acceptedKey, accept] = useState("");
  const [retry, refresh] = useState(0);
  const { country, state, city, line1, postcode } = formData;
  const nigeriaCourier = courier && country === "NG";
  const postcodeIncomplete = nigeriaCourier && !/^\d{6}$/.test(postcode.trim());
  const [result, setResult] = useState<{
    key: string;
    quote?: Quote;
    error?: string;
  }>();
  const key = JSON.stringify({
    country,
    state,
    city,
    line1,
    postcode,
    retry,
    items,
  });
  const ready = !!(
    items.length &&
    line1.trim() &&
    city.trim() &&
    state.trim() &&
    (!courier || (postcode.trim() && !postcodeIncomplete))
  );
  useEffect(() => {
    if (!ready) return;
    let stale = false;
    const deadline = setTimeout(() => {
      stale = true;
      setResult({
        key,
        error:
          "The delivery quote took too long. Retry or contact us before paying.",
      });
    }, 30000);
    const timer = setTimeout(
      () => {
        deliveryQuote({ country, state, city, line1, postcode }, items)
          .then((r) => {
            if (!stale) setResult({ ...r, key });
          })
          .catch(() => {
            if (!stale)
              setResult({ key, error: "Delivery quote failed. Try again." });
          })
          .finally(() => clearTimeout(deadline));
      },
      courier ? 950 : 600,
    );
    return () => {
      stale = true;
      clearTimeout(timer);
      clearTimeout(deadline);
    };
  }, [key, country, state, city, line1, postcode, ready, items, courier]);
  const quote = ready && result?.key === key ? result.quote : undefined;
  const needsConsent = quote?.atDispatch && acceptedKey !== key;
  const total = subtotal + (quote?.fee || 0);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    if (
      ["line1", "state", "line2", "country", "city", "postcode"].includes(name)
    ) {
      attempt.current++;
      accept("");
      setPin(undefined);
      locate("");
    }
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "country"
        ? { state: "", city: "", postcode: "" }
        : name === "state" && country === "NG"
          ? { city: "" }
          : {}),
    }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = "Full name is required";
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Email is invalid";
    }
    if (!formData.phone.trim()) errors.phone = "Phone number is required";
    if (!formData.line1.trim()) errors.line1 = "Address is required";
    if (!formData.city.trim()) errors.city = "City is required";
    if (!formData.state.trim()) errors.state = "State/Region is required";
    if (!formData.country) errors.country = "Country is required";

    if (courier || deferred) {
      if (formData.name.trim().split(/\s+/).length < 2)
        errors.name = "Enter first and last names for delivery";
      if (!/^\+[1-9]\d{7,14}$/.test(formData.phone.replace(/[()\s.-]/g, "")))
        errors.phone = "Include the country code, e.g. +234";
      if (courier && !formData.postcode.trim())
        errors.postcode = "Enter a delivery postcode";
      else if (postcodeIncomplete)
        errors.postcode = "Enter a six-digit postcode";
    }
    setFormErrors(errors);
    const firstError = Object.keys(errors)[0];
    if (firstError) document.getElementById(firstError)?.focus();
    return Object.keys(errors).length === 0;
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);

    if (!validateForm()) {
      toast.error("Form Validation Failed", {
        description: "Please fill in all required delivery details.",
      });
      return;
    }

    if (!quote || needsConsent || isPending || isStockLoading || hasStockIssues)
      return;
    startTransition(async () => {
      try {
        const result = await createCheckoutSession(
          items,
          { ...formData, dropoff: pin },
          quote.fee,
          quote.service,
          quote.atDispatch && acceptedKey === key,
        );
        if (result.success && result.url) {
          // Redirect to gateway checkout url
          router.push(result.url);
        } else {
          const errMsg = result.error ?? "Checkout failed";
          setPaymentError(errMsg);
          refresh((n) => n + 1);
          toast.error("Checkout Error", {
            description: errMsg,
          });
        }
      } catch {
        const message =
          "We couldn’t open payment. Check your connection and order history before trying again.";
        setPaymentError(message);
        toast.error(message);
      }
    });
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <ShoppingBag className="mx-auto h-16 w-16 text-zinc-300 dark:text-zinc-600" />
          <h1 className="mt-6 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Your cart is empty
          </h1>
          <p className="mt-2 text-zinc-500 dark:text-zinc-400">
            Add some items to your cart before checking out.
          </p>
          <Button asChild className="mt-8">
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <Link
            href="/shop"
            className="inline-flex items-center text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Shop
          </Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Checkout
          </h1>
        </div>
        <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50/50 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:border-emerald-950/30 dark:bg-emerald-950/20 dark:text-emerald-300">
          <CheckCircle className="h-4 w-4 text-emerald-600" />
          Checkout with Paystack
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left Column: Form */}
        <form
          onSubmit={handleCheckoutSubmit}
          className="lg:col-span-7 space-y-6"
        >
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm dark:border-zinc-800/80 dark:bg-zinc-950/60 backdrop-blur-sm">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 mb-6 border-b border-zinc-100 dark:border-zinc-800/60 pb-4">
              <Truck className="h-5 w-5 text-zinc-500" />
              Delivery Details
            </h2>

            <div className="space-y-4">
              {/* Name & Email */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor="name"
                    className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="John Doe"
                    autoComplete="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`rounded-lg ${formErrors.name ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  />
                  {formErrors.name && (
                    <p className="text-xs text-red-500 font-medium">
                      {formErrors.name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="email"
                    className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    Email Address <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="john@example.com"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`rounded-lg ${formErrors.email ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  />
                  {formErrors.email && (
                    <p className="text-xs text-red-500 font-medium">
                      {formErrors.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <Label
                  htmlFor="phone"
                  className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Phone Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="+234 80 1234 5678"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className={`rounded-lg ${formErrors.phone ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                />
                {formErrors.phone && (
                  <p className="text-xs text-red-500 font-medium">
                    {formErrors.phone}
                  </p>
                )}
              </div>

              {/* Address Lines */}
              <div className="space-y-2">
                <Label
                  htmlFor="line1"
                  className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Street Address <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="line1"
                  name="line1"
                  type="text"
                  placeholder={
                    nigeriaCourier
                      ? "House number, street and neighbourhood"
                      : "Street and number"
                  }
                  autoComplete="address-line1"
                  value={formData.line1}
                  onChange={handleInputChange}
                  className={`rounded-lg ${formErrors.line1 ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                />
                {formErrors.line1 && (
                  <p className="text-xs text-red-500 font-medium">
                    {formErrors.line1}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="line2"
                  className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Apartment, Suite, Unit, etc.{" "}
                  <span className="text-zinc-400">(Optional)</span>
                </Label>
                <Input
                  id="line2"
                  name="line2"
                  type="text"
                  placeholder="Apartment 4B"
                  autoComplete="address-line2"
                  value={formData.line2}
                  onChange={handleInputChange}
                  className="rounded-lg"
                />
              </div>

              {/* Country, State, City, Postcode */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor="country"
                    className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    Country <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="country"
                    name="country"
                    value={formData.country}
                    onChange={handleInputChange}
                    autoComplete="country"
                    className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 dark:border-zinc-800 dark:bg-zinc-950 dark:ring-offset-zinc-950 dark:focus-visible:ring-zinc-300"
                  >
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.country && (
                    <p className="text-xs text-red-500 font-medium">
                      {formErrors.country}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="state"
                    className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    State / Region <span className="text-red-500">*</span>
                  </Label>
                  {formData.country === "NG" ? (
                    <select
                      id="state"
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      autoComplete="address-level1"
                      className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 dark:border-zinc-800 dark:bg-zinc-950 dark:ring-offset-zinc-950 dark:focus-visible:ring-zinc-300"
                    >
                      <option value="">Select State</option>
                      {states.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id="state"
                      name="state"
                      type="text"
                      placeholder="e.g. Greater Accra"
                      autoComplete="address-level1"
                      value={formData.state}
                      onChange={handleInputChange}
                      className={`rounded-lg ${formErrors.state ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    />
                  )}
                  {formErrors.state && (
                    <p className="text-xs text-red-500 font-medium">
                      {formErrors.state}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor="city"
                    className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    {lagos && !courier ? "Neighbourhood" : "City"}{" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  {nigeriaCourier ? (
                    <CourierCitySelect
                      state={state}
                      value={city}
                      onChange={handleInputChange}
                    />
                  ) : lagos && !routes && !deferred ? (
                    <select
                      id="city"
                      name="city"
                      className="flex h-10 w-full rounded-lg border px-3 text-sm bg-background"
                      value={city}
                      onChange={handleInputChange}
                    >
                      <option value="">Choose neighbourhood</option>
                      {areas.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id="city"
                      list={lagos ? "lagos-areas" : undefined}
                      name="city"
                      type="text"
                      placeholder="Ikeja"
                      autoComplete="address-level2"
                      value={formData.city}
                      onChange={handleInputChange}
                      className={`rounded-lg ${formErrors.city ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    />
                  )}
                  {lagos && !courier && (
                    <>
                      <datalist id="lagos-areas">
                        {areas.map((a) => (
                          <option key={a} value={a} />
                        ))}
                      </datalist>
                      <p className="text-xs">
                        {deferred ? (
                          "Enter your neighbourhood, e.g. Ifako-Gbagada."
                        ) : (
                          <>
                            Select your exact area, e.g. Lekki Phase 1 or Ajah.{" "}
                            <Link href="/contact" className="underline">
                              Area missing? Request a rate.
                            </Link>
                          </>
                        )}
                      </p>
                    </>
                  )}
                  {formErrors.city && (
                    <p className="text-xs text-red-500 font-medium">
                      {formErrors.city}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="postcode"
                    className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    Postcode / ZIP {courier ? "(required)" : "(optional)"}
                  </Label>
                  <Input
                    id="postcode"
                    name="postcode"
                    type="text"
                    inputMode={nigeriaCourier ? "numeric" : "text"}
                    placeholder={nigeriaCourier ? "6 digits" : "Postcode"}
                    autoComplete="postal-code"
                    value={formData.postcode}
                    onChange={handleInputChange}
                    className={`rounded-lg ${formErrors.postcode ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  />
                  {(formErrors.postcode ||
                    (postcodeIncomplete && postcode.length > 0)) && (
                    <p className="text-xs text-red-500 font-medium">
                      {formErrors.postcode ||
                        "Enter the six-digit postcode for this address."}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-2 rounded-xl border p-4 mt-4 text-sm">
            {courier && (
              <p className="mb-3">
                Terminal Africa checks your delivery address and parcel for
                pickup rates. Include your country code. International orders
                may incur duties or other fees on arrival.
              </p>
            )}
            <p className="font-semibold">Arrival updates · optional</p>
            <p>
              Only share if you’re at the delivery address. We’ll store a
              rounded location to show when a participating rider is nearby.
              Your typed address sets the fare.
            </p>
            <button
              type="button"
              className="underline underline-offset-4 font-medium"
              disabled={gps === "Locating…"}
              onClick={() => {
                if (pin) {
                  setPin(undefined);
                  locate("");
                  return;
                }
                const id = ++attempt.current;
                const fail = () => {
                  if (id === attempt.current)
                    locate(
                      "Unable to get a precise location. You can still order and track delivery.",
                    );
                };
                if (!navigator.geolocation) return fail();
                locate("Locating…");
                navigator.geolocation.getCurrentPosition(
                  ({ coords: c }) => {
                    if (id !== attempt.current) return;
                    if (c.accuracy > 150) return fail();
                    setPin({
                      lat: +c.latitude.toFixed(3),
                      lng: +c.longitude.toFixed(3),
                    });
                    locate("Delivery location set for this order.");
                  },
                  fail,
                  { enableHighAccuracy: true, timeout: 12000 },
                );
              }}
            >
              {pin ? "Remove location" : "Use current location"}
            </button>
            <p role="status">{gps}</p>
          </div>
        </form>

        {/* Right Column: Order & Pricing Summary */}
        <div className="lg:col-span-5 space-y-6">
          <div className="sticky top-24 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm dark:border-zinc-800/80 dark:bg-zinc-950/60 backdrop-blur-sm">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-4 pb-2 border-b border-zinc-100 dark:border-zinc-800/60">
              Payment Summary
            </h2>

            {/* Cart Items List */}
            <div className="max-h-48 overflow-y-auto mb-4 divide-y divide-zinc-100 dark:divide-zinc-800/60 pr-1">
              {items.map((item) => (
                <div key={item.lineId} className="py-3 flex items-center gap-3">
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-contain"
                        sizes="40px"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[8px] text-zinc-400">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                      {item.name}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      Qty: {item.quantity} · {formatPrice(item.price)} each
                    </p>
                    {item.heightCm && (
                      <p className="text-xs">Height {item.heightCm} cm</p>
                    )}
                    {item.customization && (
                      <p className="text-xs">
                        {item.alphaSize ? "Made to order" : "Ready to wear"} ·
                        dye patterns may vary
                      </p>
                    )}
                    {(item.sizing || item.alphaSize || item.customization) && (
                      <ProductSizingDetails
                        sizing={item.sizing}
                        alphaSize={item.alphaSize}
                        customization={item.customization}
                        className="mt-1"
                        compact
                      />
                    )}
                  </div>
                  <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            {/* Billing breakdown */}
            <div className="space-y-3 pt-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">
                  Subtotal
                </span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                  Delivery
                </span>
                <strong>
                  {quote?.atDispatch || (deferred && !quote)
                    ? "Decide when ready"
                    : quote
                      ? formatPrice(quote.fee)
                      : "Pending"}
                </strong>
              </div>
              <div
                aria-live="polite"
                className="space-y-2 rounded-xl bg-emerald-950/5 dark:bg-emerald-400/10 p-4 text-sm leading-relaxed"
              >
                <p>
                  {quote
                    ? quote.method
                    : !ready
                      ? courier
                        ? nigeriaCourier
                          ? "Enter your street, select a state and city, and add your six-digit postcode for a quote."
                          : "Enter your address and postcode for a courier quote."
                        : deferred
                          ? "Enter your address. You pay only for the clothes today. Choose delivery when your order is ready."
                          : "Enter your full delivery address for a quote."
                      : result?.key === key
                        ? result.error
                        : deferred
                          ? "Checking your order…"
                          : "Calculating delivery…"}
                </p>
                {ready && quote && !quote.atDispatch && (
                  <button
                    type="button"
                    className="underline text-sm"
                    onClick={() => refresh((n) => n + 1)}
                  >
                    Refresh rate
                  </button>
                )}
                {ready && !quote && result?.key === key && (
                  <div className="flex gap-5">
                    <button
                      type="button"
                      onClick={() => refresh((n) => n + 1)}
                      className="underline"
                    >
                      Retry
                    </button>
                    <Link href="/contact" className="underline">
                      Contact us
                    </Link>
                  </div>
                )}
                {quote && (
                  <p>
                    <strong className="block mb-2">{quote.calculation}</strong>
                    {quote.atDispatch && !!quote.estimate && (
                      <span className="block mb-2">
                        Area estimate only · {formatPrice(quote.estimate)}. The
                        actual fee may change.
                      </span>
                    )}
                    {quote.tailored ? (
                      <>
                        Your order ships together. Allow {quote.customMin}–
                        {quote.customMax} working days for tailoring
                        {quote.customMax <= 7
                          ? " (7–10 or up to 14 during busy periods)"
                          : ""}
                        .
                      </>
                    ) : (
                      <>
                        Allow about {quote.readyDays} days{" "}
                        {quote.service
                          ? "for preparation"
                          : "for local delivery"}
                        .
                      </>
                    )}{" "}
                    {quote.transit
                      ? "Courier estimate after preparation: " +
                        quote.transit +
                        "."
                      : quote.days
                        ? "Allow " + quote.days + " extra days in transit."
                        : ""}
                    {quote.service && !quote.atDispatch && (
                      <span className="mt-1 block">
                        Lowest eligible pickup rate. We check it again before
                        payment.
                      </span>
                    )}
                  </p>
                )}
                <p>
                  {quote?.atDispatch || (deferred && !quote)
                    ? "We share your contact and address with the delivery provider to get rates and arrange pickup. International duties may apply."
                    : "You pay for the pieces plus delivery."}{" "}
                  We cover Paystack processing fees. African addresses only.
                  Payments are in NGN. To pay with OPay, choose Bank, then OPay
                  if available.
                </p>
                {quote?.atDispatch && (
                  <label className="flex items-start gap-3 border-t border-emerald-700/30 pt-3 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 shrink-0 accent-emerald-800"
                      checked={acceptedKey === key}
                      onChange={(event) =>
                        accept(event.target.checked ? key : "")
                      }
                    />
                    I understand that today’s payment covers my pieces only.
                    When the parcel is ready, I’ll pay the store’s delivery
                    quote or arrange and pay my own rider.
                  </label>
                )}
                {testMode && (
                  <p className="font-bold text-amber-700">Test payments only</p>
                )}
              </div>
              <div className="border-t border-zinc-200/80 dark:border-zinc-800/80 pt-4">
                <div className="flex justify-between text-base font-bold">
                  <span className="text-zinc-900 dark:text-zinc-100">
                    {quote?.atDispatch || (deferred && !quote)
                      ? "Due today"
                      : "Total"}
                  </span>
                  <span className="text-zinc-900 dark:text-zinc-100 text-lg">
                    {quote
                      ? formatPrice(total)
                      : deferred
                        ? formatPrice(subtotal)
                        : "Awaiting quote"}
                  </span>
                </div>
              </div>
            </div>

            {/* Submit checkout */}
            <div className="mt-6">
              <Button
                onClick={handleCheckoutSubmit}
                disabled={
                  !quote ||
                  needsConsent ||
                  hasStockIssues ||
                  isStockLoading ||
                  isPending ||
                  items.length === 0
                }
                size="lg"
                className="w-full font-bold shadow-md tracking-wide active:scale-[0.98] transition-transform duration-100"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Redirecting to payment...
                  </>
                ) : (
                  <>
                    <CreditCard className="mr-2 h-5 w-5" />
                    {quote
                      ? "Pay " + formatPrice(total) + " with Paystack"
                      : deferred
                        ? "Complete delivery details"
                        : "Awaiting delivery quote"}
                  </>
                )}
              </Button>
            </div>

            {paymentError && (
              <p
                role="alert"
                className="text-xs text-red-600 dark:text-red-400 mt-2 font-medium text-center bg-red-50/50 p-2 rounded-lg border border-red-100 dark:bg-red-950/15 dark:border-red-950/30"
              >
                {paymentError}
              </p>
            )}

            <p className="mt-4 text-center text-[10px] text-zinc-400">
              By clicking, you will be redirected to Paystack&apos;s secure
              hosted checkout page.
            </p>
          </div>

          <StockNotice stock={stock} />
        </div>
      </div>
    </div>
  );
}
