import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { OWNER, requireAdminAccess } from "@/sanity/lib/auth";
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
  'fulfilment=="custom" || defined(customization.materialId)';
export const pendingWork =
  '_type=="order" && status=="paid" && !defined(packageStage) && count(items[' +
  customLine +
  "])>0";
export type RequestRow = {
  _id: string;
  _rev: string;
  createdAt: string;
  state: string;
  productName: string;
  alphaSize?: string;
  heightCm?: number;
  fabric: string;
  reply?: string;
  slug?: string;
  productId: string;
  materialId?: string;
};
export async function requests(mine?: string) {
  if (!mine) await requireAdminAccess();
  return writeClient.fetch<RequestRow[]>(
    `*[_type=="pieceRequest" && ($mine==""||userId==$mine)]|order(createdAt desc){_id,_rev,createdAt,state,productName,alphaSize,heightCm,fabric,reply,productId,materialId,"slug":*[_type=="product" && _id==^.productId && catalogVisible!=false][0].slug.current}`,
    { mine: mine || "" },
    { cache: "no-store" },
  );
}
