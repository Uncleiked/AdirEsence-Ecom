import { FeedbackForm } from "@/components/admin/FeedbackForm";
import { inYards, yardsLeft } from "@/lib/commerce/yardage";
import { requireAdminAccess } from "@/sanity/lib/auth";
import { fabricInventory } from "@/lib/commerce/inventory";
import type { FabricMaterial } from "@/lib/customization/fabrics";
import {
  updateCloth,
  addFabric,
  renameFabric,
  setClothVisibility,
} from "@/lib/actions/operations";
import {
  field,
  Ops,
  panel,
  primary,
  Revision,
} from "@/components/admin/Operations";
export default async function Fabrics() {
  await requireAdminAccess();
  const { materials, patterns } = await fabricInventory();
  const active = patterns.filter((p) => p.enabled);
  const count = materials.filter((m) => m.enabled && m.pattern?.enabled).length;
  const hidden = patterns.filter((p) => !p.enabled);
  return (
    <Ops
      title="Fabric inventory"
      copy="Set the cost of a full bundle for each colour. Enter remaining stock in yards or metres for each dye. Set yards per garment, sewing, packaging and target gross margin in Inventory."
    >
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <p>
          <b>{active.length}</b>{" "}
          {active.length === 1 ? "material" : "materials"} · <b>{count}</b>{" "}
          {count === 1 ? "colour" : "colours"}
        </p>
        <a href="/api/admin/export?report=fabrics" className={primary} download>
          Download Excel
        </a>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <FeedbackForm
          success="Fabric added."
          resetOnSuccess
          action={addFabric}
          className={panel}
        >
          <h2 className="font-semibold">New material</h2>
          <label className="block">
            Resist technique
            <select className={field} name="technique">
              <option value="Batik">Batik · wax</option>
              <option value="Oniko">Oniko · tied</option>
              <option value="Alabere">Alabere · stitched</option>
              <option value="Eleko">Eleko · starch paste</option>
              <option value="Adire">Other Adire</option>
            </select>
          </label>
          <label className="block">
            Cloth and design
            <input
              name="fabric"
              className={field}
              placeholder="Cotton · crackle"
              minLength={2}
              maxLength={70}
              required
            />
          </label>
          <button className={primary}>Add material</button>
        </FeedbackForm>
        <FeedbackForm
          success="Fabric colour and balance saved."
          action={updateCloth}
          className={panel}
        >
          <h2 className="font-semibold">New colour</h2>
          <label className="block">
            Material
            <select name="patternId" className={field} required>
              {active.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <label>
              Colour name
              <input
                name="colorName"
                className={field}
                minLength={2}
                maxLength={60}
                required
              />
            </label>
            <label>
              Chip
              <input type="color" name="colorHex" className="block h-10" />
            </label>
          </div>
          <Balance />
          <button disabled={!active.length} className={primary}>
            Add colour
          </button>
        </FeedbackForm>
      </div>
      {active.map((p) => {
        const rows = materials.filter((m) => m.pattern?._id === p._id);
        const live = rows.filter((m) => m.enabled);
        const removed = rows.filter((m) => !m.enabled);
        return (
          <details key={p._id} className={panel}>
            <summary className="cursor-pointer font-semibold">
              {p.name} · {live.length}{" "}
              {live.length === 1 ? "colour" : "colours"} ·{" "}
              {Number(
                live.reduce((sum, m) => sum + yardsLeft(m), 0).toFixed(2),
              )}{" "}
              yd
            </summary>
            <div className="flex flex-wrap gap-3 items-end">
              <FeedbackForm
                success="Fabric name saved."
                action={renameFabric}
                className="flex flex-wrap flex-1 gap-2 items-end"
              >
                <Revision row={p} />
                <label className="grow">
                  Material name
                  <input
                    name="name"
                    required
                    minLength={2}
                    maxLength={100}
                    className={field}
                    defaultValue={p.name}
                  />
                </label>
                <button className={primary}>Rename</button>
              </FeedbackForm>
              <Visibility row={p} material />
            </div>
            {live.map((m) => (
              <div
                key={m._id}
                className="flex flex-wrap items-end gap-3 border-t pt-4"
              >
                <FeedbackForm
                  success="Fabric colour and balance saved."
                  className="flex grow flex-wrap gap-3 items-end"
                  action={updateCloth}
                >
                  <Revision row={m} />
                  <input type="hidden" name="patternId" value={p._id} />
                  <label className="grow">
                    Colour name
                    <input
                      className={field}
                      name="colorName"
                      minLength={2}
                      maxLength={60}
                      required
                      defaultValue={m.colorName}
                    />
                  </label>
                  <label>
                    Chip
                    <input
                      type="color"
                      name="colorHex"
                      className="block h-10"
                      defaultValue={m.colorHex}
                    />
                  </label>
                  <Balance m={m} />
                  <button className={primary}>Save</button>
                </FeedbackForm>
                <Visibility row={m} />
              </div>
            ))}
            {!live.length && (
              <p>No active colours. Add a colour above or restore one here.</p>
            )}
            {removed.length > 0 && (
              <details className="border-t pt-3">
                <summary className="cursor-pointer">
                  Removed colours ({removed.length})
                </summary>
                {removed.map((m) => (
                  <div
                    key={m._id}
                    className="flex flex-wrap justify-between items-center gap-3"
                  >
                    <span>
                      {m.colorName} · {yardsLeft(m)} yd · {m.stockMeters || 0} m
                    </span>
                    <Visibility row={m} />
                  </div>
                ))}
              </details>
            )}
          </details>
        );
      })}
      {!!hidden.length && (
        <details className={panel}>
          <summary className="cursor-pointer font-semibold">
            Removed materials ({hidden.length})
          </summary>
          {hidden.map((p) => (
            <div
              key={p._id}
              className="flex justify-between items-center flex-wrap gap-3"
            >
              <span>{p.name}</span>
              <Visibility row={p} material />
            </div>
          ))}
        </details>
      )}
    </Ops>
  );
}
function Visibility({
  row,
  material = false,
}: {
  row: { _id: string; _rev: string; enabled: boolean };
  material?: boolean;
}) {
  return (
    <FeedbackForm
      success="Fabric availability updated."
      action={setClothVisibility}
    >
      <Revision row={row} />
      <input
        name="kind"
        type="hidden"
        value={material ? "fabricPattern" : "fabricMaterial"}
      />
      <button
        type="submit"
        name="intent"
        value={row.enabled ? "remove" : "restore"}
        className={
          "py-2 font-semibold underline underline-offset-4 " +
          (row.enabled
            ? "text-rose-700 dark:text-rose-400"
            : "text-emerald-700 dark:text-emerald-400")
        }
      >
        {row.enabled ? "Remove" : "Restore"} {material ? "material" : "colour"}
      </button>
    </FeedbackForm>
  );
}
function Balance({
  m,
}: {
  m?: FabricMaterial & { bundleYards?: number; bundlePrice?: number };
}) {
  return (
    <div className="grid w-full gap-3 grid-cols-2 sm:grid-cols-3">
      <label>
        Stock left
        <input
          className={field}
          type="number"
          min={0}
          max={100000}
          step="0.01"
          name="balance"
          defaultValue={
            m && (m.stockMeters || 0) > 0 && !inYards(m)
              ? (m.stockMeters ?? 0)
              : m
                ? yardsLeft(m)
                : 0
          }
          required
        />
      </label>
      <label>
        Stock unit
        <select
          className={field}
          name="stockUnit"
          defaultValue={
            m && (m.stockMeters || 0) > 0 && !inYards(m) ? "m" : "yd"
          }
        >
          <option value="yd">Yards</option>
          <option value="m">Metres</option>
        </select>
      </label>
      <label>
        Bundle (yd)
        <input
          className={field}
          type="number"
          min="0.01"
          max="1000"
          step="0.01"
          name="bundleYards"
          defaultValue={m?.bundleYards ?? 6}
          required
        />
      </label>
      <label className="col-span-2 sm:col-span-1">
        Bundle cost (₦)
        <input
          className={field}
          type="number"
          min={1}
          max={100000000}
          name="bundlePrice"
          placeholder="e.g. 24000"
          defaultValue={m?.bundlePrice}
          required
        />
      </label>
      <p className="col-span-full text-sm text-muted-foreground">
        Stock left is the balance in your chosen unit. Enter bundle length in
        yards and the price of the whole bundle separately.
        {m && !m.bundlePrice && " Add a cost to enable custom pricing."}
      </p>
    </div>
  );
}
