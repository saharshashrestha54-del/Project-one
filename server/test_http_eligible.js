const http = require('http');

const loginData = JSON.stringify({
  email: 'priya.thapa@mercury.com',
  password: 'Mercury@1234'
});

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(loginData)
  }
}, (res) => {
  const cookies = res.headers['set-cookie'] || [];
  let cookieHeader = cookies.map(c => c.split(';')[0]).join('; ');

  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => {
    const data = JSON.parse(body);
    if (!data.success) {
      console.error('Failed to log in:', data);
      return;
    }

    console.log('Successfully logged in. Cookies:', cookieHeader);

    // Fetch eligible employees using Cookie header
    const req2 = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/leave-settlements/eligible?fiscal_year=2026',
      method: 'GET',
      headers: {
        'Cookie': cookieHeader
      }
    }, (res2) => {
      let body2 = '';
      res2.on('data', chunk => body2 += chunk);
      res2.on('end', () => {
        const data2 = JSON.parse(body2);
        const employees = data2.data?.employees || data2.employees || [];
        console.log(`\nFound ${employees.length} eligible employees via API:`);
        const branches = new Set();
        employees.forEach(e => {
          branches.add(e.branch);
        });
        console.log('Branches returned:', Array.from(branches));
      });
    });
    req2.end();
  });
});

req.write(loginData);
req.end();
