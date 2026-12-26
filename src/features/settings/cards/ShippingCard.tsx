import { useFieldArray } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import SettingCard from "../components/SettingCard";
import { useSettingsContext } from "../context/SettingsContext";

export default function ShippingCard() {
  const { form } = useSettingsContext();

  const partialCodEnabled = form.watch("partialCodEnabled");

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "shippingChargeSlabs",
  });

  // Add a new shipping slab safely
  const addShippingSlab = () => {
    const slabs = form.getValues("shippingChargeSlabs") ?? [];

    if (slabs.length === 0) {
      append({
        min: 0,
        max: null,
        charge: 0,
      });
      return;
    }

    const lastIndex = slabs.length - 1;
    const last = slabs[lastIndex];

    if (!last) return;

    if (last.max === null) {
      const newMin = Number((last.min + 100).toFixed(2));

      form.setValue(
        `shippingChargeSlabs.${lastIndex}.max`,
        Number((newMin - 0.01).toFixed(2)),
        {
          shouldDirty: true,
          shouldValidate: true,
        }
      );

      append({
        min: newMin,
        max: null,
        charge: last.charge,
      });
    } else {
      const newMin = Number((last.max + 0.01).toFixed(2));

      append({
        min: newMin,
        max: null,
        charge: last.charge,
      });
    }
  };

  return (
    <SettingCard
      title="Shipping & Delivery"
      description="Configure shipping charges, delivery details and Partial COD."
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

        {/* Free Shipping */}
        <div className="space-y-2">
          <Label htmlFor="freeShippingThreshold">
            Free Shipping Above (₹)
          </Label>

          <Input
            id="freeShippingThreshold"
            type="number"
            placeholder="2000"
            {...form.register("freeShippingThreshold", {
              valueAsNumber: true,
            })}
          />
        </div>

        {/* Legacy flat charge */}
        <div className="space-y-2">
          <Label htmlFor="shippingCharge">
            Legacy Shipping Charge (₹)
          </Label>

          <Input
            id="shippingCharge"
            type="number"
            placeholder="49"
            {...form.register("shippingCharge", {
              setValueAs: (value) =>
                value === "" ? null : Number(value),
            })}
          />

          <p className="text-xs text-slate-500">
            Fallback only. Customer-facing charges use the slabs below.
          </p>
        </div>

        {/* Customer Shipping Slabs */}
        <div className="md:col-span-2 space-y-4">

          <div>
            <h4 className="text-base font-semibold text-slate-900">
              Customer Shipping Slabs
            </h4>

            <p className="mt-1 text-sm text-slate-500">
              Charges are based on cart subtotal before coupon discount.
              Free shipping above the threshold configured above overrides these charges.
            </p>
          </div>

          {fields.map((field, index) => (
            <div
              key={field.id}
              className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-4 md:grid-cols-4"
            >

              {/* Minimum Amount */}
              <div className="space-y-2">
                <Label>Minimum Amount (₹)</Label>

                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  {...form.register(
                    `shippingChargeSlabs.${index}.min`,
                    {
                      valueAsNumber: true,
                    }
                  )}
                />

                {form.formState.errors.shippingChargeSlabs?.[index]?.min && (
                  <p className="text-xs text-red-500">
                    {
                      form.formState.errors
                        .shippingChargeSlabs[index]?.min?.message
                    }
                  </p>
                )}
              </div>

              {/* Maximum Amount */}
              <div className="space-y-2">
                <Label>Maximum Amount (₹)</Label>

                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="No upper limit"
                  {...form.register(
                    `shippingChargeSlabs.${index}.max`,
                    {
                      setValueAs: (value) =>
                        value === "" || value === undefined
                          ? null
                          : Number(value),
                    }
                  )}
                />

                {form.formState.errors.shippingChargeSlabs?.[index]?.max && (
                  <p className="text-xs text-red-500">
                    {
                      form.formState.errors
                        .shippingChargeSlabs[index]?.max?.message
                    }
                  </p>
                )}
              </div>

              {/* Shipping Charge */}
              <div className="space-y-2">
                <Label>Shipping Charge (₹)</Label>

                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  {...form.register(
                    `shippingChargeSlabs.${index}.charge`,
                    {
                      valueAsNumber: true,
                    }
                  )}
                />
              </div>

              {/* Remove Slab */}
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => remove(index)}
                  disabled={fields.length === 1}
                >
                  Remove
                </Button>
              </div>

            </div>
          ))}

          {/* Add Slab */}
          <Button
            type="button"
            variant="outline"
            onClick={addShippingSlab}
          >
            + Add Shipping Slab
          </Button>

          {/* Validation Error */}
          {form.formState.errors.shippingChargeSlabs?.root?.message && (
            <p className="text-sm text-red-500">
              {form.formState.errors.shippingChargeSlabs.root.message}
            </p>
          )}

        </div>

        {/* Free Gift */}
        <div className="space-y-2">
          <Label htmlFor="freeGiftThreshold">
            Free Gift Above (₹)
          </Label>

          <Input
            id="freeGiftThreshold"
            type="number"
            placeholder="1000"
            {...form.register("freeGiftThreshold", {
              valueAsNumber: true,
            })}
          />
        </div>

        {/* Delivery Time */}
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="deliveryTime">
            Estimated Delivery Time
          </Label>

          <Select
            value={form.watch("deliveryTime")}
            onValueChange={(value) =>
              form.setValue("deliveryTime", value, {
                shouldDirty: true,
              })
            }
          >
            <SelectTrigger id="deliveryTime">
              <SelectValue placeholder="Select delivery time" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="2–4 Business Days">
                2–4 Business Days
              </SelectItem>

              <SelectItem value="3–5 Business Days">
                3–5 Business Days
              </SelectItem>

              <SelectItem value="3–7 Business Days">
                3–7 Business Days
              </SelectItem>

              <SelectItem value="5–7 Business Days">
                5–7 Business Days
              </SelectItem>

              <SelectItem value="7–10 Business Days">
                7–10 Business Days
              </SelectItem>

              <SelectItem value="10–15 Business Days">
                10–15 Business Days
              </SelectItem>

              <SelectItem value="Custom">
                Custom
              </SelectItem>
            </SelectContent>
          </Select>

          <p className="text-xs text-slate-500">
            This information will be displayed on product pages and checkout.
          </p>
        </div>

        {/* Shipping Note */}
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="shippingNote">
            Shipping Note
          </Label>

          <Textarea
            id="shippingNote"
            rows={4}
            placeholder="Orders are dispatched within 24–48 hours. Delivery usually takes 3–7 business days."
            {...form.register("shippingNote")}
          />
        </div>

        {/* Partial COD */}
        <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-slate-50 p-6">

          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-base font-semibold text-slate-900">
                Partial COD
              </h4>

              <p className="mt-1 text-sm text-slate-500">
                Collect an advance payment online and the remaining amount on delivery.
              </p>
            </div>

            <Switch
              checked={partialCodEnabled}
              onCheckedChange={(checked) =>
                form.setValue("partialCodEnabled", checked, {
                  shouldDirty: true,
                })
              }
            />
          </div>

          {partialCodEnabled && (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">

              {/* Advance Amount */}
              <div className="space-y-2">
                <Label htmlFor="partialCodAmount">
                  Advance Payment (₹)
                </Label>

                <Input
                  id="partialCodAmount"
                  type="number"
                  placeholder="199"
                  {...form.register("partialCodAmount", {
                    valueAsNumber: true,
                  })}
                />

                <p className="text-xs text-slate-500">
                  Customers must pay this amount online before the order is confirmed.
                </p>
              </div>

              {/* Minimum Order */}
              <div className="space-y-2">
                <Label htmlFor="partialCodMinOrder">
                  Minimum Order Value (₹)
                </Label>

                <Input
                  id="partialCodMinOrder"
                  type="number"
                  placeholder="999"
                  {...form.register("partialCodMinOrder", {
                    valueAsNumber: true,
                  })}
                />

                <p className="text-xs text-slate-500">
                  Partial COD will only be available for orders above this amount.
                </p>
              </div>

            </div>
          )}

        </div>

      </div>
    </SettingCard>
  );
}