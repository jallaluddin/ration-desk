import { describe, expect, it } from "vitest";
import { createRationDesk } from "@/lib/ration-desk";

describe("Debug distribute", () => {
  it("debug distribution with family of 3", () => {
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
    
    const result = desk.distribute("42101-1234567-1", "2026-12-14");
    console.log("result:", JSON.stringify(result));
    
    if (!result.ok && result.error) {
      console.log("Error:", result.error);
    }
  });
});
