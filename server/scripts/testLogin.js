const axios = require('axios');
const bcrypt = require('bcryptjs');

const API_URL = 'http://localhost:5000/api';

async function testLogin() {
  try {
    console.log('Testing login with rohit@gmail.com...\n');

    const credentials = {
      email: 'rohit@gmail.com',
      password: 'Saharsha1@'
    };

    console.log('Sending login request...');
    const response = await axios.post(`${API_URL}/auth/login`, credentials);

    console.log('\n✅ Login successful!');
    console.log('Response:', response.data);

  } catch (error) {
    console.log('\n❌ Login failed');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Error:', error.response.data);
    } else if (error.message) {
      console.log('Error:', error.message);
    }

    // Try to provide hints
    if (error.response?.status === 401) {
      console.log('\n💡 Possible causes:');
      console.log('  1. User does not exist - need to seed database');
      console.log('  2. Password is incorrect');
      console.log('  3. User is not verified (is_verified=false)');
    }
  }
}

async function hashPassword() {
  const password = 'Saharsha1@';
  const hash = await bcrypt.hash(password, 10);
  console.log('\nPassword hash for "Saharsha1@":');
  console.log(hash);
}

(async () => {
  await testLogin();
  await hashPassword();
})();
