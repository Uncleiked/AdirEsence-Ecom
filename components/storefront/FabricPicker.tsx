"use client";
import { useProductCustomization } from "./ProductCustomization";
import { productTexturePath } from "@/lib/product-texture";
import Image from "./SanityImage";
import { GarmentPreview } from "./GarmentPreview";
import { StockBadge } from "@/components/app/StockBadge";
import { materialCapacity } from "@/lib/customization/fabrics";
import { PATTERN_SELECTION_ENABLED as SHOW_PATTERN_SELECTOR } from "@/lib/customization/features";

export function ProductAvailability({
  productId,
  stock,
  price,
}: {
  productId: string;
  stock: number;
  price: number;
}) {
  const state = useProductCustomization();
  if (price <= 0)
    return (
      <p className="sf-size-help">
        New design · contact us for pricing and availability
      </p>
    );
  if (state?.choice)
    return (
      <p className="sf-size-help">
        {state.previewStatus === "loading"
          ? "Updating your design"
          : state.capacity > 0
            ? "Made to order in your chosen fabric"
            : "Chosen fabric currently unavailable"}
      </p>
    );
  return <StockBadge productId={productId} stock={stock} />;
}

export function FabricPicker() {
  const state = useProductCustomization();
  if (!state?.product.customizationEnabled) return null;
  const { materials, product, selection, choice, choose } = state;
  const patterns = [
    ...new Map(
      materials
        .filter((m) => m.pattern?.enabled && m.pattern.textureUrl)
        .map((m) => [m.pattern!._id, m.pattern!]),
    ).values(),
  ];
  const colors = [
    ...new Map(
      materials.map((m) => [
        m.colorHex.toLowerCase(),
        { hex: m.colorHex, name: m.colorName },
      ]),
    ).values(),
  ];
  const patternId =
    (SHOW_PATTERN_SELECTOR ? choice?.patternId : undefined) ||
    product.previewPatternId ||
    patterns[0]?._id;
  const colorHex =
    choice?.colorHex ||
    product.originalColorHex ||
    colors.find((c) => c.name === "Blue")?.hex ||
    colors[0]?.hex;
  const unavailable =
    !!choice && state.capacity === 0 && state.previewStatus !== "loading";
  return (
    <section className="sf-fabric-picker" aria-label="Choose your fabric">
      <div className="sf-fabric-heading">
        <h2>Choose your colour.</h2>
        <button
          type="button"
          className="sf-link"
          onClick={state.reset}
          disabled={!state.interactive}
        >
          Reset photograph
        </button>
      </div>
      <p className="sf-size-help">
        Preview a different dye colour. The original pattern and white resist
        marks stay in place.
      </p>
      {state.imageSource && (
        <div
          className="sf-fabric-mobile-preview"
          aria-label="Your design preview"
        >
          {selection ? (
            <GarmentPreview
              source={state.imageSource}
              selection={selection}
              alt={`${product.name}, ${selection.patternName}, ${selection.colorName}`}
              resolution={600}
            />
          ) : (
            <Image
              src={state.imageSource}
              alt={product.name || "Original garment"}
              fill
              sizes="100vw"
              className="object-contain"
            />
          )}
        </div>
      )}
      {SHOW_PATTERN_SELECTOR && (
        <fieldset disabled={!state.interactive}>
          <legend>
            Pattern{" "}
            <span>{patterns.find((p) => p._id === patternId)?.name}</span>
          </legend>
          <div className="sf-pattern-options">
            {patterns.map((pattern) => (
              <button
                type="button"
                key={pattern._id}
                aria-pressed={patternId === pattern._id}
                onClick={() => choose(pattern._id, colorHex)}
                className="sf-pattern-choice"
              >
                <span
                  className="sf-pattern-swatch"
                  style={{
                    backgroundImage: `url("${productTexturePath(pattern.textureUrl)}")`,
                  }}
                  aria-hidden="true"
                />
                <span>{pattern.name}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset disabled={!state.interactive}>
        <legend>
          Dye colour <span>{selection?.colorName || "As photographed"}</span>
        </legend>
        <div
          className="sf-colour-options"
          role="radiogroup"
          aria-label="Dye colour"
          onKeyDown={(event) => {
            const buttons = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>(
                '[role="radio"]',
              ),
            );
            const index = buttons.indexOf(event.target as HTMLButtonElement);
            let next = index;
            if (event.key === "ArrowRight" || event.key === "ArrowDown")
              next = (index + 1) % buttons.length;
            else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
              next = (index - 1 + buttons.length) % buttons.length;
            else if (event.key === "Home") next = 0;
            else if (event.key === "End") next = buttons.length - 1;
            else return;
            event.preventDefault();
            buttons[next]?.click();
            buttons[next]?.focus();
          }}
        >
          {!product.originalColorHex && (
            <button
              type="button"
              role="radio"
              aria-checked={!choice}
              tabIndex={!choice ? 0 : -1}
              onClick={state.reset}
              className="sf-colour-choice sf-colour-original"
            >
              <span aria-hidden="true">↺</span>
              <span>Original</span>
            </button>
          )}
          {colors.map((color, index) => {
            const material = materials.find(
              (m) =>
                m.pattern?._id === patternId &&
                m.colorHex.toLowerCase() === color.hex.toLowerCase(),
            );
            const original =
              patternId === product.previewPatternId &&
              color.hex.toLowerCase() ===
                product.originalColorHex?.toLowerCase() &&
              (product.stock || 0) > 0;
            const available =
              original || materialCapacity(material, product) > 0;
            const selected =
              (choice
                ? choice.colorHex
                : product.originalColorHex
              )?.toLowerCase() === color.hex.toLowerCase();
            return (
              <button
                type="button"
                role="radio"
                key={color.hex}
                aria-checked={selected}
                tabIndex={
                  selected ||
                  (index === 0 &&
                    !!product.originalColorHex &&
                    !colors.some(
                      (c) =>
                        c.hex.toLowerCase() ===
                        (
                          choice?.colorHex || product.originalColorHex
                        )?.toLowerCase(),
                    ))
                    ? 0
                    : -1
                }
                aria-label={`${color.name}${available ? "" : " — fabric unavailable"}`}
                onClick={() => choose(patternId, color.hex)}
                className="sf-colour-choice"
                data-unavailable={!available}
              >
                <span
                  className="sf-colour-dot"
                  style={{ backgroundColor: color.hex }}
                  aria-hidden="true"
                />
                <span>{color.name}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <div
        className="sf-fabric-notice"
        data-unavailable={unavailable || !state.confirmed}
        role="status"
        aria-live="polite"
      >
        {!state.confirmed ? (
          <>
            <p>Fabric availability couldn’t be confirmed. Please try again.</p>
            <button type="button" className="sf-link" onClick={state.retry}>
              Check availability
            </button>
          </>
        ) : state.previewStatus === "error" ? (
          <p>
            The design preview couldn’t load. Choose another option or reset the
            photograph.
          </p>
        ) : state.previewStatus === "loading" ? (
          <p>Updating your design…</p>
        ) : unavailable ? (
          <p>
            This colour is currently unavailable for this piece. You can preview
            it, or choose another colour.
          </p>
        ) : selection ? (
          <p>
            {selection.patternName} in {selection.colorName.toLowerCase()} is
            available to make for you.
          </p>
        ) : (
          <p>You’re viewing the original piece as photographed.</p>
        )}
      </div>
      <p className="sf-size-help">Colour preview. Hand-dyed shades can vary.</p>
    </section>
  );
}
