import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { OWNER } from "@/sanity/lib/auth";
import { writeClient } from "@/sanity/lib/client";
export const teamId = "operations.tailors";
export async function team() {
  const doc = await writeClient.getDocument<{ emails: string[] }>(teamId);
  return { rev: doc?._rev || "", emails: doc?.emails || [] };
}
export async function tailorAccess() {
  const user = await currentUser();
  const emails =
    user?.emailAddresses
      .filter((e) => e.verification?.status === "verified")
      .map((e) => e.emailAddress.trim().toLowerCase()) || [];
  if (!emails.length) return false;
  if (emails.includes(OWNER)) return true;
  const allow = await team();
  return allow.emails.some((e) => emails.includes(e));
}
export const customLine =
  'fulfilment=="custom" || (!defined(fulfilment) && defined(customization.materialId))';
export const pendingWork =
  '_type=="order" && status=="paid" && !defined(packageStage) && count(items[' +
  customLine +
  "])>0";
