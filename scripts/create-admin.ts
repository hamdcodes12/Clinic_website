import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { openDatabase } from '../server/db.js';
import { hashPassword } from '../server/auth.js';
import { randomUUID } from 'node:crypto';
const rl = createInterface({ input: stdin, output: stdout });
const email = (await rl.question('Administrator email: ')).trim().toLowerCase();
console.log('Enter a password (input is hidden):');
rl.close();
const password = await new Promise<string>((resolve) => {
  let value = '';
  if (stdin.isTTY) stdin.setRawMode(true);
  stdin.resume();
  function read(data: Buffer) {
    for (const char of data.toString()) {
      if (char === '\r' || char === '\n') {
        stdin.off('data', read);
        if (stdin.isTTY) stdin.setRawMode(false);
        stdin.pause();
        resolve(value);
        return;
      }
      if (char === '\u0003') process.exit(1);
      if (char === '\u007f' || char === '\b') value = value.slice(0, -1);
      else value += char;
    }
  }
  stdin.on('data', read);
});
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 12 || password.length > 128)
  throw new Error('Valid email and password of 12–128 characters required.');
const db = await openDatabase();
await db.query('INSERT INTO admins(id,email,password_hash) VALUES($1,$2,$3)', [
  randomUUID(),
  email,
  await hashPassword(password),
]);
await db.close();
console.log('Administrator created. Sign in at /admin.');
