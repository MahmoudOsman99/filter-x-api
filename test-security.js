#!/usr/bin/env node

const http = require('http');

// Test the server endpoints
async function testEndpoint(path, method = 'GET', headers = {}) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Test-Client/1.0',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.end();
  });
}

async function runTests() {
  console.log('🧪 Testing Admin Dashboard API...\n');

  try {
    // Test 1: Basic endpoint
    console.log('1. Testing basic endpoint...');
    const basicTest = await testEndpoint('/');
    console.log(`   Status: ${basicTest.status}`);
    console.log(`   Response: ${basicTest.body.substring(0, 50)}...\n`);

    // Test 2: Admin reports endpoint (should work now)
    console.log('2. Testing admin reports endpoint...');
    const adminTest = await testEndpoint('/api/v1/admin/reports');
    console.log(`   Status: ${adminTest.status}`);
    console.log(`   Response: ${adminTest.body.substring(0, 100)}...\n`);

    // Test 3: Test with suspicious user agent (should be blocked in production)
    console.log('3. Testing with suspicious user agent...');
    const suspiciousTest = await testEndpoint('/api/v1/admin/reports', 'GET', {
      'User-Agent': 'sqlmap/1.0'
    });
    console.log(`   Status: ${suspiciousTest.status}`);
    console.log(`   Response: ${suspiciousTest.body.substring(0, 100)}...\n`);

    console.log('✅ Tests completed!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Wait for server to start then run tests
setTimeout(runTests, 2000);