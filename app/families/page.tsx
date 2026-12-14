"use client";

import { useEffect, useState } from "react";
import {
  validateHeadOfFamily,
  validateCnic,
  validatePhone,
  validateArea,
  validateMembers,
  validateIncome,
  calculateEligibility,
  maskCnic,
  submitFamily,
  type Family,
  type RationDesk,
} from "@/lib/ration-desk";
import { useDesk } from "@/components/use-desk";

interface FamilyFormValues {
  name: string;
  cnic: string;
  phone: string;
  area: string;
  members: string;
  income: string;
}

interface ErrorFields {
  name?: string;
  cnic?: string;
  phone?: string;
  area?: string;
  members?: string;
  income?: string;
}

interface RegisteredFamily {
  name: string;
  cnic: string;
  area: string;
  members: number;
  status: "eligible" | "review" | "not_eligible";
}

/** The families saved in the desk, with the CNIC masked for the screen (R9). */
function listFamilies(desk: RationDesk): RegisteredFamily[] {
  const data = desk.getData() as { families?: Record<string, Family> };
  return Object.values(data.families ?? {}).map((family) => ({
    name: family.name,
    cnic: maskCnic(family.cnic),
    area: family.area,
    members: family.members,
    status: family.status,
  }));
}

export default function FamiliesPage() {
  const { desk, save } = useDesk();
  const [form, setForm] = useState<FamilyFormValues>({
    name: "",
    cnic: "",
    phone: "",
    area: "",
    members: "",
    income: "",
  });

  const [errors, setErrors] = useState<ErrorFields>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [familyStatus, setFamilyStatus] = useState<"eligible" | "review" | "not_eligible" | null>(null);
  const [familyList, setFamilyList] = useState<RegisteredFamily[]>([]);

  // The saved desk arrives after mount; show the families already registered.
  useEffect(() => {
    setFamilyList(listFamilies(desk));
  }, [desk]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Clear previous errors
    setErrors({});

    // Validate using business logic
    const result = submitFamily({
      name: form.name,
      cnic: form.cnic,
      phone: form.phone,
      area: form.area,
      members: form.members,
      income: form.income,
    });

    if (!result.success) {
      // Display validation errors
      setErrors({
        name: result.errors.includes("Head of family name is required") ? "Head of family name is required" : undefined,
        cnic: result.errors.includes("CNIC must be in format 42101-1234567-1") ? "CNIC must be in format 42101-1234567-1" : undefined,
        phone: result.errors.includes("Phone must be 11 digits starting with 03") ? "Phone must be 11 digits starting with 03" : undefined,
        area: result.errors.includes("Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir") ? "Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir" : undefined,
        members: result.errors.includes("Family members must be a whole number between 1 and 20") ? "Family members must be a whole number between 1 and 20" : undefined,
        income: result.errors.includes("Monthly income must be a positive whole number") ? "Monthly income must be a positive whole number" : undefined,
      });
      setSubmitted(false);
      return;
    }

    // Registration successful - save the family in the shared desk so the
    // distribution page can find it by CNIC.
    const registered = desk.registerFamily({
      name: form.name,
      cnic: form.cnic,
      phone: form.phone,
      area: form.area,
      members: Number(form.members),
      income: Number(form.income),
    });

    if (!registered.ok) {
      setErrors({ cnic: registered.error });
      setSubmitted(false);
      return;
    }

    save();
    setFamilyStatus(registered.status);
    setSubmitted(true);
    setFamilyList(listFamilies(desk));

    // Reset form after a moment
    setTimeout(() => {
      setForm({
        name: "",
        cnic: "",
        phone: "",
        area: "",
        members: "",
        income: "",
      });
      setSubmitted(false);
      setFamilyStatus(null);
    }, 3000);
  };

  // Compute eligibility display message
  const statusMessage = familyStatus
    ? {
        eligible: "Eligible - Family can receive ration",
        review: "Under Review - Supervisor approval needed",
        "not_eligible": "Not Eligible - Family does not qualify",
      }[familyStatus]!
    : "";

  return (
    <main>
      <h1>Ration Desk - Family Registration</h1>

      {/* Form Section */}
      <section>
        <h2>Register New Family</h2>
        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="name">Head of Family Name</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="e.g., Ahmed Khan"
              value={form.name}
              onChange={handleChange}
              required
            />
            {errors.name && <p style={{ color: "red" }}>{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="cnic">CNIC</label>
            <input
              id="cnic"
              name="cnic"
              type="text"
              placeholder="e.g., 42101-1234567-1"
              value={form.cnic}
              onChange={handleChange}
              required
            />
            {errors.cnic && <p style={{ color: "red" }}>{errors.cnic}</p>}
          </div>

          <div>
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              placeholder="e.g., 03001234567"
              value={form.phone}
              onChange={handleChange}
              required
            />
            {errors.phone && <p style={{ color: "red" }}>{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="area">Area</label>
            <select
              id="area"
              name="area"
              value={form.area}
              onChange={handleChange}
              required
            >
              <option value="">Select area</option>
              <option value="Naya Nazimabad">Naya Nazimabad</option>
              <option value="Orangi">Orangi</option>
              <option value="Korangi">Korangi</option>
              <option value="Lyari">Lyari</option>
              <option value="Malir">Malir</option>
            </select>
            {errors.area && <p style={{ color: "red" }}>{errors.area}</p>}
          </div>

          <div>
            <label htmlFor="members">Family Members</label>
            <input
              id="members"
              name="members"
              type="number"
              min="1"
              max="20"
              value={form.members}
              onChange={handleChange}
              required
            />
            {errors.members && <p style={{ color: "red" }}>{errors.members}</p>}
          </div>

          <div>
            <label htmlFor="income">Monthly Income (Rupees)</label>
            <input
              id="income"
              name="income"
              type="number"
              min="0"
              value={form.income}
              onChange={handleChange}
              required
            />
            {errors.income && <p style={{ color: "red" }}>{errors.income}</p>}
          </div>

          <button type="submit" disabled={submitted}>
            {submitted ? "Registering..." : "Register Family"}
          </button>
        </form>
      </section>

      {/* Status Section */}
      {submitted && familyStatus != null && (
        <div style={{ marginTop: "1rem", padding: "1rem", borderRadius: "4px" }}>
          <p style={{ fontWeight: "bold" }}>
            {statusMessage}
          </p>
        </div>
      )}

      {/* Family List Section */}
      <section>
        <h2>Registered Families</h2>
        {familyList.length === 0 && (
          <p>No families registered yet.</p>
        )}
        <ul>
          {familyList.map((fam, index) => (
            <li key={index} style={{ marginBottom: "0.5rem", padding: "0.5rem", background: "#f5f5f5" }}>
              <span style={{ fontWeight: "bold" }}>{fam.name}</span> •
              <span>{fam.cnic}</span> •
              <span>{fam.area}</span> •
              <span>{fam.members} members</span> •
              <span style={{ color: fam.status === "eligible" ? "green" : fam.status === "review" ? "orange" : "red" }}>
                {fam.status}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}