import { createRationDesk } from "@/lib/ration-desk";

const desk = createRationDesk({
  families: {
    '42101-1234567-1': {
      name: 'Test',
      cnic: '42101-1234567-1',
      phone: '03001234567',
      area: 'Lyari',
      members: 3,
      income: 20000,
      status: 'eligible'
    }
  }
});

// Check if getFamily exists
console.log('getFamily exists:', 'getFamily' in desk);
console.log('typeof getFamily:', typeof (desk as any).getFamily);
console.log('All methods:', Object.getOwnPropertyNames(desk).filter(k => typeof (desk as any)[k] === 'function'));
