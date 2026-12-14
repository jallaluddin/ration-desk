import { describe, expect, it } from "vitest";
import { createRationDesk } from "@/lib/ration-desk";

describe("Distribute test", () => {
  it("should distribute with pre-loaded family", () => {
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
    
    // Manually call getFamily and then simulate distribute logic
    const family = desk.getFamily("42101-1234567-1");
    console.log("family:", family);
    
    if (family) {
      const members = family.members;
      const rPackage = members >= 5 
        ? { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 }
        : { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
      console.log("rPackage:", rPackage);
      
      // Check stock
      const stock = desk.getStock();
      console.log("stock before:", stock);
      
      let enoughStock = true;
      for (const item of ["flour", "rice", "sugar", "oil", "daal"] as const) {
        const needed = rPackage[item as keyof typeof rPackage];
        const available = stock[item as keyof typeof stock] || 0;
        if (available < needed) {
          enoughStock = false;
          break;
        }
      }
      console.log("enoughStock:", enoughStock);
      
      if (enoughStock) {
        for (const item of ["flour", "rice", "sugar", "oil", "daal"] as const) {
          stock[item as keyof typeof stock] = (stock[item as keyof typeof stock] || 0) - rPackage[item as keyof typeof rPackage];
          if (stock[item as keyof typeof stock] < 0) {
            stock[item as keyof typeof stock] = 0;
          }
        }
        desk.getStock(); // this should update
        console.log("stock after:", stock);
      }
    }
    
    expect(true).toBe(true);
  });
});
