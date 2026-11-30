import { type SchemaTypeDefinition } from "sanity";

import { categoryType } from "./categoryType";
import { customerType } from "./customerType";
import { orderType } from "./orderType";
import { productType } from "./productType";
import { siteSettingsType } from "./siteSettingsType";
import { sequenceType } from "./sequenceType";
import { aboutType } from "./aboutType";
import { heroType } from "./heroType";
import { featureType } from "./featureType";
import { storefrontType } from "./storefrontType";
import { customerCareType } from "./customerCareType";
import { fabricPatternType } from "./fabricPatternType";
import { fabricMaterialType } from "./fabricMaterialType";
import { fabricSelectionType } from "./fabricSelectionType";

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [
    categoryType,
    fabricPatternType,
    fabricMaterialType,
    fabricSelectionType,
    customerType,
    productType,
    orderType,
    siteSettingsType,
    sequenceType,
    aboutType,
    heroType,
    featureType,
    storefrontType,
    customerCareType,
  ],
};
