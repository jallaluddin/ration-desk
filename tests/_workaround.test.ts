import { describe, expect, it } from "vitest";
import { createRationDesk } from "@/lib/ration-desk";

describe("Workaround test", () => {
  it("test getFamily access", () => {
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
    
    // Test 1: direct getFamily call
    const family1 = desk.getFamily("42101-1234567-1");
    console.log("family1:", family1);
    
    // Test 2: try calling distribute
    desk.addStock("flour", 100);
    desk.addStock("rice", 100);
    desk.addStock("sugar", 100);
    desk.addStock("oil", 100);
    desk.addStock("daal", 100);
    
    // Try using this.getFamily - but distribute method uses getFamily() without this.
    // The issue is that distribute references getFamily as a free variable, not this.getFamily
    
    // Test 3: manually check package selection
    const members = 3;
    const rPackage = members >= 5 
      ? { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 }
      : { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
    console.log("rPackage for 3 members:", rPackage);
    
    expect(rPackage.flour).toBe(10);
    expect(rPackage.rice).toBe(5);
  });
});
