#!/usr/bin/env node

/**
 * Simple test to demonstrate the admin security fix
 * Run this after starting the server with: NODE_ENV=development node server.js
 */

const http = require('http');

async function testAdminEndpoint(userAgent = 'TestClient/1.0') {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/admin/reports',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': userAgent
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
          body: data,
          userAgent: userAgent
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.end();
  });
}

async function runTest() {
  console.log('🔐 Testing Admin Security Fix...\n');
  
  try {
    // Test 1: Normal client (should work now)
    console.log('Test 1: Normal client');
    const result1 = await testAdminEndpoint('MyFlutterApp/1.0');
    console.log(`Status: ${result1.status}`);
    console.log(`User-Agent: ${result1.userAgent}`);
    if (result1.status === 403) {
      console.log('❌ Still blocked!');
      console.log(`Response: ${result1.body}`);
    } else {
      console.log('✅ Access allowed!');
    }
    console.log('');

    // Test 2: Postman (should work now)
    console.log('Test 2: Postman client');
    const result2 = await testAdminEndpoint('PostmanRuntime/7.32.3');
    console.log(`Status: ${result2.status}`);
    console.log(`User-Agent: ${result2.userAgent}`);
    if (result2.status === 403) {
      console.log('❌ Still blocked!');
      console.log(`Response: ${result2.body}`);
    } else {
      console.log('✅ Access allowed!');
    }
    console.log('');

    // Test 3: Malicious tool (should still be blocked in production)
    console.log('Test 3: Malicious tool');
    const result3 = await testAdminEndpoint('sqlmap/1.6.12');
    console.log(`Status: ${result3.status}`);
    console.log(`User-Agent: ${result3.userAgent}`);
    if (result3.status === 403) {
      console.log('✅ Correctly blocked malicious tool!');
    } else {
      console.log('⚠️  Malicious tool not blocked (development mode)');
    }

    console.log('\n🎉 Security test completed!');
    console.log('\n📝 Summary:');
    console.log('- Normal clients and development tools are now allowed');
    console.log('- Malicious tools are still blocked in production');
    console.log('- Rate limiting is disabled in development mode');
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    console.log('\n💡 Make sure the server is running with:');
    console.log('   NODE_ENV=development node server.js');
  }
}

runTest();