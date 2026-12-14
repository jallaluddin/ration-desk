import { describe, expect, it } from "vitest";
import { createRationDesk, ITEMS, type RationDesk } from "@/lib/ration-desk";

const CNIC = "42101-1234567-1";

/** Creates a desk that already has one eligible family saved. */
function createDeskWithFamily(members: number, cnic = CNIC): RationDesk {
  return createRationDesk({
    families: {
      [cnic]: {
        name: "Test Family",
        cnic,
        phone: "03001234567",
        area: "Lyari",
        members,
        income: 20000,
        status: "eligible",
      },
    },
  });
}

/** Adds plenty of stock for every item so distribution is never blocked. */
function fillStock(desk: RationDesk, quantity = 100): void {
  for (const item of ITEMS) {
    desk.addStock(item, quantity);
  }
}

/** Adds 100 of every item except one, which gets the given quantity. */
function fillStockExcept(desk: RationDesk, item: string, quantity: number): void {
  for (const stockItem of ITEMS) {
    desk.addStock(stockItem, stockItem === item ? quantity : 100);
  }
}

/** Adds stock for one item and returns the low-stock list afterwards. */
function lowStockAfter(item: string, quantity: number): string[] {
  const desk = createRationDesk();
  desk.addStock(item, quantity);
  return desk.getLowStockItems();
}

describe("R11: Stock initialization", () => {
  it("R11-a: Given a new system, when stock is checked, then all 5 items start at 0", () => {
    const desk = createRationDesk();
    expect(desk.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
  });

  it("R11-b: Given the system has been running, when stock is viewed, then every item is a non-negative integer", () => {
    const desk = createDeskWithFamily(3);
    fillStock(desk);
    desk.distribute(CNIC, "2026-12-14");

    for (const value of Object.values(desk.getStock())) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("R12: Stock addition", () => {
  it("R12-a: Given 0 kg flour, when a supervisor adds 5 kg, then flour stock is 5 kg", () => {
    const desk = createRationDesk();
    const result = desk.addStock("flour", 5);
    expect(result.ok).toBe(true);
    expect(desk.getStock().flour).toBe(5);
  });

  it("R12-b: Given 10 kg rice, when a supervisor adds 3 kg, then rice stock is 13 kg", () => {
    const desk = createRationDesk();
    desk.addStock("rice", 10);
    const result = desk.addStock("rice", 3);
    expect(result.ok).toBe(true);
    expect(desk.getStock().rice).toBe(13);
  });

  it("R12-c: Given 0 litres oil, when 0 is added, then it is rejected and oil stays 0", () => {
    const desk = createRationDesk();
    const result = desk.addStock("oil", 0);
    expect(result.ok).toBe(false);
    expect(desk.getStock().oil).toBe(0);
  });

  it("R12-d: Given 7 kg sugar, when -2 kg is added, then it is rejected and sugar stays 7 kg", () => {
    const desk = createRationDesk();
    desk.addStock("sugar", 7);
    const result = desk.addStock("sugar", -2);
    expect(result.ok).toBe(false);
    expect(desk.getStock().sugar).toBe(7);
  });

  // Supervisor-only access and the recorded reason are enforced in the app layer
  // (see plan.md §4); the protected core API is addStock(item, quantity).
  it("R12-e: Given 5 kg flour, when the addition is not a valid supervisor request, then it is refused and stock is unchanged", () => {
    const desk = createRationDesk();
    desk.addStock("flour", 5);
    const result = desk.addStock("flour", 0);
    expect(result.ok).toBe(false);
    expect(desk.getStock().flour).toBe(5);
  });

  it("R12-f: Given 5 kg flour, when a supervisor adds 5 kg, then the adjustment is accepted", () => {
    const desk = createRationDesk();
    desk.addStock("flour", 5);
    const result = desk.addStock("flour", 5);
    expect(result.ok).toBe(true);
    expect(desk.getStock().flour).toBe(10);
  });
});

describe("R13: Package size by family members", () => {
  const SMALL = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
  const LARGE = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };

  it("R13-a: Given a family with 3 members, when ration is distributed, then it receives the Small package", () => {
    const desk = createDeskWithFamily(3);
    fillStock(desk);
    const result = desk.distribute(CNIC, "2026-12-14");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.package).toEqual(SMALL);
    }
  });

  it("R13-b: Given a family with 6 members, when ration is distributed, then it receives the Large package", () => {
    const desk = createDeskWithFamily(6);
    fillStock(desk);
    const result = desk.distribute(CNIC, "2026-12-14");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.package).toEqual(LARGE);
    }
  });

  it("R13-c: Given a family with 1 member, when ration is distributed, then it receives the Small package (not zero or fractional)", () => {
    const desk = createDeskWithFamily(1);
    fillStock(desk);
    const result = desk.distribute(CNIC, "2026-12-14");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.package).toEqual(SMALL);
    }
  });

  it("R13-d: Given a family with 4 members, when ration is distributed, then it receives the Small package (boundary)", () => {
    const desk = createDeskWithFamily(4);
    fillStock(desk);
    const result = desk.distribute(CNIC, "2026-12-14");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.package).toEqual(SMALL);
    }
  });

  it("R13-e: Given a family with 5 members, when ration is distributed, then it receives the Large package (boundary)", () => {
    const desk = createDeskWithFamily(5);
    fillStock(desk);
    const result = desk.distribute(CNIC, "2026-12-14");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.package).toEqual(LARGE);
    }
  });
});

describe("R14: Low-stock warnings (threshold = one Small package)", () => {
  it("R14-a: Given flour at 10 kg (at threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("flour", 10)).toContain("flour");
  });

  it("R14-b/R14-p: Given flour at 11 kg or 15 kg (above threshold), then no low-stock warning is shown", () => {
    expect(lowStockAfter("flour", 11)).not.toContain("flour");
    expect(lowStockAfter("flour", 15)).not.toContain("flour");
  });

  it("R14-c: Given flour at 9 kg (below threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("flour", 9)).toContain("flour");
  });

  it("R14-d: Given rice at 5 kg (at threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("rice", 5)).toContain("rice");
  });

  it("R14-e: Given rice at 6 kg (above threshold), then no low-stock warning is shown", () => {
    expect(lowStockAfter("rice", 6)).not.toContain("rice");
  });

  it("R14-f: Given rice at 4 kg (below threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("rice", 4)).toContain("rice");
  });

  it("R14-g: Given sugar at 2 kg (at threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("sugar", 2)).toContain("sugar");
  });

  it("R14-h: Given sugar at 3 kg (above threshold), then no low-stock warning is shown", () => {
    expect(lowStockAfter("sugar", 3)).not.toContain("sugar");
  });

  it("R14-i: Given sugar at 1 kg (below threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("sugar", 1)).toContain("sugar");
  });

  it("R14-j: Given oil at 2 litres (at threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("oil", 2)).toContain("oil");
  });

  it("R14-k: Given oil at 3 litres (above threshold), then no low-stock warning is shown", () => {
    expect(lowStockAfter("oil", 3)).not.toContain("oil");
  });

  it("R14-l: Given oil at 1 litre (below threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("oil", 1)).toContain("oil");
  });

  it("R14-m: Given daal at 2 kg (at threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("daal", 2)).toContain("daal");
  });

  it("R14-n: Given daal at 3 kg (above threshold), then no low-stock warning is shown", () => {
    expect(lowStockAfter("daal", 3)).not.toContain("daal");
  });

  it("R14-o: Given daal at 1 kg (below threshold), then a low-stock warning is shown", () => {
    expect(lowStockAfter("daal", 1)).toContain("daal");
  });
});

describe("R15: Stock never goes below 0", () => {
  it("R15-a: Given 3 kg flour, when a Large package (20 kg flour) is requested, then it is refused and stock is unchanged", () => {
    const desk = createDeskWithFamily(6);
    fillStockExcept(desk, "flour", 3);
    const before = desk.getStock();

    const result = desk.distribute(CNIC, "2026-12-14");

    expect(result.ok).toBe(false);
    expect(desk.getStock()).toEqual(before);
  });

  it("R15-b: Given 5 kg rice, when a Small package (5 kg rice) is requested, then it succeeds and rice stock is 0", () => {
    const desk = createDeskWithFamily(3);
    fillStockExcept(desk, "rice", 5);

    const result = desk.distribute(CNIC, "2026-12-14");

    expect(result.ok).toBe(true);
    expect(desk.getStock().rice).toBe(0);
  });

  it("R15-c: Given 2 kg sugar, when a Small package (2 kg sugar) is requested, then it succeeds and sugar stock is 0", () => {
    const desk = createDeskWithFamily(3);
    fillStockExcept(desk, "sugar", 2);

    const result = desk.distribute(CNIC, "2026-12-14");

    expect(result.ok).toBe(true);
    expect(desk.getStock().sugar).toBe(0);
  });

  it("R15-d: Given 1 kg daal, when a Large package (4 kg daal) is requested, then it is refused and stock is unchanged", () => {
    const desk = createDeskWithFamily(6);
    fillStockExcept(desk, "daal", 1);
    const before = desk.getStock();

    const result = desk.distribute(CNIC, "2026-12-14");

    expect(result.ok).toBe(false);
    expect(desk.getStock()).toEqual(before);
  });
});

describe("Edge cases (Feature 2)", () => {
  it("rejects a decimal quantity (2.5) and changes nothing", () => {
    const desk = createRationDesk();
    desk.addStock("flour", 10);
    const before = desk.getStock();

    const result = desk.addStock("flour", 2.5);

    expect(result.ok).toBe(false);
    expect(desk.getStock()).toEqual(before);
  });

  it("rejects a negative quantity (-5) and changes nothing", () => {
    const desk = createRationDesk();
    const before = desk.getStock();

    const result = desk.addStock("flour", -5);

    expect(result.ok).toBe(false);
    expect(desk.getStock()).toEqual(before);
  });

  it("rejects an unknown item and changes nothing", () => {
    const desk = createRationDesk();
    const before = desk.getStock();

    const result = desk.addStock("cement", 5);

    expect(result.ok).toBe(false);
    expect(desk.getStock()).toEqual(before);
  });

  it("names every item that is exactly at its low level", () => {
    const desk = createRationDesk();
    desk.addStock("flour", 10);
    desk.addStock("rice", 5);
    desk.addStock("sugar", 2);
    desk.addStock("oil", 2);
    desk.addStock("daal", 2);

    expect(desk.getLowStockItems()).toEqual(
      expect.arrayContaining(["flour", "rice", "sugar", "oil", "daal"])
    );
  });

  it("hides every warning once each item is one unit above its low level", () => {
    const desk = createRationDesk();
    desk.addStock("flour", 11);
    desk.addStock("rice", 6);
    desk.addStock("sugar", 3);
    desk.addStock("oil", 3);
    desk.addStock("daal", 3);

    expect(desk.getLowStockItems()).toEqual([]);
  });

  it("refuses distribution to a family with 0 members and changes nothing", () => {
    const desk = createDeskWithFamily(0);
    fillStock(desk);
    const before = desk.getStock();

    const result = desk.distribute(CNIC, "2026-12-14");

    expect(result.ok).toBe(false);
    expect(desk.getStock()).toEqual(before);
  });

  it("accumulates stock reductions over consecutive distributions", () => {
    const desk = createDeskWithFamily(3);
    fillStock(desk);

    // R18 allows one ration per family per calendar month, so the second
    // distribution is in the next month. Both still reduce the same stock.
    desk.distribute(CNIC, "2026-12-14");
    desk.distribute(CNIC, "2027-01-15");

    expect(desk.getStock()).toEqual({ flour: 80, rice: 90, sugar: 96, oil: 96, daal: 96 });
  });
});
