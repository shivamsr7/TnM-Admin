import { z } from "zod";
const shippingChargeSlabSchema = z.object({
  min: z.number().finite().min(0),
  max: z.number().finite().min(0).nullable(),
  charge: z.number().finite().min(0),
});

const defaultShippingChargeSlabs = [
  { min: 0, max: 698.99, charge: 99 },
  { min: 699, max: 999, charge: 79 },
  { min: 1000, max: 1599, charge: 59 },
  { min: 1600, max: null, charge: 29 },
];
export const storeSettingsSchema = z.object({
  // Store Information
  storeName: z.string().min(2, "Store name is required"),
  storeDescription: z.string().optional(),

  // Regional
  currency: z.string().min(1),
  currencySymbol: z.string().min(1),
  timezone: z.string().min(1),
  language: z.string().min(1),
  dateFormat: z.string().min(1),
  timeFormat: z.string().min(1),

  // Branding
  logo: z.string().nullable().optional(),
  favicon: z.string().nullable().optional(),

  // Contact
  supportEmail: z.string().email().optional().or(z.literal("")),
  businessEmail: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  address: z.string().optional(),

  // Social
  instagram: z.string().optional(),
  facebook: z.string().optional(),
  youtube: z.string().optional(),
  pinterest: z.string().optional(),
  twitter: z.string().optional(),
  linkedin: z.string().optional(),

  // Shipping
  freeShippingThreshold: z.number().nullable(),
  freeGiftThreshold: z.number().nullable(),
  shippingCharge: z.number().nullable(),
    shippingChargeSlabs: z
    .array(shippingChargeSlabSchema)
    .min(1, "At least one shipping slab is required")
    .superRefine((slabs, ctx) => {
      if (slabs[0]?.min !== 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [0, "min"],
          message: "The first slab must start at ₹0",
        });
      }

      slabs.forEach((slab, index) => {
        const isLast = index === slabs.length - 1;

        if (slab.max !== null && slab.max < slab.min) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index, "max"],
            message: "Maximum must be greater than or equal to minimum",
          });
        }

        if (!isLast && slab.max === null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index, "max"],
            message: "Only the last slab can have an unlimited maximum",
          });
        }

        if (isLast && slab.max !== null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index, "max"],
            message: "The last slab must have no upper limit",
          });
        }

        if (index > 0) {
          const previous = slabs[index - 1];
          const expectedMin =
            previous.max === null
              ? null
              : Number((previous.max + 0.01).toFixed(2));

          if (
            expectedMin === null ||
            Math.abs(slab.min - expectedMin) > 0.000001
          ) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [index, "min"],
              message: "Slabs must be consecutive, without gaps or overlaps",
            });
          }
        }
      });
    })
    .default(defaultShippingChargeSlabs),
  codEnabled: z.boolean(),
deliveryTime: z.string().default(""),

shippingNote: z.string().default(""),

partialCodEnabled: z.boolean().default(false),

partialCodAmount: z
  .number()
  .nullable()
  .default(null),
  partialCodMinOrder: z
  .number()
  .nullable()
  .default(null),
// Payment
razorpayEnabled: z.boolean().default(true),

codAvailable: z.boolean().default(false),

razorpayMode: z
  .enum(["test", "live"])
  .default("test"),

razorpayKeyId: z.string().default(""),

paymentSuccessMessage: z
  .string()
  .default("Payment completed successfully."),

paymentFailureMessage: z
  .string()
  .default("Payment failed. Please try again."),

  // Spin Wheel
spinEnabled: z.boolean().default(true),

showSpinCard: z.boolean().default(true),

spinCooldownHours: z
  .number()
  .min(1)
  .max(168)
  .default(24),

spinMaintenanceMessage: z
  .string()
  .default(
    "The Spin Wheel is temporarily unavailable."
  ),
// SEO
seoTitle: z.string().default(""),

seoDescription: z.string().default(""),

seoKeywords: z.string().default(""),

canonicalUrl: z.string().default(""),

robots: z.string().default("index,follow"),

googleSiteVerification: z.string().default(""),

bingSiteVerification: z.string().default(""),

defaultOgImage: z.string().default(""),

twitterCard: z
  .enum(["summary", "summary_large_image"])
  .default("summary_large_image"),
});

export type StoreSettingsFormValues =
  z.input<typeof storeSettingsSchema>;