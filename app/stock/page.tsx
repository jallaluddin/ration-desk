"use client";

import { useEffect, useState } from "react";
import { ITEMS, type Item } from "@/lib/ration-desk";
import { useDesk } from "@/components/use-desk";

const UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

/** One Small package per item: the level at or below which we warn. */
const LOW_THRESHOLD: Record<Item, number> = {
  flour: 10,
  rice: 5,
  sugar: 2,
  oil: 2,
  daal: 2,
};

const SMALL_PACKAGE: Record<Item, number> = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
const LARGE_PACKAGE: Record<Item, number> = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };

function capitalise(item: string): string {
  return item.charAt(0).toUpperCase() + item.slice(1);
}

export default function StockPage() {
  const { desk, save } = useDesk();
  const [stock, setStock] = useState<Record<Item, number>>(() => desk.getStock());
  const [lowStock, setLowStock] = useState<Item[]>(() => desk.getLowStockItems());
  const [item, setItem] = useState<Item>("flour");
  const [quantity, setQuantity] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function refresh(): void {
    setStock(desk.getStock());
    setLowStock(desk.getLowStockItems());
  }

  // The saved desk arrives after mount; show its stock when it does.
  useEffect(() => {
    setStock(desk.getStock());
    setLowStock(desk.getLowStockItems());
  }, [desk]);

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();

    if (quantity.trim() === "") {
      setMessage({ ok: false, text: "Enter a quantity." });
      return;
    }

    const qty = Number(quantity);
    const result = desk.addStock(item, qty);

    if (!result.ok) {
      setMessage({ ok: false, text: result.error });
      return;
    }

    setMessage({ ok: true, text: `Added ${qty} ${UNITS[item]} of ${item}.` });
    setQuantity("");
    save();
    refresh();
  }

  return (
    <main>
      <h1>Ration Desk - Stock Management</h1>

      {/* Low-stock warning: names every item that is running low */}
      <section>
        <h2>Low Stock Warning</h2>
        {lowStock.length === 0 ? (
          <p style={{ color: "green" }}>All items are above the warning level.</p>
        ) : (
          <div
            style={{
              padding: "1rem",
              border: "2px solid #b00020",
              borderRadius: "4px",
              background: "#fdecea",
              color: "#b00020",
            }}
          >
            <p style={{ fontWeight: "bold", marginTop: 0 }}>
              Warning: {lowStock.length} item{lowStock.length === 1 ? " is" : "s are"} running low!
            </p>
            <ul style={{ marginBottom: 0 }}>
              {lowStock.map((lowItem) => (
                <li key={lowItem}>
                  <strong>{capitalise(lowItem)}</strong> is running low: {stock[lowItem]}{" "}
                  {UNITS[lowItem]} left (warning at {LOW_THRESHOLD[lowItem]} {UNITS[lowItem]} or less).
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Add-stock form */}
      <section>
        <h2>Add Stock</h2>
        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="item">Item</label>
            <select
              id="item"
              name="item"
              value={item}
              onChange={(e) => setItem(e.target.value as Item)}
            >
              {ITEMS.map((stockItem) => (
                <option key={stockItem} value={stockItem}>
                  {capitalise(stockItem)} ({UNITS[stockItem]})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quantity">Quantity</label>
            <input
              id="quantity"
              name="quantity"
              type="number"
              step="any"
              placeholder="e.g., 5"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>

          <button type="submit">Add Stock</button>
        </form>

        {message && (
          <p style={{ color: message.ok ? "green" : "red", fontWeight: "bold" }}>{message.text}</p>
        )}
      </section>

      {/* Current stock table */}
      <section>
        <h2>Current Stock</h2>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>Item</th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>Amount</th>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>Unit</th>
            </tr>
          </thead>
          <tbody>
            {ITEMS.map((stockItem) => {
              const isLow = lowStock.includes(stockItem);
              return (
                <tr
                  key={stockItem}
                  style={{ background: isLow ? "#fdecea" : undefined, color: isLow ? "#b00020" : undefined }}
                >
                  <td style={{ padding: "0.5rem" }}>{capitalise(stockItem)}</td>
                  <td style={{ padding: "0.5rem", textAlign: "right", fontWeight: "bold" }}>{stock[stockItem]}</td>
                  <td style={{ padding: "0.5rem" }}>{UNITS[stockItem]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* The two packages shown for the volunteer */}
      <section>
        <h2>Ration Packages</h2>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>Item</th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>
                Small (1 to 4 members)
              </th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>
                Large (5 or more members)
              </th>
            </tr>
          </thead>
          <tbody>
            {ITEMS.map((stockItem) => (
              <tr key={stockItem}>
                <td style={{ padding: "0.5rem" }}>{capitalise(stockItem)}</td>
                <td style={{ padding: "0.5rem", textAlign: "right" }}>
                  {SMALL_PACKAGE[stockItem]} {UNITS[stockItem]}
                </td>
                <td style={{ padding: "0.5rem", textAlign: "right" }}>
                  {LARGE_PACKAGE[stockItem]} {UNITS[stockItem]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
