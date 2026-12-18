import { randomBytes } from 'node:crypto';

export type RegisteredCustomer = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phone: string;
  accountEmail: string;
  accountPassword: string;
};

// Hex has no uppercase letter and no symbol, so the fixed characters satisfy the shop password rules.
export function newRegisteredCustomer(): RegisteredCustomer {
  return {
    firstName: 'Ada',
    lastName: 'Lovelace',
    dateOfBirth: '1990-01-01',
    phone: '5551234567',
    accountEmail: `pw.${Date.now()}.${randomBytes(4).toString('hex')}@example.com`,
    accountPassword: `Pw${randomBytes(8).toString('hex')}aA1!`,
  };
}
