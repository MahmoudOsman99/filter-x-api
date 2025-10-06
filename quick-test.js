#!/usr/bin/env node

const http = require('http');

function testDashboard() {
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/admin/dashboard/overview',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'TestApp/1.0'
    }
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      console.log(`Status: ${res.statusCode}`);
      if (res.statusCode === 200) {
        console.log('✅ Dashboard endpoint working!');
        console.log('Response sample:', data.substring(0, 200) + '...');
      } else if (res.statusCode === 500) {
        console.log('❌ Server error (Sequelize operator issue)');
        console.log('Error:', data);
      } else if (res.statusCode === 403) {
        console.log('❌ Still blocked by security');
        console.log('Error:', data);
      } else {
        console.log('Response:', data);
      }
    });
  });

  req.on('error', (err) => {
    console.log('❌ Connection failed:', err.message);
    console.log('Make sure server is running with: NODE_ENV=development node server.js');
  });

  req.setTimeout(5000, () => {
    console.log('❌ Request timeout');
    req.destroy();
  });

  req.end();
}

console.log('Testing admin dashboard overview endpoint...');
testDashboard();