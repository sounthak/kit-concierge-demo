import { deliveryRules, policies } from "../app/data/policies";

export async function getDeliveryEstimate({ postcode }: { postcode: string }) {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const normalizedPostcode = postcode.trim().toUpperCase();
  const postcodeArea = normalizedPostcode.match(/^([A-Z]{1,2})(?=\d)/)?.[1];

  if (!postcodeArea) {
    return {
      valid: false,
      postcode: normalizedPostcode,
      message: "Please provide a valid UK postcode to check delivery timing.",
    };
  }

  const remote = (deliveryRules.remotePostcodeAreas as readonly string[]).includes(postcodeArea);
  const extraDays = remote ? deliveryRules.remoteExtraDays : 0;
  const minDays = deliveryRules.dispatchDays.min + deliveryRules.transitDays.min + extraDays;
  const maxDays = deliveryRules.dispatchDays.max + deliveryRules.transitDays.max + extraDays;
  const deliveryPolicy = policies.find((policy) => policy.title === "Delivery");

  return {
    valid: true,
    postcode: normalizedPostcode,
    remote,
    additionalWorkingDays: extraDays,
    dispatch: `${deliveryRules.dispatchDays.min}–${deliveryRules.dispatchDays.max} working days`,
    transit: `${deliveryRules.transitDays.min + extraDays}–${deliveryRules.transitDays.max + extraDays} working days after dispatch`,
    total: `${minDays}–${maxDays} working days`,
    policy: deliveryPolicy?.content,
  };
}