import "server-only";
import { database } from "./database";
import { adminSettingsSchema } from "@/domain/admin";

export async function readSettings(organizationId:string){
  const {data,error}=await database().from("organization_settings").select("settings,revision").eq("organization_id",organizationId).maybeSingle();
  if(error)throw new Error("Organization settings could not be loaded.");
  return {settings:adminSettingsSchema.parse(data?.settings??{}),revision:data?.revision??0};
}
