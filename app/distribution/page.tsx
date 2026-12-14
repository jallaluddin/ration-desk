"use client";

import { useEffect, useState } from "react";
import { ITEMS, maskCnic, type Family, type Item } from "@/lib/ration-desk";
import { useDesk } from "@/components/use-desk";

const UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

/** One Small package per item: the level at or below which we warn (R14). */
const LOW_THRESHOLD: Record<Item, number> = {
  flour: 10,
  rice: 5,
  sugar: 2,
  oil: 2,
  daal: 2,
};

function capitalise(item: string): string {
  return item.charAt(0).toUpperCase() + item.slice(1);
}

/** Today's date in Karachi time (PKT) as YYYY-MM-DD. */
function todayInPkt(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
}

/** The current time in Karachi time (PKT) as HH:MM. */
function timeInPkt(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

type GivenRation = {
  slip: string;
  family: Family;
  date: string;
  packageSize: "Small" | "Large";
  package: Record<Item, number>;
};

export default function DistributionPage() {
  const { desk, save } = useDesk();
  const [cnic, setCnic] = useState("");
  const [date, setDate] = useState("");
  const [volunteer, setVolunteer] = useState("");
  const [given, setGiven] = useState<GivenRation | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [stock, setStock] = useState<Record<Item, number>>(() => desk.getStock());
  const [lowStock, setLowStock] = useState<Item[]>(() => desk.getLowStockItems());

  function refreshStock(): void {
    setStock(desk.getStock());
    setLowStock(desk.getLowStockItems());
  }

  // The saved desk arrives after mount; show its stock when it does.
  useEffect(() => {
    setStock(desk.getStock());
    setLowStock(desk.getLowStockItems());
  }, [desk]);

  // Today's date is filled on the client so the server render has no stale date.
  useEffect(() => {
    setDate(todayInPkt());
  }, []);

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    setGiven(null);
    setRefusal(null);

    // Captured before distribute(): a refusal returns only a message.
    const family = desk.getFamily(cnic);
    const result = desk.distribute(cnic, date);

    if (!result.ok) {
      setRefusal(result.error);
      refreshStock();
      return;
    }

    if (family) {
      setGiven({
        slip: result.slip,
        family,
        date,
        packageSize: family.members >= 5 ? "Large" : "Small",
        package: result.package,
      });
    }

    // The screen adds the time and volunteer the protected distribute() cannot take.
    save({ time: timeInPkt(), volunteer });
    refreshStock();
    setCnic("");
  }

  return (
    <main>
      <h1>Ration Desk - Distribution Day</h1>

      <section>
        <h2>Give Ration</h2>
        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="cnic">CNIC</label>
            <input
              id="cnic"
              name="cnic"
              type="text"
              placeholder="e.g., 42101-1234567-1"
              value={cnic}
              onChange={(e) => setCnic(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="date">Date</label>
            <input
              id="date"
              name="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="volunteer">Volunteer Name</label>
            <input
              id="volunteer"
              name="volunteer"
              type="text"
              placeholder="e.g., Fatima Noor"
              value={volunteer}
              onChange={(e) => setVolunteer(e.target.value)}
            />
          </div>

          <button type="submit">Give ration</button>
        </form>
      </section>

      {/* Refusal: the exact reason from the business rules in simple words */}
      {refusal && (
        <section
          style={{
            marginTop: "1rem",
            padding: "1rem",
            border: "2px solid #b00020",
            borderRadius: "4px",
            background: "#fdecea",
            color: "#b00020",
          }}
        >
          <p style={{ fontWeight: "bold", margin: 0 }}>Ration refused: {refusal}</p>
        </section>
      )}

      {/* Success: the slip */}
      {given && (
        <section
          style={{
            marginTop: "1rem",
            padding: "1rem",
            border: "2px solid #1c7c31",
            borderRadius: "4px",
            background: "#eef8f0",
          }}
        >
          <h2 style={{ marginTop: 0 }}>Ration Slip</h2>
          <p style={{ fontWeight: "bold", fontSize: "1.1rem" }}>Slip number: {given.slip}</p>
          <ul>
            <li>
              <strong>Family:</strong> {given.family.name}
            </li>
            <li>
              <strong>CNIC:</strong> {maskCnic(given.family.cnic)}
            </li>
            <li>
              <strong>Area:</strong> {given.family.area}
            </li>
            <li>
              <strong>Date:</strong> {given.date}
            </li>
            <li>
              <strong>Package:</strong> {given.packageSize} ({given.family.members} members)
            </li>
          </ul>

          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>
                  Item
                </th>
                <th style={{ textAlign: "right", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>
                  Amount
                </th>
                <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>
                  Unit
                </th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map((item) => (
                <tr key={item}>
                  <td style={{ padding: "0.5rem" }}>{capitalise(item)}</td>
                  <td style={{ padding: "0.5rem", textAlign: "right", fontWeight: "bold" }}>
                    {given.package[item]}
                  </td>
                  <td style={{ padding: "0.5rem" }}>{UNITS[item]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Low-stock warning: names every item that is running low (R14) */}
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
              {lowStock.map((item) => (
                <li key={item}>
                  <strong>{capitalise(item)}</strong> is running low: {stock[item]} {UNITS[item]}{" "}
                  left (warning at {LOW_THRESHOLD[item]} {UNITS[item]} or less).
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Current stock, refreshed after every attempt */}
      <section>
        <h2>Current Stock</h2>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>
                Item
              </th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>
                Amount
              </th>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ccc", padding: "0.5rem" }}>
                Unit
              </th>
            </tr>
          </thead>
          <tbody>
            {ITEMS.map((item) => {
              const isLow = lowStock.includes(item);
              return (
                <tr
                  key={item}
                  style={{
                    background: isLow ? "#fdecea" : undefined,
                    color: isLow ? "#b00020" : undefined,
                  }}
                >
                  <td style={{ padding: "0.5rem" }}>{capitalise(item)}</td>
                  <td style={{ padding: "0.5rem", textAlign: "right", fontWeight: "bold" }}>
                    {stock[item]}
                  </td>
                  <td style={{ padding: "0.5rem" }}>{UNITS[item]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </main>
  );
}
