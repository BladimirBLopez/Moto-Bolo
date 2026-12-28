import { createInterface } from 'node:readline/promises';
import { hashPassword } from '../lib/password.js';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const user = (await rl.question('Usuario: ')).trim();
const password = await rl.question('Contraseña (mínimo 10 caracteres): ');
rl.close();
if (!/^[\w.-]{3,40}$/.test(user) || password.length < 10) {
  console.error('Usuario de 3 a 40 letras o números, y contraseña de al menos 10 caracteres.');
  process.exit(1);
}
console.clear();
console.log('Copia esto en el SQL Editor de Neon:\n');
console.log(`INSERT INTO mb_users (username, password_hash, role)
VALUES ('${user}', '${hashPassword(password)}', 'super_admin');`);
