import { createRationDesk } from './lib/ration-desk.js';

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

console.log('typeof desk.getFamily:', typeof desk.getFamily);
console.log('has getFamily key:', 'getFamily' in desk);
console.log('All prototype methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(desk)));
console.log('distribute:', typeof desk.distribute);
