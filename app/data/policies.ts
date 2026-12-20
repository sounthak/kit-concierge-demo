export const deliveryRules = {
  dispatchDays: { min: 1, max: 2 },
  transitDays: { min: 2, max: 4 },
  remotePostcodeAreas: ["HS", "ZE", "KW", "IV"],
  remoteExtraDays: 2,
} as const;

const dayRange = (min: number, max: number) => `${min}–${max} working days`;

const standardTotalDays = {
  min: deliveryRules.dispatchDays.min + deliveryRules.transitDays.min,
  max: deliveryRules.dispatchDays.max + deliveryRules.transitDays.max,
};

export const policies = [
  {
    title: "Returns",
    content:
      "Our 30-day change-of-mind returns are for unused items in their original packaging. Please contact us before sending anything back. Your statutory cancellation rights are not affected.",
  },
  {
    title: "Delivery",
    content: `Standard UK delivery is £4.95, or free on orders over £100. We usually dispatch within ${dayRange(deliveryRules.dispatchDays.min, deliveryRules.dispatchDays.max)}; allow a further ${dayRange(deliveryRules.transitDays.min, deliveryRules.transitDays.max)} for delivery. Postcodes beginning ${deliveryRules.remotePostcodeAreas.join(", ")} take an extra ${deliveryRules.remoteExtraDays} working days.`,
  },
  {
    title: "Warranty",
    content:
      "Wayfell gear is covered for two years against faults in materials or workmanship. Accidental damage and normal wear are not covered. This sits alongside your statutory rights.",
  },
  {
    title: "Refunds",
    content:
      "Once an eligible return reaches us, we’ll inspect it and refund your original payment method within 5 working days. Your bank may take a little longer to show the money.",
  },
] as const;

export const faqs = [
  {
    question: "When will my order arrive?",
    answer: `Most orders arrive within ${dayRange(standardTotalDays.min, standardTotalDays.max)}, including dispatch. We’ll email tracking details as soon as your parcel is on its way.`,
  },
  {
    question: "How do I start a return?",
    answer:
      "Email help@wayfell.example with your order number and the item you’d like to return. We’ll send the return instructions.",
  },
  {
    question: "Can I exchange an item for another size?",
    answer:
      "We don’t offer direct exchanges just yet. Return your item and place a new order for the size you need.",
  },
  {
    question: "What if my gear arrives faulty?",
    answer:
      "Get in touch with your order number and a short description of the issue. We’ll help arrange a repair, replacement or refund as appropriate.",
  },
  {
    question: "Do you deliver outside the UK?",
    answer:
      "For now, we deliver to UK addresses only. We hope to reach further trails soon.",
  },
] as const;