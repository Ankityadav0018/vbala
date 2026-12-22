export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function getDiscountedPaise(
  pricePaise: number,
  discountPercent: number
): number {
  if (discountPercent <= 0) return pricePaise;
  return Math.round(pricePaise * (1 - discountPercent / 100));
}
