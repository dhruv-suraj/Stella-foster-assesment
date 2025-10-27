import bcrypt from 'bcryptjs';

async function generateHash() {
  const password = 'password123';
  const hash = await bcrypt.hash(password, 10);
  console.log('Password: ' + password);
  console.log('Bcrypt Hash (salt 10): ' + hash);
}

generateHash();
