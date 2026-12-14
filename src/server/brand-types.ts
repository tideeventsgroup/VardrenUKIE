/** Type-only mirror of the server's public brand shape, so client code never imports server-only modules. */
import type { BrandConfig, Plan } from "@/domain/brand";
export type PublicBrand = {
  version: number; plan: Plan; appName: string; tagline: string; colours: BrandConfig["colours"]; font: BrandConfig["font"];
  logos: { light: string; dark: string; icon: string; favicon: string }; login: BrandConfig["login"]; showPoweredByVardren: boolean;
  support: BrandConfig["support"]; legal: BrandConfig["legal"]; labels: BrandConfig["labels"]; documents: BrandConfig["documents"]; emails: BrandConfig["emails"];
  client: { name: string; logo: string; primary: string; message: string };
};
