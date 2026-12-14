import { describe, expect, it } from "vitest";
import { createRationDesk } from "@/lib/ration-desk";

describe("Distribute test v2", () => {
  it("should distribute successfully with family pre-loaded", () => {
    const desk = createRationDesk({
      families: {
        "42101-1234567-1": {
          name: "Test",
          cnic: "42101-1234567-1",
          phone: "03001234567",
          area: "Lyari",
          members: 3,
          income: 20000,
          status: "eligible"
        }
      }
    });
    
    desk.addStock("flour", 100);
    desk.addStock("rice", 100);
    desk.addStock("sugar", 100);
    desk.addStock("oil", 100);
    desk.addStock("daal", 100);
    
    // Call distribute - this should work if getFamily works
    const result = desk.distribute("42101-1234567-1", "2026-12-14");
    console.log("result:", result);
    
    // If distribute works, stock should be reduced
    if (result.ok) {
      const stock = desk.getStock();
      expect(stock.flour).toBe(90); // 100 - 10
      expect(stock.rice).toBe(95); // 100 - 5
    } else {
      // If it fails, check the error
      console.log("Distribution failed:", result.error);
    }
    
    expect(result.ok).toBe(true);
  });
});
